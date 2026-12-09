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
  Globe,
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
  lang: 'ar' | 'en' | 'fr';
  onLangChange: (lang: 'ar' | 'en' | 'fr') => void;
  onOpenNotifications?: () => void;
  onSignOut?: () => void;
  onSignIn?: () => void;
}

const translations = {
  ar: {
    brandSubtitle: 'منصة السلامة المهنية',
    home: 'الرئيسية / مركز المعرفة',
    podcasts: 'البودكاست والكورسات',
    standards: 'المواصفات والتحديثات',
    aiTools: 'المساعد والمولدات الذكية',
    verify: 'تحقق الشركات',
    dashboardMain: 'لوحة العضو الرئيسية',
    certVault: 'خزنة شهاداتي المعتمدة',
    learningProgress: 'تقدم التعلم والمسار المهني',
    helmetPassport: 'جواز خوذة السلامة الاستيكرات',
    launchMonitor: 'مراقبة الإطلاق',
    signOut: 'تسجيل الخروج',
    signIn: 'تسجيل الدخول / التسجيل',
    memberArea: 'لوحة العضو والشهادات',
    adminTools: 'أدوات الإدارة والتحكم',
    closeMenu: 'إغلاق القائمة',
    notifications: 'الإشعارات',
  },
  en: {
    brandSubtitle: 'Safety & Health Platform',
    home: 'Home / Knowledge Center',
    podcasts: 'Podcasts & Courses',
    standards: 'Standards & Updates',
    aiTools: 'AI Assistant & Tools',
    verify: 'Company Verification',
    dashboardMain: 'Member Dashboard',
    certVault: 'Certified Certificate Vault',
    learningProgress: 'Learning Progress & Career Path',
    helmetPassport: 'Safety Helmet Passport',
    launchMonitor: 'Launch Monitor',
    signOut: 'Sign Out',
    signIn: 'Sign In / Register',
    memberArea: 'Member Area & Certificates',
    adminTools: 'Administration & Control',
    closeMenu: 'Close Menu',
    notifications: 'Notifications',
  },
  fr: {
    brandSubtitle: 'Plateforme de Sécurité',
    home: 'Accueil / Centre de Savoir',
    podcasts: 'Podcasts & Cours',
    standards: 'Normes & Mises à jour',
    aiTools: 'Assistant IA & Outils',
    verify: 'Vérification Entreprises',
    dashboardMain: 'Tableau de Bord Membre',
    certVault: 'Coffre de Certificats',
    learningProgress: 'Progression d\'Apprentissage',
    helmetPassport: 'Passeport Casque de Sécurité',
    launchMonitor: 'Moniteur de Lancement',
    signOut: 'Se Déconnecter',
    signIn: 'Connexion / Inscription',
    memberArea: 'Espace Membre & Certificats',
    adminTools: 'Administration & Contrôle',
    closeMenu: 'Fermer le Menu',
    notifications: 'Notifications',
  },
};

