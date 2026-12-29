import type { QalunReciter } from '../types';

/**
 * Verified full-Quran (114 surahs) audio reciters in Riwayat Qalun 'an Nafi'
 * served via cdn.mp3quran.net (HTTP 200 verified).
 */
export const QALUN_RECITERS: QalunReciter[] = [
  {
    id: 'husary-qalun',
    nameAr: 'محمود خليل الحصري',
    styleAr: 'قالون عن نافع — مرتل',
    server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/',
    totalSurahs: 114,
  },
  {
    id: 'hudhaifi-qalun',
    nameAr: 'علي بن عبدالرحمن الحذيفي',
    styleAr: 'قالون عن نافع — مرتل',
    server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r2/',
    totalSurahs: 114,
  },
  {
    id: 'dokali-qalun',
    nameAr: 'الدوكالي محمد العالم',
    styleAr: 'قالون عن نافع — مرتل',
    server: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/',
    totalSurahs: 114,
  },
  {
    id: 'tarabulsi-qalun',
    nameAr: 'أحمد الطرابلسي',
    styleAr: 'قالون عن نافع — مرتل',
    server: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r1/',
    totalSurahs: 114,
  },
  {
    id: 'daawob-qalun',
    nameAr: 'طارق عبدالغني دعوب',
    styleAr: 'قالون عن نافع — مرتل',
    server: 'https://cdn.mp3quran.net/audio/tareq-daawob/r1/',
    totalSurahs: 114,
  },
  {
    id: 'saber-qalun',
    nameAr: 'صابر عبدالحكم',
    styleAr: 'قالون — قصر المنفصل مع صلة ميم الجمع',
    server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r10/',
    totalSurahs: 114,
  },
  {
    id: 'naehi-qalun',
    nameAr: 'وليد النائحي',
    styleAr: 'قالون عن نافع من طريق أبي نشيط',
    server: 'https://cdn.mp3quran.net/audio/waleed-naehi/r1/',
    totalSurahs: 114,
  },
];

export const DEFAULT_QALUN_RECITER_ID = QALUN_RECITERS[0].id;

export function buildQalunAudioUrl(server: string, surahNumber: number): string {
  const padded = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const normalizedServer = server.endsWith('/') ? server : `${server}/`;
  return `${normalizedServer}${padded}.mp3`;
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
