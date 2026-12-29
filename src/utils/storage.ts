import type {
  BookmarkInfo,
  CalcMethodId,
  FastingEntry,
  FastingScheduleSettings,
  HabitItem,
  KhatmaSettings,
  TafsirId,
} from '../types';
import { DEFAULT_QALUN_RECITER_ID } from '../data/reciters';
import { createNewKhatma } from './khatmaEngine';
import { getDateKey } from './prayerMath';

export interface StoredAppState {
  schemaVersion: number;
  theme: 'dark' | 'light';
  cityId: string;
  customCity?: {
    nameAr: string;
    lat: number;
    lng: number;
    timezoneOffsetHours: number;
  };
  calcMethod: CalcMethodId;
  prayerChecks: Record<string, string[]>;
  bookmark: BookmarkInfo | null;
  quranFontSize: number;
  selectedTafsir: TafsirId;
  showTafsir: boolean;
  tajweedEnabled: boolean;
  selectedQalunReciterId: string;
  adhkarProgress: Record<string, Record<string, number>>;
  tasbihCount: number;
  tasbihTotalToday: Record<string, number>;
  tasbihTarget: number;
  tasbihPhraseIndex: number;
  habits: HabitItem[];
  habitCompletions: Record<string, string[]>;
  fastingEntries: Record<string, FastingEntry>;
  fastingSettings: FastingScheduleSettings;
  khatmaSettings: KhatmaSettings;
}

const STORAGE_KEY = 'mishkat_companion_state_v1';

export const DEFAULT_HABITS: HabitItem[] = [
  {
    id: 'h-fajr',
    title: 'صلاة الفجر في وقتها',
    subtitle: 'من صلى البردين دخل الجنة',
    category: 'prayer',
  },
  {
    id: 'h-quran',
    title: 'ورد القرآن الكريم (صفحة أو أكثر)',
    subtitle: 'القراءة برواية قالون عن نافع',
    category: 'quran',
  },
  {
    id: 'h-adhkar-morning',
    title: 'أذكار الصباح والمساء',
    subtitle: 'حصن المسلم اليومي وطمأنينة القلب',
    category: 'dhikr',
  },
  {
    id: 'h-duha',
    title: 'صلاة الضحى',
    subtitle: 'ركعتان صدقة عن كل سُلامى',
    category: 'prayer',
  },
  {
    id: 'h-istighfar',
    title: 'الاستغفار والصلاة على النبي ﷺ (100 مرة)',
    subtitle: 'مفتاح البركة وتفريج الهموم',
    category: 'dhikr',
  },
  {
    id: 'h-charity',
    title: 'صدقة أو عمل خير خفي',
    subtitle: 'ولو بكلمة طيبة أو إزالة أذى',
    category: 'charity',
  },
];

export function createDefaultFastingSettings(todayKey = getDateKey(new Date())): FastingScheduleSettings {
  return {
    hijriOffsetDays: 0,
    dawudActive: false,
    dawudStartDateKey: todayKey,
    dawudOverrides: {},
    ashuraPairing: '9_10',
    annualGoalDays: 36,
    notifications: {
      enabled: false,
      threeDaysBefore: true,
      oneDayBefore: true,
      eveningBefore: true,
      preFajr: true,
      onFastingDay: true,
      preFajrMinutesBefore: 45,
    },
  };
}

export function createDefaultKhatmaSettings(todayKey = getDateKey(new Date())): KhatmaSettings {
  const initialKhatma = createNewKhatma('ختمتي الحالية', 30, todayKey);
  initialKhatma.id = 'khatma-default-1';
  return {
    activeKhatmaId: initialKhatma.id,
    khatmas: [initialKhatma],
    sessions: [],
    reminders: {
      enabled: false,
      dailyReminderTime: '20:30',
      inactivityDays: 3,
      targetReminder: true,
      deadlineReminder: true,
      completionCongrats: true,
    },
  };
}

export const DEFAULT_STATE: StoredAppState = {
  schemaVersion: 2,
  theme: 'dark',
  cityId: 'tunis',
  calcMethod: 'tunisia',
  prayerChecks: {},
  bookmark: {
    surahNumber: 1,
    ayahNumber: 1,
    surahNameAr: 'الفاتحة',
    updatedAt: new Date().toISOString(),
  },
  quranFontSize: 28,
  selectedTafsir: 'muyassar',
  showTafsir: true,
  tajweedEnabled: false,
  selectedQalunReciterId: DEFAULT_QALUN_RECITER_ID,
  adhkarProgress: {},
  tasbihCount: 0,
  tasbihTotalToday: {},
  tasbihTarget: 33,
  tasbihPhraseIndex: 0,
  habits: DEFAULT_HABITS,
  habitCompletions: {},
  fastingEntries: {},
  fastingSettings: createDefaultFastingSettings(),
  khatmaSettings: createDefaultKhatmaSettings(),
};

/**
 * Lossless migration loader preserving all existing v1 user records while merging v2
 * Fasting and Khatma defaults.
 */
export function loadAppState(): StoredAppState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredAppState>;
    const defaultFasting = createDefaultFastingSettings();
    const defaultKhatma = createDefaultKhatmaSettings();

    const mergedFastingSettings: FastingScheduleSettings = {
      ...defaultFasting,
      ...(parsed.fastingSettings ?? {}),
      dawudOverrides: parsed.fastingSettings?.dawudOverrides ?? {},
      notifications: {
        ...defaultFasting.notifications,
        ...(parsed.fastingSettings?.notifications ?? {}),
      },
    };

    const existingKhatmas = parsed.khatmaSettings?.khatmas;
    const hasValidKhatmas = Array.isArray(existingKhatmas) && existingKhatmas.length > 0;
    const mergedKhatmaSettings: KhatmaSettings = hasValidKhatmas
      ? {
          activeKhatmaId:
            parsed.khatmaSettings?.activeKhatmaId &&
            existingKhatmas.some((k) => k.id === parsed.khatmaSettings!.activeKhatmaId)
              ? parsed.khatmaSettings.activeKhatmaId
              : existingKhatmas[0].id,
          khatmas: existingKhatmas,
          sessions: Array.isArray(parsed.khatmaSettings?.sessions) ? parsed.khatmaSettings.sessions : [],
          reminders: {
            ...defaultKhatma.reminders,
            ...(parsed.khatmaSettings?.reminders ?? {}),
          },
        }
      : defaultKhatma;

    return {
      ...DEFAULT_STATE,
      ...parsed,
      schemaVersion: 2,
      habits: Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : DEFAULT_HABITS,
      prayerChecks: parsed.prayerChecks ?? {},
      adhkarProgress: parsed.adhkarProgress ?? {},
      tasbihTotalToday: parsed.tasbihTotalToday ?? {},
      habitCompletions: parsed.habitCompletions ?? {},
      fastingEntries: parsed.fastingEntries ?? {},
      fastingSettings: mergedFastingSettings,
      khatmaSettings: mergedKhatmaSettings,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveAppState(state: StoredAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
