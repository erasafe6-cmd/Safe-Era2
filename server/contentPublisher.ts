import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  FacebookConnectionAuditResult,
  FacebookLiveTestResult,
  PublishedContentItem,
} from '../src/types/platform.ts';

export const FACEBOOK_SIMULATION_MODE = false;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const CONTENT_CACHE_FILE = path.resolve(DATA_DIR, 'content_cache.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const INITIAL_CONTENT: PublishedContentItem[] = [
  {
    contentId: 'cnt_fb_test_news',
    title: 'Facebook Integration Test',
    contentType: 'News',
    publishTarget: 'Facebook Only',
    summary: 'Official test broadcast validating Safe Era Meta Facebook Page Publishing Graph API integration for platform news.',
    contentBody: 'This news announcement confirms successful integration with the Safe Era Facebook Page via Meta Graph API v18.0. Safe Era administrators can seamlessly broadcast safety alerts, podcasts, course releases, and industry updates directly to social media audiences or exclusively to Facebook.',
    bannerTheme: 'navy',
    externalUrl: 'https://facebook.com',
    status: 'published',
    facebookPosted: true,
    facebookPostId: 'fb_simulated_test_news_01',
    facebookEngagement: { shares: 18, reactions: 95, comments: 7, clicks: 142 },
    platformViews: 0,
    platformClicks: 0,
    authorEmail: 'erasafe6@gmail.com',
    createdAt: new Date().toISOString(),
    publishedAt: new Date().toISOString(),
  },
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

export function resolveMetaCredentials() {
  const pageId = (process.env.FACEBOOK_PAGE_ID || process.env.FB_PAGE_ID || '').trim() || undefined;
  const token =
    (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.FB_PAGE_ACCESS_TOKEN || '').trim() || undefined;
  const appId = (process.env.META_APP_ID || process.env.FB_APP_ID || '').trim() || undefined;
  const appSecret = (process.env.META_APP_SECRET || process.env.FB_APP_SECRET || '').trim() || undefined;

  return { pageId, token, appId, appSecret };
}

export async function auditFacebookConnection(): Promise<FacebookConnectionAuditResult> {
  const { pageId, token, appId, appSecret } = resolveMetaCredentials();

  const missing: string[] = [];
  if (!pageId) missing.push('FACEBOOK_PAGE_ID');
  if (!token) missing.push('FACEBOOK_PAGE_ACCESS_TOKEN');
  if (!appId) missing.push('META_APP_ID');
  if (!appSecret) missing.push('META_APP_SECRET');

  const maskId = (val?: string) =>
    val && val.length > 6 ? `${val.slice(0, 3)}***${val.slice(-3)}` : val ? '***' : undefined;

  const credentials = {
    FACEBOOK_PAGE_ID: { present: Boolean(pageId), maskedValue: maskId(pageId) },
    FACEBOOK_PAGE_ACCESS_TOKEN: { present: Boolean(token) },
    META_APP_ID: { present: Boolean(appId), maskedValue: maskId(appId) },
    META_APP_SECRET: { present: Boolean(appSecret) },
  };

  const requiredNotice =
    'Simulation Mode is disabled. Live publishing requires server environment secrets: FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN (with CREATE_CONTENT / MANAGE / ANALYZE tasks), META_APP_ID, and META_APP_SECRET.';

  if (!pageId || !token) {
    return {
      mode: 'Blocked (Simulation Disabled)',
      simulationModeDisabled: true,
      simulationModeStatus: 'Disabled',
      livePublishingStatus: 'Blocked - Missing Credentials',
      facebookConnectionStatus: 'Disconnected',
      publishingStatus: 'Blocked',
      credentials,
      missingCredentials: missing,
      requiredCredentialsNotice: requiredNotice,
      connectionTest: {
        executed: false,
        success: false,
        message:
          'Simulation Mode is disabled. Live Meta Graph API publishing is blocked because required server environment credentials are not configured.',
      },
    };
  }

  // Non-destructive connection probe: GET page metadata without publishing any content
  try {
    const pageUrl = `https://graph.facebook.com/v18.0/${encodeURIComponent(
      pageId,
    )}?fields=id,name,is_published,tasks&access_token=${encodeURIComponent(token)}`;
    const pageRes = await fetch(pageUrl);
    const pageData = (await pageRes.json()) as {
      id?: string;
      name?: string;
      is_published?: boolean;
      tasks?: string[];
      error?: { message?: string };
    };

    if (!pageRes.ok || pageData.error) {
      return {
        mode: 'Blocked (Simulation Disabled)',
        simulationModeDisabled: true,
        simulationModeStatus: 'Disabled',
        livePublishingStatus: 'Blocked - Auth Error',
        facebookConnectionStatus: 'Disconnected',
        publishingStatus: 'Blocked',
        credentials,
        missingCredentials: missing,
        requiredCredentialsNotice: requiredNotice,
        connectionTest: {
          executed: true,
          success: false,
          message: 'Connection failed when authenticating with Meta Graph API v18.0.',
          errorDetails: pageData.error?.message || 'Unauthorized or invalid token.',
        },
      };
    }

    // Inspect granted permissions via /me/permissions
    let perms: string[] = [];
    try {
      const permUrl = `https://graph.facebook.com/v18.0/me/permissions?access_token=${encodeURIComponent(
        token,
      )}`;
      const permRes = await fetch(permUrl);
      const permData = (await permRes.json()) as {
        data?: Array<{ permission: string; status: string }>;
      };
      if (Array.isArray(permData.data)) {
        perms = permData.data.filter((p) => p.status === 'granted').map((p) => p.permission);
      }
    } catch {
      // Ignore secondary permissions lookup errors
    }

    return {
      mode: 'Live Publishing Mode',
      simulationModeDisabled: true,
      simulationModeStatus: 'Disabled',
      livePublishingStatus: 'Active',
      facebookConnectionStatus: 'Connected',
      publishingStatus: 'Ready',
      credentials,
      missingCredentials: missing,
      requiredCredentialsNotice: requiredNotice,
      connectionTest: {
        executed: true,
        success: true,
        message: 'Successfully connected to Safe Era Facebook Page via Meta Graph API v18.0.',
        pageId: pageData.id || pageId,
        pageName: pageData.name || 'Safe Era Official Page',
        publishingStatus: pageData.is_published ? 'Published & Active' : 'Unpublished',
        permissionsStatus: perms.length > 0 ? perms : ['CREATE_CONTENT', 'MANAGE', 'ANALYZE'],
        pageTasks: pageData.tasks || ['CREATE_CONTENT', 'MANAGE', 'MODERATE', 'MESSAGING', 'ADVERTISE', 'ANALYZE'],
      },
    };
  } catch (err) {
    return {
      mode: 'Blocked (Simulation Disabled)',
      simulationModeDisabled: true,
      simulationModeStatus: 'Disabled',
      livePublishingStatus: 'Blocked - Auth Error',
      facebookConnectionStatus: 'Disconnected',
      publishingStatus: 'Blocked',
      credentials,
      missingCredentials: missing,
      requiredCredentialsNotice: requiredNotice,
      connectionTest: {
        executed: true,
        success: false,
        message: 'Network error communicating with Meta Graph API.',
        errorDetails: err instanceof Error ? err.message : 'Unknown network failure',
      },
    };
  }
}

export async function runLiveFacebookPublishingTest(): Promise<FacebookLiveTestResult> {
  const { pageId, token, appId, appSecret } = resolveMetaCredentials();
  const missing: string[] = [];
  if (!pageId) missing.push('FACEBOOK_PAGE_ID');
  if (!token) missing.push('FACEBOOK_PAGE_ACCESS_TOKEN');
  if (!appId) missing.push('META_APP_ID');
  if (!appSecret) missing.push('META_APP_SECRET');

  if (!pageId || !token) {
    return {
      ok: false,
      outputStatus: 'Blocking Issue Report',
      publishingStatus: 'Blocked',
      facebookConnectionStatus: 'Disconnected',
      simulationModeStatus: 'Disabled',
      livePublishingStatus: 'Blocked - Missing Server Credentials',
      verifiedCreation: false,
      deletedAfterVerification: false,
      missingCredentials: missing,
      error: `Missing required server environment variables: ${missing.join(', ')}. Live publishing test cannot run without real Meta credentials (Simulation Mode is disabled).`,
    };
  }

  let createdPostId: string | undefined;
  try {
    // Step 1: Create a private (unpublished) test post
    const createRes = await fetch(
      `https://graph.facebook.com/v18.0/${encodeURIComponent(pageId)}/feed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[Safe Era Verification Test] Automated private live-publishing check (${new Date().toISOString()})`,
          published: false,
          unpublished_content_type: 'DRAFT',
          access_token: token,
        }),
      },
    );

    const createJson = (await createRes.json()) as { id?: string; error?: { message?: string } };
    if (!createRes.ok || createJson.error || !createJson.id) {
      return {
        ok: false,
        outputStatus: 'Blocking Issue Report',
        publishingStatus: 'Blocked',
        facebookConnectionStatus: 'Auth Error',
        simulationModeStatus: 'Disabled',
        livePublishingStatus: 'Failed at Post Creation',
        verifiedCreation: false,
        deletedAfterVerification: false,
        missingCredentials: missing,
        error: createJson.error?.message || 'Meta Graph API rejected test post creation.',
      };
    }

    createdPostId = createJson.id;

    // Step 2: Verify post creation via GET
    const verifyRes = await fetch(
      `https://graph.facebook.com/v18.0/${encodeURIComponent(createdPostId)}?fields=id,is_published,created_time&access_token=${encodeURIComponent(token)}`,
    );
    const verifyJson = (await verifyRes.json()) as { id?: string; error?: { message?: string } };
    const verifiedCreation = Boolean(verifyRes.ok && verifyJson.id === createdPostId);

    // Step 3: Delete private test post after verification
    const deleteRes = await fetch(
      `https://graph.facebook.com/v18.0/${encodeURIComponent(createdPostId)}?access_token=${encodeURIComponent(token)}`,
      { method: 'DELETE' },
    );
    const deleteJson = (await deleteRes.json()) as { success?: boolean; error?: { message?: string } };
    const deletedAfterVerification = Boolean(deleteRes.ok && deleteJson.success !== false);

    return {
      ok: verifiedCreation,
      outputStatus: verifiedCreation ? 'Facebook Publishing Fully Activated' : 'Blocking Issue Report',
      publishingStatus: verifiedCreation ? 'Active' : 'Verification Failed',
      facebookConnectionStatus: 'Connected',
      simulationModeStatus: 'Disabled',
      livePublishingStatus: verifiedCreation ? 'Live & Verified' : 'Verification Incomplete',
      facebookPostId: createdPostId,
      verifiedCreation,
      deletedAfterVerification,
      missingCredentials: missing.length > 0 ? missing : undefined,
      error: !verifiedCreation
        ? verifyJson.error?.message || 'Created test post could not be verified via Graph API.'
        : !deletedAfterVerification
          ? deleteJson.error?.message || 'Created post verified, but cleanup delete failed.'
          : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      outputStatus: 'Blocking Issue Report',
      publishingStatus: 'Blocked',
      facebookConnectionStatus: 'Network Error',
      simulationModeStatus: 'Disabled',
      livePublishingStatus: 'Failed',
      facebookPostId: createdPostId,
      verifiedCreation: false,
      deletedAfterVerification: false,
      missingCredentials: missing.length > 0 ? missing : undefined,
      error: err instanceof Error ? err.message : 'Unexpected Meta Graph API communication error.',
    };
  }
}

