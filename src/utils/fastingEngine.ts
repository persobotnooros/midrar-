import type {
  AshuraPairing,
  FastingCategoryId,
  FastingEntry,
  FastingReason,
  FastingScheduleSettings,
  HijriDateParts,
  ProhibitedReasonId,
} from '../types';
import { getDateKey } from './prayerMath';

export const HIJRI_MONTHS_AR: string[] = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الثاني',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export interface FastingCategoryMeta {
  id: FastingCategoryId;
  nameAr: string;
  shortNameAr: string;
  description: string;
  hadithRef: string;
  colorClass: string;
  dotColor: string;
  reason: FastingReason;
}

export const FASTING_CATEGORIES: Record<FastingCategoryId, FastingCategoryMeta> = {
  mon_thu: {
    id: 'mon_thu',
    nameAr: 'صيام الإثنين والخميس',
    shortNameAr: 'الإثنين/الخميس',
    description: 'تُعرض الأعمال فيهما على الله تعالى، وكان النبي ﷺ يتحرّى صيامهما.',
    hadithRef: '«تُعرض الأعمال يوم الإثنين والخميس، فأحب أن يُعرض عملي وأنا صائم» — سنن الترمذي (حديث حسن صحيح).',
    colorClass: 'border-sky-500/50 bg-sky-500/10 text-sky-900 dark:text-sky-200',
    dotColor: '#0ea5e9',
    reason: 'sunnah_mon_thu',
  },
  white_days: {
    id: 'white_days',
    nameAr: 'الأيام البيض',
    shortNameAr: 'الأيام البيض',
    description: 'أيام 13 و14 و15 من كل شهر هجري؛ وصيام ثلاثة أيام من كل شهر كصيام الدهر.',
    hadithRef: '«إذا صمتَ من الشهر ثلاثة أيام فصم ثلاث عشرة وأربع عشرة وخمس عشرة» — الترمذي والنسائي.',
    colorClass: 'border-amber-500/60 bg-amber-500/12 text-amber-900 dark:text-amber-200',
    dotColor: '#f59e0b',
    reason: 'white_day',
  },
  dawud: {
    id: 'dawud',
    nameAr: 'صيام داود عليه السلام',
    shortNameAr: 'صيام داود',
    description: 'صيام يوم وإفطار يوم؛ أحبّ الصيام إلى الله تعالى. يستمر تسلسل الجدول حتى لو فاتك يوم.',
    hadithRef: '«أحب الصيام إلى الله صيام داود، كان يصوم يوماً ويفطر يوماً» — متفق عليه.',
    colorClass: 'border-violet-500/50 bg-violet-500/10 text-violet-900 dark:text-violet-200',
    dotColor: '#8b5cf6',
    reason: 'dawud',
  },
  shawwal: {
    id: 'shawwal',
    nameAr: 'ستة أيام من شوال',
    shortNameAr: 'ست شوال',
    description: 'تُصام متتابعة أو متفرقة خلال شهر شوال بعد يوم عيد الفطر.',
    hadithRef: '«من صام رمضان ثم أتبعه ستاً من شوال كان كصيام الدهر» — صحيح مسلم.',
    colorClass: 'border-teal-500/55 bg-teal-500/10 text-teal-900 dark:text-teal-200',
    dotColor: '#14b8a6',
    reason: 'shawwal',
  },
  dhul_hijjah_nine: {
    id: 'dhul_hijjah_nine',
    nameAr: 'الأيام التسعة الأولى من ذي الحجة',
    shortNameAr: 'تسع ذي الحجة',
    description: 'أفضل أيام الدنيا للعمل الصالح، ومن أعظمه الصيام (عدا يوم العيد 10 ذو الحجة).',
    hadithRef: '«ما من أيام العمل الصالح فيها أحب إلى الله من هذه الأيام» — صحيح البخاري.',
    colorClass: 'border-emerald-500/55 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200',
    dotColor: '#10b981',
    reason: 'dhul_hijjah_nine',
  },
  arafah: {
    id: 'arafah',
    nameAr: 'يوم عرفة (9 ذو الحجة)',
    shortNameAr: 'يوم عرفة',
    description: 'صيامه سنّة مؤكدة لغير الحاج؛ يُكفّر ذنوب سنتين بإذن الله. لا يُسنّ صيامه للحاج بعرفة.',
    hadithRef: '«صيام يوم عرفة أحتسب على الله أن يُكفّر السنة التي قبله والسنة التي بعده» — صحيح مسلم.',
    colorClass: 'border-yellow-500/75 bg-yellow-500/18 text-yellow-950 dark:text-yellow-200',
    dotColor: '#eab308',
    reason: 'arafah',
  },
  ashura: {
    id: 'ashura',
    nameAr: 'عاشوراء وتاسوعاء',
    shortNameAr: 'عاشوراء',
    description: 'يُستحب صيام 9 و10 محرم أو 10 و11 محرم مخالفةً لأهل الكتاب، وتكفير ذنوب سنة ماضية.',
    hadithRef: '«صيام يوم عاشوراء أحتسب على الله أن يُكفّر السنة التي قبله» — صحيح مسلم.',
    colorClass: 'border-rose-500/55 bg-rose-500/10 text-rose-900 dark:text-rose-200',
    dotColor: '#f43f5e',
    reason: 'ashura',
  },
  muharram: {
    id: 'muharram',
    nameAr: 'صيام شهر المحرم',
    shortNameAr: 'شهر المحرم',
    description: 'أفضل الصيام بعد رمضان شهر الله المحرم، ويُستحب الإكثار من التطوع فيه.',
    hadithRef: '«أفضل الصيام بعد رمضان شهر الله المحرم» — صحيح مسلم.',
    colorClass: 'border-indigo-500/45 bg-indigo-500/10 text-indigo-900 dark:text-indigo-200',
    dotColor: '#6366f1',
    reason: 'muharram',
  },
  ramadan: {
    id: 'ramadan',
    nameAr: 'صيام شهر رمضان (فرض)',
    shortNameAr: 'رمضان',
    description: 'الصيام الواجب ركن من أركان الإسلام.',
    hadithRef: '﴿شَهْرُ رَمَضَانَ الَّذِي أُنْزِلَ فِيهِ الْقُرْآنُ﴾ — سورة البقرة: 185.',
    colorClass: 'border-emerald-600/65 bg-emerald-600/15 text-emerald-950 dark:text-emerald-100',
    dotColor: '#059669',
    reason: 'ramadan',
  },
  qada: {
    id: 'qada',
    nameAr: 'قضاء واجب',
    shortNameAr: 'قضاء',
    description: 'قضاء أيام فاتت من صيام رمضان الواجب.',
    hadithRef: '﴿فَعِدَّةٌ مِنْ أَيَّامٍ أُخَرَ﴾ — سورة البقرة: 184.',
    colorClass: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-900 dark:text-cyan-200',
    dotColor: '#06b6d4',
    reason: 'qada',
  },
  voluntary: {
    id: 'voluntary',
    nameAr: 'صيام تطوع عام',
    shortNameAr: 'تطوع',
    description: 'صيام نافلة في غير الأيام المنهي عنها.',
    hadithRef: '«من صام يوماً في سبيل الله بعّد الله وجهه عن النار سبعين خريفاً» — متفق عليه.',
    colorClass: 'border-emerald-950/20 bg-emerald-950/5 text-emerald-900 dark:border-emerald-800 dark:text-emerald-200',
    dotColor: '#64748b',
    reason: 'voluntary',
  },
};

