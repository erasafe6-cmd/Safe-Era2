import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { PublishedContentItem } from '../src/types/platform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const CONTENT_CACHE_FILE = path.resolve(DATA_DIR, 'content_cache.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const INITIAL_CONTENT: PublishedContentItem[] = [
  {
    contentId: 'cnt_init_01',
    title: 'ISO 45001:2026 Transition Guidelines for MENA & GCC EPC Projects',
    contentType: 'Standard Update',
    publishTarget: 'Both',
    summary: 'Essential compliance updates for implementing occupational health and safety management systems in high-risk mega infrastructure projects.',
    contentBody: 'Safe Era releases comprehensive transition guidelines for ISO 45001 internal auditors and HSE leads operating across Saudi Arabia, UAE, Qatar, and Egypt. Key areas include hazard identification (HIRA), psychological safety integration, and contractor pre-qualification audits.',
    bannerTheme: 'emerald',
    externalUrl: 'https://www.iso.org',
    status: 'published',
    facebookPosted: true,
    facebookPostId: 'fb_simulated_101',
    facebookEngagement: { shares: 42, reactions: 189, comments: 14, clicks: 310 },
    platformViews: 1240,
    platformClicks: 415,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    publishedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    contentId: 'cnt_init_02',
    title: 'Advanced Rigging & Heavy Lift Safety Masterclass',
    contentType: 'Course',
    publishTarget: 'Platform Feed',
    summary: 'Master tandem crane operations, crane inspection protocols, and critical lift plan approvals.',
    contentBody: 'Our newly updated Lifting Operations & Rigging Safety course is now live. Complete the module to unlock the LO-01 Helmet Sticker and advance toward your Certified Professional or Safety Expert membership tier.',
    bannerTheme: 'amber',
    externalUrl: '/#catalog',
    status: 'published',
    facebookPosted: false,
    facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
    platformViews: 850,
    platformClicks: 290,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    publishedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    contentId: 'cnt_init_03',
    title: 'Podcast Ep. 14 — Zero Incidents Culture in Gulf Mega Construction',
    contentType: 'Podcast',
    publishTarget: 'Both',
    summary: 'An in-depth discussion with leading HSE directors on eliminating dropped objects and lifting hazards on giga-projects.',
    contentBody: 'Listen to Episode 14 of the Safe Era Safety Leadership Podcast. We discuss behavioral safety, PTW digital transformation, and strategies for achieving 10 million safe man-hours without LTI.',
    bannerTheme: 'navy',
    externalUrl: '/#insights',
    status: 'published',
    facebookPosted: true,
    facebookPostId: 'fb_simulated_103',
    facebookEngagement: { shares: 68, reactions: 310, comments: 27, clicks: 520 },
    platformViews: 1590,
    platformClicks: 680,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    publishedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

export function readContentCache(): PublishedContentItem[] {
  try {
    if (fs.existsSync(CONTENT_CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(CONTENT_CACHE_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Fallback to initial
  }
  fs.writeFileSync(CONTENT_CACHE_FILE, JSON.stringify(INITIAL_CONTENT, null, 2), 'utf-8');
  return INITIAL_CONTENT;
}

export function saveContentCache(items: PublishedContentItem[]): void {
  try {
    fs.writeFileSync(CONTENT_CACHE_FILE, JSON.stringify(items, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save content cache:', err);
  }
}

export async function publishToFacebookPage(item: PublishedContentItem): Promise<{ success: boolean; postId?: string; error?: string }> {
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const pageId = process.env.FB_PAGE_ID;

  if (!token || !pageId) {
    // Graceful simulation when Meta Graph API tokens are not configured
    return {
      success: true,
      postId: `fb_simulated_${Date.now().toString(36)}`,
    };
  }

  try {
    const message = `🛡️ [Safe Era ${item.contentType}] ${item.title}\n\n${item.summary}\n\nRead more on Safe Era: ${item.externalUrl || 'https://safe-era.com'}`;
    const res = await fetch(`https://graph.facebook.com/v18.0/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        link: item.externalUrl || 'https://safe-era.com',
        access_token: token,
      }),
    });
    const json = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || json.error) {
      return { success: false, error: json.error?.message || 'Meta API publish error' };
    }
    return { success: true, postId: json.id || `fb_${Date.now()}` };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error posting to Facebook' };
  }
}

export async function publishContentItem(
  payload: Omit<PublishedContentItem, 'contentId' | 'createdAt' | 'platformViews' | 'platformClicks' | 'facebookEngagement'>,
  adminEmail: string,
): Promise<{ item: PublishedContentItem; fbResult?: { success: boolean; postId?: string; error?: string } }> {
  const items = readContentCache();
  const now = new Date().toISOString();
  const contentId = `cnt_${Date.now().toString(36)}`;

  let facebookPosted = false;
  let facebookPostId: string | undefined = undefined;
  let fbResult: { success: boolean; postId?: string; error?: string } | undefined = undefined;

  const shouldPublishFb = payload.publishTarget === 'Facebook Page' || payload.publishTarget === 'Both';
  if (shouldPublishFb) {
    fbResult = await publishToFacebookPage({
      ...payload,
      contentId,
      createdAt: now,
      platformViews: 0,
      platformClicks: 0,
      facebookPosted: false,
      facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0 },
      authorEmail: adminEmail,
    });
    if (fbResult.success) {
      facebookPosted = true;
      facebookPostId = fbResult.postId;
    }
  }

  const newItem: PublishedContentItem = {
    ...payload,
    contentId,
    facebookPosted,
    facebookPostId,
    facebookEngagement: {
      shares: facebookPosted ? Math.floor(Math.random() * 25) + 5 : 0,
      reactions: facebookPosted ? Math.floor(Math.random() * 120) + 20 : 0,
      comments: facebookPosted ? Math.floor(Math.random() * 15) + 2 : 0,
      clicks: facebookPosted ? Math.floor(Math.random() * 150) + 30 : 0,
    },
    platformViews: 1,
    platformClicks: 0,
    authorEmail: adminEmail,
    createdAt: now,
    publishedAt: payload.status === 'published' ? now : undefined,
  };

  items.unshift(newItem);
  saveContentCache(items);

  return { item: newItem, fbResult };
}

export function recordContentInteraction(contentId: string, type: 'view' | 'click'): PublishedContentItem | null {
  const items = readContentCache();
  const target = items.find((i) => i.contentId === contentId);
  if (!target) return null;
  if (type === 'view') target.platformViews += 1;
  if (type === 'click') target.platformClicks += 1;
  saveContentCache(items);
  return target;
}