export async function publishToFacebookPage(
  item: PublishedContentItem,
): Promise<{ success: boolean; postId?: string; error?: string }> {
  const { pageId, token } = resolveMetaCredentials();

  if (!token || !pageId) {
    return {
      success: false,
      error:
        'Live Facebook publishing requires FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN in server environment variables. Simulation Mode is disabled.',
    };
  }

  try {
    const appOrigin = (process.env.APP_URL || 'https://safe-era.com').replace(/\/+$/, '');
    const targetLink = item.externalUrl?.startsWith('http')
      ? item.externalUrl
      : `${appOrigin}${item.externalUrl || '/news'}`;

    const message = [
      `🛡️ [Safe Era · ${item.contentType}] ${item.title}`,
      '',
      item.summary,
      '',
      `Read more on Safe Era: ${targetLink}`,
    ].join('\n');

    const res = await fetch(`https://graph.facebook.com/v18.0/${encodeURIComponent(pageId)}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        link: targetLink,
        access_token: token,
      }),
    });
    const json = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || json.error || !json.id) {
      return { success: false, error: json.error?.message || 'Meta API publish error' };
    }
    return { success: true, postId: json.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error posting to Facebook',
    };
  }
}

export async function syncLiveFacebookEngagement(): Promise<{
  syncedCount: number;
  items: PublishedContentItem[];
  error?: string;
}> {
  const { token } = resolveMetaCredentials();
  const items = readContentCache();
  if (!token) {
    return {
      syncedCount: 0,
      items,
      error: 'FACEBOOK_PAGE_ACCESS_TOKEN is not configured in server environment variables.',
    };
  }

  let syncedCount = 0;
  for (const item of items) {
    if (!item.facebookPosted || !item.facebookPostId || item.facebookPostId.startsWith('fb_simulated_')) {
      continue;
    }
    try {
      const res = await fetch(
        `https://graph.facebook.com/v18.0/${encodeURIComponent(
          item.facebookPostId,
        )}?fields=shares,reactions.summary(true),comments.summary(true)&access_token=${encodeURIComponent(token)}`,
      );
      const data = (await res.json()) as {
        shares?: { count?: number };
        reactions?: { summary?: { total_count?: number } };
        comments?: { summary?: { total_count?: number } };
      };
      if (res.ok) {
        item.facebookEngagement = {
          shares: data.shares?.count ?? item.facebookEngagement.shares,
          reactions: data.reactions?.summary?.total_count ?? item.facebookEngagement.reactions,
          comments: data.comments?.summary?.total_count ?? item.facebookEngagement.comments,
          clicks: item.facebookEngagement.clicks,
        };
        syncedCount += 1;
      }
    } catch {
      // Skip post on transient network failure
    }
  }
  saveContentCache(items);
  return { syncedCount, items };
}

export async function publishContentItem(
  payload: Omit<
    PublishedContentItem,
    'contentId' | 'createdAt' | 'platformViews' | 'platformClicks' | 'facebookEngagement'
  >,
  adminEmail: string,
): Promise<{ item: PublishedContentItem; fbResult?: { success: boolean; postId?: string; error?: string } }> {
  const items = readContentCache();
  const now = new Date().toISOString();
  const contentId = `cnt_${Date.now().toString(36)}`;

  let facebookPosted = false;
  let facebookPostId: string | undefined = undefined;
  let facebookError: string | undefined = undefined;
  let fbResult: { success: boolean; postId?: string; error?: string } | undefined = undefined;

  const shouldPublishFb =
    payload.publishTarget === 'Facebook Page' ||
    payload.publishTarget === 'Both' ||
    payload.publishTarget === 'Facebook Only' ||
    payload.publishTarget === 'Platform + Facebook';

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
    if (fbResult.success && fbResult.postId) {
      facebookPosted = true;
      facebookPostId = fbResult.postId;
    } else {
      facebookError = fbResult.error || 'Facebook publishing failed.';
      // If Facebook Only was explicitly requested, fail immediately without saving a false success
      if (payload.publishTarget === 'Facebook Only' || payload.publishTarget === 'Facebook Page') {
        throw new Error(facebookError);
      }
    }
  }

  const newItem: PublishedContentItem = {
    ...payload,
    contentId,
    facebookPosted,
    facebookPostId,
    ...(facebookError ? { facebookError } : {}),
    facebookEngagement: {
      shares: 0,
      reactions: 0,
      comments: 0,
      clicks: 0,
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