export interface ProhibitedDayInfo {
  id: ProhibitedReasonId;
  titleAr: string;
  rulingAr: string;
  detailAr: string;
}

export const PROHIBITED_DAYS_META: Record<ProhibitedReasonId, ProhibitedDayInfo> = {
  eid_fitr: {
    id: 'eid_fitr',
    titleAr: 'عيد الفطر (1 شوال)',
    rulingAr: 'يُحرّم الصيام بإجماع العلماء',
    detailAr: 'نهى النبي ﷺ عن صوم يوم الفطر ويوم الأضحى، وهو يوم فرح وضيافة للمسلمين.',
  },
  eid_adha: {
    id: 'eid_adha',
    titleAr: 'عيد الأضحى (10 ذو الحجة)',
    rulingAr: 'يُحرّم الصيام بإجماع العلماء',
    detailAr: 'لا يُشرع الصيام فيه لا تطوعاً ولا قضاءً؛ لنهي النبي ﷺ الصريح عن صوم يوم النحر.',
  },
  tashreeq: {
    id: 'tashreeq',
    titleAr: 'أيام التشريق (11، 12، 13 ذو الحجة)',
    rulingAr: 'يُنهى عن صيامها تطوعاً',
    detailAr: 'هي أيام أكل وشرب وذكر لله تعالى. استثنى جمهور الفقهاء (ومنهم المالكية والحنابلة) صيامها للمتمتع والقارن العاجز عن الهدي.',
  },
};

