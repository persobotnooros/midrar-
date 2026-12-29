import {
  Archive,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getSurahForPage } from '../data/quran';
import type {
  KhatmaGoalPreset,
  KhatmaRecord,
  KhatmaSettings,
  QuranReminderPrefs,
} from '../types';
import {
  TOTAL_MUSHAF_PAGES,
  computeKhatmaStats,
  getJuzForPage,
  getPagesInJuz,
  getReadingActivitySeries,
  getTodayReadingSummary,
} from '../utils/khatmaEngine';
import { getDateKey } from '../utils/prayerMath';

interface KhatmaTrackerViewProps {
  now: Date;
  settings: KhatmaSettings;
  onSelectActiveKhatma: (id: string) => void;
  onCreateKhatma: (name: string, preset: KhatmaGoalPreset, customDate?: string) => void;
  onArchiveKhatma: (id: string) => void;
  onDeleteKhatma: (id: string) => void;
  onUpdateGoal: (preset: KhatmaGoalPreset, customDate?: string) => void;
  onMarkPage: (input: {
    pageNumber: number;
    status: 'unread' | 'partial' | 'read';
    startAyah?: number;
    endAyah?: number;
    versesReadCount?: number;
    durationMinutes?: number;
  }) => void;
  onMarkRange: (startPage: number, endPage: number, durationMinutes?: number) => void;
  onUpdateReminders: (patch: Partial<QuranReminderPrefs>) => void;
  onOpenSurahInReader: (surahNumber: number) => void;
}

type KhatmaSubTab = 'map' | 'stats' | 'manage';

