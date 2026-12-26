import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { buildPublicUrl } from '../src/config/site.config.ts';

const SETTINGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_settings.json');
const VAULT_FILE = path.resolve(process.cwd(), 'data/content/publisher_credentials.json');
const LOGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_logs.json');

test.describe('Publisher Settings, Encrypted Credentials Vault & TikTok Channel Tests', () => {
  let settingsBackup: string | null = null;
  let vaultBackup: string | null = null;
  let logsBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(SETTINGS_FILE)) {
      settingsBackup = fs.readFileSync(SETTINGS_FILE, 'utf8');
    }
    if (fs.existsSync(VAULT_FILE)) {
      vaultBackup = fs.readFileSync(VAULT_FILE, 'utf8');
    }
    if (fs.existsSync(LOGS_FILE)) {
      logsBackup = fs.readFileSync(LOGS_FILE, 'utf8');
    }
  });

  test.afterAll(() => {
    if (settingsBackup !== null) {
      fs.writeFileSync(SETTINGS_FILE, settingsBackup, 'utf8');
    } else if (fs.existsSync(SETTINGS_FILE)) {
      fs.unlinkSync(SETTINGS_FILE);
    }
    if (vaultBackup !== null) {
      fs.writeFileSync(VAULT_FILE, vaultBackup, 'utf8');
    } else if (fs.existsSync(VAULT_FILE)) {
      fs.unlinkSync(VAULT_FILE);
    }
    if (logsBackup !== null) {
      fs.writeFileSync(LOGS_FILE, logsBackup, 'utf8');
    }
  });

  test('Publisher Settings API returns 7 channels (including TikTok, zero Telegram) and masks secrets', async ({
    request,
  }) => {
    const res = await request.get('/api/publisher/settings');
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(Array.isArray(data.channels)).toBe(true);
    expect(data.channels.length).toBe(7);

    const channelIds = data.channels.map((c: any) => c.channelId);
    expect(channelIds).toContain('facebook');
    expect(channelIds).toContain('youtube');
    expect(channelIds).toContain('tiktok');
    expect(channelIds).toContain('spotify');
    expect(channelIds).toContain('apple_podcasts');
    expect(channelIds).toContain('amazon_music');
    expect(channelIds).toContain('podcast_index');
    expect(channelIds).not.toContain('telegram');

    // Save a secret credential via POST /api/publisher/credentials and verify GET masks it
    const secretToken = 'tt_live_secret_token_987654321';
    const saveRes = await request.post('/api/publisher/credentials', {
      data: {
        channelId: 'tiktok',
        credentials: {
          clientKey: 'aw_client_key_1234',
          clientSecret: 'tt_secret_5678',
          accessToken: secretToken,
        },
      },
    });
    expect(saveRes.status()).toBe(200);
    const saveJson = await saveRes.json();
    expect(saveJson.ok).toBe(true);

    // Fetch settings again and assert plaintext secret is NEVER returned in GET
    const afterGetRes = await request.get('/api/publisher/settings');
    expect(afterGetRes.status()).toBe(200);
    const afterText = await afterGetRes.text();
    expect(afterText).not.toContain(secretToken);
    expect(afterText).not.toContain('aw_client_key_1234');
    expect(afterText).not.toContain('tt_secret_5678');

    const afterData = JSON.parse(afterText);
    const tiktok = afterData.channels.find((c: any) => c.channelId === 'tiktok');
    expect(tiktok.isConfigured).toBe(true);
    expect(tiktok.credentials.accessToken).toContain('••••••••');
    expect(tiktok.credentials.accessToken).toContain('4321');
    expect(tiktok.credentialStatus.accessToken.isConfigured).toBe(true);
    expect(tiktok.credentialStatus.accessToken.source).toBe('database');
  });

  test('Owner Dashboard Summary reports 7 total channels and Logs exclude Telegram', async ({ request }) => {
    const sumRes = await request.get('/api/publisher/summary');
    expect(sumRes.status()).toBe(200);
    const sumData = await sumRes.json();
    expect(sumData.ok).toBe(true);
    expect(sumData.summary.totalChannels).toBe(7);
    expect(sumData.summary.totalConnectedChannels).toBeGreaterThanOrEqual(1);
    expect(sumData.summary.publishingHealth).toBeTruthy();

    const logsRes = await request.get('/api/publisher/logs');
    expect(logsRes.status()).toBe(200);
    const logsData = await logsRes.json();
    expect(logsData.ok).toBe(true);
    expect(Array.isArray(logsData.logs)).toBe(true);
    expect(logsData.logs.some((l: any) => l.channelId === 'telegram')).toBe(false);
  });

  test('Channel connection test validates RSS endpoints & missing credentials cleanly', async ({ request }) => {
    const rssTestRes = await request.post('/api/publisher/test-channel', {
      data: {
        channelId: 'spotify',
        credentials: {
          rssUrl: buildPublicUrl('/podcast/rss.xml'),
        },
      },
    });
    expect(rssTestRes.status()).toBe(200);
    const rssData = await rssTestRes.json();
    expect(rssData.ok).toBe(true);
    expect(rssData.success).toBe(true);

    // Toggle channel
    const toggleRes = await request.post('/api/publisher/channel/amazon_music/toggle', {
      data: { isConnected: true },
    });
    expect(toggleRes.status()).toBe(200);
    const toggleData = await toggleRes.json();
    expect(toggleData.ok).toBe(true);
    const am = toggleData.channels.find((c: any) => c.channelId === 'amazon_music');
    expect(am?.isConnected).toBe(true);
  });

  test('Publisher Settings UI renders 7 channels (X / 7), Configure Credentials drawer with masking/save, and Publishing Logs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/publisher-settings');

    // Verify Admin Sidebar
    const sidebar = page.getByTestId('admin-sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toContainText('Publisher Connections');
    await expect(sidebar).toContainText('Owner Only');

    // Verify Summary Widget displays X / 7 counter
    const summaryWidget = page.getByTestId('owner-dashboard-summary');
    await expect(summaryWidget).toBeVisible();
    await expect(page.getByTestId('connected-channels-counter')).toContainText(/\/\s*7/);

    // Verify All 7 channels are displayed (including TikTok Video Channel)
    await expect(page.getByRole('heading', { name: 'Facebook Page & Meta Graph' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'YouTube Video & Podcast Channel' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'TikTok Video Channel' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Spotify Podcasts RSS Feed' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Apple Podcasts RSS Feed' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Amazon Music Podcasts RSS' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Podcast Index Open RSS Registry' })).toBeVisible();

    // Verify Telegram is absent
    await expect(page.locator('text=Telegram Broadcast Channel')).not.toBeVisible();

    // Open Configure Credentials drawer on TikTok card, toggle eye visibility, and save
    await page.getByTestId('configure-credentials-btn-tiktok').click();
    const drawer = page.getByTestId('credentials-drawer-tiktok');
    await expect(drawer).toBeVisible();

    const ckInput = page.getByTestId('cred-input-tiktok-clientKey');
    await expect(ckInput).toHaveAttribute('type', 'password');
    await page.getByTestId('toggle-vis-tiktok-clientKey').click();
    await expect(ckInput).toHaveAttribute('type', 'text');

    await ckInput.fill('tt_ui_client_key_9988');
    await page.getByTestId('cred-input-tiktok-clientSecret').fill('tt_ui_secret_7766');
    await page.getByTestId('cred-input-tiktok-accessToken').fill('tt_ui_token_5544');

    const saveResPromise = page.waitForResponse(
      r => r.url().includes('/api/publisher/credentials') && r.request().method() === 'POST',
    );
    await page.getByTestId('save-credentials-btn-tiktok').click();
    const saveRes = await saveResPromise;
    expect(saveRes.status()).toBe(200);

    // Status immediately updates to Configured without server restart
    await expect(page.getByTestId('cred-overall-badge-tiktok')).toContainText('Configured');
    await expect(page.getByTestId('status-tiktok-connected')).toContainText('Connected');

    // Verify Test Connection button on Spotify works
    await page.getByTestId('test-connection-btn-spotify').click();
    await expect(page.getByTestId('publisher-notice-banner')).toContainText(/RSS 2\.0 XML Feed endpoint verified/i);

    // Open Publishing Logs modal
    await page.getByRole('button', { name: /Publishing Logs/i }).click();
    const logsModal = page.getByTestId('publisher-logs-modal');
    await expect(logsModal).toBeVisible();
    await page.getByRole('button', { name: /Close Audit Logs/i }).click();
    await expect(logsModal).not.toBeVisible();
  });

  test('Content Center Facebook Audit Configure Credentials drawer & Video TikTok toggle + Video Studio TikTok controls work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/content-center');

    // Open Facebook Audit Configure Credentials drawer
    await page.getByTestId('fb-audit-configure-btn').click();
    const fbDrawer = page.getByTestId('fb-audit-credentials-drawer');
    await expect(fbDrawer).toBeVisible();

    await page.getByTestId('fb-drawer-input-pageId').fill('109283746501122');
    await page.getByTestId('fb-drawer-input-accessToken').fill('EAAB_owner_ui_saved_token_3344');
    await page.getByTestId('fb-drawer-input-appId').fill('998877665544');
    await page.getByTestId('fb-drawer-input-appSecret').fill('meta_secret_abc_9900');

    const fbSavePromise = page.waitForResponse(
      r => r.url().includes('/api/publisher/credentials') && r.request().method() === 'POST',
    );
    await page.getByTestId('fb-audit-save-btn').click();
    const fbSaveRes = await fbSavePromise;
    expect(fbSaveRes.status()).toBe(200);

    // Audit cards immediately reflect PRESENT (no MISSING)
    await expect(page.getByTestId('fb-audit-cred-FACEBOOK_PAGE_ID')).toContainText('PRESENT');
    await expect(page.getByTestId('fb-audit-cred-FACEBOOK_PAGE_ACCESS_TOKEN')).toContainText('PRESENT');
    await expect(page.getByTestId('fb-audit-cred-META_APP_ID')).toContainText('PRESENT');
    await expect(page.getByTestId('fb-audit-cred-META_APP_SECRET')).toContainText('PRESENT');

    // Selecting Video content type shows Publish to TikTok toggle
    await page.locator('#content-type-select').selectOption('Video');
    const ccTikTok = page.getByTestId('content-center-tiktok-toggle');
    await expect(ccTikTok).toBeVisible();
    await ccTikTok.check();
    await expect(page.getByTestId('content-center-tiktok-box')).toContainText('SELF_ONLY');

    // Video Studio shows Publish to TikTok checkbox + Inspector Publish To TikTok button
    await page.goto('/admin/video-studio');
    const studioToggle = page.getByTestId('video-studio-tiktok-toggle');
    await expect(studioToggle).toBeVisible();
    await studioToggle.check();
    await expect(page.getByTestId('video-studio-tiktok-privacy')).toHaveValue('SELF_ONLY');
    await expect(page.getByTestId('video-inspector-tiktok-publish-btn')).toBeVisible();
  });

  test('Navigation links across Content Center, Podcast Studio, Video Studio, and Risk Intelligence link to Publisher Settings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ['/admin/content-center', '/admin/podcast', '/admin/video-studio', '/admin/risk-intelligence']) {
      await page.goto(route);
      const btn = page.getByRole('button', { name: 'Publisher Settings' });
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(page).toHaveURL(/.*\/admin\/publisher-settings/);
    }
  });

  test('Mobile viewport (390x844) renders Publisher Settings without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/publisher-settings');

    await expect(page.locator('text=Publisher Settings Center')).toBeVisible();
    await expect(page.getByTestId('owner-dashboard-summary')).toBeVisible();
    await expect(page.getByTestId('publisher-channels-grid')).toBeVisible();

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });

  test('Owner-only ElevenLabs Voice Cloning settings store encrypted keys and mask secrets on GET', async ({
    request,
    page,
  }) => {
    const fakeKey = 'sk_eleven_owner_secret_key_9876';
    const fakeVoice = '21m00Tcm4TlvDq8ikWAM';

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/publisher-settings');

    const elCard = page.getByTestId('elevenlabs-voice-settings-card');
    await expect(elCard).toBeVisible();
    await expect(elCard).toContainText('Podcast Voice Cloning Studio (ElevenLabs Multilingual v2)');

    // Toggle visibility on API Key input
    const apiInput = page.getByTestId('elevenlabs-apikey-input');
    await expect(apiInput).toHaveAttribute('type', 'password');
    await page.getByTestId('toggle-vis-elevenlabs-apikey').click();
    await expect(apiInput).toHaveAttribute('type', 'text');

    await apiInput.fill(fakeKey);
    await page.getByTestId('elevenlabs-voiceid-input').fill(fakeVoice);

    const savePromise = page.waitForResponse(
      r => r.url().includes('/api/publisher/elevenlabs') && r.request().method() === 'POST',
    );
    await page.getByTestId('save-elevenlabs-btn').click();
    const saveRes = await savePromise;
    expect(saveRes.status()).toBe(200);

    await expect(page.getByTestId('elevenlabs-overall-badge')).toContainText('Configured');

    // Assert GET /api/publisher/elevenlabs never exposes plaintext API key or voiceId
    const getRes = await request.get('/api/publisher/elevenlabs');
    expect(getRes.status()).toBe(200);
    const bodyText = await getRes.text();
    expect(bodyText).not.toContain(fakeKey);
    expect(bodyText).not.toContain(fakeVoice);
    const parsed = JSON.parse(bodyText);
    expect(parsed.elevenlabs.isConfigured).toBe(true);
    expect(parsed.elevenlabs.apiKey.maskedValue).toContain('••••••••');
    expect(parsed.elevenlabs.apiKey.maskedValue).toContain('9876');
  });

  test('Non-owner access displays "Access Restricted" and hides credential controls', async ({ page }) => {
    await page.goto('/admin/publisher-settings?role=unauthorized');
    await expect(page.getByTestId('access-restricted-card')).toBeVisible();
    await expect(page.locator('text=Access Restricted')).toBeVisible();
    await expect(page.locator('text=Platform Owner Only')).toBeVisible();
    await expect(page.locator('body')).toContainText('erasafe6@gmail.com');
    await expect(page.getByTestId('publisher-channels-grid')).not.toBeVisible();
    await expect(page.getByTestId('elevenlabs-voice-settings-card')).not.toBeVisible();

    await page.goto('/admin/content-center?role=unauthorized');
    await expect(page.getByTestId('facebook-connection-audit-card')).toBeVisible();
    await expect(page.getByTestId('fb-audit-configure-btn')).not.toBeVisible();

    await page.goto('/admin/podcast?role=unauthorized');
    await expect(page.getByTestId('podcast-studio-elevenlabs-toggle')).not.toBeVisible();
  });
});
