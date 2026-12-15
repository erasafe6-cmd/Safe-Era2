import React from 'react';
import {
  Share2,
  FileText,
  Mic,
  Tv,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Layers,
  Briefcase,
  Activity,
  LayoutDashboard,
  Shield,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { type User, isPlatformOwner } from '../lib/firebase';

interface AdminSidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  user: User | null;
}

export function AdminSidebar({ currentPath, onNavigate, user }: AdminSidebarProps) {
  const isOwner = isPlatformOwner(user);

  const adminNavItems = [
    {
      id: 'publisher-settings',
      label: 'Publisher Connections',
      path: '/admin/publisher-settings',
      icon: Share2,
      ownerOnly: true,
      badge: 'Owner Only',
    },
    {
      id: 'content-center',
      label: 'Content Center',
      path: '/admin/content-center',
      icon: FileText,
      ownerOnly: false,
    },
    {
      id: 'podcast-studio',
      label: 'Podcast Studio',
      path: '/admin/podcast',
      icon: Mic,
      ownerOnly: false,
    },
    {
      id: 'video-studio',
      label: 'Video Intelligence Studio',
      path: '/admin/video-studio',
      icon: Tv,
      ownerOnly: false,
    },
    {
      id: 'risk-intelligence',
      label: 'Predictive Risk Intelligence',
      path: '/admin/risk-intelligence',
      icon: ShieldAlert,
      ownerOnly: false,
    },
    {
      id: 'ai-writer',
      label: 'AI Content Writer',
      path: '/admin/ai-writer',
      icon: Sparkles,
      ownerOnly: false,
    },
    {
      id: 'ai-research',
      label: 'AI Safety Research',
      path: '/admin/ai-research',
      icon: BookOpen,
      ownerOnly: false,
    },
    {
      id: 'template-library',
      label: 'Template Library',
      path: '/admin/template-library',
      icon: Layers,
      ownerOnly: false,
    },
    {
      id: 'jobs-monitor',
      label: 'Jobs Intelligence Monitor',
      path: '/admin/jobs-monitor',
      icon: Briefcase,
      ownerOnly: false,
    },
    {
      id: 'launch-monitor',
      label: 'Launch & Systems Monitor',
      path: '/admin/launch-monitor',
      icon: Activity,
      ownerOnly: false,
    },
    {
      id: 'main-admin',
      label: 'Main Admin Dashboard',
      path: '/#admin',
      icon: LayoutDashboard,
      ownerOnly: false,
    },
  ];

  return (
    <aside
      data-testid="admin-sidebar"
      className="w-full lg:w-64 shrink-0 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-2xl backdrop-blur"
    >
      <div>
        {/* Sidebar Header */}
        <div className="pb-4 mb-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black tracking-wide text-white uppercase font-mono">
                Admin Console
              </div>
              <div className="text-[10px] text-slate-400">Safe Era Global Hub</div>
            </div>
          </div>
          {isOwner && (
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20 font-bold">
              OWNER
            </span>
          )}
        </div>

        {/* Navigation List */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
            Management &amp; Distribution
          </div>

          {adminNavItems.map((item) => {
            const isActive = currentPath === item.path;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                data-testid={`admin-nav-${item.id}`}
                onClick={() => onNavigate(item.path)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-all group cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-md shadow-emerald-950/40'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
                }`}
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-emerald-400'
                        : item.ownerOnly
                        ? 'text-amber-400 group-hover:text-amber-300'
                        : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge && (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                    {item.badge}
                  </span>
                )}
                {!item.badge && isActive && (
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sidebar Footer Link */}
      <div className="pt-4 mt-6 border-t border-slate-800">
        <a
          href="/podcast/rss.xml"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          <span className="font-mono text-[11px]">Public RSS 2.0 Feed</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </aside>
  );
}
