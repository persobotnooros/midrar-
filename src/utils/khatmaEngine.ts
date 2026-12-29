import type {
  KhatmaGoalPreset,
  KhatmaRecord,
  QuranPageProgress,
  QuranReadingSession,
} from '../types';
import { getDateKey } from './prayerMath';

export const TOTAL_MUSHAF_PAGES = 604;

// Accurate Juz start pages in standard 604-page Madani Mushaf
export const JUZ_START_PAGES: number[] = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export function getJuzForPage(pageNumber: number): number {
  const safe = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(pageNumber)));
  let juz = 1;
  for (let i = 0; i < JUZ_START_PAGES.length; i += 1) {
    if (safe >= JUZ_START_PAGES[i]) {
      juz = i + 1;
    } else {
      break;
    }
  }
  return juz;
}

export function getPagesInJuz(juz: number): number[] {
  const safeJuz = Math.max(1, Math.min(30, juz));
  const start = JUZ_START_PAGES[safeJuz - 1];
  const end = safeJuz < 30 ? JUZ_START_PAGES[safeJuz] - 1 : TOTAL_MUSHAF_PAGES;
  const pages: number[] = [];
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  return pages;
}

export function createNewKhatma(
  name: string,
  goalPreset: KhatmaGoalPreset = 30,
  todayKey: string = getDateKey(new Date()),
  customTargetDateKey?: string
): KhatmaRecord {
  const days = getTargetDaysCount(goalPreset, todayKey, customTargetDateKey);
  const dailyTargetPages = Math.max(1, Math.ceil(TOTAL_MUSHAF_PAGES / days));
  return {
    id: `khatma-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'ختمة جديدة',
    createdAt: new Date().toISOString(),
    startedDateKey: todayKey,
    isArchived: false,
    goalPreset,
    customTargetDateKey,
    dailyTargetPages,
    currentPage: 1,
    pageProgress: {},
  };
}

export function getTargetDaysCount(
  goalPreset: KhatmaGoalPreset,
  todayKey: string,
  customTargetDateKey?: string
): number {
  if (goalPreset !== 'custom') return goalPreset;
  if (!customTargetDateKey) return 30;
  const [y1, m1, d1] = todayKey.split('-').map(Number);
  const [y2, m2, d2] = customTargetDateKey.split('-').map(Number);
  if (!y1 || !y2) return 30;
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((utc2 - utc1) / 86400000));
}

/**
 * Marks a page as read, partial, or unread in a khatma without ever double-counting pages.
 * Automatically updates completedDateKey when all 604 unique pages are marked as read.
 */
export function updateKhatmaPageProgress(
  khatma: KhatmaRecord,
  input: {
    pageNumber: number;
    status: QuranPageProgress['status'];
    surahNumber?: number;
    startAyah?: number;
    endAyah?: number;
    versesReadCount?: number;
    dateKey: string;
  }
): KhatmaRecord {
  const page = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(input.pageNumber)));
  const nextProgress = { ...khatma.pageProgress };

  if (input.status === 'unread') {
    delete nextProgress[page];
  } else {
    nextProgress[page] = {
      pageNumber: page,
      status: input.status,
      surahNumber: input.surahNumber,
      startAyah: input.startAyah,
      endAyah: input.endAyah,
      versesReadCount: input.versesReadCount,
      readDateKey: input.dateKey,
      updatedAt: new Date().toISOString(),
    };
  }

  const readCount = Object.values(nextProgress).filter((p) => p.status === 'read').length;
  const completedDateKey = readCount >= TOTAL_MUSHAF_PAGES ? (khatma.completedDateKey ?? input.dateKey) : undefined;

  return {
    ...khatma,
    currentPage: page,
    pageProgress: nextProgress,
    completedDateKey,
  };
}

/**
 * Marks a range of pages (e.g., an entire Surah) as read without double-counting already read pages.
 * Returns updated Khatma and the array of newly completed page numbers.
 */
export function markPageRangeRead(
  khatma: KhatmaRecord,
  startPage: number,
  endPage: number,
  surahNumber: number,
  dateKey: string
): { updated: KhatmaRecord; newlyReadPages: number[] } {
  const s = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.min(startPage, endPage)));
  const e = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.max(startPage, endPage)));
  let updated = khatma;
  const newlyReadPages: number[] = [];

  for (let p = s; p <= e; p += 1) {
    if (updated.pageProgress[p]?.status !== 'read') {
      newlyReadPages.push(p);
    }
    updated = updateKhatmaPageProgress(updated, {
      pageNumber: p,
      status: 'read',
      surahNumber,
      dateKey,
    });
  }

  return { updated, newlyReadPages };
}

export interface KhatmaStatsSummary {
  readPages: number;
  partialPages: number;
  unreadPages: number;
  remainingPages: number;
  percentComplete: number;
  surahsVisited: number;
  totalVersesLogged: number;
  averagePagesPerDay: number;
  recentPagesPerDay7d: number;
  averagePagesPerWeek: number;
  activeReadingDays: number;
  estimatedDaysRemaining: number | null;
  estimatedCompletionDate: Date | null;
  requiredDailyPagesForGoal: number;
}

/**
 * Computes live, non-duplicate Khatma statistics and completion date estimates based on actual reading history.
 */
export function computeKhatmaStats(
  khatma: KhatmaRecord,
  sessions: QuranReadingSession[],
  today: Date = new Date()
): KhatmaStatsSummary {
  const todayKey = getDateKey(today);
  const entries = Object.values(khatma.pageProgress);
  const readEntries = entries.filter((e) => e.status === 'read');
  const partialEntries = entries.filter((e) => e.status === 'partial');

  const readPages = readEntries.length;
  const partialPages = partialEntries.length;
  const remainingPages = Math.max(0, TOTAL_MUSHAF_PAGES - readPages);
  const unreadPages = Math.max(0, TOTAL_MUSHAF_PAGES - readPages - partialPages);
  const percentComplete = Number(((readPages / TOTAL_MUSHAF_PAGES) * 100).toFixed(2));

  const surahSet = new Set<number>();
  let totalVersesLogged = 0;
  const activeDates = new Set<string>();

  for (const e of entries) {
    if (e.surahNumber) surahSet.add(e.surahNumber);
    if (e.versesReadCount) totalVersesLogged += e.versesReadCount;
    if (e.readDateKey) activeDates.add(e.readDateKey);
  }

  const khatmaSessions = sessions.filter((s) => s.khatmaId === khatma.id);
  const last7Map = new Set<string>();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    last7Map.add(getDateKey(d));
  }

  let pagesInLast7Days = 0;
  const pagesByDate = new Map<string, Set<number>>();
  for (const e of readEntries) {
    if (!e.readDateKey) continue;
    if (!pagesByDate.has(e.readDateKey)) pagesByDate.set(e.readDateKey, new Set());
    pagesByDate.get(e.readDateKey)!.add(e.pageNumber);
    if (last7Map.has(e.readDateKey)) {
      pagesInLast7Days += 1;
    }
  }

  // Fallback check sessions for reading activity dates
  for (const s of khatmaSessions) {
    activeDates.add(s.dateKey);
    s.surahNumbers.forEach((n) => surahSet.add(n));
  }

  const [sy, sm, sd] = khatma.startedDateKey.split('-').map(Number);
  const startDate = sy && sm && sd ? new Date(sy, sm - 1, sd) : today;
  const daysSinceStart = Math.max(
    1,
    Math.round(
      (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
        Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())) /
        86400000
    ) + 1
  );

  const activeReadingDays = activeDates.size;
  const averagePagesPerDay = readPages > 0 ? Number((readPages / Math.max(1, daysSinceStart)).toFixed(2)) : 0;
  const recentPagesPerDay7d = pagesInLast7Days > 0 ? Number((pagesInLast7Days / 7).toFixed(2)) : 0;
  const averagePagesPerWeek = Number(((recentPagesPerDay7d || averagePagesPerDay) * 7).toFixed(1));

  // Prefer recent 7-day pace when available; otherwise overall pace
  const activePace =
    recentPagesPerDay7d >= 0.15 ? recentPagesPerDay7d : averagePagesPerDay >= 0.15 ? averagePagesPerDay : 0;

  let estimatedDaysRemaining: number | null = null;
  let estimatedCompletionDate: Date | null = null;

  if (remainingPages === 0) {
    estimatedDaysRemaining = 0;
    estimatedCompletionDate = today;
  } else if (activePace > 0) {
    estimatedDaysRemaining = Math.ceil(remainingPages / activePace);
    estimatedCompletionDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + estimatedDaysRemaining
    );
  }

  // Goal target pages/day calculation
  let goalRemainingDays: number;
  if (khatma.goalPreset === 'custom' && khatma.customTargetDateKey) {
    goalRemainingDays = getTargetDaysCount('custom', todayKey, khatma.customTargetDateKey);
  } else {
    const presetDays = typeof khatma.goalPreset === 'number' ? khatma.goalPreset : 30;
    goalRemainingDays = Math.max(1, presetDays - (daysSinceStart - 1));
  }
  const requiredDailyPagesForGoal =
    remainingPages === 0 ? 0 : Math.max(1, Math.ceil(remainingPages / goalRemainingDays));

  return {
    readPages,
    partialPages,
    unreadPages,
    remainingPages,
    percentComplete,
    surahsVisited: surahSet.size,
    totalVersesLogged,
    averagePagesPerDay,
    recentPagesPerDay7d,
    averagePagesPerWeek,
    activeReadingDays,
    estimatedDaysRemaining,
    estimatedCompletionDate,
    requiredDailyPagesForGoal,
  };
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  pages: number;
}

export function getReadingActivitySeries(
  khatma: KhatmaRecord,
  daysCount: number,
  today: Date = new Date()
): DailyActivityPoint[] {
  const counts = new Map<string, number>();
  for (const e of Object.values(khatma.pageProgress)) {
    if (e.status === 'read' && e.readDateKey) {
      counts.set(e.readDateKey, (counts.get(e.readDateKey) ?? 0) + 1);
    }
  }

  const points: DailyActivityPoint[] = [];
  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = getDateKey(d);
    const label = daysCount <= 7
      ? new Intl.DateTimeFormat('ar-TN', { weekday: 'short' }).format(d)
      : String(d.getDate());
    points.push({ dateKey: key, label, pages: counts.get(key) ?? 0 });
  }
  return points;
}

export function getTodayReadingSummary(
  khatma: KhatmaRecord,
  sessions: QuranReadingSession[],
  todayKey: string
): {
  pagesReadToday: number;
  versesReadToday: number;
  surahsVisitedToday: number;
  durationMinutesToday: number;
  goalAchieved: boolean;
} {
  const todayPages = Object.values(khatma.pageProgress).filter(
    (p) => p.status === 'read' && p.readDateKey === todayKey
  );
  const todayPartial = Object.values(khatma.pageProgress).filter(
    (p) => p.status === 'partial' && p.readDateKey === todayKey
  );
  const todaySessions = sessions.filter((s) => s.khatmaId === khatma.id && s.dateKey === todayKey);

  const surahs = new Set<number>();
  let verses = 0;
  for (const p of [...todayPages, ...todayPartial]) {
    if (p.surahNumber) surahs.add(p.surahNumber);
    if (p.versesReadCount) verses += p.versesReadCount;
  }
  for (const s of todaySessions) {
    s.surahNumbers.forEach((n) => surahs.add(n));
  }
  const durationMinutesToday = todaySessions.reduce((acc, s) => acc + (s.durationMinutes ?? 0), 0);

  return {
    pagesReadToday: todayPages.length,
    versesReadToday: verses,
    surahsVisitedToday: surahs.size,
    durationMinutesToday,
    goalAchieved: todayPages.length >= khatma.dailyTargetPages,
  };
}