/**
 * Pure tabular Islamic fallback used only if Intl.DateTimeFormat islamic calendar is unavailable.
 */
function fallbackGregorianToHijri(date: Date): { year: number; month: number; day: number } {
  const jd =
    Math.floor((1461 * (date.getFullYear() + 4800 + Math.floor((date.getMonth() + 1 - 14) / 12))) / 4) +
    Math.floor((367 * (date.getMonth() + 1 - 2 - 12 * Math.floor((date.getMonth() + 1 - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((date.getFullYear() + 4900 + Math.floor((date.getMonth() + 1 - 14) / 12)) / 100)) / 4) +
    date.getDate() -
    32075;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month: Math.min(12, Math.max(1, month)), day: Math.min(30, Math.max(1, day)) };
}

/**
 * Converts a Gregorian date to Hijri date parts with optional manual moon-sighting offset.
 * Shifting the input date by `offsetDays` accurately rolls across month and year boundaries.
 */
export function getHijriDateParts(date: Date, offsetDays = 0): HijriDateParts {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + Math.round(offsetDays), 12, 0, 0);
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(shifted);
    const day = parseInt(parts.find((p) => p.type === 'day')?.value ?? '0', 10);
    const month = parseInt(parts.find((p) => p.type === 'month')?.value ?? '0', 10);
    const year = parseInt(parts.find((p) => p.type === 'year')?.value ?? '0', 10);
    if (day > 0 && month >= 1 && month <= 12 && year > 0) {
      return {
        year,
        month,
        day,
        monthNameAr: HIJRI_MONTHS_AR[month - 1] ?? `شهر ${month}`,
      };
    }
  } catch {
    // Fallback below
  }
  const fb = fallbackGregorianToHijri(shifted);
  return {
    ...fb,
    monthNameAr: HIJRI_MONTHS_AR[fb.month - 1] ?? `شهر ${fb.month}`,
  };
}

export function formatHijriPartsAr(parts: HijriDateParts): string {
  return `${parts.day} ${parts.monthNameAr} ${parts.year} هـ`;
}

export function getProhibitedFastingInfo(hijri: HijriDateParts): ProhibitedDayInfo | null {
  if (hijri.month === 10 && hijri.day === 1) return PROHIBITED_DAYS_META.eid_fitr;
  if (hijri.month === 12 && hijri.day === 10) return PROHIBITED_DAYS_META.eid_adha;
  if (hijri.month === 12 && (hijri.day === 11 || hijri.day === 12 || hijri.day === 13)) {
    return PROHIBITED_DAYS_META.tashreeq;
  }
  return null;
}

