import { test, expect } from '@playwright/test';

test('full learner journey', async ({ page }) => {
  await page.goto('/dashboard');

  await page.goto('/dashboard/certificates');

  await expect(page.locator('[data-testid="certificate-card"]').first()).toBeVisible();

  await page.goto('/my-stickers');

  await expect(page.locator('[data-testid="sticker-card"]').first()).toBeVisible();

  await page.goto('/skill-passport');

  await expect(page.locator('[data-testid="helmet-passport"]')).toBeVisible();

  await page.goto('/profile/SE-000001');

  await expect(page.getByText(/verified member/i)).toBeVisible();
});
