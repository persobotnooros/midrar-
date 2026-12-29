import {
  BookOpen,
  Calendar,
  Compass,
  Heart,
  Home,
  Info,
  LayoutGrid,
  ListChecks,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { APP_RELEASE_DATE, APP_VERSION } from '../constants/appInfo';
import type { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenAbout: () => void;
}

const DESKTOP_NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'quran', label: 'القرآن', icon: BookOpen },
  { id: 'khatma', label: 'الختمة', icon: LayoutGrid },
  { id: 'fasting', label: 'الصيام', icon: Calendar },
  { id: 'adhkar', label: 'الأذكار', icon: Heart },
  { id: 'qibla', label: 'القبلة', icon: Compass },
  { id: 'habits', label: 'العادات', icon: ListChecks },
];

const MOBILE_PRIMARY_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'quran', label: 'القرآن', icon: BookOpen },
  { id: 'khatma', label: 'الختمة', icon: LayoutGrid },
  { id: 'fasting', label: 'الصيام', icon: Calendar },
];

const MOBILE_MORE_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
  { id: 'adhkar', label: 'الأذكار والمسبحة', icon: Heart },
  { id: 'qibla', label: 'بوصلة القبلة', icon: Compass },
  { id: 'habits', label: 'العادات والحديث', icon: ListChecks },
];

export function Header({ activeTab, onSelectTab, theme, onToggleTheme, onOpenAbout }: HeaderProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const isMoreActive = MOBILE_MORE_ITEMS.some((i) => i.id === activeTab);

  const handleSelect = (tab: ActiveTab) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };

  const handleOpenAbout = () => {
    setMoreOpen(false);
    onOpenAbout();
  };

  return (
    <>
      {/* Clean single-row 3-zone top bar with safe-area clearance */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-[#f6f7f4]/90 pt-[env(safe-area-inset-top)] ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] backdrop-blur-md dark:border-emerald-900/50 dark:bg-[#04150f]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
          {/* Zone 1: Brand icon & wordmark */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg text-emerald-900 transition-colors hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200"
          >
            <img
              src="/pwa-192x192.png"
              alt="أيقونة مِدْرَار"
              width={32}
              height={32}
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 rounded-lg border border-amber-500/30 object-cover shadow-sm"
            />
            <span className="font-quran text-2xl font-bold leading-none">مِدْرَار</span>
          </button>

          {/* Zone 2: Concise single-line desktop nav links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-semibold"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded ${
                    isActive
                      ? 'text-emerald-900 dark:text-amber-300'
                      : 'text-emerald-950/65 hover:text-emerald-950 dark:text-emerald-100/70 dark:hover:text-emerald-50'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-amber-600 dark:bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: About & Theme toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAbout}
              aria-label="عن التطبيق والمطوّر"
              title="عن التطبيق والمطوّر"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-emerald-950/12 bg-white text-emerald-900 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#08241a] dark:text-emerald-200 dark:hover:bg-[#0d3326] dark:hover:text-amber-300"
            >
              <Info className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-emerald-950/12 bg-white text-emerald-900 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#08241a] dark:text-amber-300 dark:hover:bg-[#0d3326]"
            >
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar with system navigation bar safe-area clearance */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-950/10 bg-[#f6f7f4]/95 pb-[env(safe-area-inset-bottom)] ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] backdrop-blur-md md:hidden dark:border-emerald-900/60 dark:bg-[#04150f]/95"
      >
        <div className="grid h-[60px] grid-cols-5 items-center">
          {MOBILE_PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-emerald-900 dark:text-amber-300'
                    : 'text-emerald-950/60 dark:text-emerald-100/60'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isMoreActive || moreOpen
                ? 'text-emerald-900 dark:text-amber-300'
                : 'text-emerald-950/60 dark:text-emerald-100/60'
            }`}
          >
            {moreOpen ? <X className="h-[20px] w-[20px]" /> : <ListChecks className="h-[20px] w-[20px]" />}
            <span className="whitespace-nowrap">المزيد</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/50 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl border-t border-emerald-950/10 bg-white pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] space-y-2 dark:border-emerald-800 dark:bg-[#072118]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-xs font-semibold text-emerald-950/60 dark:text-emerald-200/60">
              أقسام مِدْرَار الإضافية
            </p>
            {MOBILE_MORE_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'text-emerald-950 hover:bg-emerald-950/5 dark:text-emerald-50 dark:hover:bg-[#0d3326]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="border-t border-emerald-950/10 pt-2 dark:border-emerald-800/70">
              <button
                type="button"
                onClick={handleOpenAbout}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-950/5 dark:text-amber-300 dark:hover:bg-[#0d3326]"
              >
                <Info className="h-5 w-5" />
                <span>عن المطوّر والتطبيق</span>
              </button>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f6f7f4] px-4 py-2.5 text-xs text-emerald-950/70 dark:bg-[#04150f] dark:text-emerald-200/75">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium">رقم الإصدار:</span>
                  <span className="font-bold tabular-nums text-emerald-900 dark:text-amber-300" dir="ltr">
                    v{APP_VERSION}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-medium">تاريخ الإصدار:</span>
                  <span className="font-bold tabular-nums text-emerald-950 dark:text-emerald-100" dir="ltr">
                    {APP_RELEASE_DATE}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