function diffDaysLocal(dateA: Date, dateB: Date): number {
  const utcA = Date.UTC(dateA.getFullYear(), dateA.getMonth(), dateA.getDate());
  const utcB = Date.UTC(dateB.getFullYear(), dateB.getMonth(), dateB.getDate());
  return Math.round((utcA - utcB) / 86400000);
}

/**
 * Determines whether a given date falls on a Prophet Dawud alternating fasting day.
 * The cycle never breaks if a day is missed; manual overrides apply only to their specific date.
 */
export function isDawudFastingDay(
  date: Date,
  settings: Pick<FastingScheduleSettings, 'dawudActive' | 'dawudStartDateKey' | 'dawudOverrides'>
): boolean {
  if (!settings.dawudActive) return false;
  const key = getDateKey(date);
  if (Object.prototype.hasOwnProperty.call(settings.dawudOverrides, key)) {
    return settings.dawudOverrides[key];
  }
  if (!settings.dawudStartDateKey) return false;
  const [y, m, d] = settings.dawudStartDateKey.split('-').map(Number);
  if (!y || !m || !d) return false;
  const anchor = new Date(y, m - 1, d);
  const delta = diffDaysLocal(date, anchor);
  return Math.abs(delta) % 2 === 0;
}

export interface DayFastingClassification {
  dateKey: string;
  hijri: HijriDateParts;
  prohibited: ProhibitedDayInfo | null;
  isObligatoryRamadan: boolean;
  categories: FastingCategoryId[];
  primaryCategory: FastingCategoryId | null;
  isDawudDay: boolean;
  isRecommendedAshura: boolean;
}

export function classifyDayForFasting(
  date: Date,
  settings: FastingScheduleSettings
): DayFastingClassification {
  const dateKey = getDateKey(date);
  const hijri = getHijriDateParts(date, settings.hijriOffsetDays);
  const prohibited = getProhibitedFastingInfo(hijri);
  const isObligatoryRamadan = hijri.month === 9;
  const categories: FastingCategoryId[] = [];

  if (prohibited) {
    return {
      dateKey,
      hijri,
      prohibited,
      isObligatoryRamadan: false,
      categories: [],
      primaryCategory: null,
      isDawudDay: false,
      isRecommendedAshura: false,
    };
  }

  if (isObligatoryRamadan) {
    return {
      dateKey,
      hijri,
      prohibited: null,
      isObligatoryRamadan: true,
      categories: ['ramadan'],
      primaryCategory: 'ramadan',
      isDawudDay: false,
      isRecommendedAshura: false,
    };
  }

  const dow = date.getDay();
  const isAshuraPairDay =
    hijri.month === 1 &&
    (settings.ashuraPairing === '9_10'
      ? hijri.day === 9 || hijri.day === 10
      : hijri.day === 10 || hijri.day === 11);

  // Priority order for primary visual highlight
  if (hijri.month === 12 && hijri.day === 9) {
    categories.push('arafah', 'dhul_hijjah_nine');
  } else if (hijri.month === 12 && hijri.day >= 1 && hijri.day <= 8) {
    categories.push('dhul_hijjah_nine');
  }

  if (hijri.month === 1 && (hijri.day === 9 || hijri.day === 10 || hijri.day === 11)) {
    categories.push('ashura');
  }

  if (hijri.month === 1) {
    categories.push('muharram');
  }

  if (hijri.month === 10 && hijri.day >= 2 && hijri.day <= 30) {
    categories.push('shawwal');
  }

  if (hijri.day === 13 || hijri.day === 14 || hijri.day === 15) {
    categories.push('white_days');
  }

  if (dow === 1 || dow === 4) {
    categories.push('mon_thu');
  }

  const dawudDay = isDawudFastingDay(date, settings);
  if (dawudDay) {
    categories.push('dawud');
  }

  // Deduplicate keeping priority order
  const unique = Array.from(new Set(categories));

  return {
    dateKey,
    hijri,
    prohibited: null,
    isObligatoryRamadan: false,
    categories: unique,
    primaryCategory: unique[0] ?? null,
    isDawudDay: dawudDay,
    isRecommendedAshura: isAshuraPairDay,
  };
}

