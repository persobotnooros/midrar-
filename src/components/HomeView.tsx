import { BookOpen, Calendar, Check, ChevronDown, Compass, Download, LayoutGrid, MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import { DAILY_VERSES } from '../data/quran';
import { HADITH_LIST } from '../data/hadith';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  ActiveTab,
  BookmarkInfo,
  CalcMethodId,
  City,
  NextPrayerInfo,
  PrayerName,
  PrayerTimesResult,
  QiblaInfo,
} from '../types';
import {
  formatHijriPartsAr,
  formatRemainingDaysAr,
  type UpcomingFastingOccasion,
} from '../utils/fastingEngine';
import { TOTAL_MUSHAF_PAGES, type KhatmaStatsSummary } from '../utils/khatmaEngine';
import {
  CALC_METHODS,
  PRAYER_LABELS_AR,
  formatCountdown,
  formatGregorianDateAr,
  formatHijriDate,
  formatMinutesToTime,
} from '../utils/prayerMath';

interface HomeViewProps {
  now: Date;
  cities: City[];
  selectedCity: City;
  customCityName?: string;
  onSelectCity: (cityId: string) => void;
  onUseGeolocation: () => void;
  geoStatus: string | null;
  calcMethod: CalcMethodId;
  onSelectMethod: (method: CalcMethodId) => void;
  prayerTimes: PrayerTimesResult;
  nextPrayer: NextPrayerInfo;
  qibla: QiblaInfo;
  prayedToday: string[];
  onTogglePrayed: (prayer: PrayerName) => void;
  habitsDoneToday: number;
  habitsTotal: number;
  adhkarCompletedCount: number;
  tasbihTodayTotal: number;
  bookmark: BookmarkInfo | null;
  upcomingFasting: UpcomingFastingOccasion[];
  khatmaName: string;
  khatmaStats: KhatmaStatsSummary;
  onNavigate: (tab: ActiveTab) => void;
  onOpenBookmark: () => void;
}

const PRAYER_ORDER: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const OBLIGATORY_PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const HERO_IMAGE = '/src/assets/images/mishkat_hero_arch_1798577472875.jpg';

