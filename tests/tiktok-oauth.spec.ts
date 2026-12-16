import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SETTINGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_settings.json');
const VAULT_FILE = path.resolve(process.cwd(), 'data/content/publisher_credentials.json');
const LOGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_logs.json');

test.describe('TikTok 1-Click OAuth 2.0 Flow & UI', () => {
  let settingsBackup: string | null = null;
  let vaultBackup: string | null = null;
  let logsBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(SETTINGS_FILE)) settingsBackup = fs.readFileSync(SETTINGS_FILE, 'utf8');
    if (fs.existsSync(VAULT_FILE)) vaultBackup = fs.readFileSync(VAULT_FILE, 'utf8');
    if (fs.existsSync(LOGS_FILE)) logsBackup = fs.readFileSync(LOGS_FILE, 'utf8');
  });

  test.afterAll(() => {
    if (settingsBackup !== null) fs.writeFileSync(SETTINGS_FILE, settingsBackup, 'utf8');
    else if (fs.existsSync(SETTINGS_FILE)) fs.unlinkSync(SETTINGS_FILE);

    if (vaultBackup !== null) fs.writeFileSync(VAULT_FILE, vaultBackup, 'utf8');
    else if (fs.existsSync(VAULT_FILE)) fs.unlinkSync(VAULT_FILE);

    if (logsBackup !== null) fs.writeFileSync(LOGS_FILE, logsBackup, 'utf8');
  });

  test('Connect TikTok Account (OAuth) saves Client Key/Secret, builds TikTok v2 authorize URL with CSRF state cookie, and validates callback', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      (window as any).__openedUrls = [];
      window.open = ((url?: string | URL) => {
        (window as any).__openedUrls.push(String(url || ''));
        return { closed: false, close: () => {} } as unknown as Window;
      }) as typeof window.open;
    });

    await page.goto('/admin/publisher-settings', { waitUntil: 'domcontentloaded' });

    const oauthBox = page.getByTestId('tiktok-oauth-box');
    await expect(oauthBox).toBeVisible();
    await expect(oauthBox).toContainText('/api/auth/tiktok/callback');

    const connectBtn = page.getByTestId('tiktok-oauth-connect-btn');
    await expect(connectBtn).toBeVisible();

    // Save TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in the TikTok card drawer
    await page.getByTestId('configure-credentials-btn-tiktok').click();
    await page.getByTestId('cred-input-tiktok-clientKey').fill('aw_oauth_test_key_2026');
    await page.getByTestId('cred-input-tiktok-clientSecret').fill('tt_oauth_test_secret_2026');

    const savePromise = page.waitForResponse(
      (r) => r.url().includes('/api/publisher/credentials') && r.request().method() === 'POST',
    );
    await page.getByTestId('save-credentials-btn-tiktok').click();
    expect((await savePromise).status()).toBe(200);

    // Click 1-Click Connect TikTok Account (OAuth)
    const urlReqPromise = page.waitForResponse(
      (r) => r.url().includes('/api/auth/tiktok/url') && r.request().method() === 'GET',
    );
    await connectBtn.click();
    const urlRes = await urlReqPromise;
    expect(urlRes.status()).toBe(200);
    const urlJson = await urlRes.json();
    expect(urlJson.ok).toBe(true);

    const parsedAuthUrl = new URL(urlJson.url);
    expect(parsedAuthUrl.origin).toBe('https://www.tiktok.com');
    expect(parsedAuthUrl.pathname).toBe('/v2/auth/authorize/');
    expect(parsedAuthUrl.searchParams.get('client_key')).toBe('aw_oauth_test_key_2026');
    expect(parsedAuthUrl.searchParams.get('scope')).toBe('user.info.basic,video.publish,video.upload');
    expect(parsedAuthUrl.searchParams.get('response_type')).toBe('code');
    expect(parsedAuthUrl.searchParams.get('redirect_uri')).toContain('/api/auth/tiktok/callback');
    expect(parsedAuthUrl.searchParams.get('state')).toBeTruthy();

    const openedUrls = await page.evaluate(() => (window as any).__openedUrls as string[]);
    expect(openedUrls.length).toBe(1);
    expect(openedUrls[0]).toBe(urlJson.url);

    // Verify CSRF validation rejects forged state without valid nonce cookie
    const forgedCallback = await page.request.get('/api/auth/tiktok/callback?code=fake_code&state=forged_state');
    expect(forgedCallback.status()).toBe(400);
    const forgedHtml = await forgedCallback.text();
    expect(forgedHtml).toContain('Invalid or expired OAuth state');

    // Verify ?tiktok=connected landing notice renders cleanly and strips query param
    await page.goto('/admin/publisher-settings?tiktok=connected', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('publisher-notice-banner')).toContainText('TikTok account connected via OAuth 2.0');
    await expect(page).toHaveURL(/\/admin\/publisher-settings$/);
  });
});
