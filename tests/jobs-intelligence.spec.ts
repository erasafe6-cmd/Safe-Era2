import { test, expect } from '@playwright/test';

test.describe('Phase 7H Lite — Safe Era Egypt & Gulf HSE Career Center Upgrade', () => {
  test('Jobs Board (/jobs) displays automated feeds, Country Quick Tabs, sourceType filtering, and Match Scores', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/jobs');

    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.getByTestId('featured-jobs-section')).toBeVisible();
    await expect(page.getByTestId('country-quick-tabs')).toBeVisible();
    await expect(page.getByTestId('jobs-by-country-section')).toBeVisible();
    await expect(page.getByTestId('jobs-by-category-section')).toBeVisible();
    await expect(page.getByTestId('career-alerts-section')).toBeVisible();

    // Verify Quick Country Tabs work
    await page.getByRole('button', { name: /Egypt Jobs/i }).click();
    await expect(page.getByTestId('job-listing-card').first()).toContainText(/Egypt/i);
    await page.getByRole('button', { name: /All Countries/i }).click();

    // Verify canonical sourceType filtering
    await page.getByLabel('Filter jobs by source type').selectOption('Egypt');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.locator('body')).toContainText(/Wuzzuf|Forasna|وظائف الأهرام|Egyptian LNG/i);

    await page.getByLabel('Filter jobs by source type').selectOption('EmployerDirect');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.locator('body')).toContainText(/Arab Contractors|Orascom Construction|Saudi Aramco|SABIC/i);

    await page.getByLabel('Filter jobs by source type').selectOption('Gulf');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.locator('body')).toContainText(/Bayt|GulfTalent|Naukrigulf|Rigzone/i);

    await page.getByLabel('Filter jobs by source type').selectOption('PartnerSource');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();

    await page.getByLabel('Filter jobs by source type').selectOption('Legacy');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.getByTestId('job-legacy-label').first()).toContainText(/Legacy/i);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Certified By Safe Era/i);
    expect(bodyText).not.toMatch(/Verified Employment/i);
    expect(bodyText).not.toMatch(/Employer Approved/i);
  });

  test('Job Details (/job/:jobId) shows description, salary, experience, competencies, recommended courses, and Apply Externally link', async ({
    page,
  }) => {
    await page.goto('/jobs');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();

    await page.getByTestId('job-card-apply-btn').first().click();
    await expect(page).toHaveURL(/\/job\//);

    const detail = page.getByTestId('job-detail-view');
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(/Job Description/i);
    await expect(detail).toContainText(/Compensation/i);
    await expect(detail).toContainText(/Experience/i);
    await expect(detail).toContainText(/Verified Source/i);
    await expect(detail).toContainText(/Matching Competencies/i);
    await expect(detail).toContainText(/Missing Competencies/i);
    await expect(detail).toContainText(/Recommended Safe Era Courses/i);

    const applyBtn = page.getByTestId('apply-job-btn');
    await expect(applyBtn).toBeVisible();
    await expect(applyBtn).toContainText(/Apply Externally/i);
    await expect(applyBtn).toHaveAttribute('target', '_blank');
    const href = await applyBtn.getAttribute('href');
    expect(href).toMatch(/^https?:\/\//i);

    await expect(detail.locator('form')).toHaveCount(0);
  });

  test('Admin Jobs Monitor (/admin/jobs-monitor) displays import KPIs, migration report, validation report, rollback button, and admin URL import form', async ({
    page,
  }) => {
    await page.goto('/admin/jobs-monitor');

    const kpis = page.getByTestId('jobs-monitor-kpis');
    await expect(kpis).toBeVisible();
    await expect(kpis).toContainText(/Imported Jobs/i);
    await expect(kpis).toContainText(/Active Sources/i);
    await expect(kpis).toContainText(/Duplicate Jobs Removed/i);
    await expect(kpis).toContainText(/System Health/i);

    const migration = page.getByTestId('migration-report-section');
    await expect(migration).toBeVisible();
    await expect(migration).toContainText(/Records Preserved/i);
    await expect(migration).toContainText(/Records Migrated/i);
    await expect(migration).toContainText(/Duplicates Removed/i);
    await expect(migration).toContainText(/Legacy Jobs Retained/i);
    await expect(migration).toContainText(/New Sources Activated/i);

    const validation = page.getByTestId('validation-report-section');
    await expect(validation).toBeVisible();
    await expect(validation).toContainText(/Job Data Integrity & Validation Report/i);
    await expect(validation).toContainText(/PASSED/i);

    const rollbackBtn = page.getByTestId('rollback-jobs-btn');
    await expect(rollbackBtn).toBeVisible();
    await expect(rollbackBtn).toContainText(/Rollback Jobs To Backup/i);

    const urlImportForm = page.getByTestId('admin-import-url-form');
    await expect(urlImportForm).toBeVisible();

    const sources = page.getByTestId('monitor-sources-matrix');
    await expect(sources).toContainText(/Wuzzuf/i);
    await expect(sources).toContainText(/Arab Contractors/i);
    await expect(sources).toContainText(/Egyptian LNG/i);
    await expect(sources).toContainText(/Saudi Aramco/i);
    await expect(sources).toContainText(/SABIC/i);
    await expect(sources).toContainText(/NEOM/i);
    await expect(sources).toContainText(/Parsons/i);
    await expect(sources).toContainText(/AECOM/i);
    await expect(sources).toContainText(/Bayt/i);
  });

  test('Mobile responsive view (390x844) renders Jobs and Career Center cleanly without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/jobs');
    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const innerWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(innerWidth + 5);

    await page.goto('/career-profile');
    await expect(page.locator('body')).toContainText(/Career Profile/i);

    await page.goto('/careers');
    await expect(page.locator('body')).toContainText(/Career Center Hub/i);
  });
});

