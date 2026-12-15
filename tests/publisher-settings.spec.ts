import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SETTINGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_settings.json');

test.describe('Publisher Settings Center E2E Tests', () => {
  let settingsBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(SETTINGS_FILE)) {
      settingsBackup = fs.readFileSync(SETTINGS_FILE, 'utf8');
    }
  });

  test.afterAll(() => {
    if (settingsBackup !== null) {
      fs.writeFileSync(SETTINGS_FILE, settingsBackup, 'utf8');
    }
  });

  test('Publisher Settings API returns all 7 channels', async ({ request }) => {
    const res = await request.get('/api/publisher/settings');
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(Array.isArray(data.channels)).toBe(true);
    expect(data.channels.length).toBe(7);

    const channelIds = data.channels.map((c: any) => c.channelId);
    expect(channelIds).toContain('facebook');
    expect(channelIds).toContain('telegram');
    expect(channelIds).toContain('youtube');
    expect(channelIds).toContain('spotify');
    expect(channelIds).toContain('apple_podcasts');
    expect(channelIds).toContain('amazon_music');
    expect(channelIds).toContain('podcast_index');
  });

  test('Publisher Settings UI loads and displays channels correctly at 390x844 mobile viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/publisher-settings');

    await expect(page.locator('text=Publisher Control Center')).toBeVisible();
    await expect(page.locator('text=Facebook Page & Meta Graph')).toBeVisible();
    await expect(page.locator('text=Telegram Broadcast Channel')).toBeVisible();
    await expect(page.locator('text=YouTube Video & Podcast Channel')).toBeVisible();
    await expect(page.locator('text=Spotify Podcasts RSS Feed')).toBeVisible();
    await expect(page.locator('text=Apple Podcasts RSS Feed')).toBeVisible();
    await expect(page.locator('text=Amazon Music Podcasts RSS')).toBeVisible();
    await expect(page.locator('text=Podcast Index Open RSS Registry')).toBeVisible();

    // Verify test connection buttons exist
    const testButtons = page.getByRole('button', { name: /Test Connection/i });
    const count = await testButtons.count();
    expect(count).toBe(7);

    // Click test connection on Facebook
    await testButtons.first().click();
    await expect(page.locator('text=Successfully authenticated with Facebook Graph API')).toBeVisible({ timeout: 10000 });
  });

  test('Channel connection test API endpoint validates credentials correctly', async ({ request }) => {
    const res = await request.post('/api/publisher/test-channel', {
      data: {
        channelId: 'telegram',
        credentials: {
          botToken: '719283401:AAH_test_token',
          chatId: '@SafeEraAlerts',
        },
      },
    });
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.success).toBe(true);
    expect(data.accountName).toBeTruthy();
  });
});
