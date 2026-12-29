import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Info,
  Settings2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AshuraPairing,
  FastingCategoryId,
  FastingEntry,
  FastingNotificationPrefs,
  FastingReason,
  FastingScheduleSettings,
} from '../types';
import {
  FASTING_CATEGORIES,
  PROHIBITED_DAYS_META,
  classifyDayForFasting,
  countShawwalProgress,
  formatHijriPartsAr,
  formatRemainingDaysAr,
  getFastingYearStats,
  getHijriDateParts,
  getUpcomingFastingOccasions,
} from '../utils/fastingEngine';
import { getDateKey } from '../utils/prayerMath';

interface FastingDashboardViewProps {
  now: Date;
  entries: Record<string, FastingEntry>;
  settings: FastingScheduleSettings;
  onUpdateEntry: (dateKey: string, entry: FastingEntry | null) => void;
  onUpdateSettings: (patch: Partial<FastingScheduleSettings>) => void;
  onUpdateNotifications: (patch: Partial<FastingNotificationPrefs>) => void;
}

const WEEKDAY_HEADERS_AR = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

const CATEGORY_ORDER: FastingCategoryId[] = [
  'mon_thu',
  'white_days',
  'dawud',
  'shawwal',
  'dhul_hijjah_nine',
  'arafah',
  'ashura',
  'muharram',
];

const REASON_OPTIONS: Array<{ value: FastingReason; label: string }> = [
  { value: 'sunnah_mon_thu', label: 'الإثنين / الخميس' },
  { value: 'white_day', label: 'الأيام البيض' },
  { value: 'dawud', label: 'صيام داود' },
  { value: 'shawwal', label: 'ست من شوال' },
  { value: 'dhul_hijjah_nine', label: 'تسع ذي الحجة' },
  { value: 'arafah', label: 'يوم عرفة' },
  { value: 'ashura', label: 'عاشوراء / تاسوعاء' },
  { value: 'muharram', label: 'شهر المحرم' },
  { value: 'qada', label: 'قضاء واجب' },
  { value: 'ramadan', label: 'رمضان (فرض)' },
  { value: 'voluntary', label: 'تطوع عام' },
];

type FastingSubTab = 'overview' | 'calendar' | 'guide' | 'settings';

