import { useState, useRef, useEffect } from 'react';
import {
  Briefcase,
  Building2,
  Compass,
  FileCheck2,
  FileText,
  HardHat,
  Home,
  Layers,
  Menu,
  ShieldCheck,
  Target,
  User,
  Users,
  X,
  ChevronDown,
  LogOut,
  Sliders,
  Share2,
  Bell,
  Globe,
  Moon,
  Sun,
  UserCog,
} from 'lucide-react';
import type { ActiveSectionView, AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';

interface PlatformNavigationProps {
  currentPath: string;
  activeView: ActiveSectionView;
  onSelectView: (view: ActiveSectionView) => void;
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  userName?: string;
  userPhoto?: string | null;
  studentCode?: string;
  unreadCount?: number;
  lang: AppLang;
  onLangChange: (lang: AppLang) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenNotifications?: () => void;
  onOpenProfile?: () => void;
  onOpenStickers?: () => void;
  onSignOut?: () => void;
  onSignIn?: () => void;
}

export function PlatformNavigation({
  currentPath,
  activeView,
  onSelectView,
  onNavigate,
  isAuthenticated,
  isAdmin,
  userName,
  userPhoto,
  studentCode,
  unreadCount = 0,
  lang,
  onLangChange,
  darkMode,
  onToggleDarkMode,
  onOpenNotifications,
  onOpenProfile,
  onOpenStickers,
  onSignOut,
  onSignIn,
}: PlatformNavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  const t = UI_STRINGS[lang]?.nav || UI_STRINGS.ar.nav;
  const isRtl = lang === 'ar';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMemberDropdownOpen(false);
      }
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMemberDropdownOpen(false);
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navTabs: Array<{ view: ActiveSectionView; label: string; href: string }> = [
    { view: 'home', label: t.home, href: '/' },
    { view: 'courses', label: t.courses, href: '/courses' },
    { view: 'insights', label: t.insights, href: '/insights' },
    { view: 'standards', label: t.standards, href: '/standards' },
    { view: 'ai_hub', label: t.aiHub, href: '/ai-hub' },
  ];

  const isCoreRoute =
    currentPath === '/' ||
    currentPath === '/courses' ||
    currentPath === '/courses/' ||
    currentPath === '/insights' ||
    currentPath === '/insights/' ||
    currentPath === '/standards' ||
    currentPath === '/standards/' ||
    currentPath === '/ai-hub' ||
    currentPath === '/ai-hub/';

  function handleTabClick(view: ActiveSectionView) {
    onSelectView(view);
    setMobileMenuOpen(false);
    setMemberDropdownOpen(false);
    setLangDropdownOpen(false);
  }

  function handleRouteClick(path: string) {
    onNavigate(path);
    setMobileMenuOpen(false);
    setMemberDropdownOpen(false);
    setLangDropdownOpen(false);
  }

  const compactSignInLabel = lang === 'ar' ? 'دخول' : lang === 'fr' ? 'Entrer' : 'Sign in';

  return (
    <>
      <header
        className="sticky top-0 z-50 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800 no-print w-full"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          {/* Zone 1: Brand Wordmark + Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleTabClick('home');
            }}
            className={`flex items-center gap-2 sm:gap-2.5 cursor-pointer shrink-0 whitespace-nowrap min-w-0 ${
              isRtl ? 'text-right' : 'text-left'
            }`}
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-amber-400/30 shrink-0"
            />
            <span className="text-sm sm:text-base font-extrabold text-white tracking-tight ltr-inline">
              Safe Era
            </span>
          </a>

          {/* Zone 2: Core Dedicated View Tabs + Verification (Single Line) */}
          <nav
            aria-label={isRtl ? 'التنقل الرئيسي' : 'Main navigation'}
            className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-[11px] xl:text-xs font-semibold"
          >
            {navTabs.map((tab) => {
              const isActive = isCoreRoute && activeView === tab.view;
              return (
                <a
                  key={tab.view}
                  href={tab.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleTabClick(tab.view);
                  }}
                  className={`px-2.5 xl:px-3 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0B5D4B] text-white shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
            <a
              href="/verify"
              onClick={(e) => {
                e.preventDefault();
                handleRouteClick('/verify');
              }}
              className={`px-2.5 xl:px-3 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                currentPath === '/verify'
                  ? 'bg-[#0B5D4B] text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {t.verify}
            </a>
          </nav>

          {/* Zone 3: Language Switcher + Theme + Notifications + Account */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Multi-Language Switcher */}
            <div className="relative" ref={langDropdownRef}>
              <button
                type="button"
                onClick={() => setLangDropdownOpen((prev) => !prev)}
                aria-label={isRtl ? 'اختيار اللغة' : 'Language Selector'}
                aria-expanded={langDropdownOpen}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 min-h-[40px] sm:min-h-0 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="sm:hidden">{lang.toUpperCase()}</span>
                <span className="hidden sm:inline">
                  {lang === 'ar' ? 'العربية' : lang === 'en' ? 'EN' : 'FR'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
              </button>

              {langDropdownOpen && (
                <div
                  className={`absolute ${
                    isRtl ? 'left-0' : 'right-0'
                  } top-full mt-2 w-40 rounded-xl bg-[#111C2E] border border-slate-700 p-1.5 shadow-2xl z-50 space-y-1`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('ar');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-right px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'ar'
                        ? 'bg-[#0B5D4B] text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>العربية (AR)</span>
                    {lang === 'ar' && <span className="text-amber-300 text-[10px]">✓</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('en');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'en'
                        ? 'bg-[#0B5D4B] text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>English (EN)</span>
                    {lang === 'en' && <span className="text-amber-300 text-[10px]">✓</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('fr');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'fr'
                        ? 'bg-[#0B5D4B] text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>Français (FR)</span>
                    {lang === 'fr' && <span className="text-amber-300 text-[10px]">✓</span>}
                  </button>
                </div>
              )}
            </div>

            {/* Theme Toggle Icon (hidden on < sm when authenticated to preserve 360px header fit; accessible in drawer) */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? t.lightMode : t.darkMode}
              title={darkMode ? t.lightMode : t.darkMode}
              className={`${
                isAuthenticated ? 'hidden sm:flex' : 'flex'
              } items-center justify-center p-2 min-w-[38px] min-h-[40px] sm:min-w-0 sm:min-h-0 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0`}
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-300" />
              )}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-1.5 sm:gap-2 relative" ref={dropdownRef}>
                {/* Notifications Bell */}
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label={t.notifications}
                    className="relative flex items-center justify-center p-2 min-w-[38px] min-h-[40px] sm:min-w-0 sm:min-h-0 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold text-white flex items-center justify-center font-mono-num">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                )}

                {/* Member Dropdown Trigger */}
                <button
                  type="button"
                  onClick={() => setMemberDropdownOpen((prev) => !prev)}
                  aria-expanded={memberDropdownOpen}
                  aria-label={userName || 'Member'}
                  className="flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2.5 py-1.5 min-h-[40px] sm:min-h-0 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {userPhoto ? (
                    <img
                      src={userPhoto}
                      alt={userName || 'Member'}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-[#C89B3C] shrink-0"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#0B5D4B] text-amber-300 flex items-center justify-center text-xs font-bold shrink-0">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <span className="hidden sm:inline max-w-[96px] truncate text-slate-200">
                    {userName || 'Member'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>

                {/* Member Dropdown Menu */}
                {memberDropdownOpen && (
                  <div
                    className={`absolute ${
                      isRtl ? 'left-0' : 'right-0'
                    } top-full mt-2 w-64 rounded-2xl bg-[#111C2E] border border-slate-700 p-2 shadow-2xl z-50 space-y-1`}
                  >
                    <div
                      className={`px-3 py-2 border-b border-slate-800 mb-1 ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      <div className="text-xs font-bold text-white truncate">
                        {userName || 'Safe Era Member'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {t.idLabel}: {studentCode || 'SE'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTabClick('ai_hub')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Layers className="w-4 h-4 text-emerald-400" />
                      <span>{t.aiHub}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/dashboard')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Home className="w-4 h-4 text-emerald-400" />
                      <span>{t.dashboardMain}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/dashboard/certificates')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <FileCheck2 className="w-4 h-4 text-amber-400" />
                      <span>{t.certVault}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/dashboard/progress')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Compass className="w-4 h-4 text-sky-400" />
                      <span>{t.learningProgress}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/dashboard/cv-builder')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <FileText className="w-4 h-4 text-emerald-400" />
                      <span>{isRtl ? 'منشئ السيرة الذاتية ATS' : 'CV Builder'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/career-profile')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Briefcase className="w-4 h-4 text-sky-400" />
                      <span>{isRtl ? 'الملف المهني وتقييم السيرة' : 'Career Profile'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/careers')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Target className="w-4 h-4 text-emerald-400" />
                      <span>{isRtl ? 'مركز المسار المهني' : 'Career Center Hub'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/jobs')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Briefcase className="w-4 h-4 text-amber-300" />
                      <span>{isRtl ? 'وظائف السلامة والصحة المهنية' : 'HSE Job Board'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/talent')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Users className="w-4 h-4 text-sky-300" />
                      <span>{isRtl ? 'دليل الكفاءات المعتمدة' : 'HSE Talent Pool'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/employer')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Building2 className="w-4 h-4 text-amber-400" />
                      <span>{isRtl ? 'بوابة أصحاب الأعمال' : 'Employer Portal'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRouteClick('/skill-passport')}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <HardHat className="w-4 h-4 text-amber-300" />
                      <span>{t.helmetPassport}</span>
                    </button>

                    {onOpenStickers && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenStickers();
                          setMemberDropdownOpen(false);
                        }}
                        className={`w-full ${
                          isRtl ? 'text-right' : 'text-left'
                        } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-300" />
                        <span>{t.myStickers}</span>
                      </button>
                    )}

                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenProfile();
                          setMemberDropdownOpen(false);
                        }}
                        className={`w-full ${
                          isRtl ? 'text-right' : 'text-left'
                        } px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                      >
                        <UserCog className="w-4 h-4 text-slate-300" />
                        <span>{t.profileSettings}</span>
                      </button>
                    )}

                    {isAdmin && (
                      <div className="pt-1 mt-1 border-t border-slate-800 space-y-1">
                        <div
                          className={`px-3 py-1 text-[10px] font-bold text-amber-400 uppercase ${
                            isRtl ? 'text-right' : 'text-left'
                          }`}
                        >
                          {t.adminTools}
                        </div>
                        <button
                          type="button"
                          data-testid="nav-publisher-settings-btn"
                          onClick={() => handleRouteClick('/admin/publisher-settings')}
                          className={`w-full ${
                            isRtl ? 'text-right' : 'text-left'
                          } px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-colors flex items-center justify-between cursor-pointer`}
                        >
                          <div className="flex items-center gap-2">
                            <Share2 className="w-4 h-4 text-emerald-400" />
                            <span>{isRtl ? 'اتصالات وقنوات النشر' : 'Publisher Connections'}</span>
                          </div>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold">
                            OWNER
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRouteClick('/admin/launch-monitor')}
                          className={`w-full ${
                            isRtl ? 'text-right' : 'text-left'
                          } px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-2 cursor-pointer`}
                        >
                          <Sliders className="w-4 h-4" />
                          <span>{t.launchMonitor}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRouteClick('/admin/jobs-monitor')}
                          className={`w-full ${
                            isRtl ? 'text-right' : 'text-left'
                          } px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-2 cursor-pointer`}
                        >
                          <Briefcase className="w-4 h-4" />
                          <span>{isRtl ? 'مراقبة محرك الوظائف' : 'Jobs Intelligence Monitor'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRouteClick('/admin/test-data')}
                          className={`w-full ${
                            isRtl ? 'text-right' : 'text-left'
                          } px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-2 cursor-pointer`}
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>{t.testDataset}</span>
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
                          className={`w-full ${
                            isRtl ? 'text-right' : 'text-left'
                          } px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/50 transition-colors flex items-center gap-2 cursor-pointer`}
                        >
                          <LogOut className="w-4 h-4" />
                          <span>{t.signOut}</span>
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
                className="px-2.5 sm:px-3.5 py-2 min-h-[40px] sm:min-h-0 rounded-xl bg-[#0B5D4B] hover:bg-[#047857] text-xs font-bold text-white cursor-pointer shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <span className="sm:hidden">{compactSignInLabel}</span>
                <span className="hidden sm:inline">{t.signIn}</span>
              </button>
            )}

            {/* Mobile Menu Toggle (>=44x44px touch target) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.closeMenu : isRtl ? 'فتح القائمة' : 'Menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              data-testid="mobile-menu-toggle"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:text-white cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={isRtl ? 'قائمة التنقل' : 'Navigation menu'}
          className="fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-md lg:hidden flex flex-col pt-20 px-4 sm:px-6 pb-8 space-y-2.5 overflow-y-auto overflow-x-hidden"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {navTabs.map((tab) => {
            const isActive = isCoreRoute && activeView === tab.view;
            return (
              <a
                key={tab.view}
                href={tab.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleTabClick(tab.view);
                }}
                className={`w-full min-h-[44px] flex items-center ${
                  isRtl ? 'text-right justify-start' : 'text-left justify-start'
                } px-4 py-3 rounded-xl text-sm font-bold border transition-colors ${
                  isActive
                    ? 'bg-[#0B5D4B] text-white border-[#0B5D4B]'
                    : 'bg-slate-900 text-white border-slate-800'
                }`}
              >
                {tab.label}
              </a>
            );
          })}

          <a
            href="/verify"
            onClick={(e) => {
              e.preventDefault();
              handleRouteClick('/verify');
            }}
            className={`w-full min-h-[44px] flex items-center ${
              isRtl ? 'text-right justify-start' : 'text-left justify-start'
            } px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.verify}
          </a>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="sm:hidden w-full min-h-[44px] flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900 text-sm font-bold text-slate-200 border border-slate-800"
            >
              <span>{darkMode ? t.lightMode : t.darkMode}</span>
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-300" />
              )}
            </button>
          )}

          {isAuthenticated && (
            <>
              <div
                className={`pt-3 pb-1 text-xs font-bold text-amber-400 ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              >
                {t.memberArea}
              </div>
              <button
                type="button"
                onClick={() => handleRouteClick('/dashboard')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-[#0B5D4B] text-sm font-bold text-white`}
              >
                {t.dashboardMain}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/dashboard/certificates')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {t.certVault}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/dashboard/progress')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {t.learningProgress}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/dashboard/cv-builder')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'منشئ السيرة الذاتية ATS' : 'CV Builder'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/career-profile')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'الملف المهني وتقييم السيرة' : 'Career Profile'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/careers')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'مركز المسار المهني' : 'Career Center Hub'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/jobs')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'وظائف HSE' : 'HSE Job Board'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/talent')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'دليل الكفاءات' : 'HSE Talent Pool'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/employer')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {isRtl ? 'بوابة أصحاب الأعمال' : 'Employer Portal'}
              </button>
              <button
                type="button"
                onClick={() => handleRouteClick('/skill-passport')}
                className={`w-full ${
                  isRtl ? 'text-right' : 'text-left'
                } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {t.helmetPassport}
              </button>
              {isAdmin && (
                <>
                  <div
                    className={`pt-3 pb-1 text-xs font-bold text-amber-400 ${
                      isRtl ? 'text-right' : 'text-left'
                    }`}
                  >
                    {t.adminTools}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRouteClick('/admin/publisher-settings')}
                    className={`w-full ${
                      isRtl ? 'text-right' : 'text-left'
                    } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-emerald-400 border border-emerald-500/30 flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-2">
                      <Share2 className="w-4 h-4" />
                      <span>{isRtl ? 'اتصالات وقنوات النشر' : 'Publisher Connections'}</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold">
                      OWNER
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRouteClick('/admin/launch-monitor')}
                    className={`w-full ${
                      isRtl ? 'text-right' : 'text-left'
                    } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
                  >
                    {t.launchMonitor}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRouteClick('/admin/jobs-monitor')}
                    className={`w-full ${
                      isRtl ? 'text-right' : 'text-left'
                    } px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
                  >
                    {isRtl ? 'مراقبة محرك الوظائف' : 'Jobs Intelligence Monitor'}
                  </button>
                </>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-4 w-full min-h-[44px] py-3 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 border border-slate-700"
          >
            {t.closeMenu}
          </button>
        </div>
      )}
    </>
  );
}
