import { test, expect } from '@playwright/test';

test('certificate verification page loads', async ({ page }) => {
  await page.goto('/certificate/TEST-CERT-001');

  await expect(page.getByText(/certificate/i).first()).toBeVisible();
});