export function FastingDashboardView({
  now,
  entries,
  settings,
  onUpdateEntry,
  onUpdateSettings,
  onUpdateNotifications,
}: FastingDashboardViewProps) {
  const [subTab, setSubTab] = useState<FastingSubTab>('overview');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getDateKey(now));
  const [noteDraft, setNoteDraft] = useState('');
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const todayKey = getDateKey(now);
  const todayClass = useMemo(() => classifyDayForFasting(now, settings), [now, settings]);
  const upcoming = useMemo(() => getUpcomingFastingOccasions(now, settings), [now, settings]);
  const shawwal = useMemo(
    () => countShawwalProgress(entries, now, settings.hijriOffsetDays),
    [entries, now, settings.hijriOffsetDays]
  );
  const yearStats = useMemo(
    () => getFastingYearStats(entries, now.getFullYear()),
    [entries, now]
  );

  const nextOccasion = upcoming[0];
  const todayEntry = entries[todayKey];
  const annualPercent =
    settings.annualGoalDays > 0
      ? Math.min(100, Math.round((yearStats.completed / settings.annualGoalDays) * 100))
      : 0;

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysCount = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startDow = first.getDay();
    const cells: Array<null | {
      date: Date;
      dayNum: number;
      cls: ReturnType<typeof classifyDayForFasting>;
      entry?: FastingEntry;
    }> = [];

    for (let i = 0; i < startDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysCount; d += 1) {
      const date = new Date(viewYear, viewMonth, d);
      const cls = classifyDayForFasting(date, settings);
      cells.push({ date, dayNum: d, cls, entry: entries[cls.dateKey] });
    }
    return cells;
  }, [viewYear, viewMonth, settings, entries]);

  const monthTitle = useMemo(() => {
    const mid = new Date(viewYear, viewMonth, 15);
    const g = new Intl.DateTimeFormat('ar-TN', { month: 'long', year: 'numeric' }).format(mid);
    const hStart = getHijriDateParts(new Date(viewYear, viewMonth, 1), settings.hijriOffsetDays);
    const hEnd = getHijriDateParts(new Date(viewYear, viewMonth + 1, 0), settings.hijriOffsetDays);
    const hRange =
      hStart.month === hEnd.month
        ? `${hStart.monthNameAr} ${hStart.year} هـ`
        : `${hStart.monthNameAr} / ${hEnd.monthNameAr} ${hEnd.year} هـ`;
    return { g, hRange };
  }, [viewYear, viewMonth, settings.hijriOffsetDays]);

  const selectedCell = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    return {
      date,
      cls: classifyDayForFasting(date, settings),
      entry: entries[selectedDateKey],
    };
  }, [selectedDateKey, settings, entries]);

  const handleShiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedback('المتصفح الحالي لا يدعم الإشعارات المنبثقة. تم حفظ التفضيلات داخل التطبيق.');
      onUpdateNotifications({ enabled: true });
      return;
    }
    if (Notification.permission === 'granted') {
      onUpdateNotifications({ enabled: !settings.notifications.enabled });
      setNotifFeedback(
        !settings.notifications.enabled
          ? 'تم تفعيل تنبيهات صيام التطوع.'
          : 'تم إيقاف تنبيهات صيام التطوع.'
      );
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateNotifications({ enabled: true });
      setNotifFeedback('تم تفعيل الإشعارات بنجاح.');
    } else {
      onUpdateNotifications({ enabled: false });
      setNotifFeedback('لم يتم منح إذن الإشعارات من المتصفح.');
    }
  };

  const handleSaveSelectedDay = (
    status: 'completed' | 'missed' | 'clear',
    reason: FastingReason
  ) => {
    if (!selectedCell) return;
    if (status === 'clear') {
      onUpdateEntry(selectedCell.cls.dateKey, null);
      setNoteDraft('');
      return;
    }
    onUpdateEntry(selectedCell.cls.dateKey, {
      dateKey: selectedCell.cls.dateKey,
      completed: status === 'completed',
      missed: status === 'missed',
      reason,
      note: noteDraft.trim() || selectedCell.entry?.note,
    });
  };

  const handleToggleDawudOverride = (dateKey: string, currentValue: boolean) => {
    onUpdateSettings({
      dawudOverrides: {
        ...settings.dawudOverrides,
        [dateKey]: !currentValue,
      },
    });
  };

  const formatGregShort = (d: Date) =>
    new Intl.DateTimeFormat('ar-TN', { weekday: 'short', day: 'numeric', month: 'long' }).format(d);

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
            صيام التطوع
          </h1>
          <p className="text-sm text-emerald-950/70 dark:text-emerald-100/70">
            تقويم هجري ذكي لجميع سنن الصيام مع العد التنازلي، أيام النهي، وجدول صيام داود.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="أقسام صيام التطوع"
          className="flex flex-wrap gap-1 rounded-xl bg-emerald-950/5 p-1 dark:bg-[#072118]"
        >
          {(
            [
              ['overview', 'النظرة العامة'],
              ['calendar', 'التقويم الهجري'],
              ['guide', 'السنن والأحكام'],
              ['settings', 'الضبط والتنبيهات'],
            ] as Array<[FastingSubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                subTab === id
                  ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                  : 'text-emerald-950/75 hover:text-emerald-950 dark:text-emerald-100/75 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Prohibited Fasting Alert for Today */}
      {todayClass.prohibited && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-50 p-4 text-red-950 dark:border-red-500/35 dark:bg-red-950/35 dark:text-red-100"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-300" />
          <div className="space-y-1 text-sm">
            <p className="font-bold">
              تنبيه شرعي: اليوم {todayClass.prohibited.titleAr} — {todayClass.prohibited.rulingAr}
            </p>
            <p className="text-xs leading-6 opacity-90">{todayClass.prohibited.detailAr}</p>
          </div>
        </div>
      )}

      {/* Shawwal Warning Banner when in Shawwal and running out of days */}
      {shawwal.warningEndingSoon && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/50 bg-amber-50 p-4 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/35 dark:text-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
          <div className="text-sm">
            <p className="font-bold">تنبيه قرب انتهاء شهر شوال</p>
            <p className="text-xs leading-6">
              بقي {shawwal.daysLeftInShawwal} أيام من شوال، وتبقّى لك {shawwal.remaining} أيام لإتمام صيام الست من شوال.
            </p>
          </div>
        </div>
      )}

      {/* SUBTAB 1: OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Next Fasting Countdown Hero + Today Status */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="flex flex-col justify-between gap-5 rounded-2xl border border-emerald-950/10 bg-[#05241a] p-6 text-white lg:col-span-7 dark:border-emerald-800/60">
              {nextOccasion ? (
                <>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200/90">
                      <span>{nextOccasion.isActiveToday ? 'مناسبة صيام اليوم' : 'المناسبة القادمة'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatHijriPartsAr(nextOccasion.hijri)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-100/80">{formatGregShort(nextOccasion.date)}</span>
                    </div>
                    <h2 className="text-3xl font-bold text-white">{nextOccasion.titleAr}</h2>
                    {nextOccasion.noteAr ? (
                      <p className="text-sm text-emerald-100/80">{nextOccasion.noteAr}</p>
                    ) : (
                      <p className="text-sm text-emerald-100/75">
                        {nextOccasion.isActiveToday
                          ? 'اليوم هو موعد هذه السنة المباركة، يمكنك تسجيل الصيام من البطاقة المجاورة.'
                          : `${formatRemainingDaysAr(nextOccasion.daysRemaining)} — يُحسب الموعد تلقائياً حسب التقويم الهجري وتعديل الرؤية.`}
                      </p>
                    )}
                  </div>

                  {nextOccasion.isActiveToday ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-700/40 pt-4">
                      <p className="text-xl font-bold text-amber-300">
                        نشط اليوم — تقبّل الله صيامك
                      </p>
                      <span className="text-xs text-emerald-100/75">
                        {settings.notifications.enabled ? 'التنبيهات مفعّلة' : 'التنبيهات متوقفة'}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-emerald-700/40 pt-4">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-xl border border-emerald-700/40 bg-[#073123] px-3 py-2.5 text-center">
                          <p className="text-2xl font-bold tabular-nums text-amber-300">
                            {nextOccasion.countdownDays}
                          </p>
                          <p className="text-[11px] text-emerald-100/70">يوم</p>
                        </div>
                        <div className="rounded-xl border border-emerald-700/40 bg-[#073123] px-3 py-2.5 text-center">
                          <p className="text-2xl font-bold tabular-nums text-amber-300">
                            {nextOccasion.hoursRemaining}
                          </p>
                          <p className="text-[11px] text-emerald-100/70">ساعة</p>
                        </div>
                        <div className="rounded-xl border border-emerald-700/40 bg-[#073123] px-3 py-2.5 text-center">
                          <p className="text-2xl font-bold tabular-nums text-amber-300">
                            {nextOccasion.minutesRemaining}
                          </p>
                          <p className="text-[11px] text-emerald-100/70">دقيقة</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100/75">
                        <span>العد التنازلي حتى بداية يوم الصيام</span>
                        <span>{settings.notifications.enabled ? 'التنبيهات مفعّلة' : 'التنبيهات متوقفة'}</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-emerald-100/80">لا توجد مناسبات صيام قادمة.</p>
              )}
            </section>

            {/* Today's Status & Annual Progress */}
            <section className="flex flex-col justify-between gap-5 rounded-2xl border border-emerald-950/10 bg-white p-6 lg:col-span-5 dark:border-emerald-900/50 dark:bg-[#072118]">
              <div className="space-y-2">
                <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
                  حالة اليوم · {formatHijriPartsAr(todayClass.hijri)}
                </p>
                <h2 className="text-xl font-bold text-emerald-950 dark:text-white">
                  {todayEntry?.completed
                    ? 'تم تسجيل صيام اليوم'
                    : todayClass.prohibited
                    ? 'يوم منهي عن صيامه'
                    : todayClass.isObligatoryRamadan
                    ? 'صيام رمضان المبارك (فرض)'
                    : todayClass.primaryCategory
                    ? `يُستحب اليوم: ${FASTING_CATEGORIES[todayClass.primaryCategory].nameAr}`
                    : 'يوم عادي (يُباح التطوع)'}
                </h2>
                {!todayClass.prohibited && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEntry(
                        todayKey,
                        todayEntry?.completed
                          ? null
                          : {
                              dateKey: todayKey,
                              completed: true,
                              reason:
                                todayClass.primaryCategory
                                  ? FASTING_CATEGORIES[todayClass.primaryCategory].reason
                                  : 'voluntary',
                            }
                      )
                    }
                    className={`mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      todayEntry?.completed
                        ? 'bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-700'
                        : 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>{todayEntry?.completed ? 'إلغاء تسجيل صيام اليوم' : 'تسجيل صيام اليوم'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 border-t border-emerald-950/10 pt-4 dark:border-emerald-900/50">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-emerald-950/70 dark:text-emerald-200/70">
                    الهدف السنوي ({now.getFullYear()})
                  </span>
                  <span className="font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    {yearStats.completed} من {settings.annualGoalDays} يوم ({annualPercent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-900/50">
                  <div
                    className="h-full origin-right bg-emerald-700 transition-transform dark:bg-amber-400"
                    style={{ transform: `scaleX(${annualPercent / 100})` }}
                  />
                </div>
                <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 tabular-nums">
                  أيام منجزة: {yearStats.completed} · أيام فائتة مسجّلة: {yearStats.missed}
                </p>
              </div>
            </section>
          </div>

          {/* Shawwal 6-Days Summary + Dawud Status Strip */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                  متابعة الست من شوال
                </h3>
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  {shawwal.completed} من 6 مكتمل
                </span>
              </div>
              <p className="mt-1 text-xs leading-6 text-emerald-950/65 dark:text-emerald-200/65">
                {shawwal.isInShawwal
                  ? `متبقي ${shawwal.remaining} أيام لإتمام الستة، وينتهي شوال خلال ${shawwal.daysLeftInShawwal} يوماً.`
                  : 'سيتم فتح التتبع تلقائياً عند دخول شهر شوال بعد عيد الفطر.'}
              </p>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-2.5 rounded-full ${
                      i < shawwal.completed
                        ? 'bg-emerald-700 dark:bg-amber-400'
                        : 'bg-emerald-950/10 dark:bg-emerald-900/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                  جدول صيام داود عليه السلام
                </h3>
                <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
                  {settings.dawudActive
                    ? `مفعّل منذ ${settings.dawudStartDateKey} · لا ينقطع التسلسل عند فوات يوم.`
                    : 'صيام يوم وإفطار يوم — فعّل الجدول لتوليد أيامك تلقائياً.'}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={settings.dawudActive}
                onClick={() =>
                  onUpdateSettings({
                    dawudActive: !settings.dawudActive,
                    dawudStartDateKey: settings.dawudStartDateKey || todayKey,
                  })
                }
                className={`shrink-0 h-10 rounded-xl px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  settings.dawudActive
                    ? 'bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-amber-500 dark:text-[#04150f]'
                    : 'border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100'
                }`}
              >
                {settings.dawudActive ? 'إيقاف مؤقت' : 'تفعيل الجدول'}
              </button>
            </div>
          </div>

          {/* Upcoming Fasting Occasions List */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-emerald-950 dark:text-white">
              أقرب مناسبات الصيام القادمة
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {upcoming.map((occ) => {
                const meta = FASTING_CATEGORIES[occ.category];
                const isCompleted = Boolean(entries[occ.dateKey]?.completed);
                return (
                  <button
                    key={occ.id}
                    type="button"
                    onClick={() => {
                      setSelectedDateKey(occ.dateKey);
                      setViewYear(occ.date.getFullYear());
                      setViewMonth(occ.date.getMonth());
                      setSubTab('calendar');
                    }}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-white p-4 text-start transition-colors hover:border-amber-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-900/50 dark:bg-[#072118] dark:hover:border-amber-400/60"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          {formatRemainingDaysAr(occ.daysRemaining)}
                        </span>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotColor }}
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="text-base font-bold text-emerald-950 dark:text-white">
                        {occ.titleAr}
                      </h3>
                      <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
                        {formatHijriPartsAr(occ.hijri)} · {formatGregShort(occ.date)}
                      </p>
                    </div>
                    <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60">
                      {isCompleted ? 'مكتمل ✓' : occ.isActiveToday ? 'اليوم نشط' : 'اضغط لفتح اليوم في التقويم'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 2: MONTHLY HIJRI CALENDAR */}
      {subTab === 'calendar' && (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-6 lg:col-span-8 dark:border-emerald-900/50 dark:bg-[#072118]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                  <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  <span>{monthTitle.g}</span>
                </h2>
                <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
                  {monthTitle.hRange}
                  {settings.hijriOffsetDays !== 0 &&
                    ` · تعديل الرؤية: ${settings.hijriOffsetDays > 0 ? `+${settings.hijriOffsetDays}` : settings.hijriOffsetDays} يوم`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShiftMonth(-1)}
                  aria-label="الشهر السابق"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(now.getFullYear());
                    setViewMonth(now.getMonth());
                    setSelectedDateKey(todayKey);
                  }}
                  className="h-9 rounded-lg border border-emerald-950/15 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                >
                  اليوم
                </button>
                <button
                  type="button"
                  onClick={() => handleShiftMonth(1)}
                  aria-label="الشهر التالي"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-emerald-950/60 dark:text-emerald-200/60">
              {WEEKDAY_HEADERS_AR.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const isSelected = cell.cls.dateKey === selectedDateKey;
                const isToday = cell.cls.dateKey === todayKey;
                const completed = Boolean(cell.entry?.completed);
                const missed = Boolean(cell.entry?.missed && !completed);
                const meta = cell.cls.primaryCategory ? FASTING_CATEGORIES[cell.cls.primaryCategory] : null;

                return (
                  <button
                    key={cell.cls.dateKey}
                    type="button"
                    onClick={() => {
                      setSelectedDateKey(cell.cls.dateKey);
                      setNoteDraft(cell.entry?.note ?? '');
                    }}
                    className={`relative flex min-h-[60px] flex-col items-center justify-center rounded-xl border p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      completed
                        ? 'border-emerald-700 bg-emerald-800 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-[#04150f]'
                        : cell.cls.prohibited
                        ? 'border-red-500/50 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200'
                        : isSelected
                        ? 'border-amber-500 bg-amber-50 text-emerald-950 dark:bg-[#0e3528] dark:text-white'
                        : isToday
                        ? 'border-amber-500/70 bg-transparent text-emerald-950 dark:text-white'
                        : missed
                        ? 'border-emerald-950/15 bg-emerald-950/5 text-emerald-950/55 dark:border-emerald-900/60 dark:text-emerald-200/50'
                        : 'border-emerald-950/10 bg-[#f6f7f4]/60 text-emerald-950 hover:border-amber-500/40 dark:border-emerald-900/45 dark:bg-[#04150f]/50 dark:text-emerald-50'
                    }`}
                  >
                    <span className="text-sm font-bold tabular-nums">{cell.dayNum}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        completed ? 'text-emerald-100 dark:text-[#04150f]/80' : 'text-emerald-950/55 dark:text-emerald-200/55'
                      }`}
                    >
                      {cell.cls.hijri.day}
                    </span>
                    {!completed && meta && (
                      <span
                        className="mt-0.5 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                        aria-hidden="true"
                      />
                    )}
                    {completed && <Check className="absolute top-1 end-1 h-3 w-3" />}
                  </button>
                );
              })}
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-emerald-950/10 pt-4 text-xs text-emerald-950/75 dark:border-emerald-900/50 dark:text-emerald-200/75">
              {CATEGORY_ORDER.map((id) => (
                <span key={id} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: FASTING_CATEGORIES[id].dotColor }}
                    aria-hidden="true"
                  />
                  {FASTING_CATEGORIES[id].shortNameAr}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-300">
                <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
                يوم منهي عنه
              </span>
            </div>
          </section>

          {/* Selected Day Inspector */}
          <aside className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-5 lg:col-span-4 dark:border-emerald-900/50 dark:bg-[#072118]">
            {selectedCell ? (
              <>
                <div className="space-y-1 border-b border-emerald-950/10 pb-3 dark:border-emerald-900/50">
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    {formatHijriPartsAr(selectedCell.cls.hijri)}
                  </p>
                  <h3 className="text-lg font-bold text-emerald-950 dark:text-white">
                    {formatGregShort(selectedCell.date)}
                  </h3>
                </div>

                {selectedCell.cls.prohibited ? (
                  <div className="space-y-2 rounded-xl border border-red-500/40 bg-red-50 p-4 text-red-950 dark:bg-red-950/35 dark:text-red-100">
                    <p className="text-sm font-bold">{selectedCell.cls.prohibited.titleAr}</p>
                    <p className="text-xs font-semibold">{selectedCell.cls.prohibited.rulingAr}</p>
                    <p className="text-xs leading-6 opacity-90">{selectedCell.cls.prohibited.detailAr}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedCell.cls.categories.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-emerald-950/65 dark:text-emerald-200/65">
                          المناسبات الموافقة لهذا اليوم:
                        </p>
                        <ul className="space-y-1 text-xs">
                          {selectedCell.cls.categories.map((catId) => (
                            <li key={catId} className="flex items-center gap-2 text-emerald-950 dark:text-emerald-50">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: FASTING_CATEGORIES[catId].dotColor }}
                              />
                              <span>{FASTING_CATEGORIES[catId].nameAr}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label htmlFor="fasting-reason-select" className="block text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/75">
                        نوع الصيام المسجّل
                      </label>
                      <div className="relative">
                        <select
                          id="fasting-reason-select"
                          value={
                            selectedCell.entry?.reason ??
                            (selectedCell.cls.primaryCategory
                              ? FASTING_CATEGORIES[selectedCell.cls.primaryCategory].reason
                              : 'voluntary')
                          }
                          onChange={(e) =>
                            handleSaveSelectedDay(
                              selectedCell.entry?.completed ? 'completed' : 'missed',
                              e.target.value as FastingReason
                            )
                          }
                          className="h-10 w-full appearance-none rounded-xl border border-emerald-950/15 bg-[#f6f7f4] pe-8 ps-3 text-xs font-semibold text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
                        >
                          {REASON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-950/55 dark:text-emerald-200/60" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="fasting-note" className="block text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/75">
                        ملاحظة (اختياري)
                      </label>
                      <input
                        id="fasting-note"
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="نية أو تذكير لهذا اليوم"
                        className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveSelectedDay(
                            'completed',
                            selectedCell.entry?.reason ??
                              (selectedCell.cls.primaryCategory
                                ? FASTING_CATEGORIES[selectedCell.cls.primaryCategory].reason
                                : 'voluntary')
                          )
                        }
                        className="h-10 rounded-xl bg-emerald-900 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
                      >
                        تم الصيام
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveSelectedDay(
                            'missed',
                            selectedCell.entry?.reason ??
                              (selectedCell.cls.primaryCategory
                                ? FASTING_CATEGORIES[selectedCell.cls.primaryCategory].reason
                                : 'voluntary')
                          )
                        }
                        className="h-10 rounded-xl border border-emerald-950/15 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100"
                      >
                        تسجيل كفائت
                      </button>
                    </div>

                    {selectedCell.entry && (
                      <button
                        type="button"
                        onClick={() => handleSaveSelectedDay('clear', 'voluntary')}
                        className="w-full text-xs font-semibold text-red-700 hover:underline dark:text-red-300"
                      >
                        مسح السجل لهذا اليوم
                      </button>
                    )}

                    {settings.dawudActive && (
                      <div className="border-t border-emerald-950/10 pt-3 dark:border-emerald-900/50">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleDawudOverride(selectedCell.cls.dateKey, selectedCell.cls.isDawudDay)
                          }
                          className="w-full rounded-xl border border-violet-500/40 px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-50 dark:text-violet-200 dark:hover:bg-violet-950/30"
                        >
                          {selectedCell.cls.isDawudDay
                            ? 'تبديل هذا اليوم إلى إفطار (جدول داود)'
                            : 'تبديل هذا اليوم إلى صيام (جدول داود)'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : null}
          </aside>
        </div>
      )}

      {/* SUBTAB 3: ALL 8 FASTING CATEGORIES & PROHIBITED DAYS */}
      {subTab === 'guide' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {CATEGORY_ORDER.map((id) => {
              const meta = FASTING_CATEGORIES[id];
              return (
                <article
                  key={id}
                  className="space-y-2.5 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-emerald-950 dark:text-white">{meta.nameAr}</h3>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotColor }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-sm leading-6 text-emerald-950/75 dark:text-emerald-100/75">
                    {meta.description}
                  </p>
                  <p className="text-xs leading-6 text-amber-800 dark:text-amber-300/90">
                    {meta.hadithRef}
                  </p>
                </article>
              );
            })}
          </div>

          <section className="space-y-3 rounded-2xl border border-red-500/35 bg-red-50/70 p-6 dark:bg-red-950/25">
            <h2 className="flex items-center gap-2 text-lg font-bold text-red-950 dark:text-red-200">
              <Info className="h-5 w-5" />
              <span>الأيام التي يُحرّم أو يُنهى عن صيامها</span>
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {Object.values(PROHIBITED_DAYS_META).map((item) => (
                <div key={item.id} className="space-y-1">
                  <h3 className="text-sm font-bold text-red-900 dark:text-red-200">{item.titleAr}</h3>
                  <p className="text-xs font-semibold text-red-800 dark:text-red-300">{item.rulingAr}</p>
                  <p className="text-xs leading-6 text-red-950/80 dark:text-red-100/75">{item.detailAr}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 4: SETTINGS, MOON-SIGHTING & NOTIFICATIONS */}
      {subTab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
            <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
              <Settings2 className="h-4 w-4 text-amber-600 dark:text-amber-300" />
              <span>إعدادات التقويم الهجري والسنن</span>
            </h2>

            <div className="space-y-2">
              <label htmlFor="hijri-offset" className="block text-sm font-semibold text-emerald-950 dark:text-emerald-50">
                تعديل رؤية الهلال (أيام)
              </label>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
                التاريخ الحالي بعد التعديل: {formatHijriPartsAr(todayClass.hijri)}
              </p>
              <div className="grid grid-cols-5 gap-2">
                {[-2, -1, 0, 1, 2].map((val) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={settings.hijriOffsetDays === val}
                    onClick={() => onUpdateSettings({ hijriOffsetDays: val })}
                    className={`h-10 rounded-xl text-xs font-bold tabular-nums transition-colors ${
                      settings.hijriOffsetDays === val
                        ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                        : 'border border-emerald-950/15 text-emerald-900 dark:border-emerald-800 dark:text-emerald-100'
                    }`}
                  >
                    <span dir="ltr">{val > 0 ? `+${val}` : val}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-emerald-950 dark:text-emerald-50">
                اختيار يومي عاشوراء
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['9_10', '9 و 10 محرم (تاسوعاء وعاشوراء)'],
                    ['10_11', '10 و 11 محرم'],
                  ] as Array<[AshuraPairing, string]>
                ).map(([pair, label]) => (
                  <button
                    key={pair}
                    type="button"
                    aria-pressed={settings.ashuraPairing === pair}
                    onClick={() => onUpdateSettings({ ashuraPairing: pair })}
                    className={`min-h-[42px] rounded-xl px-3 text-xs font-semibold transition-colors ${
                      settings.ashuraPairing === pair
                        ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                        : 'border border-emerald-950/15 text-emerald-900 dark:border-emerald-800 dark:text-emerald-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="dawud-start" className="block text-xs font-semibold text-emerald-950/75 dark:text-emerald-200/75">
                  تاريخ بداية جدول صيام داود
                </label>
                <input
                  id="dawud-start"
                  type="date"
                  value={settings.dawudStartDateKey}
                  onChange={(e) => onUpdateSettings({ dawudStartDateKey: e.target.value })}
                  className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="annual-goal" className="block text-xs font-semibold text-emerald-950/75 dark:text-emerald-200/75">
                  الهدف السنوي (عدد الأيام)
                </label>
                <input
                  id="annual-goal"
                  type="number"
                  min={1}
                  max={200}
                  value={settings.annualGoalDays}
                  onChange={(e) =>
                    onUpdateSettings({ annualGoalDays: Math.max(1, Math.min(200, Number(e.target.value) || 36)) })
                  }
                  className="h-10 w-full rounded-xl border border-emerald-950/15 bg-[#f6f7f4] px-3 text-xs tabular-nums text-emerald-950 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                <Bell className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>تذكيرات الصيام الذكية</span>
              </h2>
              <button
                type="button"
                aria-pressed={settings.notifications.enabled}
                onClick={() => void handleRequestNotificationPermission()}
                className={`h-9 rounded-lg px-3 text-xs font-bold transition-colors ${
                  settings.notifications.enabled
                    ? 'bg-emerald-800 text-white dark:bg-amber-500 dark:text-[#04150f]'
                    : 'border border-emerald-950/15 text-emerald-900 dark:border-emerald-800 dark:text-emerald-100'
                }`}
              >
                {settings.notifications.enabled ? 'مفعّلة' : 'تفعيل'}
              </button>
            </div>

            {notifFeedback && (
              <p className="text-xs text-amber-800 dark:text-amber-300" role="status">
                {notifFeedback}
              </p>
            )}

            <div className="divide-y divide-emerald-950/10 dark:divide-emerald-900/40">
              {(
                [
                  ['threeDaysBefore', 'قبل المناسبة بثلاثة أيام'],
                  ['oneDayBefore', 'قبل الصيام بيوم واحد'],
                  ['eveningBefore', 'مساء الليلة السابقة للصيام'],
                  ['preFajr', 'قبل الفجر (وقت السحور)'],
                  ['onFastingDay', 'صباح يوم الصيام نفسه'],
                ] as Array<[keyof FastingNotificationPrefs, string]>
              ).map(([key, label]) => {
                const checked = Boolean(settings.notifications[key]);
                return (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between gap-3 py-3 text-sm text-emerald-950 dark:text-emerald-50"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => onUpdateNotifications({ [key]: e.target.checked })}
                      className="h-4 w-4 accent-emerald-800 dark:accent-amber-400"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <label htmlFor="prefajr-mins" className="text-xs text-emerald-950/70 dark:text-emerald-200/70">
                التنبيه قبل الفجر بـ (دقيقة)
              </label>
              <input
                id="prefajr-mins"
                type="number"
                min={10}
                max={120}
                value={settings.notifications.preFajrMinutesBefore}
                onChange={(e) =>
                  onUpdateNotifications({
                    preFajrMinutesBefore: Math.max(10, Math.min(120, Number(e.target.value) || 45)),
                  })
                }
                className="h-9 w-20 rounded-lg border border-emerald-950/15 bg-[#f6f7f4] px-2 text-center text-xs tabular-nums dark:border-emerald-800 dark:bg-[#04150f]"
              />
            </div>

            <p className="text-xs leading-5 text-emerald-950/55 dark:text-emerald-200/55">
              ملاحظة: في نسخة الويب تعمل التنبيهات عبر إشعارات المتصفح عند فتح التطبيق، وتحترم المنطقة الزمنية للجهاز.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
