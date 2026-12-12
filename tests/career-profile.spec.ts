import { test, expect } from '@playwright/test';

test.describe('Phase 7A — Career Profile & Resume Score', () => {
  test('navigates from dashboard to Career Profile', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('link', { name: /career profile/i }).click();

    await expect(page).toHaveURL(/\/career-profile/);
    await expect(page.getByText(/Career Profile & Resume Score/i)).toBeVisible();
  });

  test('displays Resume Score, Career Readiness Score, Levels, Verified Credentials, Helmet Progress, Recommendations, Courses, Countries, and Open To Work toggle', async ({
    page,
  }) => {
    await page.goto('/career-profile');

    await expect(page.getByTestId('kpi-resume-score')).toBeVisible();
    await expect(page.getByTestId('kpi-membership-level')).toContainText(/Safety Expert/i);
    await expect(page.getByTestId('kpi-recognition-level')).toContainText(/7\/9 Stickers/i);
    await expect(page.getByTestId('kpi-career-readiness')).toContainText(/Career Readiness Score/i);
    await expect(page.getByTestId('kpi-career-readiness')).toContainText(/\/ 100/);
    await expect(page.getByTestId('kpi-career-readiness')).toContainText(/Deployment Ready|Market Ready/i);

    await expect(page.getByText(/Resume Score Breakdown/i)).toBeVisible();
    await expect(page.getByTestId('personalized-recommendations-section')).toContainText(
      /Personalized Career Improvement Recommendations/i,
    );
    await expect(page.getByTestId('recommendation-item').first()).toBeVisible();

    await expect(page.getByTestId('verified-certificates-section')).toContainText(/Verified Certificates/i);
    await expect(page.getByTestId('verified-certificate-card').first()).toContainText('TEST-CERT-001');

    await expect(page.getByTestId('helmet-progress-section')).toContainText(/Helmet Progress/i);
    await expect(page.getByTestId('helmet-progress-section')).toContainText(/7 \/ 9/);

    await expect(page.getByTestId('verified-stickers-section')).toContainText(/Verified Stickers/i);
    await expect(page.getByTestId('verified-sticker-card').first()).toBeVisible();

    await expect(page.getByTestId('missing-competencies-section')).toBeVisible();
    await expect(page.getByTestId('missing-competency-item').first()).toBeVisible();

    await expect(page.getByTestId('recommended-courses-section')).toContainText(
      /Recommended Safe Era Courses/i,
    );
    await expect(page.getByTestId('recommended-course-card').first()).toBeVisible();

    // Compliance & scope checks
    await expect(page.getByText('Verified By Safe Era', { exact: true }).first()).toBeVisible();
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Certified By Safe Era/i);
    expect(bodyText).not.toMatch(/Verified Employment/i);
    expect(bodyText).not.toMatch(/Employer Approved/i);

    // Preferred Countries update
    await page.locator('#preferred-country-input').fill('Qatar');
    await page.getByTestId('add-country-btn').click();
    await expect(page.getByTestId('selected-preferred-countries')).toContainText('Qatar');

    // Open To Work toggle
    const toggle = page.getByTestId('open-to-work-toggle');
    await expect(toggle).toContainText(/Open To Work: ON/i);
    await toggle.click();
    await expect(toggle).toContainText(/Open To Work: OFF/i);
    await expect(page.getByTestId('open-to-work-badge')).toContainText(/Open to Work: Off/i);

    // Save preferences and verify local persistence across reload
    await page.getByTestId('save-career-prefs-btn').click();
    await page.reload();
    await expect(page.getByTestId('selected-preferred-countries')).toContainText('Qatar');
    await expect(page.getByTestId('open-to-work-toggle')).toContainText(/Open To Work: OFF/i);
  });
});