export function PlatformNavigation({
  currentPath,
  onNavigate,
  isAuthenticated,
  isAdmin,
  userName,
  userPhoto,
  studentCode,
  unreadCount = 0,
  lang,
  onLangChange,
  onOpenNotifications,
  onSignOut,
  onSignIn,
}: PlatformNavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  const isDashboardArea = currentPath.startsWith('/dashboard');
  const t = translations[lang] || translations.ar;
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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dashboardNavItems = [
    { label: lang === 'ar' ? 'الرئيسية / نظرة عامة' : lang === 'fr' ? 'Accueil / Aperçu' : 'Home / Overview', path: '/dashboard', icon: Home },
    { label: t.certVault, path: '/dashboard/certificates', icon: FileCheck2 },
    { label: t.learningProgress, path: '/dashboard/progress', icon: Compass },
    { label: t.helmetPassport, path: '/skill-passport', icon: HardHat },
    { label: lang === 'ar' ? 'استيكرات الخوذة' : lang === 'fr' ? 'Autocollants Casque' : 'Helmet Stickers', path: '/my-stickers', icon: Layers },
  ];

  const adminNavItems = [
    { label: t.launchMonitor, path: '/admin/launch-monitor', icon: Sliders },
    { label: lang === 'ar' ? 'بيانات الاختبار' : lang === 'fr' ? 'Données Test' : 'Test Dataset', path: '/admin/test-data', icon: ShieldCheck },
  ];

  const getBreadcrumbs = () => {
    const parts = currentPath.split('/').filter(Boolean);
    const homeLabel = lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home';
    const crumbs: Array<{ label: string; path: string }> = [{ label: homeLabel, path: '/' }];

    if (parts[0] === 'dashboard') {
      crumbs.push({ label: t.dashboardMain, path: '/dashboard' });
      if (parts[1] === 'certificates') crumbs.push({ label: t.certVault, path: '/dashboard/certificates' });
      if (parts[1] === 'progress') crumbs.push({ label: t.learningProgress, path: '/dashboard/progress' });
    } else if (parts[0] === 'verify') {
      crumbs.push({ label: t.verify, path: '/verify' });
    } else if (parts[0] === 'profile') {
      crumbs.push({ label: lang === 'ar' ? 'الملف الشخصي العام' : lang === 'fr' ? 'Profil Public' : 'Public Profile', path: currentPath });
    } else if (parts[0] === 'member') {
      crumbs.push({ label: lang === 'ar' ? 'سجل العضوية' : lang === 'fr' ? 'Registre de Membre' : 'Member Record', path: currentPath });
    } else if (parts[0] === 'certificate') {
      crumbs.push({ label: lang === 'ar' ? 'التحقق من الشهادة' : lang === 'fr' ? 'Vérification de Certificat' : 'Certificate Verification', path: currentPath });
    } else if (parts[0] === 'admin') {
      crumbs.push({ label: t.adminTools, path: currentPath });
    }
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          
          {/* Brand Logo + Core Nav Links (Max 5 items) */}
          <div className="flex items-center gap-6 xl:gap-8">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`flex items-center gap-2.5 cursor-pointer shrink-0 ${isRtl ? 'text-right' : 'text-left'}`}
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shadow-xs"
              />
              <div>
                <div className="text-sm font-extrabold text-white leading-tight">Safe Era</div>
                <div className="text-[10px] text-[#C89B3C] font-semibold leading-tight">{t.brandSubtitle}</div>
              </div>
            </button>

            {/* Desktop Core Nav Links */}
            <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className={`px-3 py-2 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  currentPath === '/' ? 'bg-[#0B5D4B] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {t.home}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#catalog')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.podcasts}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#standards')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.standards}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/#ai-room')}
                className="px-3 py-2 rounded-lg whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.aiTools}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/verify')}
                className={`px-3 py-2 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  currentPath === '/verify' ? 'bg-[#0B5D4B] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {t.verify}
              </button>
            </nav>
          </div>

          {/* Right/Left Controls: Language Switcher + Notifications + Member Controls */}
          <div className="flex items-center gap-2.5">
            
            {/* Language Switcher Dropdown */}
            <div className="relative" ref={langDropdownRef}>
              <button
                type="button"
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                aria-label="Language Selector"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-amber-400" />
                <span className="uppercase">{lang}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {langDropdownOpen && (
                <div className={`absolute ${isRtl ? 'left-0' : 'right-0'} top-full mt-2 w-36 rounded-xl bg-[#111C2E] border border-slate-800 p-1.5 shadow-2xl z-50 space-y-1`}>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('ar');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-right px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'ar' ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>العربية</span>
                    {lang === 'ar' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('en');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'en' ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>English</span>
                    {lang === 'en' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLangChange('fr');
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                      lang === 'fr' ? 'bg-[#0B5D4B] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>Français</span>
                    {lang === 'fr' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                  </button>
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 relative" ref={dropdownRef}>
                {/* Notifications Bell */}
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label={t.notifications}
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

                {/* Member Dropdown Trigger */}
                <button
                  type="button"
                  onClick={() => setMemberDropdownOpen(!memberDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {userPhoto ? (
                    <img src={userPhoto} alt={userName || 'Member'} className="w-6 h-6 rounded-full object-cover border border-[#C89B3C]" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#0B5D4B] text-amber-300 flex items-center justify-center text-xs font-bold">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <span className="max-w-[100px] truncate text-slate-200">{userName || 'Member'}</span>
                  {studentCode && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[10px] font-mono text-amber-300 border border-amber-400/30">
                      {studentCode}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Member Dropdown Menu */}
                {memberDropdownOpen && (
                  <div className={`absolute ${isRtl ? 'left-0' : 'right-0'} top-full mt-2 w-64 rounded-2xl bg-[#111C2E] border border-slate-800 p-2 shadow-2xl z-50 space-y-1`}>
                    <div className={`px-3 py-2 border-b border-slate-800/80 mb-1 ${isRtl ? 'text-right' : 'text-left'}`}>
                      <div className="text-xs font-bold text-white truncate">{userName || 'Safe Era Member'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {studentCode || 'SE'}</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard');
                        setMemberDropdownOpen(false);
                      }}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Home className="w-4 h-4 text-emerald-400" />
                      <span>{t.dashboardMain}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard/certificates');
                        setMemberDropdownOpen(false);
                      }}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <FileCheck2 className="w-4 h-4 text-amber-400" />
                      <span>{t.certVault}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/dashboard/progress');
                        setMemberDropdownOpen(false);
                      }}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Compass className="w-4 h-4 text-sky-400" />
                      <span>{t.learningProgress}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/skill-passport');
                        setMemberDropdownOpen(false);
                      }}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0B5D4B] hover:text-white transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <HardHat className="w-4 h-4 text-amber-300" />
                      <span>{t.helmetPassport}</span>
                    </button>

                    {isAdmin && (
                      <div className="pt-1 mt-1 border-t border-slate-800">
                        <div className={`px-3 py-1 text-[10px] font-bold text-amber-400 uppercase ${isRtl ? 'text-right' : 'text-left'}`}>{t.adminTools}</div>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('/admin/launch-monitor');
                            setMemberDropdownOpen(false);
                          }}
                          className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-2 cursor-pointer`}
                        >
                          <Sliders className="w-4 h-4" />
                          <span>{t.launchMonitor}</span>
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
                          className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/50 transition-colors flex items-center gap-2 cursor-pointer`}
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
                className="px-4 py-2 rounded-xl bg-[#0B5D4B] hover:bg-[#047857] text-xs font-bold text-white cursor-pointer shadow-sm transition-colors whitespace-nowrap"
              >
                {t.signIn}
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
              className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className={`fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-md lg:hidden flex flex-col pt-24 px-6 space-y-3`} dir={isRtl ? 'rtl' : 'ltr'}>
          <button
            type="button"
            onClick={() => {
              onNavigate('/');
              setMobileMenuOpen(false);
            }}
            className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.home}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#catalog');
              setMobileMenuOpen(false);
            }}
            className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.podcasts}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#standards');
              setMobileMenuOpen(false);
            }}
            className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.standards}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/#ai-room');
              setMobileMenuOpen(false);
            }}
            className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.aiTools}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/verify');
              setMobileMenuOpen(false);
            }}
            className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
          >
            {t.verify}
          </button>

          {isAuthenticated && (
            <>
              <div className={`pt-2 pb-1 text-xs font-bold text-amber-400 ${isRtl ? 'text-right' : 'text-left'}`}>{t.memberArea}</div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-[#0B5D4B] text-sm font-bold text-white`}
              >
                {t.dashboardMain}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/certificates');
                  setMobileMenuOpen(false);
                }}
                className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {t.certVault}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/dashboard/progress');
                  setMobileMenuOpen(false);
                }}
                className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-4 py-3.5 rounded-xl bg-slate-900 text-sm font-bold text-white border border-slate-800`}
              >
                {t.learningProgress}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-6 w-full py-3 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
          >
            {t.closeMenu}
          </button>
        </div>
      )}

      {/* Breadcrumbs Bar */}
      {breadcrumbs.length > 1 && (
        <div className="bg-[#111C2E] border-b border-slate-800 px-4 sm:px-6 py-2.5 text-xs text-slate-400" dir={isRtl ? 'rtl' : 'ltr'}>
          <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
            {breadcrumbs.map((crumb, idx) => (
              <div key={crumb.path} className="flex items-center gap-2 shrink-0">
                {idx > 0 && <ChevronRight className={`w-3.5 h-3.5 text-slate-600 ${isRtl ? 'rotate-180' : ''}`} />}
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

      {/* Dashboard Sidebar Layout Wrapper */}
      {isDashboardArea && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir={isRtl ? 'rtl' : 'ltr'}>
          <aside className="lg:col-span-3 rounded-2xl bg-[#111C2E] border border-slate-800 p-4 space-y-2 shrink-0">
            <div className={`text-[11px] font-bold text-slate-400 uppercase px-3 py-2 ${isRtl ? 'text-right' : 'text-left'}`}>
              {lang === 'ar' ? 'مسار لوحة العضو المهنية' : lang === 'fr' ? 'Parcours Professionnel' : 'Professional Member Path'}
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
                <div className={`text-[11px] font-bold text-amber-400 uppercase px-3 pt-4 pb-2 ${isRtl ? 'text-right' : 'text-left'}`}>
                  {t.adminTools}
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
