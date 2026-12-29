import { Check, ChevronDown, Compass, MapPin, Moon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { City, FastingEntry, FastingReason, QiblaInfo } from '../types';
import {
  getDateKey,
  getHijriDayNumber,
  isMondayOrThursday,
  isWhiteDay,
} from '../utils/prayerMath';

interface QiblaFastingViewProps {
  cities: City[];
  selectedCity: City;
  customCityName?: string;
  onSelectCity: (cityId: string) => void;
  qibla: QiblaInfo;
  fastingEntries: Record<string, FastingEntry>;
  onToggleFastingDay: (dateKey: string, defaultReason: FastingReason) => void;
  now: Date;
}

const WEEKDAY_HEADERS_AR = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

const REASON_LABELS_AR: Record<FastingReason, string> = {
  sunnah_mon_thu: 'الاثنين / الخميس',
  white_day: 'الأيام البيض',
  dawud: 'صيام داود',
  shawwal: 'ست من شوال',
  dhul_hijjah_nine: 'تسع ذي الحجة',
  arafah: 'يوم عرفة',
  ashura: 'عاشوراء / تاسوعاء',
  muharram: 'صيام المحرم',
  ramadan: 'رمضان',
  qada: 'قضاء',
  voluntary: 'تطوع',
};

export function QiblaFastingView({
  cities,
  selectedCity,
  customCityName,
  onSelectCity,
  qibla,
  fastingEntries,
  onToggleFastingDay,
  now,
}: QiblaFastingViewProps) {
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [compassStatus, setCompassStatus] = useState<string | null>(null);
  const [sensorActive, setSensorActive] = useState(false);

  const year = now.getFullYear();
  const month = now.getMonth();

  useEffect(() => {
    if (!sensorActive) return;
    const handler = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(Math.round(webkitHeading));
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading(Math.round((360 - event.alpha) % 360));
      }
    };
    window.addEventListener('deviceorientation', handler, true);
    return () => window.removeEventListener('deviceorientation', handler, true);
  }, [sensorActive]);

  const handleEnableCompass = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setCompassStatus('جهازك لا يدعم حساس البوصلة، يمكنك استخدام شريط التوجيه اليدوي أدناه.');
      return;
    }
    const orientationCtor = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    try {
      if (typeof orientationCtor.requestPermission === 'function') {
        const permission = await orientationCtor.requestPermission();
        if (permission !== 'granted') {
          setCompassStatus('لم يُسمح بالوصول إلى البوصلة. استخدم شريط التوجيه اليدوي.');
          return;
        }
      }
      setSensorActive(true);
      setCompassStatus('تم تفعيل حساس الاتجاه. وجّه الهاتف حتى ينطبق مؤشر الكعبة بالأعلى.');
    } catch {
      setCompassStatus('تعذّر تفعيل حساس الاتجاه على هذا المتصفح.');
    }
  };

  // Angle of the Kaaba pointer relative to top of device
  const relativeAngle = ((qibla.bearingDeg - deviceHeading) % 360 + 360) % 360;
  const isAligned = relativeAngle <= 6 || relativeAngle >= 354;

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = firstOfMonth.getDay(); // 0 = Sunday

    const cells: Array<null | {
      date: Date;
      dateKey: string;
      dayNum: number;
      hijriDay: number;
      monThu: boolean;
      whiteDay: boolean;
      defaultReason: FastingReason;
      entry?: FastingEntry;
    }> = [];

    for (let i = 0; i < startWeekday; i += 1) cells.push(null);

    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(year, month, d);
      const dateKey = getDateKey(date);
      const monThu = isMondayOrThursday(date);
      const white = isWhiteDay(date);
      const defaultReason: FastingReason = white
        ? 'white_day'
        : monThu
        ? 'sunnah_mon_thu'
        : 'voluntary';
      cells.push({
        date,
        dateKey,
        dayNum: d,
        hijriDay: getHijriDayNumber(date),
        monThu,
        whiteDay: white,
        defaultReason,
        entry: fastingEntries[dateKey],
      });
    }
    return cells;
  }, [year, month, fastingEntries]);

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-TN', { month: 'long', year: 'numeric' }).format(now);
    } catch {
      return `${year}-${month + 1}`;
    }
  }, [now, year, month]);

  const fastedThisMonth = calendarDays.filter((c) => c && c.entry?.completed).length;
  const totalFastedAllTime = Object.values(fastingEntries).filter((e) => e.completed).length;
  const todayKey = getDateKey(now);
  const activeCityLabel = customCityName || selectedCity.nameAr;

  return (
    <div className="space-y-6">
      <div className="border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
          القبلة ومتابعة الصيام
        </h1>
        <p className="mt-1 text-sm text-emerald-950/70 dark:text-emerald-100/70">
          حساب دقيق لزاوية القبلة والمسافة إلى الكعبة المشرفة، وتقويم لمتابعة صيام السنة والتطوع.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Qibla Compass Card */}
        <section className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 lg:col-span-5 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-emerald-950 dark:text-white">بوصلة القبلة</h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65">
                {activeCityLabel} · {qibla.distanceKm.toLocaleString('en-US')} كم عن مكة
              </p>
            </div>
            <div className="relative">
              <label htmlFor="qibla-city-select" className="sr-only">
                تغيير المدينة للقبلة
              </label>
              <MapPin className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-600 dark:text-amber-300" />
              <select
                id="qibla-city-select"
                value={customCityName ? '__custom__' : selectedCity.id}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') onSelectCity(e.target.value);
                }}
                className="h-9 appearance-none rounded-lg border border-emerald-950/15 bg-[#f6f7f4] pe-7 ps-8 text-xs font-semibold text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
              >
                {customCityName && <option value="__custom__">{customCityName}</option>}
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-950/55 dark:text-emerald-200/60" />
            </div>
          </div>

          {/* Crisp SVG Compass Dial */}
          <div className="flex flex-col items-center gap-4 py-2">
            <div
              className="relative flex h-64 w-64 items-center justify-center"
              role="img"
              aria-label={`اتجاه القبلة ${qibla.bearingDeg} درجة باتجاه ${qibla.cardinalAr}`}
            >
              <svg viewBox="0 0 260 260" className="h-full w-full">
                {/* Fixed outer ring */}
                <circle
                  cx="130"
                  cy="130"
                  r="118"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className={isAligned ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-950/15 dark:text-emerald-800'}
                />
                {/* Top reference tick (phone forward direction) */}
                <polygon
                  points="130,4 124,18 136,18"
                  className={isAligned ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-amber-600 dark:fill-amber-400'}
                />

                {/* Rotating compass rose (rotates opposite device heading) */}
                <g transform={`rotate(${-deviceHeading} 130 130)`} className="transition-transform duration-150">
                  <circle
                    cx="130"
                    cy="130"
                    r="102"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                    className="text-emerald-950/20 dark:text-emerald-700/70"
                  />
                  {/* Cardinal labels */}
                  <text x="130" y="38" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-[13px] font-bold">ش</text>
                  <text x="130" y="232" textAnchor="middle" className="fill-emerald-950/55 dark:fill-emerald-200/55 text-[12px] font-semibold">ج</text>
                  <text x="224" y="135" textAnchor="middle" className="fill-emerald-950/55 dark:fill-emerald-200/55 text-[12px] font-semibold">ق</text>
                  <text x="36" y="135" textAnchor="middle" className="fill-emerald-950/55 dark:fill-emerald-200/55 text-[12px] font-semibold">غ</text>

                  {/* Kaaba bearing needle */}
                  <g transform={`rotate(${qibla.bearingDeg} 130 130)`}>
                    <line
                      x1="130"
                      y1="130"
                      x2="130"
                      y2="36"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className={isAligned ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}
                    />
                    {/* Minimal Kaaba icon marker */}
                    <rect
                      x="120"
                      y="24"
                      width="20"
                      height="20"
                      rx="3"
                      className="fill-emerald-950 stroke-amber-400 dark:fill-[#04150f] dark:stroke-amber-300"
                      strokeWidth="2"
                    />
                    <line x1="120" y1="30" x2="140" y2="30" className="stroke-amber-400 dark:stroke-amber-300" strokeWidth="2" />
                  </g>
                </g>

                {/* Center pivot */}
                <circle cx="130" cy="130" r="6" className="fill-emerald-900 dark:fill-amber-400" />
              </svg>
            </div>

            <div className="text-center space-y-1">
              <p className="text-3xl font-bold tabular-nums text-emerald-950 dark:text-white" dir="ltr">
                {qibla.bearingDeg}°
              </p>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                {isAligned ? 'أنت الآن باتجاه القبلة تماماً' : `اتجاه الكعبة: ${qibla.cardinalAr}`}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-emerald-950/10 pt-4 dark:border-emerald-900/50">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-emerald-950/70 dark:text-emerald-200/75">
                <label htmlFor="heading-slider">توجيه البوصلة يدوياً (زاوية الشمال)</label>
                <span className="font-mono tabular-nums">{deviceHeading}°</span>
              </div>
              <input
                id="heading-slider"
                type="range"
                min={0}
                max={359}
                value={deviceHeading}
                onChange={(e) => setDeviceHeading(Number(e.target.value))}
                className="w-full accent-amber-600 dark:accent-amber-400"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleEnableCompass()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
            >
              <Compass className="h-4 w-4" />
              <span>{sensorActive ? 'حساس الاتجاه مفعّل' : 'تفعيل بوصلة الجهاز'}</span>
            </button>

            {compassStatus && (
              <p className="text-xs leading-5 text-emerald-950/65 dark:text-emerald-200/70" role="status">
                {compassStatus}
              </p>
            )}
          </div>
        </section>

        {/* Sunnah Fasting Tracker */}
        <section className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 lg:col-span-7 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950 dark:text-white">
                <Moon className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>سجل الصيام — {monthLabel}</span>
              </h2>
              <p className="mt-0.5 text-xs text-emerald-950/60 dark:text-emerald-200/65">
                اضغط على أي يوم لتسجيله كـيوم صيام أو إلغائه. تُميَّز أيام الاثنين والخميس والأيام البيض تلقائياً.
              </p>
            </div>
            <div className="text-xs font-semibold text-emerald-900 dark:text-amber-300 tabular-nums">
              {fastedThisMonth} يوم هذا الشهر · {totalFastedAllTime} إجمالي
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-emerald-950/60 dark:text-emerald-200/60">
            {WEEKDAY_HEADERS_AR.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const completed = Boolean(cell.entry?.completed);
              const isToday = cell.dateKey === todayKey;
              const isSunnah = cell.monThu || cell.whiteDay;
              const ariaReason = REASON_LABELS_AR[cell.entry?.reason ?? cell.defaultReason];

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  aria-pressed={completed}
                  aria-label={`يوم ${cell.dayNum} (${cell.hijriDay} هـ) — ${ariaReason}${completed ? ' — تم الصيام' : ''}`}
                  onClick={() => onToggleFastingDay(cell.dateKey, cell.defaultReason)}
                  className={`relative flex min-h-[56px] flex-col items-center justify-center rounded-xl border text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    completed
                      ? 'border-emerald-700 bg-emerald-800 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-[#04150f]'
                      : isToday
                      ? 'border-amber-600 bg-amber-50 text-emerald-950 dark:border-amber-400 dark:bg-[#0d3326] dark:text-white'
                      : isSunnah
                      ? 'border-emerald-950/15 bg-[#f6f7f4] text-emerald-950 hover:border-amber-500/50 dark:border-emerald-800/80 dark:bg-[#0a2a1f] dark:text-emerald-50'
                      : 'border-emerald-950/8 bg-transparent text-emerald-950/85 hover:bg-emerald-950/5 dark:border-emerald-900/40 dark:text-emerald-100/80 dark:hover:bg-[#0a2a1f]'
                  }`}
                >
                  <span className="text-sm font-bold tabular-nums">{cell.dayNum}</span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      completed
                        ? 'text-emerald-100 dark:text-[#04150f]/80'
                        : cell.whiteDay
                        ? 'font-bold text-amber-700 dark:text-amber-300'
                        : 'text-emerald-950/50 dark:text-emerald-200/55'
                    }`}
                  >
                    {cell.hijriDay > 0 ? `${cell.hijriDay} هـ` : ''}
                  </span>
                  {completed && <Check className="absolute top-1 end-1 h-3 w-3" />}
                </button>
              );
            })}
          </div>

          {/* Clean unboxed legend */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-emerald-950/10 pt-4 text-xs text-emerald-950/70 dark:border-emerald-900/50 dark:text-emerald-200/70">
            <span>الذهبي: يوم صيام مسجّل</span>
            <span aria-hidden="true">·</span>
            <span>الإطار البارز: اليوم</span>
            <span aria-hidden="true">·</span>
            <span>تمييز تلقائي للأيام البيض (13-14-15 هـ) والاثنين والخميس</span>
          </div>
        </section>
      </div>
    </div>
  );
}
