import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const PODCAST_STORE_FILE = path.resolve(process.cwd(), 'data/content/podcast_episodes.json');
const CACHE_FILE = path.resolve(process.cwd(), 'data/content/content_cache.json');
const LOGS_FILE = path.resolve(process.cwd(), 'data/content/publisher_logs.json');

test.describe('Phase 8.7A — Podcast Hub & RSS Distribution System', () => {
  let podcastBackup: string | null = null;
  let cacheBackup: string | null = null;
  let logsBackup: string | null = null;

  test.beforeAll(() => {
    if (fs.existsSync(PODCAST_STORE_FILE)) {
      podcastBackup = fs.readFileSync(PODCAST_STORE_FILE, 'utf8');
    }
    if (fs.existsSync(CACHE_FILE)) {
      cacheBackup = fs.readFileSync(CACHE_FILE, 'utf8');
    }
    if (fs.existsSync(LOGS_FILE)) {
      logsBackup = fs.readFileSync(LOGS_FILE, 'utf8');
    }
  });

  test.afterAll(() => {
    if (podcastBackup !== null) {
      fs.writeFileSync(PODCAST_STORE_FILE, podcastBackup, 'utf8');
    }
    if (cacheBackup !== null) {
      fs.writeFileSync(CACHE_FILE, cacheBackup, 'utf8');
    }
    if (logsBackup !== null) {
      fs.writeFileSync(LOGS_FILE, logsBackup, 'utf8');
    }
  });

  test('Master RSS Feed (/podcast/rss.xml) serves valid Podcast 2.0 & iTunes XML compatible with major directories', async ({
    request,
  }) => {
    const res = await request.get('/podcast/rss.xml');
    expect(res.status()).toBe(200);
    const contentType = res.headers()['content-type'] || '';
    expect(contentType).toContain('application/rss+xml');

    const xml = await res.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"');
    expect(xml).toContain('xmlns:podcast="https://podcastindex.org/namespace/1.0"');
    expect(xml).toContain('xmlns:atom="http://www.w3.org/2005/Atom"');
    expect(xml).toContain('<itunes:image');
    expect(xml).toContain('<enclosure url=');
    expect(xml).toContain('<podcast:transcript');
    expect(xml).toContain('safeera-podcast-fp-why-safety-complete');
  });

  test('Public Podcast Hub (/podcast) loads show hero, RSS directories, KPIs, and episode filtering', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/podcast');

    await expect(page.getByTestId('podcast-hub-hero')).toBeVisible();
    await expect(page.getByTestId('master-rss-link')).toBeVisible();
    await expect(page.locator('body')).toContainText(/Spotify/i);
    await expect(page.locator('body')).toContainText(/Apple Podcasts/i);
    await expect(page.locator('body')).toContainText(/Amazon Music/i);
    await expect(page.locator('body')).toContainText(/YouTube Podcasts/i);
    await expect(page.locator('body')).toContainText(/Podcast Index/i);

    await expect(page.getByTestId('podcast-hub-kpis')).toBeVisible();
    const initialCount = await page.getByTestId('podcast-episode-card').count();
    expect(initialCount).toBeGreaterThanOrEqual(7);

    // Filter by series tab
    await page.getByRole('button', { name: /Career Gateway/i }).click();
    const filteredCount = await page.getByTestId('podcast-episode-card').count();
    expect(filteredCount).toBeGreaterThanOrEqual(1);
    expect(filteredCount).toBeLessThan(initialCount);

    // Reset filter and test search
    await page.getByRole('button', { name: /All Episodes/i }).click();
    await page.getByLabel('Search podcast episodes').fill('ISO');
    const searchedCount = await page.getByTestId('podcast-episode-card').count();
    expect(searchedCount).toBeGreaterThanOrEqual(1);
  });

  test('Episode Page (/podcast/fp-why-safety-complete) displays summary, transcript, courses, stickers, interactive quiz & distribution outputs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/podcast/fp-why-safety-complete');

    await expect(page.getByTestId('podcast-episode-detail')).toBeVisible();
    await expect(page.getByTestId('podcast-transcript-section')).toBeVisible();
    await expect(page.getByTestId('podcast-related-ecosystem')).toBeVisible();
    await expect(page.getByTestId('podcast-related-ecosystem')).toContainText(/Related Safe Era Courses/i);
    await expect(page.getByTestId('podcast-related-ecosystem')).toContainText(/Related Helmet Safety Stickers/i);

    // Interactive quiz check
    const quiz = page.getByTestId('podcast-related-quiz');
    await expect(quiz).toBeVisible();
    await quiz.locator('button').first().click();
    await expect(quiz).toContainText(/إجابة صحيحة|توضيح/i);

    // Distribution outputs tabs
    const dist = page.getByTestId('podcast-distribution-outputs');
    await expect(dist).toBeVisible();
    await dist.getByRole('button', { name: 'Telegram Post' }).click();
    await expect(dist).toContainText(/Safe Era/i);
    await dist.getByRole('button', { name: 'YouTube Description' }).click();
    await expect(dist).toContainText(/Subscribe via Master RSS Feed/i);
    await dist.getByRole('button', { name: 'RSS Entry XML' }).click();
    await expect(dist).toContainText(/<item>/i);
  });

  test('Admin Podcast Studio (/admin/podcast) creates episode and auto-generates Episode Page, RSS Entry, Article Summary, Facebook Teaser, Telegram & YouTube Copy', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/podcast');

    await expect(page.getByTestId('admin-podcast-kpis')).toBeVisible();
    await expect(page.getByTestId('admin-podcast-create-form')).toBeVisible();

    // Verify Voice Source selector & Owner ElevenLabs toggle
    const voiceSelector = page.getByTestId('podcast-voice-source-selector');
    await expect(voiceSelector).toBeVisible();
    await expect(page.getByTestId('voice-source-option-elevenlabs')).toContainText('My Cloned Voice (ElevenLabs)');
    await expect(page.getByTestId('voice-source-option-gemini')).toContainText(
      'Studio Human AI Voice (Free Gemini Audio)',
    );
    await page.getByTestId('voice-source-option-elevenlabs').click();
    await page.getByTestId('voice-source-option-gemini').click();

    await page.getByTestId('podcast-studio-elevenlabs-toggle').click();
    await expect(page.getByTestId('podcast-studio-elevenlabs-drawer')).toBeVisible();
    await page.getByTestId('podcast-studio-elevenlabs-toggle').click();

    await page.locator('#ep-title-input').fill('سلامة السقالات والعمل على المرتفعات');
    await page.locator('#ep-en-title-input').fill('Scaffolding Inspection & Fall Arrest Controls');
    await page.locator('#ep-summary-input').fill(
      'Practical briefing covering scaffold tagging, guardrail height verification, and personal fall arrest anchor inspections.',
    );
    await page.locator('#ep-transcript-input').fill(
      'Welcome to Safe Era Podcast. Before ascending any scaffold, competent persons must inspect base plates, bracing, mid-rails, and toe boards under OSHA 1926 Subpart L.',
    );

    const createPromise = page.waitForResponse(
      (r) => r.url().includes('/api/podcasts/episodes') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /Create Episode & Auto-Generate Distribution Pack/i }).click();
    const createRes = await createPromise;
    expect(createRes.status()).toBe(200);
    const createdJson = (await createRes.json()) as { episode: { episodeId: string } };
    const newEpisodeId = createdJson.episode.episodeId;

    const inspector = page.getByTestId('admin-podcast-distribution-inspector');
    await expect(inspector).toContainText(newEpisodeId);
    await expect(page.getByTestId('podcast-audio-studio-bar')).toBeVisible();
    await expect(page.getByTestId('generate-episode-audio-btn')).toBeVisible();
    await expect(page.getByTestId('download-episode-mp3-btn')).toBeVisible();
    await expect(page.getByTestId('inspector-rss-sync-link')).toBeVisible();
    await expect(page.getByTestId('publish-episode-youtube-btn')).toBeVisible();

    // Sync episode to YouTube Podcasts + RSS
    const ytPromise = page.waitForResponse(
      (r) => r.url().includes(`/api/podcasts/episodes/${newEpisodeId}/publish-youtube`) && r.request().method() === 'POST',
    );
    await page.getByTestId('publish-episode-youtube-btn').click();
    const ytRes = await ytPromise;
    expect(ytRes.status()).toBe(200);

    await expect(inspector).toContainText(/1\. Article Summary/i);
    await expect(inspector).toContainText(/2\. Facebook Teaser/i);
    await expect(inspector).toContainText(/3\. Telegram Post/i);
    await expect(inspector).toContainText(/4\. YouTube Description/i);
    await expect(inspector).toContainText(/5\. RSS 2\.0 Feed Entry XML/i);

    // Verify new episode immediately appears inside /podcast/rss.xml
    const rssRes = await request.get('/podcast/rss.xml');
    expect(rssRes.status()).toBe(200);
    const rssXml = await rssRes.text();
    expect(rssXml).toContain(newEpisodeId);

    // Verify dedicated Episode Page loads cleanly
    await page.goto(`/podcast/${newEpisodeId}`);
    await expect(page.getByTestId('podcast-episode-detail')).toContainText(
      /Scaffolding Inspection & Fall Arrest Controls/i,
    );
  });

  test('Mobile viewports (390x844) render /podcast, /podcast/ep-free-01, and /admin/podcast without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ['/podcast', '/podcast/fp-why-safety-complete', '/admin/podcast']) {
      await page.goto(route);
      await page.waitForLoadState('domcontentloaded');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Horizontal overflow on mobile for ${route}`).toBe(false);
    }
  });
});
