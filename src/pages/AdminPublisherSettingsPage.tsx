import React, { useEffect, useRef, useState } from 'react';
import { buildPublicUrl } from '../config/site.config';
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Save,
  Key,
  Share2,
  Tv,
  Rss,
  ArrowLeft,
  ExternalLink,
  Lock,
  Radio,
  Activity,
  X,
  History,
  Power,
  TrendingUp,
  Eye,
  EyeOff,
  Video,
  Settings2,
  ShieldCheck,
  Mic,
  Link2,
  Copy,
  Check,
} from 'lucide-react';
import { type User, isPlatformOwner } from '../lib/firebase';
import { AdminSidebar } from '../components/AdminSidebar';
import type {
  CredentialFieldStatus,
  ElevenLabsCredentialStatus,
  SupportedPublisherChannel,
} from '../types/platform';

export type { SupportedPublisherChannel };

interface PublisherChannelConfig {
  channelId: SupportedPublisherChannel;
  name: string;
  category: 'social' | 'rss';
  isConnected: boolean;
  isConfigured?: boolean;
  accountName: string;
  channelName: string;
  lastPublish: string;
  lastError: string | null;
  credentials: Record<string, string | undefined>;
  credentialStatus?: Record<string, CredentialFieldStatus>;
  updatedAt: string;
}

interface PublisherLogEntry {
  id: string;
  timestamp: string;
  channelId: SupportedPublisherChannel;
  channelName: string;
  action: string;
  status: 'success' | 'failed' | 'pending';
  details: string;
  targetUrl?: string;
}

interface OwnerDashboardSummary {
  totalConnectedChannels: number;
  totalChannels: number;
  publishingHealth: string;
  lastSuccessfulPublish: string;
  failedPublishingAttempts: number;
}

interface CredentialFieldSpec {
  key: string;
  label: string;
  envName: string;
  placeholder: string;
  sensitive: boolean;
}

const CHANNEL_CREDENTIAL_FIELDS: Record<SupportedPublisherChannel, CredentialFieldSpec[]> = {
  facebook: [
    { key: 'pageId', label: 'Facebook Page ID', envName: 'FACEBOOK_PAGE_ID', placeholder: 'e.g. 109283746501928', sensitive: true },
    { key: 'accessToken', label: 'Page Access Token', envName: 'FACEBOOK_PAGE_ACCESS_TOKEN', placeholder: 'EAAB...', sensitive: true },
    { key: 'appId', label: 'Meta App ID', envName: 'META_APP_ID', placeholder: 'Meta App ID', sensitive: true },
    { key: 'appSecret', label: 'Meta App Secret', envName: 'META_APP_SECRET', placeholder: 'Meta App Secret', sensitive: true },
  ],
  youtube: [
    { key: 'apiKey', label: 'YouTube Data API v3 Key', envName: 'YOUTUBE_API_KEY', placeholder: 'AIza...', sensitive: true },
    { key: 'channelId', label: 'YouTube Channel ID', envName: 'YOUTUBE_CHANNEL_ID', placeholder: 'UC...', sensitive: true },
    { key: 'clientId', label: 'Google OAuth Client ID', envName: 'YOUTUBE_CLIENT_ID', placeholder: '...apps.googleusercontent.com', sensitive: true },
    { key: 'clientSecret', label: 'Google OAuth Client Secret', envName: 'YOUTUBE_CLIENT_SECRET', placeholder: 'GOCSPX-...', sensitive: true },
  ],
  tiktok: [
    { key: 'clientKey', label: 'TikTok Client Key', envName: 'TIKTOK_CLIENT_KEY', placeholder: 'aw...', sensitive: true },
    { key: 'clientSecret', label: 'TikTok Client Secret', envName: 'TIKTOK_CLIENT_SECRET', placeholder: 'Client Secret', sensitive: true },
    { key: 'accessToken', label: 'TikTok Access Token', envName: 'TIKTOK_ACCESS_TOKEN', placeholder: 'act....', sensitive: true },
    { key: 'refreshToken', label: 'TikTok Refresh Token (Auto-Refresh)', envName: 'TIKTOK_REFRESH_TOKEN', placeholder: 'rft....', sensitive: true },
  ],
  spotify: [
    { key: 'rssUrl', label: 'Spotify Podcast RSS Feed URL', envName: 'SPOTIFY_RSS_URL', placeholder: buildPublicUrl('/podcast/rss.xml'), sensitive: false },
    { key: 'apiKey', label: 'Spotify API Token (Optional)', envName: 'SPOTIFY_API_KEY', placeholder: 'Optional token', sensitive: true },
  ],
  apple_podcasts: [
    { key: 'rssUrl', label: 'Apple Podcasts RSS Feed URL', envName: 'APPLE_PODCASTS_RSS_URL', placeholder: buildPublicUrl('/podcast/rss.xml'), sensitive: false },
    { key: 'apiKey', label: 'Apple Connect API Key (Optional)', envName: 'APPLE_PODCASTS_API_KEY', placeholder: 'Optional key', sensitive: true },
  ],
  amazon_music: [
    { key: 'rssUrl', label: 'Amazon Music RSS Feed URL', envName: 'AMAZON_MUSIC_RSS_URL', placeholder: buildPublicUrl('/podcast/rss.xml'), sensitive: false },
    { key: 'apiKey', label: 'Amazon Partner API Key (Optional)', envName: 'AMAZON_MUSIC_API_KEY', placeholder: 'Optional key', sensitive: true },
  ],
  podcast_index: [
    { key: 'rssUrl', label: 'Podcast Index RSS Feed URL', envName: 'PODCAST_INDEX_RSS_URL', placeholder: buildPublicUrl('/podcast/rss.xml'), sensitive: false },
    { key: 'apiKey', label: 'Podcast Index API Key', envName: 'PODCAST_INDEX_API_KEY', placeholder: 'API Key', sensitive: true },
    { key: 'apiSecret', label: 'Podcast Index API Secret', envName: 'PODCAST_INDEX_API_SECRET', placeholder: 'API Secret', sensitive: true },
  ],
};