export interface UpcomingFastingOccasion {
  id: string;
  category: FastingCategoryId;
  titleAr: string;
  date: Date;
  dateKey: string;
  hijri: HijriDateParts;
  daysRemaining: number;
  countdownDays: number;
  hoursRemaining: number;
  minutesRemaining: number;
  isActiveToday: boolean;
  noteAr?: string;
}

function buildOccasionCountdown(
  now: Date,
  targetDate: Date,
  id: string,
  category: FastingCategoryId,
  titleAr: string,
  hijri: HijriDateParts,
  noteAr?: string
): UpcomingFastingOccasion {
  const daysRemaining = Math.max(0, diffDaysLocal(targetDate, now));
  const isActiveToday = daysRemaining === 0;
  let countdownDays = 0;
  let hoursRemaining = 0;
  let minutesRemaining = 0;

  if (!isActiveToday) {
    const startOfTarget = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      0,
      0,
      0
    );
    const diffMs = Math.max(0, startOfTarget.getTime() - now.getTime());
    const totalMinutes = Math.floor(diffMs / 60000);
    countdownDays = Math.floor(totalMinutes / (24 * 60));
    hoursRemaining = Math.floor((totalMinutes % (24 * 60)) / 60);
    minutesRemaining = totalMinutes % 60;
  }

  return {
    id,
    category,
    titleAr,
    date: targetDate,
    dateKey: getDateKey(targetDate),
    hijri,
    daysRemaining,
    countdownDays,
    hoursRemaining,
    minutesRemaining,
    isActiveToday,
    noteAr,
  };
}

/**
 * Dynamically scans up to 400 days ahead to find the next occurrence of each voluntary fasting occasion.
 * Never hardcodes dates and respects local moon-sighting offsets and prohibited days.
 */
