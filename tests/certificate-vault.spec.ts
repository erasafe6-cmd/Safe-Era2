import { test, expect } from '@playwright/test';

test.describe('Certificate Vault', () => {
  test('loads vault page', async ({ page }) => {
    await page.goto('/dashboard/certificates');

    await expect(page.getByText(/Total Certificates/i)).toBeVisible();
  });

  test('search by certificate id', async ({ page }) => {
    await page.goto('/dashboard/certificates');

    await page.getByPlaceholder(/search/i).fill('SE-');

    await page.waitForTimeout(500);

    await expect(page.locator('[data-testid="certificate-card"]').first()).toBeVisible();
  });

  test('filter verified certificates', async ({ page }) => {
    await page.goto('/dashboard/certificates');

    await page
      .getByRole('button', {
        name: /verified/i,
      })
      .click();

    const badges = page.locator('[data-testid="certificate-status"]');

    const count = await badges.count();

    for (let i = 0; i < count; i++) {
      await expect(badges.nth(i)).toContainText('Verified');
    }
  });

  test('sort newest first', async ({ page }) => {
    await page.goto('/dashboard/certificates');

    await page
      .getByRole('button', {
        name: /newest/i,
      })
      .click();

    await expect(page.locator('[data-testid="certificate-card"]').first()).toBeVisible();
  });
});
