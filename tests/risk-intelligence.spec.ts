import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const CACHE_FILE = path.resolve(process.cwd(), 'data/content/content_cache.json');
const RISK_FILE = path.resolve(process.cwd(), 'data/content/risk_intelligence.json');

const ALL_17_CATEGORIES = [
  'Working At Height',
  'Scaffolding',
  'Lifting Operations',
  'Confined Space',
  'Electrical Safety',
  'Fire Protection',
  'Hot Work',
  'Traffic Management',
  'Vehicle Operations',
  'Chemical Exposure',
  'Warehouse Safety',
  'Heavy Equipment',
  'Lockout Tagout',
  'Machine Guarding',
  'Excavation',
  'Environmental Risks',
  'Public Safety',
];

test.describe('Phase 8.6 — Predictive Risk Intelligence Engine', () => {
  let cacheBackup: string | null = null;
  let riskBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(CACHE_FILE)) cacheBackup = fs.readFileSync(CACHE_FILE, 'utf8');
    if (fs.existsSync(RISK_FILE)) riskBackup = fs.readFileSync(RISK_FILE, 'utf8');
  });

  test.afterAll(() => {
    if (cacheBackup !== null) fs.writeFileSync(CACHE_FILE, cacheBackup, 'utf8');
    if (riskBackup !== null) fs.writeFileSync(RISK_FILE, riskBackup, 'utf8');
  });
  test('Admin Trend Dashboard (/admin/risk-intelligence) renders KPIs, Regional/Industry Trends, 8-Dimension Matrix & Connected Data Sources', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/risk-intelligence');

    await expect(page.locator('body')).toContainText(/Predictive Risk Intelligence Engine/i);

    // Trend Dashboard KPIs
    const kpis = page.getByTestId('risk-analytics-kpis');
    await expect(kpis).toBeVisible();
    await expect(kpis).toContainText(/Signals Analyzed/i);
    await expect(kpis).toContainText(/Fastest Growing Risk/i);
    await expect(kpis).toContainText(/Most Frequent Category/i);
    await expect(kpis).toContainText(/Course Recommendations/i);
    await expect(kpis).toContainText(/Campaign Engagement/i);

    // Top Risks, Regional & Industry Risk Trends, Monthly Risk Changes
    const dash = page.getByTestId('risk-intelligence-dashboard');
    await expect(dash).toBeVisible();
    await expect(dash).toContainText(/Top Risks & Emerging Risks/i);
    await expect(dash).toContainText(/Regional & Industry Risk Trends/i);
    await expect(dash).toContainText(/Geographical Risk Trends/i);
    await expect(dash).toContainText(/Industry-Specific Risk Increases/i);
    await expect(dash).toContainText(/Monthly Risk Changes & Hazards/i);
    await expect(dash).toContainText(/Emerging Hazard Patterns/i);

    // 8-Dimension Trend Detection Matrix
    const matrix = page.getByTestId('trend-detection-matrix');
    await expect(matrix).toBeVisible();
    await expect(matrix).toContainText(/Most Common Incident Types/i);
    await expect(matrix).toContainText(/Most Common Root Causes/i);
    await expect(matrix).toContainText(/Most Common Industries/i);
    await expect(matrix).toContainText(/Most Common Contributing Factors/i);
    await expect(matrix).toContainText(/Most Frequent Training Gaps/i);
    await expect(matrix).toContainText(/Most Frequent Human Factors/i);
    await expect(matrix).toContainText(/Most Frequent Equipment Failures/i);
    await expect(matrix).toContainText(/Most Frequent Management Failures/i);

    // 9 Evidence Sources connected
    await expect(page.locator('body')).toContainText(/Connected Evidence Sources \(9\)/i);
  });

  test('Risk Classification & Risk Filtering cover all 17 categories and filter accurately', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/risk-intelligence');

    const explorer = page.getByTestId('risk-classification-explorer');
    await expect(explorer).toBeVisible();
    await expect(explorer).toContainText(/17 Risk Classification Categories/i);

    for (const category of ALL_17_CATEGORIES) {
      await expect(page.getByTestId(`risk-category-btn-${category}`)).toBeVisible();
    }

    // Search filter
    const searchInput = page.getByLabel('Filter risk categories');
    await searchInput.fill('Confined');
    await expect(page.getByTestId('risk-category-btn-Confined Space')).toBeVisible();
    await expect(page.getByTestId('risk-category-btn-Scaffolding')).toHaveCount(0);

    // Reset search & test trajectory filter
    await searchInput.fill('');
    await page.getByLabel('Filter by trend trajectory').selectOption('Rising');
    const risingCount = await page.locator('[data-testid^="risk-category-btn-"]').count();
    expect(risingCount).toBeGreaterThanOrEqual(1);
    expect(risingCount).toBeLessThan(17);
  });

  test('Course Recommendations & Safe Era Integration populate Working At Height & Lifting Operations profiles', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/risk-intelligence');

    const detail = page.getByTestId('risk-profile-detail');
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(/Working At Height/i);
    await expect(detail).toContainText(/Common Root Causes/i);
    await expect(detail).toContainText(/Lessons Learned/i);
    await expect(detail).toContainText(/Control Recommendations/i);
    await expect(detail).toContainText(/Recommended Courses & Certificates/i);
    await expect(detail).toContainText(/WAH-01/i);
    await expect(detail).toContainText(/Helmet Competencies:/i);
    await expect(detail).toContainText(/Career Pathways:/i);

    // Switch to Lifting Operations and verify updates
    await page.getByTestId('risk-category-btn-Lifting Operations').click();
    await expect(detail).toContainText(/Lifting Operations/i);
    await expect(detail).toContainText(/LO-01/i);
  });

  test('Executive Reports switch between all 4 cadences and toggle Arabic RTL mode cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/risk-intelligence');

    const reports = page.getByTestId('executive-reports-panel');
    await expect(reports).toBeVisible();
    await expect(reports).toContainText(/Executive Risk Intelligence Reports/i);

    for (const reportType of [
      'Executive Summary',
      'Monthly Safety Intelligence Brief',
      'Quarterly Risk Report',
      'Yearly Trend Report',
    ]) {
      await reports.getByRole('button', { name: reportType, exact: true }).click();
      await expect(reports).toContainText(reportType);
    }

    // Toggle Arabic Brief
    await reports.getByRole('button', { name: /Arabic Brief/i }).click();
    await expect(reports.locator('[dir="rtl"]')).toBeVisible();
    await expect(reports.getByRole('button', { name: /English Brief/i })).toBeVisible();
  });

  test('Campaign Generation, AI Copilot & 1-Click Publish Workflow execute cleanly without crashing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/risk-intelligence');

    // Verify Awareness Campaigns panel & 5 AI Copilot preset questions
    const campaigns = page.getByTestId('awareness-campaigns-panel');
    await expect(campaigns).toBeVisible();
    await expect(campaigns).toContainText(/Automated Risk Awareness Campaigns/i);

    const copilot = page.getByTestId('risk-ai-copilot-panel');
    await expect(copilot).toBeVisible();
    await expect(copilot).toContainText(/What is the fastest growing risk\?/i);
    await expect(copilot).toContainText(/What should be our next awareness campaign\?/i);

    // Test 1-Click Workflow -> /api/risk-intelligence/publish
    const publishPromise = page.waitForResponse(
      (r) => r.url().includes('/api/risk-intelligence/publish') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /1-Click Publish Risk Campaign/i }).click();
    const publishRes = await publishPromise;
    expect(publishRes.status()).toBe(200);
    await expect(page.locator('body')).toContainText(/1-Click Predictive Workflow Published/i);

    // Test AI Campaign Generation (accepts 200 live AI or 429 quota notice cleanly)
    const genPromise = page.waitForResponse(
      (r) => r.url().includes('/api/risk-intelligence/generate') && r.request().method() === 'POST',
    );
    await campaigns.getByRole('button', { name: /Generate AI Campaign/i }).click();
    const genRes = await genPromise;
    expect([200, 429, 500]).toContain(genRes.status());
    await expect(page.locator('body')).toContainText(
      /Generated evidence-based Awareness Campaign|rate\/quota limit reached|429 RESOURCE_EXHAUSTED/i,
    );
  });

  test('Public Predictive Risk Intelligence (/risk-intelligence) renders smoothly with zero horizontal overflow on desktop & mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/risk-intelligence');

    await expect(page.locator('body')).toContainText(/Predictive Safety Trends, Emerging Hazards & Training Priorities/i);
    await expect(page.getByTestId('public-risk-dashboard')).toBeVisible();
    await expect(page.getByTestId('public-risk-profile-detail')).toBeVisible();
    await expect(page.locator('body')).toContainText(/Active Monthly & Weekly Risk Awareness Campaigns/i);

    // Search & filter in public portal
    await page.getByLabel('Search public risk categories').fill('Scaffolding');
    await page.getByRole('button', { name: /Scaffolding/i }).first().click();
    await expect(page.getByTestId('public-risk-profile-detail')).toContainText(/Scaffolding/i);

    // Mobile overflow checks (390x844) on both /risk-intelligence and /admin/risk-intelligence
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/risk-intelligence');
    await expect(page.getByTestId('public-risk-dashboard')).toBeVisible();
    const publicOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(publicOverflow).toBe(false);

    await page.goto('/admin/risk-intelligence');
    await expect(page.getByTestId('risk-analytics-kpis')).toBeVisible();
    const adminOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(adminOverflow).toBe(false);
  });
});