export function HomeView({
  now,
  cities,
  selectedCity,
  customCityName,
  onSelectCity,
  onUseGeolocation,
  geoStatus,
  calcMethod,
  onSelectMethod,
  prayerTimes,
  nextPrayer,
  qibla,
  prayedToday,
  onTogglePrayed,
  habitsDoneToday,
  habitsTotal,
  adhkarCompletedCount,
  tasbihTodayTotal,
  bookmark,
  upcomingFasting,
  khatmaName,
  khatmaStats,
  onNavigate,
  onOpenBookmark,
}: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const hijriStr = formatHijriDate(now);
  const gregStr = formatGregorianDateAr(now);
  const daySeed = now.getDate() + now.getMonth() * 31;
  const dailyVerse = DAILY_VERSES[daySeed % DAILY_VERSES.length];
  const dailyHadith = HADITH_LIST[daySeed % HADITH_LIST.length];
  const obligatoryCompleted = OBLIGATORY_PRAYERS.filter((p) => prayedToday.includes(p)).length;
  const activeCityLabel = customCityName || selectedCity.nameAr;

  return (
    <div className="space-y-8">
      {/* Hero Banner with Tunisian Architectural Backdrop */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-950/10 bg-[#05241a] text-white dark:border-emerald-800/60">
        {!imgFailed && (
          <img
            src={HERO_IMAGE}
            alt="أقواس قيروانية مضاءة بمشكاة نحاسية عند الغسق"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#031710]/95 via-[#031710]/80 to-[#031710]/50"
        />

        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-amber-200/90">
              <span>{hijriStr}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-100/80">{gregStr}</span>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-emerald-100/80">
                الصلاة القادمة{nextPrayer.isTomorrow ? ' (غداً)' : ''}
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
                {nextPrayer.nameAr}{' '}
                <span className="text-amber-300 tabular-nums">
                  {formatMinutesToTime(nextPrayer.timeMinutes)}
                </span>
              </h1>
            </div>

            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:text-base text-emerald-100/85">
              <span>
                المتبقي للأذان:{' '}
                <span className="font-mono font-semibold text-amber-200 tabular-nums" dir="ltr">
                  {formatCountdown(nextPrayer.remainingSeconds)}
                </span>
              </span>
              <span aria-hidden="true" className="text-emerald-300/50">·</span>
              <span className="whitespace-nowrap">{activeCityLabel}</span>
              <span aria-hidden="true" className="text-emerald-300/50">·</span>
              <span className="whitespace-nowrap">
                القبلة{' '}
                <span dir="ltr" className="inline-block tabular-nums">
                  {qibla.bearingDeg}°
                </span>
              </span>
            </p>
          </div>

          {/* City & Method controls inside hero workspace */}
          <div className="flex w-full flex-col gap-3 sm:max-w-xs lg:w-80">
            <div className="flex items-center gap-2">
              <label htmlFor="city-select" className="sr-only">
                اختر المدينة
              </label>
              <div className="relative flex-1">
                <MapPin className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-300" />
                <select
                  id="city-select"
                  value={customCityName ? '__custom__' : selectedCity.id}
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') onSelectCity(e.target.value);
                  }}
                  className="h-11 w-full appearance-none rounded-xl border border-emerald-400/25 bg-[#041d15]/90 pe-9 ps-9 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {customCityName && <option value="__custom__">{customCityName}</option>}
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameAr} — {c.countryAr}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/75" />
              </div>
              <button
                type="button"
                onClick={onUseGeolocation}
                aria-label="تحديد موقعي الحالي"
                title="تحديد موقعي الحالي"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-[#041d15]/90 text-amber-300 transition-colors hover:bg-[#0a3829] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Navigation className="h-4 w-4" />
              </button>
            </div>

            <label htmlFor="method-select" className="sr-only">
              طريقة الحساب
            </label>
            <div className="relative">
              <select
                id="method-select"
                value={calcMethod}
                onChange={(e) => onSelectMethod(e.target.value as CalcMethodId)}
                className="h-10 w-full appearance-none rounded-xl border border-emerald-400/20 bg-[#041d15]/85 pe-9 ps-3 text-xs font-medium text-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {(Object.keys(CALC_METHODS) as CalcMethodId[]).map((id) => (
                  <option key={id} value={id}>
                    {CALC_METHODS[id].nameAr}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-200/75" />
            </div>

            {geoStatus && (
              <p className="text-xs text-amber-200/95" role="status">
                {geoStatus}
              </p>
            )}

            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs font-bold text-[#04150f] transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isInstallable ? 'تثبيت تطبيق مِدْرَار' : 'تثبيت على iPhone / iPad'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Prayer Times Strip — 6 items */}
      <section aria-labelledby="prayer-schedule-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="prayer-schedule-heading" className="text-xl font-bold text-emerald-950 dark:text-emerald-50">
            مواقيت الصلاة اليوم
          </h2>
          <p className="text-xs text-emerald-950/65 dark:text-emerald-100/65 tabular-nums">
            أدّيت {obligatoryCompleted} من 5 صلوات مفروضة
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PRAYER_ORDER.map((prayer) => {
            const isNext = nextPrayer.name === prayer && !nextPrayer.isTomorrow;
            const isSunrise = prayer === 'sunrise';
            const isDone = prayedToday.includes(prayer);

            return (
              <div
                key={prayer}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                  isNext
                    ? 'border-amber-500/70 bg-amber-50/70 dark:border-amber-400/60 dark:bg-[#0d2d21]'
                    : 'border-emerald-950/10 bg-white dark:border-emerald-900/50 dark:bg-[#072118]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-emerald-950/85 dark:text-emerald-100/90">
                      {PRAYER_LABELS_AR[prayer]}
                    </span>
                    {isNext && (
                      <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        التالية
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
                    {formatMinutesToTime(prayerTimes[prayer])}
                  </p>
                </div>

                {!isSunrise ? (
                  <button
                    type="button"
                    onClick={() => onTogglePrayed(prayer)}
                    aria-pressed={isDone}
                    className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isDone
                        ? 'bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600'
                        : 'border border-emerald-950/15 bg-transparent text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-[#0d3326]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isDone ? 'تمّت الصلاة' : 'تسجيل الأداء'}</span>
                  </button>
                ) : (
                  <span className="flex min-h-[38px] items-center text-xs text-emerald-950/55 dark:text-emerald-200/55">
                    بداية وقت الضحى
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature 3: Integrated Dashboard Cards — Voluntary Fasting & Quran Khatma */}
      <section className="grid gap-5 lg:grid-cols-2 lg:items-stretch" aria-label="ملخص الصيام والختمة">
        {/* Card 1: صيام التطوع */}
        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>صيام التطوع</span>
              </h2>
              {upcomingFasting[0] && (
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {formatRemainingDaysAr(upcomingFasting[0].daysRemaining)}
                </span>
              )}
            </div>

            {upcomingFasting[0] ? (
              <div className="space-y-1">
                <p className="text-xl font-bold text-emerald-950 dark:text-amber-100">
                  {upcomingFasting[0].titleAr}
                </p>
                <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
                  {formatHijriPartsAr(upcomingFasting[0].hijri)}
                  {!upcomingFasting[0].isActiveToday &&
                    ` · خلال ${upcomingFasting[0].countdownDays} يوم و ${upcomingFasting[0].hoursRemaining} س ${upcomingFasting[0].minutesRemaining} د`}
                </p>
              </div>
            ) : null}

            <div className="divide-y divide-emerald-950/8 border-t border-emerald-950/8 pt-1 text-xs text-emerald-950/75 dark:divide-emerald-900/40 dark:border-emerald-900/40 dark:text-emerald-100/75">
              {upcomingFasting.slice(1, 4).map((occ) => (
                <div key={occ.id} className="flex items-center justify-between gap-3 py-2 first:pt-2 last:pb-0">
                  <span className="font-medium">{occ.titleAr}</span>
                  <span className="shrink-0 tabular-nums text-emerald-950/60 dark:text-emerald-200/60">
                    {formatRemainingDaysAr(occ.daysRemaining)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('fasting')}
            className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-emerald-900 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
          >
            فتح تقويم صيام التطوع
          </button>
        </article>

        {/* Card 2: ختمة القرآن */}
        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                <LayoutGrid className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>ختمة القرآن</span>
              </h2>
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                {khatmaStats.percentComplete}%
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-xl font-bold text-emerald-950 dark:text-amber-100 tabular-nums">
                {khatmaName} · {khatmaStats.readPages} من {TOTAL_MUSHAF_PAGES}
              </p>
              <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
                المتبقي: {khatmaStats.remainingPages} صفحة · الإتمام المتوقع (تقدير):{' '}
                {khatmaStats.estimatedCompletionDate
                  ? new Intl.DateTimeFormat('ar-TN', { day: 'numeric', month: 'long', year: 'numeric' }).format(
                      khatmaStats.estimatedCompletionDate
                    )
                  : 'سجّل قراءتك للحساب'}
              </p>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-900/50">
              <div
                className="h-full origin-right bg-emerald-700 transition-transform dark:bg-amber-400"
                style={{ transform: `scaleX(${khatmaStats.percentComplete / 100})` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenBookmark}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-900 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
            >
              متابعة القراءة
            </button>
            <button
              type="button"
              onClick={() => onNavigate('khatma')}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-emerald-950/15 px-3 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
            >
              خريطة 604 صفحة
            </button>
          </div>
        </article>
      </section>

      {/* Daily Summary Metrics (flat row, hairline dividers, zero nested cards) */}
      <section className="grid grid-cols-2 gap-6 border-y border-emerald-950/10 py-6 lg:grid-cols-4 dark:border-emerald-900/50">
        <button
          type="button"
          onClick={onOpenBookmark}
          className="text-start transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">آخر علامة تلاوة</p>
          <p className="mt-1 text-lg font-bold text-emerald-950 dark:text-white">
            {bookmark ? `سورة ${bookmark.surahNameAr}` : 'سورة الفاتحة'}
          </p>
          <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300 tabular-nums">
            آية {bookmark?.ayahNumber ?? 1} · متابعة القراءة
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('adhkar')}
          className="text-start transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">الذكر والتسبيح اليوم</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-950 dark:text-white">
            {tasbihTodayTotal} تسبيحة
          </p>
          <p className="mt-0.5 text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
            {adhkarCompletedCount} من الأذكار مكتمل
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="text-start transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">العادات اليومية</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-950 dark:text-white">
            {habitsDoneToday} من {habitsTotal}
          </p>
          <p className="mt-0.5 text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
            نسبة الإنجاز {habitsTotal > 0 ? Math.round((habitsDoneToday / habitsTotal) * 100) : 0}%
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('qibla')}
          className="text-start transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">اتجاه القبلة</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-950 dark:text-white">
            <span dir="ltr" className="inline-block">{qibla.bearingDeg}°</span>{' '}
            {qibla.cardinalAr}
          </p>
          <p className="mt-0.5 text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
            {qibla.distanceKm.toLocaleString('en-US')} كم إلى مكة المكرمة
          </p>
        </button>
      </section>

      {/* Editorial 2-column Daily Reflection */}
      <section className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
        <article className="flex flex-col justify-between gap-5 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/65">
              <span>آية وتدبّر</span>
              <span>
                سورة {dailyVerse.surahNameAr} · آية {dailyVerse.ayahNumber}
              </span>
            </div>
            <p className="font-quran text-2xl sm:text-3xl leading-loose text-emerald-950 dark:text-amber-100">
              ﴿{dailyVerse.text}﴾
            </p>
            <p className="text-sm leading-7 text-emerald-950/75 dark:text-emerald-100/75">
              {dailyVerse.tafsir}
            </p>
          </div>
          <div className="flex items-center gap-4 pt-2 border-t border-emerald-950/8 dark:border-emerald-900/40">
            <button
              type="button"
              onClick={() => onNavigate('quran')}
              className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-emerald-900 transition-colors hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded dark:text-amber-300 dark:hover:text-amber-200"
            >
              <BookOpen className="h-4 w-4" />
              <span>فتح المصحف والتفسير</span>
            </button>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-5 rounded-2xl border border-emerald-950/10 bg-white p-6 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/65">
              <span>حديث اليوم</span>
              <span>{dailyHadith.source}</span>
            </div>
            <p className="font-quran text-xl sm:text-2xl leading-loose text-emerald-950 dark:text-emerald-50">
              «{dailyHadith.text}»
            </p>
            <p className="text-sm leading-7 text-emerald-950/75 dark:text-emerald-100/75">
              {dailyHadith.benefit}
            </p>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-emerald-950/8 dark:border-emerald-900/40">
            <span className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
              راوي الحديث: {dailyHadith.narrator}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('qibla')}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-emerald-900 transition-colors hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded dark:text-amber-300 dark:hover:text-amber-200"
            >
              <Compass className="h-4 w-4" />
              <span>القبلة</span>
            </button>
          </div>
        </article>
      </section>

      {/* iOS Install Guide Dialog */}
      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-emerald-950/15 bg-white p-6 text-emerald-950 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-50">
            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png"
                alt="أيقونة تطبيق مِدْرَار"
                width={44}
                height={44}
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-xl border border-amber-500/35 object-cover shadow-sm"
              />
              <h3 id="ios-install-title" className="text-lg font-bold">
                تثبيت مِدْرَار على iPhone / iPad
              </h3>
            </div>
            <ol className="list-decimal space-y-2 ps-5 text-sm leading-6 text-emerald-950/80 dark:text-emerald-100/80">
              <li>اضغط على زر المشاركة (Share) في شريط Safari.</li>
              <li>مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية».</li>
              <li>اضغط «إضافة» ليظهر مِدْرَار كتطبيق مستقل.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="h-11 w-full rounded-xl bg-emerald-900 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
