import { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FileCheck2,
  HardHat,
  Home,
  Layers,
  Menu,
  ShieldCheck,
  User,
  X,
  ChevronRight,
  LogOut,
  Sliders,
} from 'lucide-react';

interface PlatformNavigationProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  userName?: string;
  userPhoto?: string | null;
  onSignOut?: () => void;
  onSignIn?: () => void;
}

export function PlatformNavigation({
  currentPath,
  onNavigate,
  isAuthenticated,
  isAdmin,
  userName,
  userPhoto,
  onSignOut,
  onSignIn,
}: PlatformNavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDashboardArea = currentPath.startsWith('/dashboard');

  const dashboardNavItems = [
    { label: 'Overview', path: '/dashboard', icon: Home },
    { label: 'Certificate Vault', path: '/dashboard/certificates', icon: FileCheck2 },
    { label: 'Learning Progress', path: '/dashboard/progress', icon: Compass },
    { label: 'Helmet Passport', path: '/skill-passport', icon: HardHat },
    { label: 'Safety Stickers', path: '/my-stickers', icon: Layers },
  ];

  const adminNavItems = [
    { label: 'Launch Monitor', path: '/admin/launch-monitor', icon: Sliders },
    { label: 'Test Data Suite', path: '/admin/test-data', icon: ShieldCheck },
  ];

  // Breadcrumbs generator
  const getBreadcrumbs = () => {
    const parts = currentPath.split('/').filter(Boolean);
    const crumbs: Array<{ label: string; path: string }> = [{ label: 'Home', path: '/' }];

    if (parts[0] === 'dashboard') {
      crumbs.push({ label: 'Dashboard', path: '/dashboard' });
      if (parts[1] === 'certificates') crumbs.push({ label: 'Certificate Vault', path: '/dashboard/certificates' });
      if (parts[1] === 'progress') crumbs.push({ label: 'Learning Progress', path: '/dashboard/progress' });
    } else if (parts[0] === 'verify') {
      crumbs.push({ label: 'Employer Verification', path: '/verify' });
    } else if (parts[0] === 'profile') {
      crumbs.push({ label: 'Public Profile', path: currentPath });
    } else if (parts[0] === 'member') {
      crumbs.push({ label: 'Member Verification', path: currentPath });
    } else if (parts[0] === 'certificate') {
      crumbs.push({ label: 'Certificate Verification', path: currentPath });
    } else if (parts[0] === 'admin') {
      crumbs.push({ label: 'Administration', path: currentPath });
    }
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <>
      {/* Global Header */}
      <header className="sticky top-0 z-50 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="w-9 h-9 rounded-lg object-cover border border-amber-400/30"
              />
              <div>
                <div className="text-sm font-extrabold text-white leading-tight">Safe Era Academy</div>
                <div className="text-[11px] text-slate-400 leading-tight">Professional OSH Platform</div>
              </div>
            </button>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentPath === '/' ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Catalog
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/verify')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentPath === '/verify' ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Employer Verify
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    isDashboardArea ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Dashboard
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  {userPhoto ? (
                    <img src={userPhoto} alt={userName || 'User'} className="w-5 h-5 rounded-full object-cover" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span className="hidden sm:inline">{userName || 'Member'}</span>
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign Out"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 border border-slate-700 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer shadow-sm transition-colors"
              >
                Sign In / Register
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs md:hidden flex flex-col pt-20 px-6 space-y-4">
          <button
            type="button"
            onClick={() => {
              onNavigate('/');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-white"
          >
            Platform Catalog
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/verify');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-white"
          >
            Employer Verification Portal
          </button>
          {isAuthenticated && (
            <>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-3 rounded-xl bg-[#0B5D4B] text-sm font-bold text-white"
              >
                Member Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/certificates');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-white"
              >
                Certificate Vault
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/progress');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-white"
              >
                Learning Progress
              </button>
            </>
          )}
        </div>
      )}

      {/* Breadcrumbs Bar */}
      {breadcrumbs.length > 1 && (
        <div className="bg-[#111C2E] border-b border-slate-800 px-4 sm:px-6 py-2.5 text-xs text-slate-400">
          <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
            {breadcrumbs.map((crumb, idx) => (
              <div key={crumb.path} className="flex items-center gap-2 shrink-0">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600" />}
                <button
                  type="button"
                  onClick={() => onNavigate(crumb.path)}
                  className={`hover:text-white transition-colors cursor-pointer ${
                    idx === breadcrumbs.length - 1 ? 'text-amber-300 font-bold' : ''
                  }`}
                >
                  {crumb.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dashboard Sidebar Layout Wrapper (If in Dashboard Area) */}
      {isDashboardArea && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 rounded-2xl bg-[#111C2E] border border-slate-800 p-4 space-y-2 shrink-0">
            <div className="text-[11px] font-bold text-slate-400 uppercase px-3 py-2">
              Dashboard Workspace
            </div>
            {dashboardNavItems.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B5D4B] text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {isAdmin && (
              <>
                <div className="text-[11px] font-bold text-amber-400 uppercase px-3 pt-4 pb-2">
                  Admin &amp; Launch Tools
                </div>
                {adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentPath === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => onNavigate(item.path)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950 shadow-xs'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-slate-950' : 'text-amber-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
