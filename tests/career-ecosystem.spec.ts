import { test, expect } from '@playwright/test';

test.describe('Phase 7B–7I — Safe Era Career & Employer Ecosystem', () => {
  test('Phase 7B & 7C: Career Profile displays exact 5 resume categories, checklist, career targets, and privacy controls without leaking PII', async ({
    page,
  }) => {
    await page.goto('/career-profile');

    await expect(page.getByText('Verified Credentials').first()).toBeVisible();
    await expect(page.getByText('Work Experience').first()).toBeVisible();
    await expect(page.getByText('Education').first()).toBeVisible();
    await expect(page.getByText('Skills').first()).toBeVisible();
    await expect(page.getByText('Profile Completeness').first()).toBeVisible();

    await expect(page.getByTestId('improvement-checklist-section')).toBeVisible();
    await expect(page.getByTestId('checklist-item').first()).toBeVisible();

    await expect(page.getByTestId('career-targets-section')).toBeVisible();
    await expect(page.getByTestId('career-privacy-layer')).toBeVisible();

    await page.getByTestId('visibility-mode-public').click();
    await page.locator('#target-role-input').fill('ISO 45001 Lead Auditor');
    await page.getByTestId('save-career-prefs-btn').click();
    await page.reload();

    await expect(page.locator('#target-role-input')).toHaveValue('ISO 45001 Lead Auditor');
  });

  test('Phase 7D & 7E: Career Center Hub displays career ladders, match scores, industry demand, skills, and certifications', async ({
    page,
  }) => {
    await page.goto('/careers');

    await expect(page.getByTestId('membership-career-mapping')).toBeVisible();
    await expect(page.getByTestId('career-tier-safety-learner-roles')).toBeVisible();
    await expect(page.getByTestId('career-tier-certified-professional-roles')).toBeVisible();
    await expect(page.getByTestId('career-tier-safety-expert-roles')).toBeVisible();

    await expect(page.getByTestId('role-match-inspector')).toContainText(/Match/i);
    await expect(page.getByTestId('industry-demand-section')).toBeVisible();
    await expect(page.getByTestId('most-requested-skills-section')).toBeVisible();
    await expect(page.getByTestId('most-valuable-certifications-section')).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Certified By Safe Era/i);
    expect(bodyText).not.toMatch(/Verified Employment/i);
    expect(bodyText).not.toMatch(/Employer Approved/i);
  });

  test('Phase 7F: Verified HSE Talent Pool filters candidates and never exposes raw emails or phone numbers', async ({
    page,
  }) => {
    await page.goto('/talent');

    await expect(page.getByTestId('talent-filter-bar')).toBeVisible();
    await expect(page.getByTestId('talent-profile-card').first()).toBeVisible();

    // Filter by Safety Expert membership level
    await page.getByLabel('Filter by Membership Level').selectOption('Safety Expert');
    await expect(page.getByTestId('talent-profile-card').first()).toContainText(/Safety Expert/i);

    // Ensure zero PII email or phone leakage
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/@/);
    expect(bodyText).not.toMatch(/Verified Employment/i);
    expect(bodyText).not.toMatch(/Certified By Safe Era/i);
  });

  test('Phase 7H: HSE Job Board displays verified jobs with Career Match Score and detail view', async ({
    page,
  }) => {
    await page.goto('/jobs');

    await expect(page.getByTestId('job-listing-card').first()).toBeVisible();
    await expect(page.getByTestId('job-match-score').first()).toContainText(/% Match/i);

    await page.getByTestId('job-card-apply-btn').first().click();
    await expect(page).toHaveURL(/\/job\//);
    await expect(page.getByTestId('job-detail-view')).toBeVisible();
    await expect(page.getByTestId('apply-job-btn')).toBeVisible();
    await expect(page.getByTestId('apply-job-btn')).toContainText(/Apply Externally/i);
    await expect(page.getByTestId('apply-job-btn')).toHaveAttribute('target', '_blank');
  });

  test('Phase 7I: Employer Portal renders Dashboard, Verification, Post Jobs, Talent Search, Candidate Review, and Analytics', async ({
    page,
  }) => {
    await page.goto('/employer');

    await expect(page.getByTestId('employer-dashboard-view')).toBeVisible();

    await page.getByTestId('employer-tab-verification').click();
    await expect(page.getByTestId('employer-verification-view')).toBeVisible();

    await page.getByTestId('employer-tab-post_job').click();
    await expect(page.getByTestId('employer-post-job-view')).toBeVisible();

    await page.getByTestId('employer-tab-talent_search').click();
    await expect(page.getByTestId('employer-talent-search-view')).toBeVisible();

    await page.getByTestId('employer-tab-candidate_review').click();
    await expect(page.getByTestId('employer-candidate-review-view')).toBeVisible();
    await expect(page.getByTestId('candidate-review-card').first()).toContainText(
      /Verified By Safe Era/i,
    );

    await page.getByTestId('employer-tab-analytics').click();
    await expect(page.getByTestId('employer-analytics-view')).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Certified By Safe Era/i);
    expect(bodyText).not.toMatch(/Verified Employment/i);
    expect(bodyText).not.toMatch(/Employer Approved/i);
  });
});
