import { test, expect } from '@playwright/test';

test('public profile loads', async ({ page }) => {
  await page.goto('/profile/SE-000001');

  await expect(page.getByText(/verified member/i)).toBeVisible();
});
