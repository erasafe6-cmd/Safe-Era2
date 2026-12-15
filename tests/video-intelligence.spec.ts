import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const VIDEO_LIBRARY_FILE = path.resolve(process.cwd(), 'data/content/video_library.json');
const VIDEO_CERTS_FILE = path.resolve(process.cwd(), 'data/content/video_certificates.json');
const PODCAST_STORE_FILE = path.resolve(process.cwd(), 'data/content/podcast_episodes.json');
const CACHE_FILE = path.resolve(process.cwd(), 'data/content/content_cache.json');

test.describe('Phase 8.8 — Video Intelligence & Multi-Channel Publishing System', () => {
  let videoBackup: string | null = null;
  let certsBackup: string | null = null;
  let podcastBackup: string | null = null;
  let cacheBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(VIDEO_LIBRARY_FILE)) {
      videoBackup = fs.readFileSync(VIDEO_LIBRARY_FILE, 'utf8');
    }
    if (fs.existsSync(VIDEO_CERTS_FILE)) {
      certsBackup = fs.readFileSync(VIDEO_CERTS_FILE, 'utf8');
    }
    if (fs.existsSync(PODCAST_STORE_FILE)) {
      podcastBackup = fs.readFileSync(PODCAST_STORE_FILE, 'utf8');
    }
    if (fs.existsSync(CACHE_FILE)) {
      cacheBackup = fs.readFileSync(CACHE_FILE, 'utf8');
    }
  });

  test.afterAll(() => {
    if (videoBackup !== null) {
      fs.writeFileSync(VIDEO_LIBRARY_FILE, videoBackup, 'utf8');
    } else if (fs.existsSync(VIDEO_LIBRARY_FILE)) {
      fs.unlinkSync(VIDEO_LIBRARY_FILE);
    }
    if (certsBackup !== null) {
      fs.writeFileSync(VIDEO_CERTS_FILE, certsBackup, 'utf8');
    } else if (fs.existsSync(VIDEO_CERTS_FILE)) {
      fs.unlinkSync(VIDEO_CERTS_FILE);
    }
    if (podcastBackup !== null) {
      fs.writeFileSync(PODCAST_STORE_FILE, podcastBackup, 'utf8');
    }
    if (cacheBackup !== null) {
      fs.writeFileSync(CACHE_FILE, cacheBackup, 'utf8');
    }
  });

  test('Public Video Center (/video-center) renders KPIs, Multi-Channel Traffic Funnel, and filters', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/video-center');

    await expect(page.getByTestId('video-center-hero')).toBeVisible();
    await expect(page.getByTestId('video-center-kpis')).toBeVisible();

    const funnel = page.getByTestId('video-traffic-funnel');
    await expect(funnel).toBeVisible();
    await expect(funnel).toContainText(/YouTube → Safe Era/i);
    await expect(funnel).toContainText(/Spotify → Safe Era/i);
    await expect(funnel).toContainText(/Facebook → Safe Era/i);
    await expect(funnel).toContainText(/Telegram → Safe Era/i);

    const cards = page.getByTestId('video-asset-card');
    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThanOrEqual(3);

    // Search filter
    await page.getByLabel('Search training videos').fill('LOTO');
    const searchedCount = await cards.count();
    expect(searchedCount).toBe(1);
    await expect(cards.first()).toContainText(/Zero-Energy Verification/i);
  });

  test('Video Player Page (/video/vid-heights-01?utm_source=youtube) streams HTML5 video, links podcast/courses/stickers/helmet competencies, and issues Quiz Certificate', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/video/vid-heights-01?utm_source=youtube');

    await expect(page.getByTestId('video-player-detail')).toBeVisible();
    await expect(page.getByTestId('html5-video-player')).toBeVisible();

    const outputs = page.getByTestId('video-ecosystem-outputs');
    await expect(outputs).toBeVisible();
    await expect(outputs).toContainText(/Key Takeaways/i);
    await expect(outputs).toContainText(/Learning Objectives/i);

    // Switch multi-channel tabs
    await outputs.getByRole('button', { name: 'Generated Article' }).click();
    await expect(outputs).toContainText(/Field Briefing & Preventive Controls/i);

    await outputs.getByRole('button', { name: 'Facebook Teaser' }).click();
    await expect(outputs).toContainText(/Watch Video & Take Quiz on Safe Era/i);

    await outputs.getByRole('button', { name: 'Telegram Post' }).click();
    await expect(outputs).toContainText(/Safe Era/i);

    await outputs.getByRole('button', { name: 'YouTube Metadata' }).click();
    await expect(outputs).toContainText(/utm_source=youtube/i);

    // Sidebar Ecosystem Links
    const ecosystem = page.getByTestId('video-related-ecosystem');
    await expect(ecosystem).toContainText(/WAH-VID-01/i);

    // Complete Video Quiz & Receive Completion Badge + Certificate
    await page.locator('#video-learner-name').fill('Eng. Ahmed Mansour');
    const quizSection = page.getByTestId('video-learning-quiz');
    const questionCards = quizSection.locator('div.rounded-xl.bg-\\[\\#0B1120\\]');
    const qCount = await questionCards.count();
    expect(qCount).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < qCount; i++) {
      await questionCards.nth(i).locator('button').first().click();
    }

    const quizResPromise = page.waitForResponse(
      (r) => r.url().includes('/api/videos/vid-heights-01/quiz') && r.request().method() === 'POST',
    );
    await quizSection.getByRole('button', { name: /Submit Video Quiz & Claim Certificate/i }).click();
    const quizRes = await quizResPromise;
    expect(quizRes.status()).toBe(200);

    const certCard = page.getByTestId('video-certificate-card');
    await expect(certCard).toBeVisible();
    await expect(certCard).toContainText(/Eng\. Ahmed Mansour/i);
    await expect(certCard).toContainText(/SE-VID-VID-HEIGHTS-01/i);
    await expect(certCard).toContainText(/WAH-VID-01/i);
  });

  test('Admin Video Studio (/admin/video-studio) processes uploaded video into 10-stage pipeline, auto-creates Podcast Episode + RSS Entry, and marks YouTube Published', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/video-studio');

    await expect(page.getByTestId('admin-video-kpis')).toBeVisible();
    await expect(page.getByTestId('admin-video-upload-form')).toBeVisible();

    await page.locator('#video-title-input').fill('تدريب دخول الأماكن المغلقة وقياس الغازات');
    await page.locator('#video-en-title-input').fill('Confined Space Atmospheric Testing & Standby Rescue');
    await page.locator('#video-summary-input').fill(
      'Engineering controls for multi-gas atmospheric monitoring, ventilation, and retrieval tripod setup prior to confined space entry.',
    );
    await page.locator('#video-transcript-input').fill(
      'Before entering any confined space, test oxygen levels between 19.5 and 23.5 percent, check LEL flammable vapors, verify hydrogen sulfide and carbon monoxide limits, and position a trained standby attendant with continuous retrieval communications.',
    );

    const uploadPromise = page.waitForResponse(
      (r) => r.url().includes('/api/videos/upload') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /Upload Video & Run 10-Stage Ecosystem Pipeline/i }).click();
    const uploadRes = await uploadPromise;
    expect(uploadRes.status()).toBe(200);
    const uploadedJson = (await uploadRes.json()) as {
      video: { videoId: string; podcastIntegration: { episodeId: string } };
    };
    const newVideoId = uploadedJson.video.videoId;
    const linkedEpisodeId = uploadedJson.video.podcastIntegration.episodeId;

    const inspector = page.getByTestId('video-pipeline-inspector');
    await expect(inspector).toContainText(newVideoId);
    await expect(inspector).toContainText(/1\. Upload Video/i);
    await expect(inspector).toContainText(/4\. Extract Audio/i);
    await expect(inspector).toContainText(/5\. Create Podcast Episode/i);
    await expect(inspector).toContainText(/10\. Publish To YouTube/i);

    // Publish to YouTube status action
    const ytPromise = page.waitForResponse(
      (r) =>
        r.url().includes(`/api/videos/${newVideoId}/youtube-publish`) &&
        r.request().method() === 'POST',
    );
    await inspector.getByRole('button', { name: /Publish To YouTube/i }).click();
    const ytRes = await ytPromise;
    expect(ytRes.status()).toBe(200);
    await expect(inspector).toContainText(/YouTube Published/i);

    // Verify linked podcast episode appears in /podcast/rss.xml
    const rssRes = await request.get('/podcast/rss.xml');
    expect(rssRes.status()).toBe(200);
    const rssXml = await rssRes.text();
    expect(rssXml).toContain(linkedEpisodeId);

    // Verify dedicated Video Player route renders cleanly
    await page.goto(`/video/${newVideoId}`);
    await expect(page.getByTestId('video-player-detail')).toContainText(
      /Confined Space Atmospheric Testing & Standby Rescue/i,
    );
  });

  test('Mobile viewports (390x844) render /video-center, /video/vid-heights-01, and /admin/video-studio without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ['/video-center', '/video/vid-heights-01', '/admin/video-studio']) {
      await page.goto(route);
      await page.waitForLoadState('domcontentloaded');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Horizontal overflow on mobile for ${route}`).toBe(false);
    }
  });
});
