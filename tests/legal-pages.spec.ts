import { expect, test } from '@playwright/test';

test.describe('Public Legal Pages (/privacy and /terms)', () => {
  test('Homepage footer links to /privacy and /terms and navigates cleanly without login', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const footerPrivacyLink = page.locator('footer a[href="/privacy"]');
    const footerTermsLink = page.locator('footer a[href="/terms"]');

    await expect(footerPrivacyLink).toBeVisible();
    await expect(footerTermsLink).toBeVisible();

    await footerPrivacyLink.click();
    await expect(page).toHaveURL(/\/privacy\/?$/);
    await expect(page.getByTestId('privacy-policy-page')).toBeVisible();

    // Navigate to Terms from Privacy footer
    await page.locator('footer a[href="/terms"]').click();
    await expect(page).toHaveURL(/\/terms\/?$/);
    await expect(page.getByTestId('terms-of-service-page')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Direct access to /privacy renders full OAuth verification policy without login and fits mobile & desktop viewports', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/privacy', { waitUntil: 'domcontentloaded' });

    const article = page.getByTestId('privacy-policy-page');
    await expect(article).toBeVisible();
    await expect(article.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();

    const text = await article.innerText();
    expect(text).toContain('Occupational Health');
    expect(text).toContain('YouTube');
    expect(text).toContain('Facebook');
    expect(text).toContain('TikTok');
    expect(text).toContain('Google API Services User Data Policy');
    expect(text).toContain('erasafe6@gmail.com');

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(desktopOverflow).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(article).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(false);

    expect(errors).toEqual([]);
  });

  test('Direct access to /terms renders Terms of Service without login and fits mobile & desktop viewports', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/terms', { waitUntil: 'domcontentloaded' });

    const article = page.getByTestId('terms-of-service-page');
    await expect(article).toBeVisible();
    await expect(article.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeVisible();

    const text = await article.innerText();
    expect(text).toContain('Safe Era');
    expect(text).toContain('YouTube');
    expect(text).toContain('Facebook');
    expect(text).toContain('TikTok');
    expect(text).toContain('erasafe6@gmail.com');

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(desktopOverflow).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(article).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
