import { test, expect } from '@playwright/test';

test.describe('Dashboard MVP', () => {
  test('loads dashboard successfully', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.getByText(/Member ID/i)).toBeVisible();

    await expect(page.getByText(/Membership Level/i)).toBeVisible();
  });

  test('displays KPI cards', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.getByText(/Certificates Earned/i)).toBeVisible();

    await expect(page.getByText(/Earned Stickers/i)).toBeVisible();

    await expect(page.getByText(/Completion Percentage/i)).toBeVisible();

    await expect(page.getByText(/Recognition Level/i)).toBeVisible();
  });

  test('opens certificate vault', async ({ page }) => {
    await page.goto('/dashboard');

    await page
      .getByRole('link', {
        name: /certificate vault/i,
      })
      .click();

    await expect(page).toHaveURL(/dashboard\/certificates/);
  });

  test('opens learning progress', async ({ page }) => {
    await page.goto('/dashboard');

    await page
      .getByRole('link', {
        name: /learning progress/i,
      })
      .click();

    await expect(page).toHaveURL(/dashboard\/progress/);
  });

  test('helmet passport navigation works', async ({ page }) => {
    await page.goto('/dashboard');

    await page
      .getByRole('link', {
        name: /helmet passport/i,
      })
      .click();

    await expect(page.url()).toContain('/skill-passport');
  });
});
