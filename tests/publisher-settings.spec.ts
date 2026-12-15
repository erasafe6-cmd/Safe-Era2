import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SETTINGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_settings.json');
const LOGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_logs.json');

test.describe('Publisher Settings Owner-Only Visibility Update Tests', () => {
  let settingsBackup: string | null = null;
  let logsBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(SETTINGS_FILE)) {
      settingsBackup = fs.readFileSync(SETTINGS_FILE, 'utf8');
    }
    if (fs.existsSync(LOGS_FILE)) {
      logsBackup = fs.readFileSync(LOGS_FILE, 'utf8');
    }
  });

  test.afterAll(() => {
    if (settingsBackup !== null) {
      fs.writeFileSync(SETTINGS_FILE, settingsBackup, 'utf8');
    }
    if (logsBackup !== null) {
      fs.writeFileSync(LOGS_FILE, logsBackup, 'utf8');
    }
  });

  test('Publisher Settings API returns exactly 6 channels (Telegram removed)', async ({ request }) => {
    const res = await request.get('/api/publisher/settings');
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(Array.isArray(data.channels)).toBe(true);
    expect(data.channels.length).toBe(6);

    const channelIds = data.channels.map((c: any) => c.channelId);
    expect(channelIds).toContain('facebook');
    expect(channelIds).toContain('youtube');
    expect(channelIds).toContain('spotify');
    expect(channelIds).toContain('apple_podcasts');
    expect(channelIds).toContain('amazon_music');
    expect(channelIds).toContain('podcast_index');
    expect(channelIds).not.toContain('telegram');
  });

  test('Owner Dashboard Summary and Logs endpoints return expected metrics', async ({ request }) => {
    const sumRes = await request.get('/api/publisher/summary');
    expect(sumRes.status()).toBe(200);
    const sumData = await sumRes.json();
    expect(sumData.ok).toBe(true);
    expect(sumData.summary.totalChannels).toBe(6);
    expect(sumData.summary.totalConnectedChannels).toBeGreaterThanOrEqual(1);
    expect(sumData.summary.publishingHealth).toBeTruthy();
    expect(sumData.summary.lastSuccessfulPublish).toBeTruthy();

    const logsRes = await request.get('/api/publisher/logs');
    expect(logsRes.status()).toBe(200);
    const logsData = await logsRes.json();
    expect(logsData.ok).toBe(true);
    expect(Array.isArray(logsData.logs)).toBe(true);
    expect(logsData.logs.some((l: any) => l.channelId === 'telegram')).toBe(false);
  });

  test('Channel connection test and toggle endpoints operate cleanly', async ({ request }) => {
    // Test facebook connection
    const testRes = await request.post('/api/publisher/test-channel', {
      data: {
        channelId: 'facebook',
        credentials: {
          accessToken: 'EAAB_test_token_v18_secure',
          pageId: '109283746501928',
        },
      },
    });
    expect(testRes.status()).toBe(200);
    const testData = await testRes.json();
    expect(testData.ok).toBe(true);
    expect(testData.success).toBe(true);

    // Toggle channel disconnect
    const toggleRes = await request.post('/api/publisher/channel/amazon_music/toggle', {
      data: { isConnected: true },
    });
    expect(toggleRes.status()).toBe(200);
    const toggleData = await toggleRes.json();
    expect(toggleData.ok).toBe(true);
    const am = toggleData.channels.find((c: any) => c.channelId === 'amazon_music');
    expect(am?.isConnected).toBe(true);
  });

  test('Admin Sidebar, Owner Dashboard Summary Widget, and 6 Channels render with zero Telegram traces', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/publisher-settings');

    // Verify Admin Sidebar exists and contains Publisher Connections with OWNER badge
    const sidebar = page.getByTestId('admin-sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toContainText('Publisher Connections');
    await expect(sidebar).toContainText('Owner Only');

    // Verify Owner Dashboard Summary Widget exists
    const summaryWidget = page.getByTestId('owner-dashboard-summary');
    await expect(summaryWidget).toBeVisible();
    await expect(summaryWidget).toContainText('Connected Channels');
    await expect(summaryWidget).toContainText('Publishing Health');
    await expect(summaryWidget).toContainText('Last Successful Publish');
    await expect(summaryWidget).toContainText('Failed Attempts');

    // Verify All 6 channels are displayed
    await expect(page.locator('text=Facebook Page & Meta Graph')).toBeVisible();
    await expect(page.locator('text=YouTube Video & Podcast Channel')).toBeVisible();
    await expect(page.locator('text=Spotify Podcasts RSS Feed')).toBeVisible();
    await expect(page.locator('text=Apple Podcasts RSS Feed')).toBeVisible();
    await expect(page.locator('text=Amazon Music Podcasts RSS')).toBeVisible();
    await expect(page.locator('text=Podcast Index Open RSS Registry')).toBeVisible();

    // Verify Telegram is completely absent
    await expect(page.locator('text=Telegram Broadcast Channel')).not.toBeVisible();
    await expect(page.locator('text=Telegram Bot Token')).not.toBeVisible();

    // Verify Channel card elements: Account Name, Channel Name, Last Publish, Last Error
    const fbCard = page.getByTestId('channel-card-facebook');
    await expect(fbCard).toContainText('Account Name');
    await expect(fbCard).toContainText('Channel Name');
    await expect(fbCard).toContainText('Last Publish');
    await expect(fbCard).toContainText('Last Error');

    // Verify Test Connection button works on Facebook card
    const fbTestBtn = page.getByTestId('test-connection-btn-facebook');
    await expect(fbTestBtn).toBeVisible();
    await fbTestBtn.click();
    await expect(page.locator('text=Successfully authenticated with Facebook Graph API')).toBeVisible({ timeout: 10000 });

    // Open Publishing Logs modal
    await page.getByRole('button', { name: /Publishing Logs/i }).click();
    const logsModal = page.getByTestId('publisher-logs-modal');
    await expect(logsModal).toBeVisible();
    await expect(logsModal).toContainText('Publishing & Syndication Logs');
    await page.getByRole('button', { name: /Close Audit Logs/i }).click();
    await expect(logsModal).not.toBeVisible();
  });

  test('Navigation links inside Content Center, Podcast Studio, Video Studio, and Risk Intelligence link to Publisher Settings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Content Center
    await page.goto('/admin/content-center');
    const contentCenterBtn = page.getByRole('button', { name: 'Publisher Settings' });
    await expect(contentCenterBtn).toBeVisible();
    await contentCenterBtn.click();
    await expect(page).toHaveURL(/.*\/admin\/publisher-settings/);

    // 2. Podcast Studio
    await page.goto('/admin/podcast');
    const podcastBtn = page.getByRole('button', { name: 'Publisher Settings' });
    await expect(podcastBtn).toBeVisible();
    await podcastBtn.click();
    await expect(page).toHaveURL(/.*\/admin\/publisher-settings/);

    // 3. Video Studio
    await page.goto('/admin/video-studio');
    const videoBtn = page.getByRole('button', { name: 'Publisher Settings' });
    await expect(videoBtn).toBeVisible();
    await videoBtn.click();
    await expect(page).toHaveURL(/.*\/admin\/publisher-settings/);

    // 4. Risk Intelligence
    await page.goto('/admin/risk-intelligence');
    const riskBtn = page.getByRole('button', { name: 'Publisher Settings' });
    await expect(riskBtn).toBeVisible();
    await riskBtn.click();
    await expect(page).toHaveURL(/.*\/admin\/publisher-settings/);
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

  test('Non-owner access displays "Access Restricted" and blocks settings', async ({ page }) => {
    await page.goto('/admin/publisher-settings?role=unauthorized');
    await expect(page.getByTestId('access-restricted-card')).toBeVisible();
    await expect(page.locator('text=Access Restricted')).toBeVisible();
    await expect(page.locator('text=Platform Owner Only')).toBeVisible();
    await expect(page.locator('body')).toContainText('erasafe6@gmail.com');
    await expect(page.getByTestId('publisher-channels-grid')).not.toBeVisible();
  });
});
