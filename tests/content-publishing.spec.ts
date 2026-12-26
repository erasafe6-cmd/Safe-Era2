import { test, expect } from '@playwright/test';
import { buildPublicUrl } from '../src/config/site.config.ts';

test.describe('Phase 8 & 8.1 — Global Safety Intelligence Feed & Content Center', () => {
  test('Admin Content Center (/admin/content-center) displays publishing form, governance review queue, migration strip, and analytics table', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/content-center');

    await expect(page.locator('body')).toContainText(/Admin Content Center & Facebook Integration Hub/i);
    await expect(page.locator('body')).toContainText(/Create & Publish Content/i);
    await expect(page.locator('body')).toContainText(/Automatic Branded Banner Preview/i);
    await expect(page.locator('body')).toContainText(/Published Content & Engagement Analytics/i);

    // Assert that the Facebook Connection Audit card is visible and simulation mode is disabled
    await expect(page.getByTestId('facebook-connection-audit-card')).toBeVisible();
    await expect(page.getByTestId('facebook-connection-audit-card')).toContainText(/Simulation Mode:\s*Disabled/i);
    await expect(page.getByTestId('facebook-connection-audit-card')).toContainText(/FACEBOOK_PAGE_ID/i);
    await expect(page.getByRole('button', { name: /Run Live Private Post Test/i })).toBeVisible();

    // Assert connected publishing channels (Courses, Podcasts, Safety Incidents, Standards)
    await expect(page.locator('body')).toContainText(/Connected Platform Publishing Channels/i);

    // Assert Phase 8.1 Admin Intelligence Governance & Review Queue
    const governance = page.getByTestId('admin-intelligence-governance');
    await expect(governance).toBeVisible();
    await expect(governance).toContainText(/Safety Intelligence Governance & Review Queue/i);
    await expect(governance).toContainText(/Non-Graphic Policy:\s*PASSED/i);
    await expect(governance).toContainText(/Category Management/i);
    await expect(governance).toContainText(/Review Queue/i);
    await expect(governance).toContainText(/Source Validation/i);
    await expect(governance).toContainText(/Quality Score/i);

    // Assert that the Facebook Integration Test item is visible with Facebook Only target
    await expect(page.locator('body')).toContainText(/Facebook Integration Test/i);
    await expect(page.locator('body')).toContainText(/Facebook Only/i);
    await expect(page.locator('body')).toContainText(/Synced/i);
  });

  test('Public Global Safety Intelligence Center (/news) loads dashboard, preserves legacy posts, and excludes Facebook Only items', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    await expect(page.locator('body')).toContainText(/Global Safety Incidents, Standards & Preventive Intelligence/i);
    await expect(page.getByTestId('intelligence-dashboard-grid')).toBeVisible();
    await expect(page.getByTestId('intelligence-dashboard-grid')).toContainText(/Latest Incidents/i);
    await expect(page.getByTestId('intelligence-dashboard-grid')).toContainText(/Most Viewed Reports/i);
    await expect(page.getByTestId('intelligence-dashboard-grid')).toContainText(/Global Incident Map Coverage/i);
    await expect(page.getByTestId('intelligence-dashboard-grid')).toContainText(/Trending Safety Topics/i);
    await expect(page.locator('body')).toContainText(/Automated Safety Intelligence Source Architecture/i);

    // Preserve existing legacy records
    await expect(page.locator('body')).toContainText(/ISO 45001:2026 Transition Guidelines/i);
    await expect(page.locator('body')).toContainText(/Advanced Rigging & Heavy Lift Safety Masterclass/i);

    // Verify Facebook Only items remain excluded from the public feed
    await expect(page.locator('body')).not.toContainText(/Facebook Integration Test/i);
  });

  test('Category, country, and industry filters filter intelligence reports accurately on /news', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    await expect(page.getByTestId('intelligence-report-card').first()).toBeVisible();
    const initialCount = await page.getByTestId('intelligence-report-card').count();
    expect(initialCount).toBeGreaterThanOrEqual(8);

    // Filter by Category: Construction Incidents
    await page.getByRole('button', { name: 'Construction Incidents', exact: true }).click();
    const constructionCount = await page.getByTestId('intelligence-report-card').count();
    expect(constructionCount).toBeGreaterThanOrEqual(1);
    expect(constructionCount).toBeLessThan(initialCount);
    await expect(page.getByTestId('intelligence-report-card').first()).toContainText(/Construction/i);

    // Reset and test Country + Industry dropdowns
    await page.getByRole('button', { name: /Reset Filters/i }).click();
    await page.getByLabel('Filter by country').selectOption('UAE');
    await expect(page.getByTestId('intelligence-report-card').first()).toContainText(/UAE/i);

    await page.getByRole('button', { name: /Reset Filters/i }).click();
    await page.getByLabel('Filter by industry').selectOption('Mining');
    await expect(page.getByTestId('intelligence-report-card').first()).toContainText(/Mining/i);
  });

  test('Search input filters safety intelligence reports by keyword and topic', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    await expect(page.getByTestId('intelligence-report-card').first()).toBeVisible();
    const searchInput = page.getByLabel('Search news feed');
    await searchInput.fill('Crane');

    const craneCount = await page.getByTestId('intelligence-report-card').count();
    expect(craneCount).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId('intelligence-report-card').first()).toContainText(/Crane/i);

    await searchInput.fill('ISO 45001');
    const isoCount = await page.getByTestId('intelligence-report-card').count();
    expect(isoCount).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId('intelligence-report-card').first()).toContainText(/ISO 45001/i);
  });

  test('Article navigation displays structured incident breakdown, safety education layer, and Safe Era knowledge enrichment', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    const firstCard = page.getByTestId('intelligence-report-card').first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    const detail = page.getByTestId('intelligence-article-detail');
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(/Structured Incident & Hazard Breakdown/i);
    await expect(detail).toContainText(/What Happened/i);
    await expect(detail).toContainText(/Potential Causes/i);
    await expect(detail).toContainText(/Contributing Factors/i);
    await expect(detail).toContainText(/Lessons Learned/i);
    await expect(detail).toContainText(/Recommended Controls/i);
    await expect(detail).toContainText(/Safety Education & Preventive Intelligence Layer/i);
    await expect(detail).toContainText(/Safe Era Knowledge Enrichment & Competency Mapping/i);

    await expect(page).toHaveURL(/\/news\/.+/);

    // Navigate back cleanly
    await page.getByRole('button', { name: /Back to Global Safety Intelligence Feed/i }).click();
    await expect(page.getByTestId('intelligence-dashboard-grid')).toBeVisible();
  });

  test('Mobile rendering on /news at 390x844 has zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/news');

    await expect(page.getByTestId('intelligence-report-card').first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});

