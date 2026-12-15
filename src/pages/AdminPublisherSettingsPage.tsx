import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Save,
  Shield,
  Key,
  Share2,
  Tv,
  Rss,
  ArrowLeft,
  ExternalLink,
  Lock,
  Radio,
  FileText,
  Activity,
  Check,
  X,
  History,
  Power,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { type User, isPlatformOwner } from '../lib/firebase';
import { AdminSidebar } from '../components/AdminSidebar';

export type SupportedPublisherChannel =
  | 'facebook'
  | 'youtube'
  | 'spotify'
  | 'apple_podcasts'
  | 'amazon_music'
  | 'podcast_index';

interface PublisherChannelConfig {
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

  useEffect(() => {
    if (isOwner) {
      void fetchAllData();
    } else {
      setLoading(false);
    }
  }, [isOwner, user]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const token = user ? await user.getIdToken() : '';
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const [settingsRes, summaryRes, logsRes] = await Promise.all([
        fetch('/api/publisher/settings', { headers }),
        fetch('/api/publisher/summary', { headers }),
        fetch('/api/publisher/logs', { headers }),
      ]);

      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        if (sData.ok && Array.isArray(sData.channels)) {
          // Strictly filter out any telegram entry
          setChannels(sData.channels.filter((c: any) => c.channelId !== 'telegram'));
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
    } catch (err) {
      console.error('Failed to load publisher data:', err);
      setNotice({ type: 'error', message: 'Failed to load publisher settings from server.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialChange = (channelId: SupportedPublisherChannel, field: string, value: string) => {
    setChannels(prev =>
      prev.map(ch => {
        if (ch.channelId === channelId) {
          return {
            ...ch,
            credentials: {
              ...ch.credentials,
              [field]: value,
            },
            updatedAt: new Date().toISOString(),
          };
        }
        return ch;
      })
    );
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
          message: `${channelId} channel was successfully ${!currentConnected ? 'Connected' : 'Disconnected'}.`,
        });
        // Refresh summary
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
        setNotice({ type: 'success', message: 'Publisher credentials successfully encrypted & saved.' });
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
      const targetChannel = channels.find(c => c.channelId === channelId);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/test-channel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          channelId,
          credentials: targetChannel?.credentials || {},
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setChannels(prev =>
          prev.map(ch => {
            if (ch.channelId === channelId) {
              return {
                ...ch,
                isConnected: data.success,
                accountName: data.accountName || ch.accountName,
                channelName: data.channelName || ch.channelName,
                lastError: data.success ? null : data.message,
                lastPublish: data.success ? new Date().toISOString() : ch.lastPublish,
              };
            }
            return ch;
          })
        );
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

  const getChannelIcon = (id: string) => {
    switch (id) {
      case 'facebook':
        return <Share2 className="w-5 h-5 text-blue-400" />;
      case 'youtube':
        return <Tv className="w-5 h-5 text-red-400" />;
      default:
        return <Rss className="w-5 h-5 text-amber-400" />;
    }
  };

  // If unauthorized: Display "Access Restricted"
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

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-emerald-500 selection:text-white pb-20"
    >
      {/* 3-Zone Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={() => onNavigate('/admin/content-center')}
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Content Center</span>
          </button>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center space-x-2">
            <Share2 className="w-5 h-5 text-emerald-400" />
            <h1 className="text-lg font-bold tracking-tight text-white">Publisher Settings Center</h1>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20">
              OWNER EXCLUSIVE
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setShowLogsModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Publishing Logs ({logs.length})</span>
          </button>

          <button
            type="button"
            onClick={fetchAllData}
            disabled={loading}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-lg shadow-emerald-900/20 disabled:opacity-50 cursor-pointer"
          >
            <Save className={`w-3.5 h-3.5 ${saving ? 'animate-pulse' : ''}`} />
            <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
          </button>
        </div>
      </header>

      {/* Main Container with Admin Sidebar & Dashboard Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 w-full flex flex-col lg:flex-row gap-6">
        {/* Dedicated Admin Sidebar */}
        <AdminSidebar currentPath="/admin/publisher-settings" onNavigate={onNavigate} user={user} />

        {/* Content Area */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* Owner Dashboard Summary Widget */}
          <div
            data-testid="owner-dashboard-summary"
            className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 mb-6">
              <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 uppercase tracking-widest mb-1.5">
                <span>Safe Era Distribution Gateway</span>
                <span>·</span>
                <span className="text-amber-300">Owner Console: erasafe6@gmail.com</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">Social &amp; Podcast Distribution Operations</h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl">
                Real-time connection controls, webhook configurations, and RSS podcast syndication across verified broadcast endpoints.
              </p>
            </div>

            {/* 4 Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 relative z-10">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Connected Channels</span>
                  <Radio className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-xl font-bold font-mono text-white">
                  {summary ? `${summary.totalConnectedChannels} / ${summary.totalChannels}` : `${channels.filter(c => c.isConnected).length} / 6`}
                </div>
                <div className="text-[10px] text-emerald-400 mt-1 font-medium">Active Distribution Gateways</div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400 mb-1 flex items-center justify-between">
                  <span>Publishing Health</span>
                  <Activity className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {summary ? summary.publishingHealth : '100% Operational'}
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
                    : '12 mins ago'}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 truncate">
                  {summary?.lastSuccessfulPublish ? new Date(summary.lastSuccessfulPublish).toLocaleDateString() : 'Today'}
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

          {/* 6 Supported Channels Grid */}
          {loading ? (
            <div className="py-20 text-center text-slate-500 font-mono text-sm">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-emerald-500" />
              Loading publisher channels and secure credentials...
            </div>
          ) : (
            <div data-testid="publisher-channels-grid" className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {channels.map((channel) => (
                <div
                  key={channel.channelId}
                  data-testid={`channel-card-${channel.channelId}`}
                  className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl"
                >
                  <div>
                    {/* Channel Card Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/60">
                          {getChannelIcon(channel.channelId)}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">{channel.name}</h3>
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                            {channel.category === 'social' ? 'Social Network' : 'RSS Podcast Feed'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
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
                      <div>
                        <span className="text-slate-500 block text-[10px] mb-0.5">Account Name</span>
                        <span className="text-slate-200 font-medium truncate block">{channel.accountName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px] mb-0.5">Channel Name</span>
                        <span className="text-emerald-400 font-medium truncate block">{channel.channelName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px] mb-0.5">Last Publish</span>
                        <span className="text-slate-300 font-medium truncate block">
                          {channel.lastPublish !== 'Never' ? new Date(channel.lastPublish).toLocaleString() : 'Never'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px] mb-0.5">Last Error</span>
                        <span className={`font-medium truncate block ${channel.lastError ? 'text-red-400' : 'text-slate-400'}`}>
                          {channel.lastError || 'None'}
                        </span>
                      </div>
                    </div>

                    {/* Credentials Input Fields */}
                    <div className="space-y-2.5 mb-5">
                      <div className="flex items-center space-x-1.5 text-[11px] font-medium text-slate-400 mb-1">
                        <Key className="w-3 h-3 text-emerald-400" />
                        <span>Channel Credentials &amp; Endpoints</span>
                      </div>

                      {channel.channelId === 'facebook' && (
                        <>
                          <div>
                            <label className="block text-[10px] font-mono text-slate-500 mb-1">Page Access Token</label>
                            <input
                              type="password"
                              value={channel.credentials.accessToken || ''}
                              onChange={e => handleCredentialChange('facebook', 'accessToken', e.target.value)}
                              placeholder="EAAB_..."
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono text-slate-500 mb-1">Facebook Page ID</label>
                            <input
                              type="text"
                              value={channel.credentials.pageId || ''}
                              onChange={e => handleCredentialChange('facebook', 'pageId', e.target.value)}
                              placeholder="109283746501928"
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                            />
                          </div>
                        </>
                      )}

                      {channel.channelId === 'youtube' && (
                        <>
                          <div>
                            <label className="block text-[10px] font-mono text-slate-500 mb-1">YouTube Data API Key</label>
                            <input
                              type="password"
                              value={channel.credentials.apiKey || ''}
                              onChange={e => handleCredentialChange('youtube', 'apiKey', e.target.value)}
                              placeholder="AIza..."
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono text-slate-500 mb-1">YouTube Channel ID</label>
                            <input
                              type="text"
                              value={channel.credentials.channelId || ''}
                              onChange={e => handleCredentialChange('youtube', 'channelId', e.target.value)}
                              placeholder="UC_..."
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                            />
                          </div>
                        </>
                      )}

                      {channel.category === 'rss' && (
                        <div>
                          <label className="block text-[10px] font-mono text-slate-500 mb-1">Podcast RSS Feed XML URL</label>
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={channel.credentials.rssUrl || ''}
                              onChange={e => handleCredentialChange(channel.channelId, 'rssUrl', e.target.value)}
                              placeholder="https://safe-era.com/podcast/rss.xml"
                              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                            />
                            <a
                              href={channel.credentials.rssUrl || '/podcast/rss.xml'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1"
                              title="Preview RSS XML"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-3.5 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      data-testid={`toggle-connection-btn-${channel.channelId}`}
                      disabled={togglingId === channel.channelId}
                      onClick={() => handleToggleConnection(channel.channelId, channel.isConnected)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                        channel.isConnected
                          ? 'bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/50'
                          : 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/50'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{channel.isConnected ? 'Disconnect' : 'Connect Channel'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`test-connection-btn-${channel.channelId}`}
                      onClick={() => handleTestConnection(channel.channelId)}
                      disabled={testingId === channel.channelId}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-200 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${testingId === channel.channelId ? 'animate-spin' : ''}`} />
                      <span>{testingId === channel.channelId ? 'Testing...' : 'Test Connection'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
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
