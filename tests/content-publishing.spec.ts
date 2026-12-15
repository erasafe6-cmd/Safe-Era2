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

    // Assert that the Facebook Connection Audit card is visible and simulation mode is disabled
    await expect(page.getByTestId('facebook-connection-audit-card')).toBeVisible();
    await expect(page.getByTestId('facebook-connection-audit-card')).toContainText(/Simulation Mode:\s*Disabled/i);
    await expect(page.getByTestId('facebook-connection-audit-card')).toContainText(/FACEBOOK_PAGE_ID/i);
    await expect(page.getByRole('button', { name: /Run Live Private Post Test/i })).toBeVisible();

    // Assert connected publishing channels (Courses, Podcasts, Safety Incidents, Standards)
    await expect(page.locator('body')).toContainText(/Connected Platform Publishing Channels/i);

    // Assert that the Facebook Integration Test item is visible with Facebook Only target
    await expect(page.locator('body')).toContainText(/Facebook Integration Test/i);
    await expect(page.locator('body')).toContainText(/Facebook Only/i);
    await expect(page.locator('body')).toContainText(/Synced/i);
  });

  test('Public News Feed (/news) displays published courses, podcasts, standards updates, and excludes Facebook Only items', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    await expect(page.locator('body')).toContainText(/Safe Era News & Safety Bulletins/i);
    await expect(page.locator('body')).toContainText(/ISO 45001:2026 Transition Guidelines/i);
    await expect(page.locator('body')).toContainText(/Advanced Rigging & Heavy Lift Safety Masterclass/i);

    // Verify Facebook Only items are excluded from the public platform feed
    await expect(page.locator('body')).not.toContainText(/Facebook Integration Test/i);
  });
});