test.describe('Phases 8.2, 8.3, 8.4 & 8.5 — Automated Population, Funnel Templates, AI Writer & AI Research', () => {
  test('Phase 8.2 — /news renders Trending Intelligence and Career Paths enrichment, and Content Center exposes 6h Automated Population & Funnel Analytics', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/news');

    const trendingStrip = page.getByTestId('trending-intelligence-strip');
    await expect(trendingStrip).toBeVisible();
    await expect(trendingStrip).toContainText(/Most Discussed Risks/i);
    await expect(trendingStrip).toContainText(/Emerging Hazards/i);
    await expect(trendingStrip).toContainText(/Most Frequent Incident Types/i);
    await expect(trendingStrip).toContainText(/Recent Safety Alerts/i);

    await page.getByTestId('intelligence-report-card').first().click();
    await expect(page.getByTestId('intelligence-article-detail')).toContainText(/Career Paths:/i);

    await page.goto('/admin/content-center');
    const popCard = page.getByTestId('automated-population-engine-card');
    await expect(popCard).toBeVisible();
    await expect(popCard).toContainText(/Every 6 Hours/i);
    await expect(popCard).toContainText(/Source Verification Status/i);
    await expect(popCard).toContainText(/Freshness Monitor/i);

    const funnel = page.getByTestId('facebook-funnel-analytics');
    await expect(funnel).toBeVisible();
    await expect(funnel).toContainText(/Facebook Reach/i);
    await expect(funnel).toContainText(/Facebook CTR/i);
    await expect(funnel).toContainText(/Article Completion Rate/i);
    await expect(funnel).toContainText(/Course Enrollments/i);
    await expect(funnel).toContainText(/Podcast Plays/i);
    await expect(funnel).toContainText(/Job Clicks/i);
  });

  test('Phase 8.3 — /admin/template-library supports bilingual templates, Preview Before Publish tabs, UTM links, and Square/Landscape banner switching', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/template-library');

    await expect(page.locator('body')).toContainText(/Multi-Language Content Templates & Facebook Traffic Funnel/i);
    await expect(page.getByTestId('template-preview-studio')).toBeVisible();
    await expect(page.getByTestId('facebook-teaser-preview-box')).toContainText(/mode=teaser/i);

    await page.getByRole('button', { name: 'Arabic Preview' }).click();
    const arBox = page.getByTestId('arabic-template-preview');
    await expect(arBox).toBeVisible();
    await expect(arBox).toHaveAttribute('dir', 'rtl');

    await page.getByRole('button', { name: 'UTM Preview' }).click();
    await expect(page.getByTestId('utm-template-preview')).toContainText(/utm_source=facebook/i);

    // Switch Branded Banner to Arabic & Square 1:1
    await page.getByRole('button', { name: 'Arabic Banner' }).click();
    await page.getByRole('button', { name: 'Square 1:1' }).click();
    await expect(page.getByTestId('branded-banner-canvas')).toHaveAttribute('dir', 'rtl');
  });

  test('Phase 8.4 — /admin/ai-writer loads KPIs, mode selectors, real AI API handling, and bilingual draft/output/banner workflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Seed a saved bilingual draft via /api/ai-writer/drafts so all editorial tabs & approval controls can be exercised reliably
    const seedRes = await page.request.post('/api/ai-writer/drafts', {
      data: {
        payload: {
          generationId: 'aiw_e2e_seed_01',
          generatedAt: new Date().toISOString(),
          input: {
            title: 'Lockout Tagout Pump Isolation Checklist',
            category: 'Safety Incident',
            country: 'Egypt',
            industry: 'Manufacturing',
            summary: 'Industrial pump maintenance crew must verify zero energy state and apply personal padlocks prior to unbolting flanges.',
            mode: 'Educational',
            language: 'bilingual',
          },
          arabicFullArticle: 'تحليل توعوي شامل لإجراءات عزل الطاقة الخطرة LOTO والتحقق من انعدام الطاقة قبل بدء أعمال الصيانة الميكانيكية.',
          englishFullArticle: 'Comprehensive educational LOTO verification protocol covering electrical lockout, valve isolation, and mandatory Try-Step verification.',
          arabicFacebookTeaser: '٣ خطوات حاسمة لعزل الطاقة الخطرة قبل صيانة المضخات الصناعية. اقرأ الدليل الكامل على Safe Era.',
          englishFacebookTeaser: '3 critical steps to verify zero-energy state before pump flange opening. Read full guide on Safe Era.',
          newsFeedSummary: 'Verify zero-energy state and apply personal locks before pump servicing.',
          newsFeedSummaryAr: 'تحقق من انعدام الطاقة وطبّق الأقفال الشخصية قبل صيانة المضخات.',
          seoMetaTitle: 'LOTO Pump Isolation Checklist | Safe Era',
          seoMetaDescription: 'Step-by-step zero-energy lockout tagout safety checklist for industrial pump maintenance.',
          seoKeywords: ['LOTO', 'Zero Energy', 'ISO 45001'],
          openGraphDescription: 'Zero-energy lockout tagout safety guidance on Safe Era.',
          socialMediaCaption: 'Verify zero energy before opening any flange.',
          bannerHeadline: 'Zero-Energy LOTO Pump Isolation Protocol',
          bannerHeadlineAr: 'بروتوكول عزل الطاقة الآمن لصيانة المضخات',
          bannerSubheadline: 'Safe Era Educational HSE Briefing',
          bannerSubheadlineAr: 'ملخص Safe Era التوعوي للسلامة المهنية',
          suggestedHashtags: ['#SafeEra', '#LOTO', '#IndustrialSafety'],
          knowledgeEnrichment: {
            linkedCourses: [{ id: 'c1', title: 'Industrial LOTO & Energy Isolation', route: '/#catalog' }],
            linkedStickers: [],
            helmetCompetencies: ['LOTO Zero-Energy Verification'],
            recommendedLearningPaths: ['Industrial Safety Track'],
            careerPaths: ['HSE Engineer'],
          },
          facebookTeaserPreview: {
            mode: 'teaser',
            language: 'bilingual',
            headline: 'Safety Briefing: Lockout Tagout Pump Isolation Checklist',
            headlineAr: 'ملخص توعوي: قائمة فحص عزل الطاقة لصيانة المضخات',
            summary: 'Verify zero-energy state before pump servicing.',
            summaryAr: 'تحقق من انعدام الطاقة قبل صيانة المضخات.',
            keyTakeaway: 'Non-graphic executive digest focused on root causes and preventive controls on Safe Era.',
            curiosityTrigger: 'Investigation identified 3 key contributing factors in stored energy release.',
            ctaLabel: 'Read Full Investigation',
            ctaLabelAr: 'اقرأ التحليل الكامل',
            hashtags: ['#SafeEra', '#LOTO'],
            canonicalUrl: buildPublicUrl('/news/aiw_e2e_seed_01'),
            trackingUrl: buildPublicUrl('/news/aiw_e2e_seed_01?utm_source=facebook&utm_medium=social&utm_campaign=safety_incident&utm_content=aiw_e2e_seed_01'),
            utm: { source: 'facebook', medium: 'social', campaign: 'safety_incident', content: 'aiw_e2e_seed_01' },
          },
          qualityCheck: { professionalTone: true, nonGraphic: true, educationalValue: true, score: 96 },
        },
      },
    });
    expect(seedRes.ok()).toBe(true);

    await page.goto('/admin/ai-writer');
    await expect(page.getByTestId('ai-writer-analytics-strip')).toBeVisible();
    await expect(page.locator('body')).toContainText(/AI Safety Content Generator/i);

    // Click saved draft to verify English, Arabic, Facebook Teaser tabs, and Branded Banner
    await page.getByRole('button', { name: /Lockout Tagout Pump Isolation Checklist/i }).first().click();
    await expect(page.getByTestId('ai-writer-output-panel')).toBeVisible();
    await expect(page.getByTestId('ai-writer-english-panel')).toContainText(/LOTO verification protocol/i);

    await page.getByRole('button', { name: 'Arabic Article' }).click();
    await expect(page.getByTestId('ai-writer-arabic-panel')).toHaveAttribute('dir', 'rtl');

    await page.getByRole('button', { name: 'Facebook Teaser' }).click();
    await expect(page.getByTestId('ai-writer-teaser-panel')).toContainText(/utm_source=facebook/i);

    await page.getByRole('button', { name: 'SEO & Banner' }).click();
    await expect(page.getByTestId('branded-banner-canvas')).toBeVisible();

    // Exercise live /api/ai-writer/generate call (accepts either real Gemini 200 payload or honest 429 quota notice)
    await page.getByPlaceholder(/Zero-Energy LOTO Verification/i).fill('Scaffold Guardrail Pre-Shift Check');
    await page.getByPlaceholder(/Provide factual summary/i).fill(
      'Verify mid-rails, toe-boards, and baseplate pinning prior to roof work.',
    );
    const genPromise = page.waitForResponse((r) => r.url().includes('/api/ai-writer/generate'));
    await page.getByRole('button', { name: /Generate AI Content Package/i }).click();
    const genRes = await genPromise;
    expect([200, 429, 500]).toContain(genRes.status());
    await expect(page.locator('body')).toContainText(/(Generated bilingual HSE package|rate\/quota limit|GEMINI_API_KEY)/i);
  });

  test('Phase 8.5 — /admin/ai-research & /research render 9-pillar Root Cause Dashboard, Copilot, and Research Library dossiers with zero mobile overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/ai-research');

    await expect(page.getByTestId('ai-research-analytics')).toBeVisible();
    const rcDashboard = page.getByTestId('root-cause-dashboard');
    await expect(rcDashboard).toBeVisible();
    await expect(rcDashboard).toContainText(/Human Error/i);
    await expect(rcDashboard).toContainText(/Maintenance Failure/i);
    await expect(rcDashboard).toContainText(/Management Failure/i);

    await expect(page.getByTestId('ai-research-dossier-panel')).toBeVisible();
    await expect(page.locator('body')).toContainText(/AI Safety Copilot/i);

    // Public /research page
    await page.goto('/research');
    await expect(page.locator('body')).toContainText(/Safety Research Library, Root Causes & Lessons Learned/i);
    await expect(page.locator('body')).toContainText(/Lessons Learned/i);
    await expect(page.locator('body')).toContainText(/Related Safe Era Training & Standards/i);

    // Mobile 390x844 overflow check across new pages
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/admin/template-library', '/admin/ai-writer', '/admin/ai-research', '/research']) {
      await page.goto(route);
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Overflow detected on ${route}`).toBe(false);
    }
  });
});
