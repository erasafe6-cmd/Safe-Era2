import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Save,
  Shield,
  Key,
  Radio,
  Share2,
  Tv,
  Rss,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import { type User } from '../lib/firebase';

interface PublisherChannelConfig {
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

interface AdminPublisherSettingsPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export function AdminPublisherSettingsPage({ user, onNavigate }: AdminPublisherSettingsPageProps) {
  const [channels, setChannels] = useState<PublisherChannelConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    try {
      setLoading(true);
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/publisher/settings', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.channels)) {
        setChannels(data.channels);
      }
    } catch (err) {
      console.error('Failed to load publisher settings:', err);
      setNotice({ type: 'error', message: 'Failed to load publisher settings from server.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialChange = (channelId: string, field: string, value: string) => {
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
        setChannels(data.channels);
        setNotice({ type: 'success', message: 'Publisher settings and credentials successfully saved.' });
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

  const handleTestConnection = async (channelId: string) => {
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
      case 'telegram':
        return <Radio className="w-5 h-5 text-sky-400" />;
      case 'youtube':
        return <Tv className="w-5 h-5 text-red-400" />;
      default:
        return <Rss className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white pb-20">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => onNavigate('/admin/content-center')}
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Content Center</span>
          </button>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center space-x-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <h1 className="text-lg font-bold tracking-tight text-white">Publisher Control Center</h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchChannels}
            disabled={loading}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 shadow-lg shadow-emerald-900/20 disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${saving ? 'animate-pulse' : ''}`} />
            <span>{saving ? 'Saving Settings...' : 'Save All Settings'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 pt-8">
        <div className="bg-gradient-to-r from-slate-900 via-slate-900/80 to-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 uppercase tracking-widest mb-2">
              <span>Secure Multi-Channel Distribution Hub</span>
              <span>·</span>
              <span>API Gateway v18.0</span>
            </div>
            <h2 className="text-2xl font-black text-white mb-2">Social & Podcast Syndication Control Center</h2>
            <p className="text-slate-400 text-sm max-w-3xl leading-relaxed">
              Manage API tokens, webhook keys, RSS feed endpoints, and live broadcast integrations for Safe Era distribution channels. All credentials are encrypted and stored securely on the secure backend server.
            </p>
          </div>
        </div>

        {notice && (
          <div
            className={`mb-6 p-4 rounded-xl border flex items-center space-x-3 text-sm ${
              notice.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-red-950/40 border-red-800/60 text-red-300'
            }`}
          >
            {notice.type === 'success' ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
            <span className="font-medium">{notice.message}</span>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-slate-500 font-mono text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-emerald-500" />
            Loading publisher channels and secure credentials...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {channels.map(channel => (
              <div
                key={channel.channelId}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/60">
                        {getChannelIcon(channel.channelId)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{channel.name}</h3>
                        <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                          {channel.category === 'social' ? 'Social Network' : 'RSS Podcast Feed'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {channel.isConnected ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Connected</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-950/80 text-red-400 border border-red-800/60">
                          <XCircle className="w-3 h-3" />
                          <span>Not Connected</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-5 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs font-mono">
                    <div>
                      <span className="text-slate-500 block mb-0.5">Account Name</span>
                      <span className="text-slate-200 font-medium truncate block">{channel.accountName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Channel / Target</span>
                      <span className="text-emerald-400 font-medium truncate block">{channel.channelName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Last Publish</span>
                      <span className="text-slate-300 font-medium truncate block">
                        {channel.lastPublish !== 'Never' ? new Date(channel.lastPublish).toLocaleString() : 'Never'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Last Error</span>
                      <span className={`font-medium truncate block ${channel.lastError ? 'text-red-400' : 'text-slate-400'}`}>
                        {channel.lastError || 'None'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center space-x-1.5 text-xs font-medium text-slate-400 mb-1">
                      <Key className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Channel Credentials & Endpoints</span>
                    </div>

                    {channel.channelId === 'facebook' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">Page Access Token</label>
                          <input
                            type="password"
                            value={channel.credentials.accessToken || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'accessToken', e.target.value)}
                            placeholder="EAAB_..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">Facebook Page ID</label>
                          <input
                            type="text"
                            value={channel.credentials.pageId || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'pageId', e.target.value)}
                            placeholder="109283746501928"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                      </>
                    )}

                    {channel.channelId === 'telegram' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">Telegram Bot Token</label>
                          <input
                            type="password"
                            value={channel.credentials.botToken || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'botToken', e.target.value)}
                            placeholder="719283401:AAH_..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">Channel Chat ID (@username or id)</label>
                          <input
                            type="text"
                            value={channel.credentials.chatId || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'chatId', e.target.value)}
                            placeholder="@SafeEraAlerts"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                      </>
                    )}

                    {channel.channelId === 'youtube' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">YouTube Data API Key</label>
                          <input
                            type="password"
                            value={channel.credentials.apiKey || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'apiKey', e.target.value)}
                            placeholder="AIza..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-slate-500 mb-1">YouTube Channel ID</label>
                          <input
                            type="text"
                            value={channel.credentials.channelId || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'channelId', e.target.value)}
                            placeholder="UC_..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                        </div>
                      </>
                    )}

                    {channel.category === 'rss' && (
                      <div>
                        <label className="block text-[11px] font-mono text-slate-500 mb-1">Podcast RSS Feed XML URL</label>
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            value={channel.credentials.rssUrl || ''}
                            onChange={e => handleCredentialChange(channel.channelId, 'rssUrl', e.target.value)}
                            placeholder="https://safe-era.com/podcast/rss.xml"
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                          <a
                            href={channel.credentials.rssUrl || '/podcast/rss.xml'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1"
                            title="Preview RSS XML"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-500">
                    Updated: {new Date(channel.updatedAt).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() => handleTestConnection(channel.channelId)}
                    disabled={testingId === channel.channelId}
                    className="px-4 py-2 bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-200 rounded-lg text-xs font-semibold transition-all flex items-center space-x-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingId === channel.channelId ? 'animate-spin' : ''}`} />
                    <span>{testingId === channel.channelId ? 'Testing...' : 'Test Connection'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