export function KhatmaTrackerView({
  now,
  settings,
  onSelectActiveKhatma,
  onCreateKhatma,
  onArchiveKhatma,
  onDeleteKhatma,
  onUpdateGoal,
  onMarkPage,
  onMarkRange,
  onUpdateReminders,
  onOpenSurahInReader,
}: KhatmaTrackerViewProps) {
  const [subTab, setSubTab] = useState<KhatmaSubTab>('map');
  const [selectedJuz, setSelectedJuz] = useState<number | 'all'>('all');
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [rangeStart, setRangeStart] = useState<string>('');
  const [rangeEnd, setRangeEnd] = useState<string>('');
  const [rangeDuration, setRangeDuration] = useState<string>('');
  const [partialStartAyah, setPartialStartAyah] = useState<string>('1');
  const [partialEndAyah, setPartialEndAyah] = useState<string>('5');
  const [logError, setLogError] = useState<string | null>(null);
  const [chartWindow, setChartWindow] = useState<7 | 30>(7);

  // Create new khatma form
  const [newName, setNewName] = useState('');
  const [newPreset, setNewPreset] = useState<KhatmaGoalPreset>(30);
  const [newCustomDate, setNewCustomDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const todayKey = getDateKey(now);
  const activeKhatma: KhatmaRecord =
    settings.khatmas.find((k) => k.id === settings.activeKhatmaId) ?? settings.khatmas[0];

  const stats = useMemo(
    () => computeKhatmaStats(activeKhatma, settings.sessions, now),
    [activeKhatma, settings.sessions, now]
  );

  const todaySummary = useMemo(
    () => getTodayReadingSummary(activeKhatma, settings.sessions, todayKey),
    [activeKhatma, settings.sessions, todayKey]
  );

  const activitySeries = useMemo(
    () => getReadingActivitySeries(activeKhatma, chartWindow, now),
    [activeKhatma, chartWindow, now]
  );

  const maxActivityPages = Math.max(1, ...activitySeries.map((p) => p.pages));

  const visiblePages = useMemo(() => {
    if (selectedJuz === 'all') {
      return Array.from({ length: TOTAL_MUSHAF_PAGES }, (_, i) => i + 1);
    }
    return getPagesInJuz(selectedJuz);
  }, [selectedJuz]);

  const selectedPageProgress = activeKhatma.pageProgress[selectedPage];
  const selectedPageSurah = getSurahForPage(selectedPage);
  const selectedPageJuz = getJuzForPage(selectedPage);

  const activeKhatmasList = settings.khatmas.filter((k) => !k.isArchived);
  const archivedKhatmasList = settings.khatmas.filter((k) => k.isArchived);

  const handleQuickLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseInt(rangeStart, 10);
    const end = rangeEnd.trim() ? parseInt(rangeEnd, 10) : s;
    if (Number.isNaN(s) || s < 1 || s > TOTAL_MUSHAF_PAGES) {
      setLogError('يرجى إدخال رقم صفحة صحيح بين 1 و 604.');
      return;
    }
    if (Number.isNaN(end) || end < 1 || end > TOTAL_MUSHAF_PAGES) {
      setLogError('يرجى إدخال نهاية نطاق صحيحة بين 1 و 604.');
      return;
    }
    setLogError(null);
    const dur = rangeDuration.trim() ? Math.max(1, parseInt(rangeDuration, 10) || 0) : undefined;
    if (s === end) {
      onMarkPage({ pageNumber: s, status: 'read', durationMinutes: dur });
      setSelectedPage(s);
    } else {
      onMarkRange(s, end, dur);
      setSelectedPage(Math.max(s, end));
    }
    setRangeStart('');
    setRangeEnd('');
    setRangeDuration('');
  };

  const handleSavePartial = () => {
    const startA = Math.max(1, parseInt(partialStartAyah, 10) || 1);
    const endA = Math.max(startA, parseInt(partialEndAyah, 10) || startA);
    onMarkPage({
      pageNumber: selectedPage,
      status: 'partial',
      startAyah: startA,
      endAyah: endA,
      versesReadCount: endA - startA + 1,
    });
  };

  const handleCreateKhatmaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateKhatma(newName.trim(), newPreset, newPreset === 'custom' ? newCustomDate : undefined);
    setNewName('');
  };

  const handleToggleReminder = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onUpdateReminders({ enabled: !settings.reminders.enabled });
      setNotifFeedback('تم حفظ إعدادات التذكير محلياً.');
      return;
    }
    if (Notification.permission === 'granted' || settings.reminders.enabled) {
      onUpdateReminders({ enabled: !settings.reminders.enabled });
      setNotifFeedback(!settings.reminders.enabled ? 'تم تفعيل تذكيرات الورد اليومي.' : 'تم إيقاف التذكيرات.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateReminders({ enabled: true });
      setNotifFeedback('تم تفعيل الإشعارات بنجاح.');
    } else {
      setNotifFeedback('لم يُمنح إذن الإشعارات من المتصفح.');
    }
  };

  const formatEstDate = (d: Date | null) => {
    if (!d) return 'سجّل قراءتك لحساب الموعد المتوقع';
    return new Intl.DateTimeFormat('ar-TN', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  };

  return (
    <div className="space-y-6">
      {/* Header & Khatma Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
            متتبع ختمة القرآن الكريم
          </h1>
          <p className="text-sm text-emerald-950/70 dark:text-emerald-100/70">
            تتبّع جميع صفحات المصحف (604 صفحة) حتى لو قرأت بترتيب عشوائي، دون تكرار أو فقدان للسجل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor="active-khatma-select" className="sr-only">
              الختمة النشطة
            </label>
            <select
              id="active-khatma-select"
              value={activeKhatma.id}
              onChange={(e) => onSelectActiveKhatma(e.target.value)}
              className="h-10 appearance-none rounded-xl border border-emerald-950/15 bg-white pe-8 ps-3 text-xs font-bold text-emerald-950 dark:border-emerald-800 dark:bg-[#072118] dark:text-amber-300"
            >
              {activeKhatmasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-950/55 dark:text-amber-300/70" />
          </div>

          <div role="tablist" aria-label="أقسام الختمة" className="flex gap-1 rounded-xl bg-emerald-950/5 p-1 dark:bg-[#072118]">
            {(
              [
                ['map', 'خريطة 604'],
                ['stats', 'التقدير والتقارير'],
                ['manage', 'الختمات والتذكيرات'],
              ] as Array<[KhatmaSubTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={subTab === id}
                onClick={() => setSubTab(id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  subTab === id
                    ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                    : 'text-emerald-950/75 dark:text-emerald-100/75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Congratulation Banner when Complete */}
      {stats.remainingPages === 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/60 bg-amber-50 p-5 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100"
        >
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
          <div className="space-y-1">
            <h2 className="text-base font-bold">مبارك! أتممت ختمة «{activeKhatma.name}» كاملة</h2>
            <p className="text-xs leading-6">
              تقبّل الله منك وجعل القرآن ربيع قلبك ونور صدرك. يمكنك أرشفة هذه الختمة وبدء ختمة جديدة من تبويب «الختمات والتذكيرات».
            </p>
          </div>
        </div>
      )}

      {/* Flat KPI Strip */}
      <section className="grid grid-cols-2 gap-4 rounded-2xl border border-emerald-950/10 bg-white p-5 lg:grid-cols-5 dark:border-emerald-900/50 dark:bg-[#072118]">
        <div>
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">الصفحات المقروءة</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
            {stats.readPages} من {TOTAL_MUSHAF_PAGES}
          </p>
        </div>
        <div>
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">نسبة الإنجاز</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
            {stats.percentComplete}%
          </p>
        </div>
        <div>
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">المتبقي للختمة</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
            {stats.remainingPages} صفحة
          </p>
        </div>
        <div>
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">السور المُزارة</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
            {stats.surahsVisited} سورة
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1">
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">الإتمام المتوقع (تقدير)</p>
          <p className="mt-1 text-sm font-bold text-emerald-900 dark:text-amber-200">
            {formatEstDate(stats.estimatedCompletionDate)}
          </p>
        </div>
      </section>

      {/* Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-900/50">
        <div
          className="h-full origin-right bg-emerald-700 transition-transform duration-300 dark:bg-amber-400"
          style={{ transform: `scaleX(${stats.percentComplete / 100})` }}
        />
      </div>

      {/* SUBTAB 1: 604-PAGE VISUAL MAP + RANDOM LOGGER */}
      {subTab === 'map' && (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* 604 Pages Interactive Grid */}
          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-5 lg:col-span-8 dark:border-emerald-900/50 dark:bg-[#072118]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-950/70 dark:text-emerald-200/70">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-700 dark:bg-emerald-500" />
                  مقروءة ({stats.readPages})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-amber-500/70" />
                  جزئية ({stats.partialPages})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-emerald-950/20 bg-emerald-950/5 dark:border-emerald-800 dark:bg-[#04150f]" />
                  غير مقروءة ({stats.unreadPages})
                </span>
              </div>

              <div className="relative">
                <label htmlFor="juz-filter" className="sr-only">
                  تصفية حسب الجزء
                </label>
                <select
                  id="juz-filter"
                  value={selectedJuz === 'all' ? 'all' : String(selectedJuz)}
                  onChange={(e) =>
                    setSelectedJuz(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="h-9 appearance-none rounded-lg border border-emerald-950/15 bg-[#f6f7f4] pe-7 ps-3 text-xs font-semibold text-emerald-950 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
                >
                  <option value="all">جميع الصفحات (604)</option>
                  {Array.from({ length: 30 }, (_, i) => (
                    <option key={i + 1} value={String(i + 1)}>
                      الجزء {i + 1}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-950/55 dark:text-emerald-200/60" />
              </div>
            </div>

            <div
              data-testid="mushaf-page-map"
              className="grid max-h-[440px] grid-cols-8 gap-1 overflow-y-auto p-1 sm:grid-cols-12 md:grid-cols-[repeat(16,minmax(0,1fr))]"
            >
              {visiblePages.map((pageNum) => {
                const prog = activeKhatma.pageProgress[pageNum];
                const isSelected = selectedPage === pageNum;
                const isRead = prog?.status === 'read';
                const isPartial = prog?.status === 'partial';
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setSelectedPage(pageNum);
                      if (prog?.startAyah) setPartialStartAyah(String(prog.startAyah));
                      if (prog?.endAyah) setPartialEndAyah(String(prog.endAyah));
                    }}
                    aria-label={`صفحة ${pageNum} — ${isRead ? 'مقروءة' : isPartial ? 'قراءة جزئية' : 'غير مقروءة'}`}
                    className={`flex h-8 w-full items-center justify-center rounded text-[10px] font-semibold tabular-nums transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isSelected ? 'ring-2 ring-amber-500 scale-105 z-10' : ''
                    } ${
                      isRead
                        ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                        : isPartial
                        ? 'bg-amber-500 text-[#04150f]'
                        : 'bg-emerald-950/8 text-emerald-950/65 hover:bg-emerald-950/15 dark:bg-[#04150f] dark:text-emerald-100/60 dark:hover:bg-[#0d3326]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            {selectedJuz === 'all' && (
              <p className="text-center text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                مرّر داخل الشبكة لعرض جميع الصفحات حتى الصفحة 604، أو صفِّ حسب الجزء أعلاه.
              </p>
            )}
          </section>

          {/* Right Panel: Selected Page Inspector + Random Range Logger */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]">
              <div className="space-y-1 border-b border-emerald-950/10 pb-3 dark:border-emerald-900/50">
                <p className="text-xs text-amber-700 dark:text-amber-300 tabular-nums">
                  الجزء {selectedPageJuz} · سورة {selectedPageSurah.nameAr}
                </p>
                <h2 className="text-lg font-bold text-emerald-950 dark:text-white tabular-nums">
                  صفحة {selectedPage}
                </h2>
                <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
                  الحالة:{' '}
                  {selectedPageProgress?.status === 'read'
                    ? `مقروءة بالكامل (${selectedPageProgress.readDateKey ?? ''})`
                    : selectedPageProgress?.status === 'partial'
                    ? `قراءة جزئية (آية ${selectedPageProgress.startAyah ?? 1} إلى ${selectedPageProgress.endAyah ?? 1})`
                    : 'غير مقروءة بعد'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onMarkPage({ pageNumber: selectedPage, status: 'read' })}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-900 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>تأكيد القراءة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onMarkPage({ pageNumber: selectedPage, status: 'unread' })}
                  className="h-10 rounded-xl border border-emerald-950/15 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100"
                >
                  إعادة كغير مقروءة
                </button>
              </div>

              {/* Partial Page Verse Tracking */}
              <div className="space-y-2 border-t border-emerald-950/10 pt-3 dark:border-emerald-900/50">
                <p className="text-xs font-semibold text-emerald-950/75 dark:text-emerald-200/75">
                  تسجيل قراءة جزئية بالآيات:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="partial-from" className="sr-only">من آية</label>
                    <input
                      id="partial-from"
                      type="number"
                      min={1}
                      value={partialStartAyah}
                      onChange={(e) => setPartialStartAyah(e.target.value)}
                      placeholder="من آية"
                      className="h-9 w-full rounded-lg border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="partial-to" className="sr-only">إلى آية</label>
                    <input
                      id="partial-to"
                      type="number"
                      min={1}
                      value={partialEndAyah}
                      onChange={(e) => setPartialEndAyah(e.target.value)}
                      placeholder="إلى آية"
                      className="h-9 w-full rounded-lg border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSavePartial}
                  className="h-9 w-full rounded-lg border border-amber-500/60 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/30"
                >
                  حفظ قراءة جزئية للصفحة
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenSurahInReader(selectedPageSurah.number)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-950/8 text-xs font-bold text-emerald-900 hover:bg-emerald-950/12 dark:bg-[#0d3326] dark:text-amber-200"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>فتح سورة {selectedPageSurah.nameAr} في المصحف</span>
              </button>
            </div>

            {/* Quick Random Page / Range Logger */}
            <form
              onSubmit={handleQuickLogSubmit}
              className="space-y-3 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]"
            >
              <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                تسجيل سريع (صفحة أو نطاق عشوائي)
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  placeholder="من (1)"
                  aria-label="من صفحة"
                  className="h-10 rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                />
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  placeholder="إلى (اختياري)"
                  aria-label="إلى صفحة"
                  className="h-10 rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                />
                <input
                  type="number"
                  min={1}
                  value={rangeDuration}
                  onChange={(e) => setRangeDuration(e.target.value)}
                  placeholder="دقائق"
                  aria-label="مدة القراءة بالدقائق"
                  className="h-10 rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                />
              </div>
              {logError && <p className="text-xs text-red-700 dark:text-red-300">{logError}</p>}
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-emerald-900 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
              >
                إضافة إلى سجل الختمة
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* SUBTAB 2: ESTIMATION, GOALS & REPORTS */}
      {subTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Daily Reading Summary */}
            <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
              <h2 className="text-lg font-bold text-emerald-950 dark:text-white">ملخص وردك اليومي</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">صفحات اليوم</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
                    {todaySummary.pagesReadToday}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">الهدف اليومي</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                    {stats.requiredDailyPagesForGoal} صفحة
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">الآيات المسجّلة اليوم</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-emerald-950 dark:text-white">
                    {todaySummary.versesReadToday}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">المدة المسجّلة اليوم</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-emerald-950 dark:text-white">
                    {todaySummary.durationMinutesToday} د
                  </p>
                </div>
              </div>
              <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
                {todaySummary.goalAchieved
                  ? 'أتممت وردك اليومي المقرّر — بارك الله في همتك!'
                  : `السور المُزارة اليوم: ${todaySummary.surahsVisitedToday} · المتبقي للختمة: ${stats.remainingPages} صفحة.`}
              </p>
            </section>

            {/* Intelligent Khatma Estimation & Goal Presets */}
            <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
              <h2 className="text-lg font-bold text-emerald-950 dark:text-white">
                تقدير إتمام الختمة الذكي
              </h2>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-[#f6f7f4] p-3 dark:bg-[#04150f]">
                  <p className="text-[11px] text-emerald-950/60 dark:text-emerald-200/60">المعدل اليومي</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">{stats.averagePagesPerDay}</p>
                </div>
                <div className="rounded-xl bg-[#f6f7f4] p-3 dark:bg-[#04150f]">
                  <p className="text-[11px] text-emerald-950/60 dark:text-emerald-200/60">آخر 7 أيام</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">{stats.recentPagesPerDay7d}</p>
                </div>
                <div className="rounded-xl bg-[#f6f7f4] p-3 dark:bg-[#04150f]">
                  <p className="text-[11px] text-emerald-950/60 dark:text-emerald-200/60">أسبوعياً</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">{stats.averagePagesPerWeek}</p>
                </div>
              </div>

              <p className="text-xs leading-6 text-emerald-950/75 dark:text-emerald-100/75">
                {stats.estimatedCompletionDate
                  ? `بقي لك ${stats.remainingPages} صفحة. بناءً على سرعتك الفعلية الأخيرة، يُقدّر الإتمام في ${formatEstDate(stats.estimatedCompletionDate)} (تقدير تقريبي قابل للتغير).`
                  : 'سجّل أول صفحة مقروءة ليبدأ النظام في حساب الموعد التقديري لإتمام ختمتك.'}
              </p>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/70">
                  اختر خطة الختم المطلوبة:
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {([30, 45, 60, 90] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={activeKhatma.goalPreset === days}
                      onClick={() => onUpdateGoal(days)}
                      className={`h-10 rounded-xl text-xs font-bold tabular-nums transition-colors ${
                        activeKhatma.goalPreset === days
                          ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                          : 'border border-emerald-950/15 text-emerald-900 dark:border-emerald-800 dark:text-emerald-100'
                      }`}
                    >
                      {days} يوم
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <label htmlFor="custom-goal-date" className="text-xs text-emerald-950/70 dark:text-emerald-200/70 whitespace-nowrap">
                    أو تاريخ مخصص:
                  </label>
                  <input
                    id="custom-goal-date"
                    type="date"
                    value={activeKhatma.customTargetDateKey ?? ''}
                    onChange={(e) => {
                      if (e.target.value) onUpdateGoal('custom', e.target.value);
                    }}
                    className="h-9 flex-1 rounded-lg border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs dark:border-emerald-800 dark:bg-[#04150f]"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Weekly / Monthly Reading Activity SVG Bar Chart */}
          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-emerald-950 dark:text-white">
                تقرير القراءة {chartWindow === 7 ? 'الأسبوعي' : 'الشهري'}
              </h2>
              <div className="flex gap-1 rounded-lg bg-emerald-950/5 p-1 dark:bg-[#04150f]">
                {([7, 30] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setChartWindow(w)}
                    className={`rounded px-3 py-1 text-xs font-semibold ${
                      chartWindow === w
                        ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                        : 'text-emerald-950/70 dark:text-emerald-100/70'
                    }`}
                  >
                    آخر {w} يوم
                  </button>
                ))}
              </div>
            </div>

            <div className="flex h-44 items-end gap-1.5 pt-4">
              {activitySeries.map((pt) => {
                const heightPct = pt.pages > 0 ? Math.max(8, (pt.pages / maxActivityPages) * 100) : 3;
                return (
                  <div key={pt.dateKey} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                    {chartWindow === 7 && pt.pages > 0 && (
                      <span className="text-[10px] font-bold tabular-nums text-amber-700 dark:text-amber-300">
                        {pt.pages}
                      </span>
                    )}
                    <div
                      title={`${pt.dateKey}: ${pt.pages} صفحة`}
                      className={`w-full rounded-t transition-all ${
                        pt.pages > 0
                          ? 'bg-emerald-700 dark:bg-amber-400'
                          : 'bg-emerald-950/10 dark:bg-emerald-900/40'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] text-emerald-950/55 dark:text-emerald-200/55 tabular-nums truncate max-w-full">
                      {chartWindow === 30 ? (Number(pt.label) % 5 === 0 ? pt.label : '') : pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 3: MULTIPLE KHATMAS & READING REMINDERS */}
      {subTab === 'manage' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
            <h2 className="text-lg font-bold text-emerald-950 dark:text-white">الختمات النشطة والأرشيف</h2>

            <form onSubmit={handleCreateKhatmaSubmit} className="space-y-3 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
              <label htmlFor="new-khatma-name" className="block text-xs font-semibold text-emerald-950/75 dark:text-emerald-200/75">
                بدء ختمة جديدة مستقلة
              </label>
              <input
                id="new-khatma-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: ختمة رمضان المبارك"
                className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-sm dark:border-emerald-800 dark:bg-[#04150f]"
              />
              <div className="grid grid-cols-4 gap-2">
                {([30, 45, 60, 90] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setNewPreset(days)}
                    className={`h-9 rounded-lg text-xs font-bold tabular-nums ${
                      newPreset === days
                        ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                        : 'border border-emerald-950/15 dark:border-emerald-800'
                    }`}
                  >
                    {days} يوم
                  </button>
                ))}
              </div>
              {newPreset === 'custom' && (
                <input
                  type="date"
                  value={newCustomDate}
                  onChange={(e) => setNewCustomDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-emerald-950/15 bg-[#f6f7f4] px-2.5 text-xs dark:border-emerald-800 dark:bg-[#04150f]"
                />
              )}
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-900 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f]"
              >
                <Plus className="h-4 w-4" />
                <span>إنشاء الختمة</span>
              </button>
            </form>

            <ul className="space-y-2.5">
              {settings.khatmas.map((k) => {
                const kStats = computeKhatmaStats(k, settings.sessions, now);
                const isActive = k.id === activeKhatma.id;
                return (
                  <li
                    key={k.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      isActive
                        ? 'border-amber-500/60 bg-amber-50/50 dark:bg-[#0d3326]'
                        : 'border-emerald-950/10 dark:border-emerald-900/50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-emerald-950 dark:text-white">
                        {k.name}{' '}
                        {k.isArchived && (
                          <span className="text-xs font-normal text-emerald-950/60 dark:text-emerald-200/60">
                            (مؤرشفة)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
                        {kStats.readPages} / 604 · {kStats.percentComplete}%
                        {k.completedDateKey ? ` · أُتمّت في ${k.completedDateKey}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!isActive && !k.isArchived && (
                        <button
                          type="button"
                          onClick={() => onSelectActiveKhatma(k.id)}
                          className="h-8 rounded-lg border border-emerald-950/15 px-2.5 text-xs font-semibold dark:border-emerald-800"
                        >
                          تفعيل
                        </button>
                      )}
                      {!k.isArchived && (
                        <button
                          type="button"
                          onClick={() => onArchiveKhatma(k.id)}
                          aria-label={`أرشفة ${k.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {settings.khatmas.length > 1 && (
                        confirmDeleteId === k.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteKhatma(k.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-bold text-white"
                          >
                            تأكيد الحذف
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(k.id)}
                            aria-label={`حذف ${k.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 text-red-600 hover:bg-red-50 dark:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {archivedKhatmasList.length > 0 && (
              <p className="text-xs text-emerald-950/55 dark:text-emerald-200/55">
                عدد الختمات المؤرشفة المحفوظة: {archivedKhatmasList.length}
              </p>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                <Bell className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>تذكيرات القراءة اليومية</span>
              </h2>
              <button
                type="button"
                aria-pressed={settings.reminders.enabled}
                onClick={() => void handleToggleReminder()}
                className={`h-9 rounded-lg px-3 text-xs font-bold ${
                  settings.reminders.enabled
                    ? 'bg-emerald-800 text-white dark:bg-amber-500 dark:text-[#04150f]'
                    : 'border border-emerald-950/15 dark:border-emerald-800'
                }`}
              >
                {settings.reminders.enabled ? 'مفعّلة' : 'تفعيل'}
              </button>
            </div>
            {notifFeedback && <p className="text-xs text-amber-700 dark:text-amber-300">{notifFeedback}</p>}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="quran-reminder-time" className="text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/70">
                  وقت الورد اليومي
                </label>
                <input
                  id="quran-reminder-time"
                  type="time"
                  value={settings.reminders.dailyReminderTime}
                  onChange={(e) => onUpdateReminders({ dailyReminderTime: e.target.value })}
                  className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-xs dark:border-emerald-800 dark:bg-[#04150f]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="inactivity-days" className="text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/70">
                  تنبيه عند الانقطاع (أيام)
                </label>
                <input
                  id="inactivity-days"
                  type="number"
                  min={1}
                  max={14}
                  value={settings.reminders.inactivityDays}
                  onChange={(e) =>
                    onUpdateReminders({ inactivityDays: Math.max(1, Math.min(14, Number(e.target.value) || 3)) })
                  }
                  className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
                />
              </div>
            </div>

            <div className="divide-y divide-emerald-950/10 dark:divide-emerald-900/40">
              {(
                [
                  ['targetReminder', 'تذكير بالهدف اليومي للورد'],
                  ['deadlineReminder', 'تنبيه عند اقتراب موعد إتمام الختمة'],
                  ['completionCongrats', 'رسالة تهنئة عند إتمام 604 صفحة'],
                ] as Array<[keyof QuranReminderPrefs, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-3 py-3 text-sm text-emerald-950 dark:text-emerald-50"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.reminders[key])}
                    onChange={(e) => onUpdateReminders({ [key]: e.target.checked })}
                    className="h-4 w-4 accent-emerald-800 dark:accent-amber-400"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
