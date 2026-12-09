import { useState, useRef, useEffect } from 'react';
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
  ChevronDown,
  LogOut,
  Sliders,
  Bell,
  Sparkles,
} from 'lucide-react';

interface PlatformNavigationProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  userName?: string;
  userPhoto?: string | null;
  studentCode?: string;
  unreadCount?: number;
  onOpenNotifications?: () => void;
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
  studentCode,
  unreadCount = 0,
  onOpenNotifications,
  onSignOut,
  onSignIn,
}: PlatformNavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isDashboardArea = currentPath.startsWith('/dashboard');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMemberDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dashboardNavItems = [
    { label: 'الرئيسية / نظرة عامة', path: '/dashboard', icon: Home },
    { label: 'شهاداتي (Certificate Vault)', path: '/dashboard/certificates', icon: FileCheck2 },
    { label: 'تقدم التعلم والمسار', path: '/dashboard/progress', icon: Compass },
    { label: 'جواز خوذة السلامة', path: '/skill-passport', icon: HardHat },
    { label: 'استيكرات الخوذة', path: '/my-stickers', icon: Layers },
  ];

  const adminNavItems = [
    { label: 'مراقبة الإطلاق', path: '/admin/launch-monitor', icon: Sliders },
    { label: 'بيانات الاختبار', path: '/admin/test-data', icon: ShieldCheck },
  ];

  const getBreadcrumbs = () => {
    const parts = currentPath.split('/').filter(Boolean);
    const crumbs: Array<{ label: string; path: string }> = [{ label: 'الرئيسية', path: '/' }];

    if (parts[0] === 'dashboard') {
      crumbs.push({ label: 'لوحة العضو', path: '/dashboard' });
      if (parts[1] === 'certificates') crumbs.push({ label: 'خزنة الشهادات', path: '/dashboard/certificates' });
      if (parts[1] === 'progress') crumbs.push({ label: 'تقدم التعلم', path: '/dashboard/progress' });
    } else if (parts[0] === 'verify') {
      crumbs.push({ label: 'تحقق الشركات', path: '/verify' });
    } else if (parts[0] === 'profile') {
      crumbs.push({ label: 'الملف الشخصي العام', path: currentPath });
    } else if (parts[0] === 'member') {
      crumbs.push({ label: 'سجل العضوية', path: currentPath });
    } else if (parts[0] === 'certificate') {
      crumbs.push({ label: 'التحقق من الشهادة', path: currentPath });
    } else if (parts[0] === 'admin') {
      crumbs.push({ label: 'الإدارة والتحكم', path: currentPath });
    }
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <>
      {/* Global Header — Clean, Modern, RTL Arabic Layout */}
      <header className="sticky top-0 z-50 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800" dir="rtl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          
          {/* Right Side: Brand Logo + Core Nav Links (Max 5 items) */}
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 text-right cursor-pointer shrink-0"
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shadow-xs"
              />
              <div>
                <div className="text-sm font-extrabold text-white leading-tight">Safe Era</div>
                <div className="text-[10px] text-[#C89B3C] font-semibold leading-tight">منصة السلامة المهنية</div>
              </div>
            </button>

            {/* Desktop Core Nav Links (Limited to 5 core items on single line) */}
            <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className={`px-3 py-2 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  currentPath === '/' ? 'bg-[#0B5D4B] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                الرئيسية / مركز المعرفة
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#catalog')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                البودكاست والكورسات
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#standards')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                المواصفات والتحديثات
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#ai-room')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                المساعد والمولدات الذكية
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/verify')}
                className={`px-3 py-2 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  currentPath === '/verify' ? 'bg-[#0B5D4B] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                تحقق الشركات
              </button>
            </nav>
          </div>

          {/* Left Side: Compact User Controls & Quick-Action Group */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-2.5 relative" ref={dropdownRef}>
                {/* Notifications Bell */}
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label="الإشعارات"
                    className="relative p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold text-white flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                )}

                {/* Compact Member Dropdown Trigger */}
                <button
                  type="button"
                  onClick={() => setMemberDropdownOpen(!memberDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {userPhoto ? (
                    <img src={userPhoto} alt={userName || 'عضو'} className="w-6 h-6 rounded-full object-cover border border-[#C89B3C]" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#0B5D4B] text-amber-300 flex items-center justify-center text-xs font-bold">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <span className="max-w-[110px] truncate text-slate-200">{userName || 'العضو'}</span>
                  {studentCode && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[10px] font-mono text-amber-300 border border-amber-400/30">
                      {studentCode}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Clean Dropdown Menu for Detailed & Secondary Items */}
                {memberDropdownOpen && (
                  <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl bg-[#111C2E] border border-slate-800 p-2 shadow-2xl z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-slate-800/80 mb-1">
                      <div className="text-xs font-bold text-white truncate">{userName || 'عضو Safe Era'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">الكود التعريفي: {studentCode || 'SE'}</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard');
                        setMemberDropdownOpen(false);
                      }}
                      className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <Home className="w-4 h-4 text-emerald-400" />
                      <span>لوحة العضو الرئيسية</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard/certificates');
                        setMemberDropdownOpen(false);
                      }}
                      className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <FileCheck2 className="w-4 h-4 text-amber-400" />
                      <span>خزنة شهاداتي المعتمدة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard/progress');
                        setMemberDropdownOpen(false);
                      }}
                      className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <Compass className="w-4 h-4 text-sky-400" />
                      <span>تقدم التعلم والمسار المهني</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/skill-passport');
                        setMemberDropdownOpen(false);
                      }}
                      className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <HardHat className="w-4 h-4 text-amber-300" />
                      <span>جواز خوذة السلامة الاستيكرات</span>
                    </button>

                    {isAdmin && (
                      <div className="pt-1 mt-1 border-t border-slate-800">
                        <div className="px-3 py-1 text-[10px] font-bold text-amber-400 uppercase">أدوات الإدارة والتحكم</div>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('/admin/launch-monitor');
                            setMemberDropdownOpen(false);
                          }}
                          className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <Sliders className="w-4 h-4" />
                          <span>مراقبة الإطلاق</span>
                        </button>
                      </div>
                    )}

                    {onSignOut && (
                      <div className="pt-1 mt-1 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            onSignOut();
                            setMemberDropdownOpen(false);
                          }}
                          className="w-full text-right px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/50 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>تسجيل الخروج</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 rounded-xl bg-[#0B5D4B] hover:bg-[#047857] text-xs font-bold text-white cursor-pointer shadow-sm transition-colors whitespace-nowrap"
              >
                تسجيل الدخول / التسجيل
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="القائمة"
              className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md lg:hidden flex flex-col pt-24 px-6 space-y-3" dir="rtl">
          <button
            type="button"
            onClick={() => {
              onNavigate('/');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
          >
            الرئيسية / مركز المعرفة
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#catalog');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
          >
            البودكاست والكورسات المتقدمة
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#standards');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
          >
            المواصفات والتحديثات الرسمية
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#ai-room');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
          >
            المساعد والمولدات الذكية
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/verify');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
          >
            بوابة تحقق الشركات والأفراد
          </button>

          {isAuthenticated && (
            <>
              <div className="pt-2 pb-1 text-xs font-bold text-amber-400">لوحة العضو والشهادات</div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-right px-4 py-3.5 rounded-xl bg-[#0B5D4B] text-sm font-bold text-white"
              >
                لوحة العضو الرئيسية
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/certificates');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
              >
                خزنة الشهادات المعتمدة
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/progress');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-right px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800"
              >
                تقدم التعلم والمسار المهني
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-6 w-full py-3 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
          >
            إغلاق القائمة
          </button>
        </div>
      )}

      {/* Breadcrumbs Bar */}
      {breadcrumbs.length > 1 && (
        <div className="bg-[#111C2E] border-b border-slate-800 px-4 sm:px-6 py-2.5 text-xs text-slate-400" dir="rtl">
          <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
            {breadcrumbs.map((crumb, idx) => (
              <div key={crumb.path} className="flex items-center gap-2 shrink-0">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600 rotate-180" />}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir="rtl">
          {/* Sidebar */}
          <aside className="lg:col-span-3 rounded-2xl bg-[#111C2E] border border-slate-800 p-4 space-y-2 shrink-0">
            <div className="text-[11px] font-bold text-slate-400 uppercase px-3 py-2">
              مسار لوحة العضو المهنية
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
                  أدوات الإدارة والتحكم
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
