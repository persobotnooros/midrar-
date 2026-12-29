export type ActiveTab = 'home' | 'quran' | 'khatma' | 'fasting' | 'adhkar' | 'qibla' | 'habits';

export type CalcMethodId = 'tunisia' | 'mwl' | 'egypt' | 'umm_al_qura';

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  lat: number;
  lng: number;
  timezoneOffsetHours: number;
  defaultMethod: CalcMethodId;
}

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimesResult {
  fajr: number;    // minutes since midnight (0..1439)
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface NextPrayerInfo {
  name: PrayerName;
  nameAr: string;
  timeMinutes: number;
  remainingSeconds: number;
  isTomorrow: boolean;
}

export interface QiblaInfo {
  bearingDeg: number;
  distanceKm: number;
  cardinalAr: string;
}

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  revelation: 'makki' | 'madani';
  ayahCount: number;
  startPage: number; // Standard 604-page Madani Mushaf start page
  offlineAvailable?: boolean;
}

export interface AyahItem {
  numberInSurah: number;
  text: string;
  tafsir?: string;
  tajweedText?: string;
}

export type TafsirId =
  | 'muyassar'
  | 'saddi'
  | 'jalalayn'
  | 'ibn_kathir'
  | 'qurtubi'
  | 'baghawi'
  | 'waseet'
  | 'tabari';

export interface TafsirOption {
  id: TafsirId;
  nameAr: string;
  authorAr: string;
  shortNoteAr: string;
  provider: 'alquran_cloud' | 'quran_com';
  editionKey: string;
  offlineAvailable?: boolean;
}

export interface QalunReciter {
  id: string;
  nameAr: string;
  styleAr: string;
  server: string;
  totalSurahs: number;
}

export type TajweedCategoryId =
  | 'nun_tanween'
  | 'mim_sakinah'
  | 'madd'
  | 'qalqalah_other'
  | 'qalun_usool';

export interface TajweedRuleItem {
  id: string;
  category: TajweedCategoryId;
  titleAr: string;
  lettersAr?: string;
  harakatAr?: string;
  colorKey?: string;
  summaryAr: string;
  exampleAr: string;
  exampleNoteAr: string;
}

export type AdhkarCategory = 'morning' | 'evening' | 'after_prayer' | 'sleep';

export interface DhikrItem {
  id: string;
  category: AdhkarCategory;
  arabic: string;
  target: number;
  source: string;
  virtue: string;
}

export type HadithCategory = 'all' | 'faith' | 'prayer' | 'character' | 'knowledge' | 'fasting';

export interface HadithItem {
  id: string;
  category: Exclude<HadithCategory, 'all'>;
  text: string;
  narrator: string;
  source: string;
  benefit: string;
}

export interface HabitItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'prayer' | 'quran' | 'dhikr' | 'charity' | 'custom';
  isCustom?: boolean;
}

export interface BookmarkInfo {
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  updatedAt: string;
}

// ==========================================
// FEATURE 1: SMART VOLUNTARY FASTING TYPES
// ==========================================

export type FastingCategoryId =
  | 'mon_thu'
  | 'white_days'
  | 'dawud'
  | 'shawwal'
  | 'dhul_hijjah_nine'
  | 'arafah'
  | 'ashura'
  | 'muharram'
  | 'voluntary'
  | 'qada'
  | 'ramadan';

export type FastingReason =
  | 'sunnah_mon_thu'
  | 'white_day'
  | 'dawud'
  | 'shawwal'
  | 'dhul_hijjah_nine'
  | 'arafah'
  | 'ashura'
  | 'muharram'
  | 'ramadan'
  | 'qada'
  | 'voluntary';

export type ProhibitedReasonId = 'eid_fitr' | 'eid_adha' | 'tashreeq';

export type AshuraPairing = '9_10' | '10_11';

export interface HijriDateParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..30
  monthNameAr: string;
}

export interface FastingEntry {
  dateKey: string; // YYYY-MM-DD
  completed: boolean;
  reason: FastingReason;
  missed?: boolean;
  note?: string;
}

export interface FastingNotificationPrefs {
  enabled: boolean;
  threeDaysBefore: boolean;
  oneDayBefore: boolean;
  eveningBefore: boolean;
  preFajr: boolean;
  onFastingDay: boolean;
  preFajrMinutesBefore: number;
}

export interface FastingScheduleSettings {
  hijriOffsetDays: number; // -2 to +2 for local moon sighting
  dawudActive: boolean;
  dawudStartDateKey: string; // YYYY-MM-DD anchoring the alternating cycle
  dawudOverrides: Record<string, boolean>; // Manual overrides (true = fast, false = break)
  ashuraPairing: AshuraPairing;
  annualGoalDays: number;
  notifications: FastingNotificationPrefs;
}

// ==========================================
// FEATURE 2: INTELLIGENT QURAN KHATMA TYPES
// ==========================================

export type PageReadStatus = 'unread' | 'partial' | 'read';

export interface QuranPageProgress {
  pageNumber: number; // 1..604
  status: PageReadStatus;
  surahNumber?: number;
  startAyah?: number;
  endAyah?: number;
  versesReadCount?: number;
  readDateKey?: string; // YYYY-MM-DD
  updatedAt: string;
}

export interface QuranReadingSession {
  id: string;
  khatmaId: string;
  dateKey: string; // YYYY-MM-DD
  pages: number[];
  surahNumbers: number[];
  versesRead: number;
  durationMinutes?: number;
  createdAt: string;
  note?: string;
}

export type KhatmaGoalPreset = 30 | 45 | 60 | 90 | 'custom';

export interface KhatmaRecord {
  id: string;
  name: string;
  createdAt: string;
  startedDateKey: string;
  completedDateKey?: string;
  isArchived: boolean;
  goalPreset: KhatmaGoalPreset;
  customTargetDateKey?: string;
  dailyTargetPages: number;
  currentPage: number;
  pageProgress: Record<number, QuranPageProgress>; // pageNumber -> progress
}

export interface QuranReminderPrefs {
  enabled: boolean;
  dailyReminderTime: string; // HH:mm
  inactivityDays: number;
  targetReminder: boolean;
  deadlineReminder: boolean;
  completionCongrats: boolean;
}

export interface KhatmaSettings {
  activeKhatmaId: string;
  khatmas: KhatmaRecord[];
  sessions: QuranReadingSession[];
  reminders: QuranReminderPrefs;
}