export function getUpcomingFastingOccasions(
  now: Date,
  settings: FastingScheduleSettings
): UpcomingFastingOccasion[] {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const found: Record<string, UpcomingFastingOccasion> = {};

  for (let i = 0; i <= 400; i += 1) {
    const cursor = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const cls = classifyDayForFasting(cursor, settings);
    if (cls.prohibited) continue;

    const dow = cursor.getDay();
    if (!found.next_monday && dow === 1 && !cls.isObligatoryRamadan) {
      found.next_monday = buildOccasionCountdown(now, cursor, 'next_monday', 'mon_thu', 'الإثنين القادم', cls.hijri);
    }
    if (!found.next_thursday && dow === 4 && !cls.isObligatoryRamadan) {
      found.next_thursday = buildOccasionCountdown(now, cursor, 'next_thursday', 'mon_thu', 'الخميس القادم', cls.hijri);
    }
    if (!found.white_days && !cls.isObligatoryRamadan && (cls.hijri.day === 13 || cls.hijri.day === 14 || cls.hijri.day === 15)) {
      found.white_days = buildOccasionCountdown(
        now,
        cursor,
        'white_days',
        'white_days',
        'الأيام البيض',
        cls.hijri,
        cls.hijri.day === 13 ? 'أول أيام البيض (13 - 14 - 15)' : `اليوم ${cls.hijri.day} من الأيام البيض`
      );
    }
    if (settings.dawudActive && !found.dawud && cls.isDawudDay) {
      found.dawud = buildOccasionCountdown(now, cursor, 'dawud', 'dawud', 'يوم صيام داود', cls.hijri);
    }
    if (!found.shawwal && cls.hijri.month === 10 && cls.hijri.day >= 2 && cls.hijri.day <= 24) {
      found.shawwal = buildOccasionCountdown(
        now,
        cursor,
        'shawwal',
        'shawwal',
        'ستة أيام من شوال',
        cls.hijri,
        'تُصام متتابعة أو متفرقة خلال شوال'
      );
    }
    if (!found.dhul_hijjah && cls.hijri.month === 12 && cls.hijri.day === 1) {
      found.dhul_hijjah = buildOccasionCountdown(
        now,
        cursor,
        'dhul_hijjah',
        'dhul_hijjah_nine',
        'عشر ذي الحجة (بداية التسع)',
        cls.hijri
      );
    }
    if (!found.arafah && cls.hijri.month === 12 && cls.hijri.day === 9) {
      found.arafah = buildOccasionCountdown(
        now,
        cursor,
        'arafah',
        'arafah',
        'يوم عرفة (9 ذو الحجة)',
        cls.hijri,
        'سنة مؤكدة لغير الحاج'
      );
    }
    if (!found.ashura && cls.hijri.month === 1 && cls.hijri.day === 10) {
      found.ashura = buildOccasionCountdown(
        now,
        cursor,
        'ashura',
        'ashura',
        settings.ashuraPairing === '9_10' ? 'تاسوعاء وعاشوراء' : 'عاشوراء والحادي عشر',
        cls.hijri,
        settings.ashuraPairing === '9_10' ? '9 و10 محرم' : '10 و11 محرم'
      );
    }
    if (!found.muharram && cls.hijri.month === 1 && cls.hijri.day >= 1 && cls.hijri.day <= 29) {
      found.muharram = buildOccasionCountdown(
        now,
        cursor,
        'muharram',
        'muharram',
        'شهر الله المحرم',
        cls.hijri,
        'أفضل الصيام بعد رمضان'
      );
    }
  }

  return Object.values(found).sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function getDefaultAshuraDates(pairing: AshuraPairing): number[] {
  return pairing === '9_10' ? [9, 10] : [10, 11];
}

export function countShawwalProgress(
  entries: Record<string, FastingEntry>,
  now: Date,
  hijriOffsetDays: number
): { completed: number; remaining: number; isInShawwal: boolean; daysLeftInShawwal: number; warningEndingSoon: boolean } {
  const currentHijri = getHijriDateParts(now, hijriOffsetDays);
  const isInShawwal = currentHijri.month === 10;
  let completed = 0;

  for (const entry of Object.values(entries)) {
    if (!entry.completed) continue;
    const [y, m, d] = entry.dateKey.split('-').map(Number);
    if (!y || !m || !d) continue;
    const h = getHijriDateParts(new Date(y, m - 1, d), hijriOffsetDays);
    if (h.year === currentHijri.year && h.month === 10 && h.day >= 2) {
      completed += 1;
    }
  }

  const daysLeftInShawwal = isInShawwal ? Math.max(0, 30 - currentHijri.day) : 0;
  const remaining = Math.max(0, 6 - completed);
  const warningEndingSoon = isInShawwal && remaining > 0 && daysLeftInShawwal <= remaining + 3;

  return { completed, remaining, isInShawwal, daysLeftInShawwal, warningEndingSoon };
}

export function formatRemainingDaysAr(days: number): string {
  if (days <= 0) return 'اليوم';
  if (days === 1) return 'غداً (يوم واحد)';
  if (days === 2) return 'بعد يومين';
  if (days >= 3 && days <= 10) return `بعد ${days} أيام`;
  return `بعد ${days} يوماً`;
}

export function getFastingYearStats(
  entries: Record<string, FastingEntry>,
  year: number
): { completed: number; missed: number; byCategory: Partial<Record<FastingReason, number>> } {
  let completed = 0;
  let missed = 0;
  const byCategory: Partial<Record<FastingReason, number>> = {};

  for (const entry of Object.values(entries)) {
    const entryYear = parseInt(entry.dateKey.slice(0, 4), 10);
    if (entryYear !== year) continue;
    if (entry.completed) {
      completed += 1;
      byCategory[entry.reason] = (byCategory[entry.reason] ?? 0) + 1;
    } else if (entry.missed) {
      missed += 1;
    }
  }

  return { completed, missed, byCategory };
}
