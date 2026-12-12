import { test, expect } from '@playwright/test';

test.describe('Phase 8 — Content Publishing & Facebook Integration', () => {
  test('Admin Content Center (/admin/content-center) displays publishing form, branded banner preview, and analytics table', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/content-center');

    await expect(page.locator('body')).toContainText(/Admin Content Center & Facebook Integration Hub/i);
    await expect(page.locator('body')).toContainText(/Create & Publish Content/i);
    await expect(page.locator('body')).toContainText(/Automatic Branded Banner Preview/i);
    await expect(page.locator('body')).toContainText(/Published Content & Engagement Analytics/i);
  });

  test('Public News Feed (/news) displays published courses, podcasts, standards updates, and filters', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    await expect(page.locator('body')).toContainText(/Safe Era News & Safety Bulletins/i);
    await expect(page.locator('body')).toContainText(/ISO 45001:2026 Transition Guidelines/i);
    await expect(page.locator('body')).toContainText(/Advanced Rigging & Heavy Lift Safety Masterclass/i);
  });
});
