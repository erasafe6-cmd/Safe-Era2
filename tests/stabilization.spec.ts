import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'stabilization');
const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
];

const CORE_ROUTES = [
  '/',
  '/courses',
  '/insights',
  '/standards',
  '/ai-hub',
  '/verify',
  '/privacy',
  '/terms',
  '/podcast',
  '/video-center',
];

const HEADER_ROUTES = ['/', '/courses', '/insights', '/standards', '/ai-hub'];

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('Stabilization 1.0 — Mobile Responsiveness', () => {
  for (const vp of VIEWPORTS) {
    test(`Zero horizontal overflow across routes at ${vp.width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await page.setViewportSize(vp);

      for (const route of CORE_ROUTES) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(350);

        const metrics = await page.evaluate(() => ({
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          dir: document.documentElement.dir,
        }));

        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.width}px: scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth}`,
        ).toBeLessThanOrEqual(metrics.clientWidth);

        if (HEADER_ROUTES.includes(route)) {
          const menuBtn = page.getByTestId('mobile-menu-toggle');
          await expect(menuBtn, `Menu button missing on ${route} at ${vp.width}px`).toBeVisible();
          const box = await menuBtn.boundingBox();
          expect(box, `Menu button box missing on ${route} at ${vp.width}px`).not.toBeNull();
          expect(box!.x, `Menu button clipped left on ${route} at ${vp.width}px`).toBeGreaterThanOrEqual(0);
          expect(
            box!.x + box!.width,
            `Menu button clipped right on ${route} at ${vp.width}px`,
          ).toBeLessThanOrEqual(vp.width + 1);
          expect(box!.width, `Menu button width < 44 on ${route}`).toBeGreaterThanOrEqual(44);
          expect(box!.height, `Menu button height < 44 on ${route}`).toBeGreaterThanOrEqual(44);
        }

        if (route === '/') {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `home-${vp.width}.png`),
            fullPage: false,
          });
        }
        if (route === '/courses' && (vp.width === 360 || vp.width === 768)) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `courses-${vp.width}.png`),
            fullPage: false,
          });
        }
        if (route === '/privacy' && vp.width === 360) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `privacy-${vp.width}.png`),
            fullPage: false,
          });
        }
      }

      expect(errors).toEqual([]);
    });
  }

  test('Mobile menu opens, stays inside viewport, closes via click and Escape in RTL', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(300);

    const menuToggle = page.getByTestId('mobile-menu-toggle');
    await expect(menuToggle).toBeVisible();
    await menuToggle.click();

    const drawer = page.locator('#mobile-nav-drawer');
    await expect(drawer).toBeVisible();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');

    const overflowWhenOpen = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflowWhenOpen).toBe(false);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'mobile-menu-open-360.png'),
      fullPage: false,
    });

    // Escape closes menu
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');

    // Re-open and navigate to /courses
    await menuToggle.click();
    await expect(drawer).toBeVisible();
    await drawer.locator('a[href="/courses"]').click();
    await expect(page).toHaveURL(/\/courses\/?$/);
    await expect(drawer).toBeHidden();
  });

  test('Desktop layout at 1440px renders cleanly without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'home-desktop-1440.png'),
      fullPage: false,
    });
  });
});

test.describe('Stabilization 1.0 — Deep-Link Routing & Guards', () => {
  test('Direct URL loads, refresh preserves route, Back/Forward works, invalid route shows 404', async ({ page, context }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Direct load /courses + reload
    await page.goto('/courses', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/courses\/?$/);
    await expect(page).toHaveTitle(/البودكاست والكورسات|Courses/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/courses\/?$/);

    // 2. Navigate via header link to /insights then /verify
    await page.locator('header nav a[href="/insights"]').click();
    await expect(page).toHaveURL(/\/insights\/?$/);
    await page.locator('header nav a[href="/verify"]').click();
    await expect(page).toHaveURL(/\/verify\/?$/);

    // 3. Browser Back & Forward
    await page.goBack();
    await expect(page).toHaveURL(/\/insights\/?$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/courses\/?$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/insights\/?$/);

    // 4. Open /privacy and /terms in new tab directly
    const tab = await context.newPage();
    await tab.goto('/privacy', { waitUntil: 'domcontentloaded' });
    await expect(tab.getByTestId('privacy-policy-page')).toBeVisible();
    await tab.goto('/terms', { waitUntil: 'domcontentloaded' });
    await expect(tab.getByTestId('terms-of-service-page')).toBeVisible();
    await tab.close();

    // 5. Invalid route displays 404 page instead of Home
    await page.goto('/nonexistent-route-404', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('not-found-page')).toBeVisible();
    await expect(page.getByTestId('not-found-page')).toContainText('404');

    // 6. Protected admin route remains guarded for unauthenticated visitor
    await page.goto('/admin/publisher-settings', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const adminBodyText = await page.locator('body').innerText();
    expect(adminBodyText).not.toContain('TIKTOK_CLIENT_SECRET');
    expect(adminBodyText).toMatch(/Access Restricted|Owner|Sign In|تسجيل الدخول|غير مصرح|مقيد/i);

    expect(errors).toEqual([]);
  });
});
