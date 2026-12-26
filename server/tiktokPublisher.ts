import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { TikTokPrivacyLevel } from '../src/types/platform.ts';
import { buildPublicUrl } from '../src/config/site.config.ts';
import {
  recordPublishingLog,
  refreshTikTokOAuthToken,
  resolveChannelCredentials,
  updateChannelPublishState,
} from './publisherSettingsEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const VIDEOS_DIR = path.resolve(__dirname, '../data/videos');

export interface PublishToTikTokInput {
  videoId?: string;
  title: string;
  caption?: string;
  videoUrl?: string;
  videoFilePath?: string;
  privacyLevel?: TikTokPrivacyLevel;
}

export interface PublishToTikTokResult {
  success: boolean;
  publishId?: string;
  privacyLevel: TikTokPrivacyLevel;
  error?: string;
}

function resolveLocalVideoFile(videoFilePath?: string, videoUrl?: string): string | null {
  if (videoFilePath && fs.existsSync(videoFilePath)) {
    return videoFilePath;
  }
  if (videoUrl && videoUrl.startsWith('/media/videos/')) {
    const fileName = path.basename(videoUrl);
    const candidate = path.resolve(VIDEOS_DIR, fileName);
    if (candidate.startsWith(VIDEOS_DIR) && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export async function publishVideoToTikTok(
  input: PublishToTikTokInput,
): Promise<PublishToTikTokResult> {
  const privacyLevel: TikTokPrivacyLevel =
    input.privacyLevel === 'PUBLIC_TO_EVERYONE' ? 'PUBLIC_TO_EVERYONE' : 'SELF_ONLY';

  const creds = resolveChannelCredentials('tiktok');
  const clientKey = creds.clientKey || '';
  const clientSecret = creds.clientSecret || '';
  let accessToken = creds.accessToken || '';

  if (!clientKey || !clientSecret || (!accessToken && !creds.refreshToken)) {
    const errorMsg =
      'TikTok credentials (TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, and TIKTOK_ACCESS_TOKEN or OAuth connection) are not configured in Owner Settings or server secrets.';
    updateChannelPublishState('tiktok', {
      lastError: errorMsg,
      isConnected: false,
    });
    recordPublishingLog({
      channelId: 'tiktok',
      channelName: 'TikTok Video Channel',
      action: 'TikTok Video Publish',
      status: 'failed',
      details: `${input.title}: ${errorMsg}`,
    });
    return { success: false, privacyLevel, error: errorMsg };
  }

  // Requirement 4: Automatically refresh access_token using refresh_token before publishing any video
  if (creds.refreshToken) {
    const refreshed = await refreshTikTokOAuthToken();
    if (refreshed.success && refreshed.accessToken) {
      accessToken = refreshed.accessToken;
    } else if (!accessToken) {
      const errMsg = refreshed.error || 'Failed to refresh TikTok OAuth access token.';
      updateChannelPublishState('tiktok', { lastError: errMsg, isConnected: false });
      recordPublishingLog({
        channelId: 'tiktok',
        channelName: 'TikTok Video Channel',
        action: 'TikTok OAuth Auto-Refresh',
        status: 'failed',
        details: `${input.title}: ${errMsg}`,
      });
      return { success: false, privacyLevel, error: errMsg };
    }
  }

  const captionText = `${input.title}${input.caption ? `\n\n${input.caption}` : ''}\n#SafeEra #HSE #SafetyTraining`.slice(
    0,
    2200,
  );

  const localFile = resolveLocalVideoFile(input.videoFilePath, input.videoUrl);
  const isPublicHttpsUrl = Boolean(
    input.videoUrl &&
      /^https:\/\//i.test(input.videoUrl) &&
      !input.videoUrl.includes('localhost') &&
      !input.videoUrl.includes('127.0.0.1'),
  );

  let sourceInfo: Record<string, unknown>;
  let fileBuffer: Buffer | null = null;

  if (localFile) {
    fileBuffer = fs.readFileSync(localFile);
    const size = fileBuffer.byteLength;
    sourceInfo = {
      source: 'FILE_UPLOAD',
      video_size: size,
      chunk_size: size,
      total_chunk_count: 1,
    };
  } else if (isPublicHttpsUrl && input.videoUrl) {
    sourceInfo = {
      source: 'PULL_FROM_URL',
      video_url: input.videoUrl,
    };
  } else {
    const errorMsg =
      'TikTok publishing requires either a processed video file (.mp4) or a public HTTPS video URL.';
    updateChannelPublishState('tiktok', { lastError: errorMsg });
    recordPublishingLog({
      channelId: 'tiktok',
      channelName: 'TikTok Video Channel',
      action: 'TikTok Video Publish',
      status: 'failed',
      details: `${input.title}: ${errorMsg}`,
    });
    return { success: false, privacyLevel, error: errorMsg };
  }

  const callVideoInit = async (bearerToken: string) =>
    fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({
        post_info: {
          title: captionText,
          privacy_level: privacyLevel,
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
        },
        source_info: sourceInfo,
      }),
    });

  try {
    let initRes = await callVideoInit(accessToken);

    // Automatic OAuth token refresh retry on 401
    if (initRes.status === 401 && creds.refreshToken) {
      const refreshed = await refreshTikTokOAuthToken();
      if (refreshed.success && refreshed.accessToken) {
        accessToken = refreshed.accessToken;
        initRes = await callVideoInit(accessToken);
      }
    }

    const initJson = (await initRes.json()) as {
      data?: {
        publish_id?: string;
        upload_url?: string;
      };
      error?: {
        code?: string;
        message?: string;
        log_id?: string;
      };
    };

    if (!initRes.ok || (initJson.error?.code && initJson.error.code !== 'ok') || !initJson.data?.publish_id) {
      const errText =
        initJson.error?.message ||
        `TikTok /v2/post/publish/video/init/ failed (code: ${initJson.error?.code || initRes.status}).`;
      updateChannelPublishState('tiktok', { lastError: errText });
      recordPublishingLog({
        channelId: 'tiktok',
        channelName: 'TikTok Video Channel',
        action: 'TikTok Content Posting API v2 Init',
        status: 'failed',
        details: `${input.title} (${privacyLevel}): ${errText}`,
      });
      return { success: false, privacyLevel, error: errText };
    }

    const publishId = initJson.data.publish_id;

    // Upload binary chunks if TikTok returned an upload_url for FILE_UPLOAD
    if (sourceInfo.source === 'FILE_UPLOAD' && initJson.data.upload_url && fileBuffer) {
      const size = fileBuffer.byteLength;
      const uploadRes = await fetch(initJson.data.upload_url, {
        method: 'PUT',
        headers: {
          'Content-Range': `bytes 0-${size - 1}/${size}`,
          'Content-Type': 'video/mp4',
        },
        body: new Uint8Array(fileBuffer),
      });
      if (!uploadRes.ok) {
        const uploadErr = `TikTok binary PUT upload failed with HTTP ${uploadRes.status}.`;
        updateChannelPublishState('tiktok', { lastError: uploadErr });
        recordPublishingLog({
          channelId: 'tiktok',
          channelName: 'TikTok Video Channel',
          action: 'TikTok Binary Upload',
          status: 'failed',
          details: `${input.title}: ${uploadErr}`,
        });
        return { success: false, publishId, privacyLevel, error: uploadErr };
      }
    }

    const now = new Date().toISOString();
    updateChannelPublishState('tiktok', {
      isConnected: true,
      lastPublish: now,
      lastError: null,
    });
    recordPublishingLog({
      channelId: 'tiktok',
      channelName: 'TikTok Video Channel',
      action: `TikTok Video Published (${privacyLevel})`,
      status: 'success',
      details: `Published "${input.title}" via Content Posting API v2 (publish_id: ${publishId})`,
      targetUrl: input.videoId ? buildPublicUrl(`/video/${input.videoId}`) : undefined,
    });

    return {
      success: true,
      publishId,
      privacyLevel,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unexpected network error reaching TikTok API v2.';
    updateChannelPublishState('tiktok', { lastError: errMsg });
    recordPublishingLog({
      channelId: 'tiktok',
      channelName: 'TikTok Video Channel',
      action: 'TikTok Content Posting API v2 Error',
      status: 'failed',
      details: `${input.title}: ${errMsg}`,
    });
    return { success: false, privacyLevel, error: errMsg };
  }
}