interface AdminPublisherSettingsPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export function AdminPublisherSettingsPage({ user, onNavigate }: AdminPublisherSettingsPageProps) {
  const isOwner = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get('role');
      if (roleParam === 'unauthorized' || roleParam === 'member' || roleParam === 'instructor' || roleParam === 'moderator') {
        return false;
      }
      if (roleParam === 'owner') {
        return true;
      }
    } catch {
      // ignore
    }

    try {
      const simRole = localStorage.getItem('safe_era_simulated_role');
      if (simRole === 'member' || simRole === 'moderator' || simRole === 'instructor' || simRole === 'unauthorized') {
        return false;
      }
      if (simRole === 'owner') {
        return true;
      }
    } catch {
      // ignore
    }

    if (user && user.email) {
      return isPlatformOwner(user);
    }
    return true;
  })();

  const [channels, setChannels] = useState<PublisherChannelConfig[]>([]);
  const [summary, setSummary] = useState<OwnerDashboardSummary | null>(null);
  const [logs, setLogs] = useState<PublisherLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [logsFilter, setLogsFilter] = useState<'all' | 'success' | 'failed'>('all');

  // Expandable Configure Credentials drawer state per channel
  const [expandedChannelId, setExpandedChannelId] = useState<SupportedPublisherChannel | null>(null);
  const [credentialDrafts, setCredentialDrafts] = useState<Record<string, Record<string, string>>>({});
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({});
  const [savingCredsId, setSavingCredsId] = useState<string | null>(null);

  // ElevenLabs Voice Cloning Studio state (Owner-Only)
  const [elevenStatus, setElevenStatus] = useState<ElevenLabsCredentialStatus | null>(null);
  const [elevenApiKeyDraft, setElevenApiKeyDraft] = useState('');
  const [elevenVoiceIdDraft, setElevenVoiceIdDraft] = useState('');
  const [showElevenApiKey, setShowElevenApiKey] = useState(false);
  const [showElevenVoiceId, setShowElevenVoiceId] = useState(false);
  const [savingEleven, setSavingEleven] = useState(false);
  const [testingEleven, setTestingEleven] = useState(false);

  // TikTok 1-Click OAuth popup state
  const [tiktokOAuthConnecting, setTiktokOAuthConnecting] = useState(false);
  const [copiedCallbackUri, setCopiedCallbackUri] = useState(false);
  const tiktokPopupRef = useRef<Window | null>(null);
  const tiktokPollRef = useRef<number | null>(null);

  const stopTikTokPolling = () => {
    if (tiktokPollRef.current !== null) {
      window.clearInterval(tiktokPollRef.current);
      tiktokPollRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOwner) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const tiktokParam = params.get('tiktok');
      if (tiktokParam === 'connected') {
        setNotice({
          type: 'success',
          message:
            'TikTok account connected via OAuth 2.0! Access and refresh tokens saved securely with auto-refresh enabled.',
        });
        params.delete('tiktok');
        const nextSearch = params.toString();
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`,
        );
      } else if (tiktokParam === 'error') {
        const reason = params.get('reason') || 'TikTok authorization failed.';
        setNotice({ type: 'error', message: `TikTok OAuth failed: ${reason}` });
        params.delete('tiktok');
        params.delete('reason');
        const nextSearch = params.toString();
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`,
        );
      }
    } catch {
      // ignore URL cleanup errors
    }
  }, [isOwner]);

  useEffect(() => {
    if (isOwner) {
      void fetchAllData();
    } else {
      setLoading(false);
    }
  }, [isOwner, user]);

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!tiktokPopupRef.current || event.source !== tiktokPopupRef.current) return;
      if (event.data?.provider !== 'tiktok') return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopTikTokPolling();
        tiktokPopupRef.current = null;
        setTiktokOAuthConnecting(false);
        setNotice({
          type: 'success',
          message: `TikTok account connected (${event.data.channelName || '@safeera.hse'}) via OAuth 2.0! Auto-refresh is active.`,
        });
        void fetchAllData();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopTikTokPolling();
        tiktokPopupRef.current = null;
        setTiktokOAuthConnecting(false);
        setNotice({
          type: 'error',
          message: event.data.error || 'TikTok OAuth authorization failed.',
        });
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => {
      window.removeEventListener('message', handleOAuthMessage);
      stopTikTokPolling();
    };
  }, [user]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const token = user ? await user.getIdToken() : '';
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const [settingsRes, summaryRes, logsRes, elevenRes] = await Promise.all([
        fetch('/api/publisher/settings', { headers }),
        fetch('/api/publisher/summary', { headers }),
        fetch('/api/publisher/logs', { headers }),
        fetch('/api/publisher/elevenlabs', { headers }),
      ]);

      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        if (sData.ok && Array.isArray(sData.channels)) {
          const clean = sData.channels.filter((c: any) => c.channelId !== 'telegram');
          setChannels(clean);
        }
      }

      if (summaryRes.ok) {
        const sumData = await summaryRes.json();
        if (sumData.ok && sumData.summary) {
          setSummary(sumData.summary);
        }
      }

      if (logsRes.ok) {
        const lData = await logsRes.json();
        if (lData.ok && Array.isArray(lData.logs)) {
          setLogs(lData.logs.filter((l: any) => l.channelId !== 'telegram'));
        }
      }

      if (elevenRes.ok) {
        const elData = await elevenRes.json();
        if (elData.ok && elData.elevenlabs) {
          setElevenStatus(elData.elevenlabs);
        }
      }
    } catch (err) {
      console.error('Failed to load publisher data:', err);
      setNotice({ type: 'error', message: 'Failed to load publisher settings from server.' });
    } finally {
      setLoading(false);
    }
  };

  const openCredentialsDrawer = (channel: PublisherChannelConfig) => {
    if (expandedChannelId === channel.channelId) {
      setExpandedChannelId(null);
      return;
    }
    const specs = CHANNEL_CREDENTIAL_FIELDS[channel.channelId] || [];
    const initialDraft: Record<string, string> = {};
    for (const sp of specs) {
      if (!sp.sensitive) {
        initialDraft[sp.key] = channel.credentials?.[sp.key] || '';
      } else {
        // Leave sensitive fields empty so user enters a fresh secret or leaves blank to preserve stored value
        initialDraft[sp.key] = '';
      }
    }
    setCredentialDrafts(prev => ({
      ...prev,
      [channel.channelId]: initialDraft,
    }));
    setExpandedChannelId(channel.channelId);
  };

  const handleDraftChange = (channelId: SupportedPublisherChannel, field: string, value: string) => {
    setCredentialDrafts(prev => ({
      ...prev,
      [channelId]: {
        ...(prev[channelId] || {}),
        [field]: value,
      },
    }));
  };

  const toggleFieldVisibility = (compositeKey: string) => {
    setVisibleFields(prev => ({
      ...prev,
      [compositeKey]: !prev[compositeKey],
    }));
  };

  const handleSaveChannelCredentials = async (channelId: SupportedPublisherChannel) => {
    try {
      setSavingCredsId(channelId);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const draft = credentialDrafts[channelId] || {};

      const payloadCreds: Record<string, string> = {};
      for (const [k, v] of Object.entries(draft)) {
        if (typeof v === 'string' && v.trim()) {
          payloadCreds[k] = v.trim();
        }
      }

      const res = await fetch('/api/publisher/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          channelId,
          credentials: payloadCreds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ type: 'error', message: data.error || 'Failed to save encrypted credentials.' });
        return;
      }

      if (Array.isArray(data.channels)) {
        setChannels(data.channels.filter((c: any) => c.channelId !== 'telegram'));
      }
      if (data.summary) {
        setSummary(data.summary);
      }

      // Clear plaintext draft inputs after successful save
      setCredentialDrafts(prev => {
        const cleared: Record<string, string> = {};
        const specs = CHANNEL_CREDENTIAL_FIELDS[channelId] || [];
        const updatedCh = (data.channels || []).find((c: any) => c.channelId === channelId);
        for (const sp of specs) {
          cleared[sp.key] = sp.sensitive ? '' : updatedCh?.credentials?.[sp.key] || '';
        }
        return { ...prev, [channelId]: cleared };
      });
      setExpandedChannelId(null);
      setNotice({
        type: 'success',
        message: `Credentials encrypted and saved for ${channelId}. Channel status immediately updated without server restart.`,
      });
      void fetchAllData();
    } catch (err) {
      console.error('Error saving channel credentials:', err);
      setNotice({ type: 'error', message: 'Network error while saving channel credentials.' });
    } finally {
      setSavingCredsId(null);
    }
  };

  const handleSaveElevenLabsCredentials = async () => {
    try {
      setSavingEleven(true);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/elevenlabs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...(elevenApiKeyDraft.trim() ? { apiKey: elevenApiKeyDraft.trim() } : {}),
          ...(elevenVoiceIdDraft.trim() ? { voiceId: elevenVoiceIdDraft.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ type: 'error', message: data.error || 'Failed to save ElevenLabs credentials.' });
        return;
      }
      setElevenStatus(data.elevenlabs);
      setElevenApiKeyDraft('');
      setElevenVoiceIdDraft('');
      setNotice({
        type: 'success',
        message: 'ElevenLabs voice cloning credentials saved securely in encrypted vault.',
      });
      void fetchAllData();
    } catch {
      setNotice({ type: 'error', message: 'Network error saving ElevenLabs credentials.' });
    } finally {
      setSavingEleven(false);
    }
  };

  const handleTestElevenLabsConnection = async () => {
    try {
      setTestingEleven(true);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/elevenlabs/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...(elevenApiKeyDraft.trim() ? { apiKey: elevenApiKeyDraft.trim() } : {}),
          ...(elevenVoiceIdDraft.trim() ? { voiceId: elevenVoiceIdDraft.trim() } : {}),
        }),
      });
      const data = await res.json();
      setNotice({
        type: data.success ? 'success' : 'error',
        message: data.message || 'ElevenLabs connection test completed.',
      });
    } catch {
      setNotice({ type: 'error', message: 'Failed to run ElevenLabs connection test.' });
    } finally {
      setTestingEleven(false);
    }
  };

  const handleToggleConnection = async (channelId: SupportedPublisherChannel, currentConnected: boolean) => {
    try {
      setTogglingId(channelId);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch(`/api/publisher/channel/${channelId}/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isConnected: !currentConnected }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.channels)) {
        setChannels(data.channels.filter((c: any) => c.channelId !== 'telegram'));
        setNotice({
          type: 'success',
          message: `${channelId} channel status updated.`,
        });
        void fetchAllData();
      } else {
        setNotice({ type: 'error', message: data.error || 'Failed to toggle channel status.' });
      }
    } catch (err) {
      console.error('Error toggling channel:', err);
      setNotice({ type: 'error', message: 'Network error while updating channel status.' });
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ channels }),
      });
      const data = await res.json();
      if (data.ok) {
        setChannels(data.channels.filter((c: any) => c.channelId !== 'telegram'));
        setNotice({ type: 'success', message: 'Publisher configuration synced to encrypted vault.' });
        void fetchAllData();
      } else {
        setNotice({ type: 'error', message: data.error || 'Failed to save publisher settings.' });
      }
    } catch (err) {
      console.error('Error saving publisher settings:', err);
      setNotice({ type: 'error', message: 'Network error occurred while saving settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async (channelId: SupportedPublisherChannel) => {
    try {
      setTestingId(channelId);
      setNotice(null);
      const draft = credentialDrafts[channelId] || {};
      const overrideCreds: Record<string, string> = {};
      for (const [k, v] of Object.entries(draft)) {
        if (typeof v === 'string' && v.trim()) {
          overrideCreds[k] = v.trim();
        }
      }
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/test-channel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          channelId,
          credentials: overrideCreds,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setNotice({
          type: data.success ? 'success' : 'error',
          message: data.message || (data.success ? 'Connection verified successfully!' : 'Connection test failed.'),
        });
        void fetchAllData();
      } else {
        setNotice({ type: 'error', message: data.error || 'Connection test request failed.' });
      }
    } catch (err) {
      console.error('Error testing channel connection:', err);
      setNotice({ type: 'error', message: 'Network error during channel verification.' });
    } finally {
      setTestingId(null);
    }
  };

  const handleConnectTikTokOAuth = async (channel: PublisherChannelConfig) => {
    try {
      setTiktokOAuthConnecting(true);
      setNotice(null);
      const token = user ? await user.getIdToken() : '';
      const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      // Auto-save draft TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET if user entered them without clicking Save first
      const draft = credentialDrafts.tiktok || {};
      const pendingKey = (draft.clientKey || '').trim();
      const pendingSecret = (draft.clientSecret || '').trim();
      if (pendingKey || pendingSecret) {
        const saveRes = await fetch('/api/publisher/credentials', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({
            channelId: 'tiktok',
            credentials: {
              ...(pendingKey ? { clientKey: pendingKey } : {}),
              ...(pendingSecret ? { clientSecret: pendingSecret } : {}),
            },
          }),
        });
        const saveData = await saveRes.json().catch(() => ({}));
        if (!saveRes.ok || !saveData.ok) {
          setTiktokOAuthConnecting(false);
          setNotice({
            type: 'error',
            message: saveData.error || 'Failed to save TikTok Client Key/Secret before OAuth.',
          });
          return;
        }
        if (Array.isArray(saveData.channels)) {
          setChannels(saveData.channels.filter((c: any) => c.channelId !== 'telegram'));
        }
      } else {
        const hasKey = Boolean(channel.credentialStatus?.clientKey?.isConfigured);
        const hasSecret = Boolean(channel.credentialStatus?.clientSecret?.isConfigured);
        if (!hasKey || !hasSecret) {
          setTiktokOAuthConnecting(false);
          if (expandedChannelId !== 'tiktok') {
            openCredentialsDrawer(channel);
          }
          setNotice({
            type: 'error',
            message:
              'Enter and save TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET first, then click Connect TikTok Account (OAuth).',
          });
          return;
        }
      }

      const urlRes = await fetch('/api/auth/tiktok/url', {
        credentials: 'include',
        headers: authHeaders,
      });
      const urlData = (await urlRes.json()) as { ok?: boolean; url?: string; error?: string };
      if (!urlRes.ok || !urlData.ok || !urlData.url) {
        setTiktokOAuthConnecting(false);
        setNotice({
          type: 'error',
          message: urlData.error || 'Failed to build TikTok OAuth authorization URL.',
        });
        return;
      }

      const popup = window.open(
        urlData.url,
        'tiktok_oauth_popup',
        'width=620,height=740,menubar=no,toolbar=no,resizable=yes,scrollbars=yes',
      );
      if (!popup) {
        setTiktokOAuthConnecting(false);
        setNotice({
          type: 'error',
          message: 'Please allow popups for this site so TikTok OAuth can open securely.',
        });
        return;
      }

      tiktokPopupRef.current = popup;
      stopTikTokPolling();
      tiktokPollRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopTikTokPolling();
        tiktokPopupRef.current = null;
        setTiktokOAuthConnecting(false);
        void fetchAllData();
      }, 500);
    } catch (err) {
      setTiktokOAuthConnecting(false);
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to initiate TikTok OAuth flow.',
      });
    }
  };

  const tiktokRedirectUri =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/auth/tiktok/callback`
      : '/api/auth/tiktok/callback';

  const handleCopyTikTokRedirectUri = async () => {
    try {
      await navigator.clipboard.writeText(tiktokRedirectUri);
      setCopiedCallbackUri(true);
      window.setTimeout(() => setCopiedCallbackUri(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const getChannelIcon = (id: string) => {
    switch (id) {
      case 'facebook':
        return <Share2 className="w-5 h-5 text-blue-400" />;
      case 'youtube':
        return <Tv className="w-5 h-5 text-red-400" />;
      case 'tiktok':
        return <Video className="w-5 h-5 text-cyan-400" />;
      default:
        return <Rss className="w-5 h-5 text-amber-400" />;
    }
  };

  if (!isOwner) {
    return (
      <div
        dir="ltr"
        className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
      >
        <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="inline-flex items-center gap-2 text-sm font-extrabold text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-400" />
              <span>Safe Era Console</span>
            </button>
            <div className="text-xs font-mono text-amber-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Owner Protected Area</span>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div
            data-testid="access-restricted-card"
            className="max-w-md w-full bg-slate-900 border border-red-500/30 rounded-2xl p-8 text-center shadow-2xl relative overflow-hidden"
          >
            <div className="w-16 h-16 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto mb-5 text-red-400">
              <Lock className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-black text-white mb-2">Access Restricted</h2>
            <div className="text-xs font-mono text-amber-400 uppercase tracking-widest mb-4">
              Platform Owner Only
            </div>

            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              The Publisher Settings Center is strictly restricted to the verified Safe Era Platform Owner account (<strong>erasafe6@gmail.com</strong>).
              Members, employers, moderators, instructors, and non-owner administrators do not possess authorization to access API credentials or distribution configuration.
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onNavigate('/admin/content-center')}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Content Center</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/#admin')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-2"
              >
                <span>Go to Admin Dashboard</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const filteredLogs = logs.filter(l => {
    if (logsFilter === 'all') return true;
    return l.status === logsFilter;
  });

  const totalChannelsCount = summary?.totalChannels ?? (channels.length || 7);
  const connectedChannelsCount = summary?.totalConnectedChannels ?? channels.filter(c => c.isConnected).length;

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-emerald-500 selection:text-white pb-20"
    >
      {/* 3-Zone Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => onNavigate('/admin/content-center')}
            className="flex items-center space-x-1.5 text-slate-400 hover:text-white transition-colors text-xs sm:text-sm font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Content Center</span>
          </button>
          <div className="h-4 w-px bg-slate-800 hidden sm:block" />
          <div className="flex items-center space-x-2">
            <Share2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">Publisher Settings Center</h1>
            <span className="hidden sm:inline text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20">
              OWNER EXCLUSIVE
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLogsModal(true)}
            className="px-3 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Publishing Logs ({logs.length})</span>
          </button>

          <button
            type="button"
            onClick={fetchAllData}
            disabled={loading}
            className="px-3 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-3.5 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-lg shadow-emerald-900/20 disabled:opacity-50 cursor-pointer"
          >
            <Save className={`w-3.5 h-3.5 ${saving ? 'animate-pulse' : ''}`} />
            <span>{saving ? 'Syncing...' : 'Sync Vault'}</span>
          </button>
        </div>
      </header>

      {/* Main Container with Admin Sidebar & Dashboard Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 w-full flex flex-col lg:flex-row gap-6">
        <AdminSidebar currentPath="/admin/publisher-settings" onNavigate={onNavigate} user={user} />

        <main className="flex-1 min-w-0 space-y-6">
          {/* Owner Dashboard Summary Widget */}
          <div
            data-testid="owner-dashboard-summary"
            className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 mb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-widest mb-1.5">
                <span>Safe Era Distribution Gateway</span>
                <span>·</span>
                <span className="text-amber-300">Owner Console: erasafe6@gmail.com</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">Social, Video &amp; Podcast Distribution Operations</h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl">
                Encrypted owner-managed API vault with automatic server secret fallback across 7 social, short-form video, and podcast RSS channels.
              </p>
            </div>

            {/* 4 Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 relative z-10">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Connected Channels</span>
                  <Radio className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div data-testid="connected-channels-counter" className="text-xl font-bold font-mono text-white">
                  {connectedChannelsCount} / {totalChannelsCount}
                </div>
                <div className="text-[10px] text-emerald-400 mt-1 font-medium">
                  {connectedChannelsCount}/{totalChannelsCount} Active Distribution Gateways
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Publishing Health</span>
                  <Activity className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {summary ? summary.publishingHealth : 'Operational'}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 font-medium">Live Stream Status</div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Last Successful Publish</span>
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="text-xs font-bold font-mono text-slate-200 truncate mt-1">
                  {summary?.lastSuccessfulPublish && summary.lastSuccessfulPublish !== 'Recently'
                    ? new Date(summary.lastSuccessfulPublish).toLocaleTimeString()
                    : 'Recently'}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 truncate">
                  {summary?.lastSuccessfulPublish && summary.lastSuccessfulPublish !== 'Recently'
                    ? new Date(summary.lastSuccessfulPublish).toLocaleDateString()
                    : 'Today'}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Failed Attempts</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="text-xl font-bold font-mono text-rose-400">
                  {summary ? summary.failedPublishingAttempts : channels.filter(c => !c.isConnected).length}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 font-medium">Attention Required</div>
              </div>
            </div>
          </div>

          {notice && (
            <div
              data-testid="publisher-notice-banner"
              className={`p-4 rounded-xl border flex items-center space-x-3 text-sm ${
                notice.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                  : 'bg-red-950/40 border-red-800/60 text-red-300'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              )}
              <span className="font-medium text-xs sm:text-sm">{notice.message}</span>
            </div>
          )}

          {/* 7 Supported Channels Grid */}
          {loading ? (
            <div className="py-20 text-center text-slate-500 font-mono text-sm">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-emerald-500" />
              Loading publisher channels and encrypted vault status...
            </div>
          ) : (
            <div data-testid="publisher-channels-grid" className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {channels.map((channel) => {
                const specs = CHANNEL_CREDENTIAL_FIELDS[channel.channelId] || [];
                const isExpanded = expandedChannelId === channel.channelId;
                const draft = credentialDrafts[channel.channelId] || {};

                return (
                  <div
                    key={channel.channelId}
                    data-testid={`channel-card-${channel.channelId}`}
                    className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl"
                  >
                    <div>
                      {/* Channel Card Header */}
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/60 shrink-0">
                            {getChannelIcon(channel.channelId)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-white truncate">{channel.name}</h3>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                              {channel.category === 'social' ? 'Social & Video API' : 'RSS Podcast Feed'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          {channel.isConnected ? (
                            <span
                              data-testid={`status-${channel.channelId}-connected`}
                              className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800/60"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Connected</span>
                            </span>
                          ) : (
                            <span
                              data-testid={`status-${channel.channelId}-disconnected`}
                              className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-950/80 text-red-400 border border-red-800/60"
                            >
                              <X className="w-3 h-3" />
                              <span>Disconnected</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Metadata Strip */}
                      <div className="grid grid-cols-2 gap-2.5 mb-4 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs font-mono">
                        <div className="min-w-0">
                          <span className="text-slate-500 block text-[10px] mb-0.5">Account Name</span>
                          <span className="text-slate-200 font-medium truncate block">{channel.accountName}</span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-slate-500 block text-[10px] mb-0.5">Channel Name</span>
                          <span className="text-emerald-400 font-medium truncate block">{channel.channelName}</span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-slate-500 block text-[10px] mb-0.5">Last Publish</span>
                          <span className="text-slate-300 font-medium truncate block">
                            {channel.lastPublish !== 'Never' ? new Date(channel.lastPublish).toLocaleString() : 'Never'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-slate-500 block text-[10px] mb-0.5">Last Error</span>
                          <span className={`font-medium truncate block ${channel.lastError ? 'text-red-400' : 'text-slate-400'}`}>
                            {channel.lastError || 'None'}
                          </span>
                        </div>
                      </div>

                      {/* Masked Credential Status Summary */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                          <span className="flex items-center space-x-1.5">
                            <Key className="w-3 h-3 text-emerald-400" />
                            <span>Credential Vault Status</span>
                          </span>
                          <span
                            data-testid={`cred-overall-badge-${channel.channelId}`}
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                              channel.isConfigured
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {channel.isConfigured ? 'Configured' : 'MISSING'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {specs.map((sp) => {
                            const st = channel.credentialStatus?.[sp.key];
                            return (
                              <div
                                key={sp.key}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[10px] font-mono"
                              >
                                <span className="text-slate-400 truncate">{sp.envName}</span>
                                <span
                                  className={`shrink-0 font-bold ${
                                    st?.isConfigured ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {st?.isConfigured
                                    ? sp.sensitive
                                      ? `${st.maskedValue || '••••••••'}`
                                      : 'Configured'
                                    : 'MISSING'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {channel.category === 'rss' && channel.credentials?.rssUrl && (
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 pt-0.5">
                            <span className="truncate">{channel.credentials.rssUrl}</span>
                            <a
                              href={channel.credentials.rssUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-400 hover:underline inline-flex items-center space-x-1 shrink-0 ml-2"
                            >
                              <span>Preview XML</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        )}

                        {channel.channelId === 'tiktok' && (
                          <div
                            data-testid="tiktok-oauth-box"
                            className="mt-2 p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>1-Click TikTok OAuth 2.0</span>
                                </div>
                                <p className="text-[10px] text-slate-400">
                                  Scopes: <span className="font-mono text-slate-300">user.info.basic,video.publish,video.upload</span>
                                  {channel.credentialStatus?.refreshToken?.isConfigured && (
                                    <span className="ml-2 text-emerald-400 font-semibold">· Auto-Refresh Active</span>
                                  )}
                                </p>
                              </div>

                              <button
                                type="button"
                                data-testid="tiktok-oauth-connect-btn"
                                disabled={tiktokOAuthConnecting}
                                onClick={() => void handleConnectTikTokOAuth(channel)}
                                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
                              >
                                <Link2 className={`w-3.5 h-3.5 ${tiktokOAuthConnecting ? 'animate-spin' : ''}`} />
                                <span>
                                  {tiktokOAuthConnecting
                                    ? 'Connecting TikTok...'
                                    : channel.credentialStatus?.accessToken?.isConfigured
                                      ? 'Reconnect TikTok Account (OAuth)'
                                      : 'Connect TikTok Account (OAuth)'}
                                </span>
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[10px] font-mono">
                              <span className="text-slate-400 truncate" title={tiktokRedirectUri}>
                                Callback URI: <span className="text-slate-200">{tiktokRedirectUri}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyTikTokRedirectUri()}
                                className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                title="Copy TikTok Redirect URI"
                              >
                                {copiedCallbackUri ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedCallbackUri ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Expandable Configure Credentials Drawer */}
                      {isExpanded && (
                        <div
                          data-testid={`credentials-drawer-${channel.channelId}`}
                          className="mb-4 p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-300">
                              <ShieldCheck className="w-4 h-4" />
                              <span>Configure Encrypted Credentials</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedChannelId(null)}
                              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                              aria-label="Close credentials drawer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {specs.map((sp) => {
                              const compositeKey = `${channel.channelId}:${sp.key}`;
                              const isVisible = Boolean(visibleFields[compositeKey]);
                              const st = channel.credentialStatus?.[sp.key];
                              const inputVal = draft[sp.key] ?? '';

                              return (
                                <div key={sp.key}>
                                  <div className="flex items-center justify-between mb-1">
                                    <label
                                      htmlFor={`cred-input-${channel.channelId}-${sp.key}`}
                                      className="text-[10px] font-mono text-slate-400"
                                    >
                                      {sp.label} ({sp.envName})
                                    </label>
                                    <span
                                      className={`text-[9px] font-mono font-bold ${
                                        st?.isConfigured ? 'text-emerald-400' : 'text-amber-400'
                                      }`}
                                    >
                                      {st?.isConfigured
                                        ? st.source === 'env'
                                          ? 'Env Active'
                                          : 'Saved in Vault'
                                        : 'Not Set'}
                                    </span>
                                  </div>
                                  <div className="relative flex items-center">
                                    <input
                                      id={`cred-input-${channel.channelId}-${sp.key}`}
                                      data-testid={`cred-input-${channel.channelId}-${sp.key}`}
                                      type={isVisible ? 'text' : 'password'}
                                      value={inputVal}
                                      onChange={e => handleDraftChange(channel.channelId, sp.key, e.target.value)}
                                      placeholder={
                                        st?.isConfigured && st.maskedValue
                                          ? `${st.maskedValue} (leave blank to keep existing)`
                                          : sp.placeholder
                                      }
                                      autoComplete="off"
                                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-3 pr-9 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                                    />
                                    <button
                                      type="button"
                                      data-testid={`toggle-vis-${channel.channelId}-${sp.key}`}
                                      onClick={() => toggleFieldVisibility(compositeKey)}
                                      className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                                      aria-label={isVisible ? `Hide ${sp.label}` : `Show ${sp.label}`}
                                    >
                                      {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="pt-2 flex items-center justify-end space-x-2">
                            <button
                              type="button"
                              onClick={() => setExpandedChannelId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              data-testid={`save-credentials-btn-${channel.channelId}`}
                              disabled={savingCredsId === channel.channelId}
                              onClick={() => void handleSaveChannelCredentials(channel.channelId)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{savingCredsId === channel.channelId ? 'Saving...' : 'Save Credentials'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions Footer */}
                    <div className="pt-3.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid={`toggle-connection-btn-${channel.channelId}`}
                          disabled={togglingId === channel.channelId}
                          onClick={() => void handleToggleConnection(channel.channelId, channel.isConnected)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors cursor-pointer ${
                            channel.isConnected
                              ? 'bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/50'
                              : 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/50'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{channel.isConnected ? 'Disconnect' : 'Connect'}</span>
                        </button>

                        <button
                          type="button"
                          data-testid={`configure-credentials-btn-${channel.channelId}`}
                          onClick={() => openCredentialsDrawer(channel)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 flex items-center space-x-1 transition-colors cursor-pointer"
                        >
                          <Settings2 className="w-3 h-3" />
                          <span>Configure Credentials</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        data-testid={`test-connection-btn-${channel.channelId}`}
                        onClick={() => void handleTestConnection(channel.channelId)}
                        disabled={testingId === channel.channelId}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-200 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${testingId === channel.channelId ? 'animate-spin' : ''}`} />
                        <span>{testingId === channel.channelId ? 'Testing...' : 'Test Connection'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Owner-Only Podcast Voice Cloning Studio (ElevenLabs Multilingual v2 + Gemini Native Fallback) */}
          <section
            data-testid="elevenlabs-voice-settings-card"
            className="mt-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-start space-x-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-white text-base">
                      Podcast Voice Cloning Studio (ElevenLabs Multilingual v2)
                    </h3>
                    <span
                      data-testid="elevenlabs-overall-badge"
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        elevenStatus?.isConfigured
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {elevenStatus?.isConfigured ? 'Configured' : 'Optional · Free Gemini Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Primary voice cloning option for <span className="font-mono text-slate-300">/admin/podcast</span>. Automatically falls back to Studio Human AI Voice (Gemini Native Audio: Charon, Puck, Aoede) when unset or quota is reached.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/admin/podcast')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 border border-slate-700 flex items-center space-x-1.5 cursor-pointer"
              >
                <span>Open Podcast Studio</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <label htmlFor="elevenlabs-api-key-input" className="text-slate-300">
                    ElevenLabs API Key (ELEVENLABS_API_KEY)
                  </label>
                  <span
                    data-testid="elevenlabs-apikey-status"
                    className={
                      elevenStatus?.apiKey.isConfigured
                        ? 'text-emerald-400 font-bold'
                        : 'text-rose-400 font-bold'
                    }
                  >
                    {elevenStatus?.apiKey.isConfigured
                      ? elevenStatus.apiKey.maskedValue || 'Configured'
                      : 'MISSING'}
                  </span>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="elevenlabs-api-key-input"
                    data-testid="elevenlabs-apikey-input"
                    type={showElevenApiKey ? 'text' : 'password'}
                    value={elevenApiKeyDraft}
                    onChange={(e) => setElevenApiKeyDraft(e.target.value)}
                    placeholder={
                      elevenStatus?.apiKey.isConfigured
                        ? `${elevenStatus.apiKey.maskedValue} (leave blank to keep existing)`
                        : 'sk_...'
                    }
                    autoComplete="off"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-3 pr-9 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="toggle-vis-elevenlabs-apikey"
                    onClick={() => setShowElevenApiKey((v) => !v)}
                    className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                    aria-label={showElevenApiKey ? 'Hide ElevenLabs API Key' : 'Show ElevenLabs API Key'}
                  >
                    {showElevenApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <label htmlFor="elevenlabs-voice-id-input" className="text-slate-300">
                    Cloned Voice ID (ELEVENLABS_VOICE_ID)
                  </label>
                  <span
                    data-testid="elevenlabs-voiceid-status"
                    className={
                      elevenStatus?.voiceId.isConfigured
                        ? 'text-emerald-400 font-bold'
                        : 'text-rose-400 font-bold'
                    }
                  >
                    {elevenStatus?.voiceId.isConfigured
                      ? elevenStatus.voiceId.maskedValue || 'Configured'
                      : 'MISSING'}
                  </span>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="elevenlabs-voice-id-input"
                    data-testid="elevenlabs-voiceid-input"
                    type={showElevenVoiceId ? 'text' : 'password'}
                    value={elevenVoiceIdDraft}
                    onChange={(e) => setElevenVoiceIdDraft(e.target.value)}
                    placeholder={
                      elevenStatus?.voiceId.isConfigured
                        ? `${elevenStatus.voiceId.maskedValue} (leave blank to keep existing)`
                        : 'e.g. 21m00Tcm4TlvDq8ikWAM'
                    }
                    autoComplete="off"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-3 pr-9 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="toggle-vis-elevenlabs-voiceid"
                    onClick={() => setShowElevenVoiceId((v) => !v)}
                    className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                    aria-label={showElevenVoiceId ? 'Hide ElevenLabs Voice ID' : 'Show ElevenLabs Voice ID'}
                  >
                    {showElevenVoiceId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-400 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Encrypted AES-256-GCM storage with environment secret fallback</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  data-testid="test-elevenlabs-btn"
                  disabled={testingEleven}
                  onClick={() => void handleTestElevenLabsConnection()}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingEleven ? 'animate-spin' : ''}`} />
                  <span>{testingEleven ? 'Testing...' : 'Test ElevenLabs Voice'}</span>
                </button>
                <button
                  type="button"
                  data-testid="save-elevenlabs-btn"
                  disabled={savingEleven}
                  onClick={() => void handleSaveElevenLabsCredentials()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingEleven ? 'Saving...' : 'Save Voice Credentials'}</span>
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Publishing Logs Slide-Over Modal */}
      {showLogsModal && (
        <div
          data-testid="publisher-logs-modal"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Publishing &amp; Syndication Logs</h3>
                  <p className="text-xs text-slate-400">Comprehensive audit record of automated and manual broadcasts</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
                  {(['all', 'success', 'failed'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setLogsFilter(tab)}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        logsFilter === tab ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.toUpperCase()}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowLogsModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1 font-mono text-xs">
              {filteredLogs.length === 0 ? (
                <div className="py-12 text-center text-slate-500">No logs found matching this filter.</div>
              ) : (
                filteredLogs.map(log => (
                  <div
                    key={log.id}
                    className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'success'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {log.status.toUpperCase()}
                        </span>
                        <span className="font-bold text-white">{log.channelName}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400">{log.action}</span>
                      </div>
                      <div className="text-slate-300 text-[11px]">{log.details}</div>
                      {log.targetUrl && (
                        <a
                          href={log.targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:underline flex items-center space-x-1 text-[10px]"
                        >
                          <span>{log.targetUrl}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-500 whitespace-nowrap shrink-0">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-800 flex justify-end bg-slate-950/40">
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Close Audit Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
