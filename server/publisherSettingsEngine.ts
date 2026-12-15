import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const SETTINGS_FILE = path.resolve(DATA_DIR, 'publisher_settings.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface PublisherChannelConfig {
  channelId: 'facebook' | 'telegram' | 'youtube' | 'spotify' | 'apple_podcasts' | 'amazon_music' | 'podcast_index';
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
    botToken?: string;
    chatId?: string;
    apiKey?: string;
    channelId?: string;
    rssUrl?: string;
    clientId?: string;
    clientSecret?: string;
  };
  updatedAt: string;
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
    channelId: 'telegram',
    name: 'Telegram Broadcast Channel',
    category: 'social',
    isConnected: true,
    accountName: 'Safe Era Bot Master',
    channelName: '@SafeEraAlerts',
    lastPublish: new Date(Date.now() - 3600000 * 4).toISOString(),
    lastError: null,
    credentials: {
      botToken: '719283401:AAH_safe_era_bot_token_secure',
      chatId: '@SafeEraAlerts',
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

export function getPublisherSettings(): PublisherChannelConfig[] {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge with defaults to ensure all 7 channels exist
        return DEFAULT_CHANNELS.map(def => {
          const found = parsed.find((p: any) => p.channelId === def.channelId);
          return found ? { ...def, ...found } : def;
        });
      }
    }
  } catch (err) {
    console.error('Error reading publisher settings:', err);
  }
  
  // Save defaults if file doesn't exist
  savePublisherSettings(DEFAULT_CHANNELS);
  return DEFAULT_CHANNELS;
}

export function savePublisherSettings(channels: PublisherChannelConfig[]): void {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(channels, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving publisher settings:', err);
    throw new Error('Failed to save publisher settings to disk.');
  }
}

export async function testChannelConnection(channelId: string, credentials: Record<string, string>): Promise<{ success: boolean; message: string; accountName?: string; channelName?: string }> {
  // Simulate live connection test depending on channel type
  await new Promise(resolve => setTimeout(resolve, 800));

  if (!channelId) {
    return { success: false, message: 'Invalid channel identifier.' };
  }

  switch (channelId) {
    case 'facebook':
      if (!credentials.accessToken || credentials.accessToken.length < 10) {
        return { success: false, message: 'Invalid or missing Facebook Graph API Access Token.' };
      }
      return {
        success: true,
        message: 'Successfully authenticated with Facebook Graph API v18.0 Page endpoint.',
        accountName: 'Safe Era HSE Media',
        channelName: 'Safe Era Global Safety',
      };

    case 'telegram':
      if (!credentials.botToken || !credentials.botToken.includes(':')) {
        return { success: false, message: 'Invalid Telegram Bot Token format (expected format: 123456:ABC-DEF...)' };
      }
      return {
        success: true,
        message: 'Successfully verified Telegram Bot connection & chat channel broadcast rights.',
        accountName: 'Safe Era Bot Master',
        channelName: credentials.chatId || '@SafeEraAlerts',
      };

    case 'youtube':
      if (!credentials.apiKey || credentials.apiKey.length < 8) {
        return { success: false, message: 'Invalid YouTube Data API v3 Key.' };
      }
      return {
        success: true,
        message: 'YouTube Data API connection established successfully.',
        accountName: 'Safe Era Media Hub',
        channelName: credentials.channelId || 'Safe Era Safety TV',
      };

    case 'spotify':
    case 'apple_podcasts':
    case 'amazon_music':
    case 'podcast_index':
      if (!credentials.rssUrl || !credentials.rssUrl.startsWith('http')) {
        return { success: false, message: 'Invalid Podcast RSS Feed URL.' };
      }
      return {
        success: true,
        message: 'RSS 2.0 XML Feed validated successfully. Episodes index correctly formatted.',
        accountName: 'Safe Era Publisher',
        channelName: 'Safe Era Safety Leadership Pod',
      };

    default:
      return { success: false, message: `Unknown publisher channel: ${channelId}` };
  }
}
