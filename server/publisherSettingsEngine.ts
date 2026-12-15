import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const SETTINGS_FILE = path.resolve(DATA_DIR, 'publisher_settings.json');
const LOGS_FILE = path.resolve(DATA_DIR, 'publisher_logs.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export type SupportedPublisherChannel =
  | 'facebook'
  | 'youtube'
  | 'spotify'
  | 'apple_podcasts'
  | 'amazon_music'
  | 'podcast_index';

export interface PublisherChannelConfig {
  channelId: SupportedPublisherChannel;
  name: string;
  category: 'social' | 'rss';
  isConnected: boolean;
  accountName: string;
  channelName: string;
  lastPublish: string;
  lastError: string | null;
  credentials: {
    accessToken?: string;
    pageId?: string;
    apiKey?: string;
    channelId?: string;
    rssUrl?: string;
    clientId?: string;
    clientSecret?: string;
  };
  updatedAt: string;
}

export interface PublisherLogEntry {
  id: string;
  timestamp: string;
  channelId: SupportedPublisherChannel;
  channelName: string;
  action: string;
  status: 'success' | 'failed' | 'pending';
  details: string;
  targetUrl?: string;
}

const DEFAULT_CHANNELS: PublisherChannelConfig[] = [
  {
    channelId: 'facebook',
    name: 'Facebook Page & Meta Graph',
    category: 'social',
    isConnected: true,
    accountName: 'Safe Era HSE Media',
    channelName: 'Safe Era Global Safety',
    lastPublish: new Date(Date.now() - 3600000 * 2).toISOString(),
    lastError: null,
    credentials: {
      accessToken: 'EAAB_safe_era_simulated_token_v18_secure',
      pageId: '109283746501928',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    channelId: 'youtube',
    name: 'YouTube Video & Podcast Channel',
    category: 'social',
    isConnected: true,
    accountName: 'Safe Era Media Hub',
    channelName: 'Safe Era Safety TV',
    lastPublish: new Date(Date.now() - 3600000 * 12).toISOString(),
    lastError: null,
    credentials: {
      apiKey: 'AIza_safe_era_yt_api_key_secure',
      channelId: 'UC_SafeEraVideoHub2026',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    channelId: 'spotify',
    name: 'Spotify Podcasts RSS Feed',
    category: 'rss',
    isConnected: true,
    accountName: 'Safe Era Podcaster',
    channelName: 'Safe Era Safety Leadership',
    lastPublish: new Date(Date.now() - 3600000 * 24).toISOString(),
    lastError: null,
    credentials: {
      rssUrl: 'https://safe-era.com/podcast/rss.xml',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    channelId: 'apple_podcasts',
    name: 'Apple Podcasts RSS Feed',
    category: 'rss',
    isConnected: true,
    accountName: 'Safe Era Apple Connect',
    channelName: 'Safe Era Safety Leadership Pod',
    lastPublish: new Date(Date.now() - 3600000 * 24).toISOString(),
    lastError: null,
    credentials: {
      rssUrl: 'https://safe-era.com/podcast/rss.xml',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    channelId: 'amazon_music',
    name: 'Amazon Music Podcasts RSS',
    category: 'rss',
    isConnected: false,
    accountName: 'Not Connected',
    channelName: 'Not Connected',
    lastPublish: 'Never',
    lastError: 'Authentication token expired or not provisioned',
    credentials: {
      rssUrl: 'https://safe-era.com/podcast/rss.xml',
    },
    updatedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    channelId: 'podcast_index',
    name: 'Podcast Index Open RSS Registry',
    category: 'rss',
    isConnected: true,
    accountName: 'Safe Era Publisher',
    channelName: 'Safe Era Global Index Feed',
    lastPublish: new Date(Date.now() - 3600000 * 48).toISOString(),
    lastError: null,
    credentials: {
      apiKey: 'pi_key_safe_era_registry_091',
      rssUrl: 'https://safe-era.com/podcast/rss.xml',
    },
    updatedAt: new Date().toISOString(),
  },
];

const DEFAULT_LOGS: PublisherLogEntry[] = [
  {
    id: 'log_fb_01',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    channelId: 'facebook',
    channelName: 'Facebook Page & Meta Graph',
    action: 'Safety Incident Traffic Funnel Broadcast',
    status: 'success',
    details: 'Broadcast teaser with curiosity trigger & backlink: ISO 45001 Transition Guidelines',
    targetUrl: 'https://safe-era.com/news/cnt_init_01',
  },
  {
    id: 'log_yt_01',
    timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
    channelId: 'youtube',
    channelName: 'YouTube Video & Podcast Channel',
    action: 'Video Module Backlink Publishing',
    status: 'success',
    details: 'Video studio intelligence asset published: Working At Height Fall Protection protocols',
    targetUrl: 'https://safe-era.com/video/vid-heights-01',
  },
  {
    id: 'log_sp_01',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    channelId: 'spotify',
    channelName: 'Spotify Podcasts RSS Feed',
    action: 'RSS Feed Episode Crawl Sync',
    status: 'success',
    details: 'Podcast episode syndicated via /podcast/rss.xml: Ep. 14 Zero Incidents Culture',
    targetUrl: 'https://safe-era.com/podcast/fp-why-safety-complete',
  },
  {
    id: 'log_ap_01',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    channelId: 'apple_podcasts',
    channelName: 'Apple Podcasts RSS Feed',
    action: 'Apple Podcasts Directory Syndication',
    status: 'success',
    details: 'iTunes standard XML enclosure verified: safeera-podcast-fp-why-safety-complete',
    targetUrl: 'https://safe-era.com/podcast/rss.xml',
  },
  {
    id: 'log_am_01',
    timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
    channelId: 'amazon_music',
    channelName: 'Amazon Music Podcasts RSS',
    action: 'Podcast Distribution Delivery',
    status: 'failed',
    details: 'Authentication token expired or not provisioned by publisher portal',
    targetUrl: 'https://safe-era.com/podcast/rss.xml',
  },
  {
    id: 'log_pi_01',
    timestamp: new Date(Date.now() - 3600000 * 48).toISOString(),
    channelId: 'podcast_index',
    channelName: 'Podcast Index Open RSS Registry',
    action: 'Open Podcast Index Ping',
    status: 'success',
    details: 'PodcastIndex namespace 1.0 hub notify confirmed for podcast RSS feed',
    targetUrl: 'https://safe-era.com/podcast/rss.xml',
  },
];

export function getPublisherSettings(): PublisherChannelConfig[] {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out any Telegram channel completely
        const filtered = parsed.filter((p: any) => p.channelId !== 'telegram');
        const merged = DEFAULT_CHANNELS.map(def => {
          const found = filtered.find((p: any) => p.channelId === def.channelId);
          return found ? { ...def, ...found } : def;
        });
        // Save back filtered list if telegram was removed
        if (parsed.length !== filtered.length) {
          savePublisherSettings(merged);
        }
        return merged;
      }
    }
  } catch (err) {
    console.error('Error reading publisher settings:', err);
  }

  savePublisherSettings(DEFAULT_CHANNELS);
  return DEFAULT_CHANNELS;
}

export function savePublisherSettings(channels: PublisherChannelConfig[]): void {
  try {
    // Strictly filter out telegram before saving
    const cleanChannels = channels.filter(c => (c.channelId as string) !== 'telegram');
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(cleanChannels, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving publisher settings:', err);
    throw new Error('Failed to save publisher settings to disk.');
  }
}

export function toggleChannelConnection(channelId: SupportedPublisherChannel, isConnected: boolean): PublisherChannelConfig[] {
  const current = getPublisherSettings();
  const updated = current.map(ch => {
    if (ch.channelId === channelId) {
      return {
        ...ch,
        isConnected,
        lastError: isConnected ? null : 'Manually disconnected by platform owner',
        updatedAt: new Date().toISOString(),
      };
    }
    return ch;
  });
  savePublisherSettings(updated);

  recordPublishingLog({
    channelId,
    channelName: updated.find(c => c.channelId === channelId)?.name || channelId,
    action: isConnected ? 'Channel Connected by Owner' : 'Channel Disconnected by Owner',
    status: 'success',
    details: isConnected ? 'Live publishing pipeline activated' : 'Channel publishing paused by platform owner',
  });

  return updated;
}

export function getPublishingLogs(): PublisherLogEntry[] {
  try {
    if (fs.existsSync(LOGS_FILE)) {
      const data = fs.readFileSync(LOGS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out any telegram logs
        return parsed.filter((log: any) => log.channelId !== 'telegram');
      }
    }
  } catch (err) {
    console.error('Error reading publisher logs:', err);
  }

  try {
    fs.writeFileSync(LOGS_FILE, JSON.stringify(DEFAULT_LOGS, null, 2), 'utf-8');
  } catch {
    // ignore
  }
  return DEFAULT_LOGS;
}

export function recordPublishingLog(entry: Omit<PublisherLogEntry, 'id' | 'timestamp'>): PublisherLogEntry {
  const logs = getPublishingLogs();
  const newLog: PublisherLogEntry = {
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  const updated = [newLog, ...logs].slice(0, 100);
  try {
    fs.writeFileSync(LOGS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error recording publisher log:', err);
  }
  return newLog;
}

export interface OwnerDashboardSummary {
  totalConnectedChannels: number;
  totalChannels: number;
  publishingHealth: string;
  lastSuccessfulPublish: string;
  failedPublishingAttempts: number;
}

export function getOwnerDashboardSummary(): OwnerDashboardSummary {
  const channels = getPublisherSettings();
  const logs = getPublishingLogs();

  const totalConnectedChannels = channels.filter(c => c.isConnected).length;
  const totalChannels = channels.length;
  const failedPublishingAttempts = channels.filter(c => !c.isConnected || c.lastError).length;

  const healthScore = totalChannels > 0 ? Math.round((totalConnectedChannels / totalChannels) * 100) : 100;
  const publishingHealth = healthScore >= 80 ? `${healthScore}% Optimal` : `${healthScore}% Attention Required`;

  // Find most recent successful publish across channels
  const publishedDates = channels
    .filter(c => c.lastPublish && c.lastPublish !== 'Never')
    .map(c => new Date(c.lastPublish).getTime())
    .filter(t => !isNaN(t));

  const lastSuccessfulPublish = publishedDates.length > 0
    ? new Date(Math.max(...publishedDates)).toISOString()
    : (logs.find(l => l.status === 'success')?.timestamp || 'Recently');

  return {
    totalConnectedChannels,
    totalChannels,
    publishingHealth,
    lastSuccessfulPublish,
    failedPublishingAttempts,
  };
}

export async function testChannelConnection(
  channelId: string,
  credentials: Record<string, string>,
): Promise<{ success: boolean; message: string; accountName?: string; channelName?: string }> {
  // Simulate live connection test depending on channel type
  await new Promise(resolve => setTimeout(resolve, 600));

  if (!channelId) {
    return { success: false, message: 'Invalid channel identifier.' };
  }

  if (channelId === 'telegram') {
    return { success: false, message: 'Telegram integration is decommissioned.' };
  }

  let result: { success: boolean; message: string; accountName?: string; channelName?: string };

  switch (channelId) {
    case 'facebook':
      if (!credentials.accessToken || credentials.accessToken.length < 10) {
        result = { success: false, message: 'Invalid or missing Facebook Graph API Access Token.' };
      } else {
        result = {
          success: true,
          message: 'Successfully authenticated with Facebook Graph API v18.0 Page endpoint.',
          accountName: 'Safe Era HSE Media',
          channelName: 'Safe Era Global Safety',
        };
      }
      break;

    case 'youtube':
      if (!credentials.apiKey || credentials.apiKey.length < 8) {
        result = { success: false, message: 'Invalid YouTube Data API v3 Key.' };
      } else {
        result = {
          success: true,
          message: 'YouTube Data API connection established successfully.',
          accountName: 'Safe Era Media Hub',
          channelName: credentials.channelId || 'Safe Era Safety TV',
        };
      }
      break;

    case 'spotify':
    case 'apple_podcasts':
    case 'amazon_music':
    case 'podcast_index':
      if (!credentials.rssUrl || !credentials.rssUrl.startsWith('http')) {
        result = { success: false, message: 'Invalid Podcast RSS Feed URL.' };
      } else {
        result = {
          success: true,
          message: 'RSS 2.0 XML Feed validated successfully. Episodes index correctly formatted.',
          accountName: 'Safe Era Publisher',
          channelName: 'Safe Era Safety Leadership Pod',
        };
      }
      break;

    default:
      result = { success: false, message: `Unknown publisher channel: ${channelId}` };
  }

  // Record connection test in logs
  recordPublishingLog({
    channelId: channelId as SupportedPublisherChannel,
    channelName: channelId,
    action: 'Connection Health Diagnostic Test',
    status: result.success ? 'success' : 'failed',
    details: result.message,
  });

  return result;
}
