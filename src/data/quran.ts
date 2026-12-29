import type { AyahItem, SurahMeta, TafsirId, TafsirOption } from '../types';
import { alignTafsirToAyahs, stripHtmlToText, stripLeadingBasmalah } from '../utils/tajweedParser';

export const OFFLINE_SURAH_NUMBERS = new Set([1, 93, 94, 97, 103, 108, 112, 113, 114]);

export const SURAH_LIST: SurahMeta[] = [
  { number: 1, nameAr: 'الفاتحة', nameEn: 'Al-Fatihah', revelation: 'makki', ayahCount: 7, startPage: 1, offlineAvailable: true },
  { number: 2, nameAr: 'البقرة', nameEn: 'Al-Baqarah', revelation: 'madani', ayahCount: 286, startPage: 2 },
  { number: 3, nameAr: 'آل عمران', nameEn: 'Ali Imran', revelation: 'madani', ayahCount: 200, startPage: 50 },
  { number: 4, nameAr: 'النساء', nameEn: 'An-Nisa', revelation: 'madani', ayahCount: 176, startPage: 77 },
  { number: 5, nameAr: 'المائدة', nameEn: 'Al-Maidah', revelation: 'madani', ayahCount: 120, startPage: 106 },
  { number: 6, nameAr: 'الأنعام', nameEn: 'Al-Anam', revelation: 'makki', ayahCount: 165, startPage: 128 },
  { number: 7, nameAr: 'الأعراف', nameEn: 'Al-Araf', revelation: 'makki', ayahCount: 206, startPage: 151 },
  { number: 8, nameAr: 'الأنفال', nameEn: 'Al-Anfal', revelation: 'madani', ayahCount: 75, startPage: 177 },
  { number: 9, nameAr: 'التوبة', nameEn: 'At-Tawbah', revelation: 'madani', ayahCount: 129, startPage: 187 },
  { number: 10, nameAr: 'يونس', nameEn: 'Yunus', revelation: 'makki', ayahCount: 109, startPage: 208 },
  { number: 11, nameAr: 'هود', nameEn: 'Hud', revelation: 'makki', ayahCount: 123, startPage: 221 },
  { number: 12, nameAr: 'يوسف', nameEn: 'Yusuf', revelation: 'makki', ayahCount: 111, startPage: 235 },
  { number: 13, nameAr: 'الرعد', nameEn: 'Ar-Rad', revelation: 'madani', ayahCount: 43, startPage: 249 },
  { number: 14, nameAr: 'إبراهيم', nameEn: 'Ibrahim', revelation: 'makki', ayahCount: 52, startPage: 255 },
  { number: 15, nameAr: 'الحجر', nameEn: 'Al-Hijr', revelation: 'makki', ayahCount: 99, startPage: 262 },
  { number: 16, nameAr: 'النحل', nameEn: 'An-Nahl', revelation: 'makki', ayahCount: 128, startPage: 267 },
  { number: 17, nameAr: 'الإسراء', nameEn: 'Al-Isra', revelation: 'makki', ayahCount: 111, startPage: 282 },
  { number: 18, nameAr: 'الكهف', nameEn: 'Al-Kahf', revelation: 'makki', ayahCount: 110, startPage: 293 },
  { number: 19, nameAr: 'مريم', nameEn: 'Maryam', revelation: 'makki', ayahCount: 98, startPage: 305 },
  { number: 20, nameAr: 'طه', nameEn: 'Taha', revelation: 'makki', ayahCount: 135, startPage: 312 },
  { number: 21, nameAr: 'الأنبياء', nameEn: 'Al-Anbiya', revelation: 'makki', ayahCount: 112, startPage: 322 },
  { number: 22, nameAr: 'الحج', nameEn: 'Al-Hajj', revelation: 'madani', ayahCount: 78, startPage: 332 },
  { number: 23, nameAr: 'المؤمنون', nameEn: 'Al-Muminun', revelation: 'makki', ayahCount: 118, startPage: 342 },
  { number: 24, nameAr: 'النور', nameEn: 'An-Nur', revelation: 'madani', ayahCount: 64, startPage: 350 },
  { number: 25, nameAr: 'الفرقان', nameEn: 'Al-Furqan', revelation: 'makki', ayahCount: 77, startPage: 359 },
  { number: 26, nameAr: 'الشعراء', nameEn: 'Ash-Shuara', revelation: 'makki', ayahCount: 227, startPage: 367 },
  { number: 27, nameAr: 'النمل', nameEn: 'An-Naml', revelation: 'makki', ayahCount: 93, startPage: 377 },
  { number: 28, nameAr: 'القصص', nameEn: 'Al-Qasas', revelation: 'makki', ayahCount: 88, startPage: 385 },
  { number: 29, nameAr: 'العنكبوت', nameEn: 'Al-Ankabut', revelation: 'makki', ayahCount: 69, startPage: 396 },
  { number: 30, nameAr: 'الروم', nameEn: 'Ar-Rum', revelation: 'makki', ayahCount: 60, startPage: 404 },
  { number: 31, nameAr: 'لقمان', nameEn: 'Luqman', revelation: 'makki', ayahCount: 34, startPage: 411 },
  { number: 32, nameAr: 'السجدة', nameEn: 'As-Sajdah', revelation: 'makki', ayahCount: 30, startPage: 415 },
  { number: 33, nameAr: 'الأحزاب', nameEn: 'Al-Ahzab', revelation: 'madani', ayahCount: 73, startPage: 418 },
  { number: 34, nameAr: 'سبأ', nameEn: 'Saba', revelation: 'makki', ayahCount: 54, startPage: 428 },
  { number: 35, nameAr: 'فاطر', nameEn: 'Fatir', revelation: 'makki', ayahCount: 45, startPage: 434 },
  { number: 36, nameAr: 'يس', nameEn: 'Ya-Sin', revelation: 'makki', ayahCount: 83, startPage: 440 },
  { number: 37, nameAr: 'الصافات', nameEn: 'As-Saffat', revelation: 'makki', ayahCount: 182, startPage: 446 },
  { number: 38, nameAr: 'ص', nameEn: 'Sad', revelation: 'makki', ayahCount: 88, startPage: 453 },
  { number: 39, nameAr: 'الزمر', nameEn: 'Az-Zumar', revelation: 'makki', ayahCount: 75, startPage: 458 },
  { number: 40, nameAr: 'غافر', nameEn: 'Ghafir', revelation: 'makki', ayahCount: 85, startPage: 467 },
  { number: 41, nameAr: 'فصلت', nameEn: 'Fussilat', revelation: 'makki', ayahCount: 54, startPage: 477 },
  { number: 42, nameAr: 'الشورى', nameEn: 'Ash-Shura', revelation: 'makki', ayahCount: 53, startPage: 483 },
  { number: 43, nameAr: 'الزخرف', nameEn: 'Az-Zukhruf', revelation: 'makki', ayahCount: 89, startPage: 489 },
  { number: 44, nameAr: 'الدخان', nameEn: 'Ad-Dukhan', revelation: 'makki', ayahCount: 59, startPage: 496 },
  { number: 45, nameAr: 'الجاثية', nameEn: 'Al-Jathiyah', revelation: 'makki', ayahCount: 37, startPage: 499 },
  { number: 46, nameAr: 'الأحقاف', nameEn: 'Al-Ahqaf', revelation: 'makki', ayahCount: 35, startPage: 502 },
  { number: 47, nameAr: 'محمد', nameEn: 'Muhammad', revelation: 'madani', ayahCount: 38, startPage: 507 },
  { number: 48, nameAr: 'الفتح', nameEn: 'Al-Fath', revelation: 'madani', ayahCount: 29, startPage: 511 },
  { number: 49, nameAr: 'الحجرات', nameEn: 'Al-Hujurat', revelation: 'madani', ayahCount: 18, startPage: 515 },
  { number: 50, nameAr: 'ق', nameEn: 'Qaf', revelation: 'makki', ayahCount: 45, startPage: 518 },
  { number: 51, nameAr: 'الذاريات', nameEn: 'Adh-Dhariyat', revelation: 'makki', ayahCount: 60, startPage: 520 },
  { number: 52, nameAr: 'الطور', nameEn: 'At-Tur', revelation: 'makki', ayahCount: 49, startPage: 523 },
  { number: 53, nameAr: 'النجم', nameEn: 'An-Najm', revelation: 'makki', ayahCount: 62, startPage: 526 },
  { number: 54, nameAr: 'القمر', nameEn: 'Al-Qamar', revelation: 'makki', ayahCount: 55, startPage: 528 },
  { number: 55, nameAr: 'الرحمن', nameEn: 'Ar-Rahman', revelation: 'madani', ayahCount: 78, startPage: 531 },
  { number: 56, nameAr: 'الواقعة', nameEn: 'Al-Waqiah', revelation: 'makki', ayahCount: 96, startPage: 534 },
  { number: 57, nameAr: 'الحديد', nameEn: 'Al-Hadid', revelation: 'madani', ayahCount: 29, startPage: 537 },
  { number: 58, nameAr: 'المجادلة', nameEn: 'Al-Mujadila', revelation: 'madani', ayahCount: 22, startPage: 542 },
  { number: 59, nameAr: 'الحشر', nameEn: 'Al-Hashr', revelation: 'madani', ayahCount: 24, startPage: 545 },
  { number: 60, nameAr: 'الممتحنة', nameEn: 'Al-Mumtahanah', revelation: 'madani', ayahCount: 13, startPage: 549 },
  { number: 61, nameAr: 'الصف', nameEn: 'As-Saf', revelation: 'madani', ayahCount: 14, startPage: 551 },
  { number: 62, nameAr: 'الجمعة', nameEn: 'Al-Jumuah', revelation: 'madani', ayahCount: 11, startPage: 553 },
  { number: 63, nameAr: 'المنافقون', nameEn: 'Al-Munafiqun', revelation: 'madani', ayahCount: 11, startPage: 554 },
  { number: 64, nameAr: 'التغابن', nameEn: 'At-Taghabun', revelation: 'madani', ayahCount: 18, startPage: 556 },
  { number: 65, nameAr: 'الطلاق', nameEn: 'At-Talaq', revelation: 'madani', ayahCount: 12, startPage: 558 },
  { number: 66, nameAr: 'التحريم', nameEn: 'At-Tahrim', revelation: 'madani', ayahCount: 12, startPage: 560 },
  { number: 67, nameAr: 'الملك', nameEn: 'Al-Mulk', revelation: 'makki', ayahCount: 30, startPage: 562 },
  { number: 68, nameAr: 'القلم', nameEn: 'Al-Qalam', revelation: 'makki', ayahCount: 52, startPage: 564 },
  { number: 69, nameAr: 'الحاقة', nameEn: 'Al-Haqqah', revelation: 'makki', ayahCount: 52, startPage: 566 },
  { number: 70, nameAr: 'المعارج', nameEn: 'Al-Maarij', revelation: 'makki', ayahCount: 44, startPage: 568 },
  { number: 71, nameAr: 'نوح', nameEn: 'Nuh', revelation: 'makki', ayahCount: 28, startPage: 570 },
  { number: 72, nameAr: 'الجن', nameEn: 'Al-Jinn', revelation: 'makki', ayahCount: 28, startPage: 572 },
  { number: 73, nameAr: 'المزمل', nameEn: 'Al-Muzzammil', revelation: 'makki', ayahCount: 20, startPage: 574 },
  { number: 74, nameAr: 'المدثر', nameEn: 'Al-Muddaththir', revelation: 'makki', ayahCount: 56, startPage: 575 },
  { number: 75, nameAr: 'القيامة', nameEn: 'Al-Qiyamah', revelation: 'makki', ayahCount: 40, startPage: 577 },
  { number: 76, nameAr: 'الإنسان', nameEn: 'Al-Insan', revelation: 'madani', ayahCount: 31, startPage: 578 },
  { number: 77, nameAr: 'المرسلات', nameEn: 'Al-Mursalat', revelation: 'makki', ayahCount: 50, startPage: 580 },
  { number: 78, nameAr: 'النبأ', nameEn: 'An-Naba', revelation: 'makki', ayahCount: 40, startPage: 582 },
  { number: 79, nameAr: 'النازعات', nameEn: 'An-Naziat', revelation: 'makki', ayahCount: 46, startPage: 583 },
  { number: 80, nameAr: 'عبس', nameEn: 'Abasa', revelation: 'makki', ayahCount: 42, startPage: 585 },
  { number: 81, nameAr: 'التكوير', nameEn: 'At-Takwir', revelation: 'makki', ayahCount: 29, startPage: 586 },
  { number: 82, nameAr: 'الانفطار', nameEn: 'Al-Infitar', revelation: 'makki', ayahCount: 19, startPage: 587 },
  { number: 83, nameAr: 'المطففين', nameEn: 'Al-Mutaffifin', revelation: 'makki', ayahCount: 36, startPage: 587 },
  { number: 84, nameAr: 'الانشقاق', nameEn: 'Al-Inshiqaq', revelation: 'makki', ayahCount: 25, startPage: 589 },
  { number: 85, nameAr: 'البروج', nameEn: 'Al-Buruj', revelation: 'makki', ayahCount: 22, startPage: 590 },
  { number: 86, nameAr: 'الطارق', nameEn: 'At-Tariq', revelation: 'makki', ayahCount: 17, startPage: 591 },
  { number: 87, nameAr: 'الأعلى', nameEn: 'Al-Ala', revelation: 'makki', ayahCount: 19, startPage: 591 },
  { number: 88, nameAr: 'الغاشية', nameEn: 'Al-Ghashiyah', revelation: 'makki', ayahCount: 26, startPage: 592 },
  { number: 89, nameAr: 'الفجر', nameEn: 'Al-Fajr', revelation: 'makki', ayahCount: 30, startPage: 593 },
  { number: 90, nameAr: 'البلد', nameEn: 'Al-Balad', revelation: 'makki', ayahCount: 20, startPage: 594 },
  { number: 91, nameAr: 'الشمس', nameEn: 'Ash-Shams', revelation: 'makki', ayahCount: 15, startPage: 595 },
  { number: 92, nameAr: 'الليل', nameEn: 'Al-Layl', revelation: 'makki', ayahCount: 21, startPage: 595 },
  { number: 93, nameAr: 'الضحى', nameEn: 'Ad-Duhaa', revelation: 'makki', ayahCount: 11, startPage: 596, offlineAvailable: true },
  { number: 94, nameAr: 'الشرح', nameEn: 'Ash-Sharh', revelation: 'makki', ayahCount: 8, startPage: 596, offlineAvailable: true },
  { number: 95, nameAr: 'التين', nameEn: 'At-Tin', revelation: 'makki', ayahCount: 8, startPage: 597 },
  { number: 96, nameAr: 'العلق', nameEn: 'Al-Alaq', revelation: 'makki', ayahCount: 19, startPage: 597 },
  { number: 97, nameAr: 'القدر', nameEn: 'Al-Qadr', revelation: 'makki', ayahCount: 5, startPage: 598, offlineAvailable: true },
  { number: 98, nameAr: 'البينة', nameEn: 'Al-Bayyinah', revelation: 'madani', ayahCount: 8, startPage: 598 },
  { number: 99, nameAr: 'الزلزلة', nameEn: 'Az-Zalzalah', revelation: 'madani', ayahCount: 8, startPage: 599 },
  { number: 100, nameAr: 'العاديات', nameEn: 'Al-Adiyat', revelation: 'makki', ayahCount: 11, startPage: 599 },
  { number: 101, nameAr: 'القارعة', nameEn: 'Al-Qariah', revelation: 'makki', ayahCount: 11, startPage: 600 },
  { number: 102, nameAr: 'التكاثر', nameEn: 'At-Takathur', revelation: 'makki', ayahCount: 8, startPage: 600 },
  { number: 103, nameAr: 'العصر', nameEn: 'Al-Asr', revelation: 'makki', ayahCount: 3, startPage: 601, offlineAvailable: true },
  { number: 104, nameAr: 'الهمزة', nameEn: 'Al-Humazah', revelation: 'makki', ayahCount: 9, startPage: 601 },
  { number: 105, nameAr: 'الفيل', nameEn: 'Al-Fil', revelation: 'makki', ayahCount: 5, startPage: 601 },
  { number: 106, nameAr: 'قريش', nameEn: 'Quraysh', revelation: 'makki', ayahCount: 4, startPage: 602 },
  { number: 107, nameAr: 'الماعون', nameEn: 'Al-Maun', revelation: 'makki', ayahCount: 7, startPage: 602 },
  { number: 108, nameAr: 'الكوثر', nameEn: 'Al-Kawthar', revelation: 'makki', ayahCount: 3, startPage: 602, offlineAvailable: true },
  { number: 109, nameAr: 'الكافرون', nameEn: 'Al-Kafirun', revelation: 'makki', ayahCount: 6, startPage: 603 },
  { number: 110, nameAr: 'النصر', nameEn: 'An-Nasr', revelation: 'madani', ayahCount: 3, startPage: 603 },
  { number: 111, nameAr: 'المسد', nameEn: 'Al-Masad', revelation: 'makki', ayahCount: 5, startPage: 603 },
  { number: 112, nameAr: 'الإخلاص', nameEn: 'Al-Ikhlas', revelation: 'makki', ayahCount: 4, startPage: 604, offlineAvailable: true },
  { number: 113, nameAr: 'الفلق', nameEn: 'Al-Falaq', revelation: 'makki', ayahCount: 5, startPage: 604, offlineAvailable: true },
  { number: 114, nameAr: 'الناس', nameEn: 'An-Nas', revelation: 'makki', ayahCount: 6, startPage: 604, offlineAvailable: true },
];

export function getSurahForPage(pageNumber: number): SurahMeta {
  const safe = Math.max(1, Math.min(604, Math.round(pageNumber)));
  let match = SURAH_LIST[0];
  for (const s of SURAH_LIST) {
    if (s.startPage <= safe) {
      match = s;
    } else {
      break;
    }
  }
  return match;
}

export function getSurahPageRange(surahNumber: number): { startPage: number; endPage: number } {
  const idx = SURAH_LIST.findIndex((s) => s.number === surahNumber);
  if (idx === -1) return { startPage: 1, endPage: 1 };
  const current = SURAH_LIST[idx];
  const next = SURAH_LIST[idx + 1];
  if (!next) return { startPage: current.startPage, endPage: 604 };
  // Handle multiple short surahs starting on the same Mushaf page
  const endPage = next.startPage > current.startPage ? next.startPage - 1 : current.startPage;
  return { startPage: current.startPage, endPage };
}

/**
 * Offline bundled verses in Riwayat Qalun 'an Nafi' (Madani count) with concise Tafsir Al-Muyassar.
 * Note: In Riwayat Qalun, the Basmalah is not counted as the first ayah of Al-Fatihah,
 * "مَلِكِ يَوْمِ الدِّينِ" is read without an elongated alif, and Al-Fatihah completes 7 ayahs
 * by numbering "أَنْعَمْتَ عَلَيْهِمْ".
 */
export const OFFLINE_SURAHS: Record<number, AyahItem[]> = {
  1: [
    {
      numberInSurah: 1,
      text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
      tafsir: 'الثناء على الله بصفاته التي كلّها أوصاف كمال، وبنعمه الظاهرة والباطنة، وهو المالك والمربي لجميع الخلق.',
    },
    {
      numberInSurah: 2,
      text: 'الرَّحْمَنِ الرَّحِيمِ',
      tafsir: 'الرحمن ذو الرحمة العامة لجميع خلقه، والرحيم ذو الرحمة الخاصة بالمؤمنين.',
    },
    {
      numberInSurah: 3,
      text: 'مَلِكِ يَوْمِ الدِّينِ',
      tafsir: 'المتفرد بالملك والتصرف في يوم الجزاء والحساب. (قُرئت في رواية قالون عن نافع: مَلِكِ بغير ألف).',
    },
    {
      numberInSurah: 4,
      text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      tafsir: 'نخصّك وحدك بالعبادة والتذلل، ونستعين بك وحدك في جميع أمورنا.',
    },
    {
      numberInSurah: 5,
      text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
      tafsir: 'أرشدنا ووفقنا إلى الطريق الواضح الذي لا اعوجاج فيه، وهو الإسلام والسنة.',
    },
    {
      numberInSurah: 6,
      text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ',
      tafsir: 'طريق الذين أنعمت عليهم من النبيين والصديقين والشهداء والصالحين. (عدّت في المدني/قالون آية مستقلة).',
    },
    {
      numberInSurah: 7,
      text: 'غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
      tafsir: 'غير طريق من علموا الحق ولم يعملوا به، ولا طريق من ضلّوا عن الحق لجهلهم.',
    },
  ],
  93: [
    { numberInSurah: 1, text: 'وَالضُّحَى', tafsir: 'أقسم الله بوقت الضحى وهو أول النهار.' },
    { numberInSurah: 2, text: 'وَاللَّيْلِ إِذَا سَجَى', tafsir: 'وبالليل إذا سكن وأظلم.' },
    { numberInSurah: 3, text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَى', tafsir: 'ما تركك ربك يا محمد وما أبغضك.' },
    { numberInSurah: 4, text: 'وَلَلْآخِرَةُ خَيْرٌ لَكَ مِنَ الْأُولَى', tafsir: 'وللدار الآخرة خير لك من الدنيا وما فيها.' },
    { numberInSurah: 5, text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَى', tafsir: 'ولسوف يعطيك ربك من النصر والتمكين والشفاعة حتى ترضى.' },
    { numberInSurah: 6, text: 'أَلَمْ يَجِدْكَ يَتِيمًا فَآوَى', tafsir: 'ألم يجدك يتيماً فآواك ورعاك.' },
    { numberInSurah: 7, text: 'وَوَجَدَكَ ضَالًّا فَهَدَى', tafsir: 'ووجدك غير عالم بالوحي والشريعة فهداك إليها.' },
    { numberInSurah: 8, text: 'وَوَجَدَكَ عَائِلًا فَأَغْنَى', tafsir: 'ووجدك فقيراً فأغناك بالقناعة والرزق الحلال.' },
    { numberInSurah: 9, text: 'فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ', tafsir: 'فلا تُذِلّ اليتيم ولا تأخذ حقه.' },
    { numberInSurah: 10, text: 'وَأَمَّا السَّائِلَ فَلَا تَنْهَرْ', tafsir: 'ولا تزجر السائل بل أعطه أو ردّه بقول معروف.' },
    { numberInSurah: 11, text: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ', tafsir: 'وتحدث بنعمة ربك عليك شكراً وامتناناً.' },
  ],
  94: [
    { numberInSurah: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ', tafsir: 'ألم نوسّع لك صدرك بالإيمان والحكمة والسكينة؟' },
    { numberInSurah: 2, text: 'وَوَضَعْنَا عَنْكَ وِزْرَكَ', tafsir: 'وحططنا عنك ثقل ما كان يشقّ عليك.' },
    { numberInSurah: 3, text: 'الَّذِي أَنْقَضَ ظَهْرَكَ', tafsir: 'الذي أثقل ظهرك حمله.' },
    { numberInSurah: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ', tafsir: 'وجعلنا لك ذكراً عالياً في الدنيا والآخرة.' },
    { numberInSurah: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', tafsir: 'فإن مع الضيق والشدة فرجاً وسعة.' },
    { numberInSurah: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', tafsir: 'تأكيد على أن العسر الواحد يعقبه يسران.' },
    { numberInSurah: 7, text: 'فَإِذَا فَرَغْتَ فَانْصَبْ', tafsir: 'فإذا فرغت من أشغال الدنيا فاجتهد في العبادة.' },
    { numberInSurah: 8, text: 'وَإِلَى رَبِّكَ فَارْغَبْ', tafsir: 'وإلى ربك وحده توجّه بالرجاء والطلب.' },
  ],
  97: [
    { numberInSurah: 1, text: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ', tafsir: 'إنا أنزلنا القرآن الكريم في ليلة القدر المباركة ذات الشرف العظيم.' },
    { numberInSurah: 2, text: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ', tafsir: 'تعظيمٌ لشأن هذه الليلة وفضلها.' },
    { numberInSurah: 3, text: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِنْ أَلْفِ شَهْرٍ', tafsir: 'العمل الصالح فيها خير من عبادة ألف شهر ليس فيها ليلة القدر.' },
    { numberInSurah: 4, text: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِمْ مِنْ كُلِّ أَمْرٍ', tafsir: 'تنزل الملائكة وجبريل عليه السلام بالخير والبركة بإذن الله.' },
    { numberInSurah: 5, text: 'سَلَامٌ هِيَ حَتَّى مَطْلَعِ الْفَجْرِ', tafsir: 'هي أمن وسلام وخير خالص إلى طلوع الفجر.' },
  ],
  103: [
    { numberInSurah: 1, text: 'وَالْعَصْرِ', tafsir: 'أقسم الله بالدهر والزمن لعظم ما فيه من العبر.' },
    { numberInSurah: 2, text: 'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ', tafsir: 'إن جنس الإنسان لفي خسارة ونقصان.' },
    { numberInSurah: 3, text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', tafsir: 'إلا المؤمنين العاملين للصالحات الذين يوصي بعضهم بعضاً بالحق والصبر عليه.' },
  ],
  108: [
    { numberInSurah: 1, text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ', tafsir: 'إنا أعطيناك الخير الكثير في الدنيا والآخرة، ومنه نهر الكوثر في الجنة.' },
    { numberInSurah: 2, text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ', tafsir: 'فأخلص لربك صلاتك وأضحيتك.' },
    { numberInSurah: 3, text: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ', tafsir: 'إن مبغضك هو المقطوع الذكر والخير.' },
  ],
  112: [
    { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ', tafsir: 'قل: هو الله الواحد المتفرد بالألوهية والكمال.' },
    { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ', tafsir: 'الذي تُقصد إليه جميع الخلائق في حوائجها وهو غني عنها.' },
    { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', tafsir: 'ليس له ولد ولا والد، منزه عن النقائص.' },
    { numberInSurah: 4, text: 'وَلَمْ يَكُنْ لَهُ كُفُؤًا أَحَدٌ', tafsir: 'وليس له مثيل ولا نظير ولا شريك.' },
  ],
  113: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', tafsir: 'قل: أعتصم وأتحصن برب الصبح.' },
    { numberInSurah: 2, text: 'مِنْ شَرِّ مَا خَلَقَ', tafsir: 'من شر جميع المخلوقات المؤذية.' },
    { numberInSurah: 3, text: 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ', tafsir: 'ومن شر الليل إذا أظلم وما ينتشر فيه من الشرور.' },
    { numberInSurah: 4, text: 'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', tafsir: 'ومن شر السواحر اللاتي ينفثن في العقد.' },
    { numberInSurah: 5, text: 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ', tafsir: 'ومن شر الحاسد الذي يتمنى زوال النعمة عن غيره.' },
  ],
  114: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', tafsir: 'قل: أعتصم برب الناس ومربيهم.' },
    { numberInSurah: 2, text: 'مَلِكِ النَّاسِ', tafsir: 'مالك أمرهم والغني عنهم.' },
    { numberInSurah: 3, text: 'إِلَهِ النَّاسِ', tafsir: 'معبودهم الحق الذي لا يستحق العبادة غيره.' },
    { numberInSurah: 4, text: 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', tafsir: 'من شر الشيطان الذي يوسوس ثم يختفي عند ذكر الله.' },
    { numberInSurah: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', tafsir: 'الذي يلقي الشكوك والشر في قلوب الناس.' },
    { numberInSurah: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ', tafsir: 'سواء كان الموسوس من شياطين الجن أو شياطين الإنس.' },
  ],
};

export interface DailyReflectionVerse {
  surahNameAr: string;
  surahNumber: number;
  ayahNumber: number;
  text: string;
  tafsir: string;
}

export const DAILY_VERSES: DailyReflectionVerse[] = [
  {
    surahNameAr: 'النور',
    surahNumber: 24,
    ayahNumber: 35,
    text: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ مَثَلُ نُورِهِ كَمِشْكَاةٍ فِيهَا مِصْبَاحٌ',
    tafsir: 'المشكاة كوّة النور التي يُضاء بها قلب المؤمن بالإيمان والقرآن الكريم، فيسري أثره مِدْرَاراً في حياته.',
  },
  {
    surahNameAr: 'الشرح',
    surahNumber: 94,
    ayahNumber: 5,
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    tafsir: 'بشارة ربانية لكل قلب مثقل بأن الفرج مصاحب للشدة لا يتأخر عنها.',
  },
  {
    surahNameAr: 'الرعد',
    surahNumber: 13,
    ayahNumber: 28,
    text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    tafsir: 'السكينة الحقيقية لا تُشترى ولا تُستعار، بل تُنال بمداومة ذكر الله تعالى.',
  },
  {
    surahNameAr: 'الطلاق',
    surahNumber: 65,
    ayahNumber: 3,
    text: 'وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    tafsir: 'من صدق اعتماده على الله مع الأخذ بالأسباب كفاه الله ما أهمّه.',
  },
];

export const TAFSIR_OPTIONS: TafsirOption[] = [
  {
    id: 'muyassar',
    nameAr: 'التفسير الميسّر',
    authorAr: 'مجمع الملك فهد',
    shortNoteAr: 'واضح ومختصر ومناسب للقراءة اليومية',
    provider: 'alquran_cloud',
    editionKey: 'ar.muyassar',
    offlineAvailable: true,
  },
  {
    id: 'saddi',
    nameAr: 'تفسير السعدي',
    authorAr: 'الشيخ عبدالرحمن السعدي',
    shortNoteAr: 'تيسير الكريم الرحمن بأسلوب تربوي لطيف',
    provider: 'quran_com',
    editionKey: '91',
  },
  {
    id: 'jalalayn',
    nameAr: 'تفسير الجلالين',
    authorAr: 'المحلي والسيوطي',
    shortNoteAr: 'عبارة موجزة جامعة لبيان المعنى والإعراب',
    provider: 'alquran_cloud',
    editionKey: 'ar.jalalayn',
  },
  {
    id: 'ibn_kathir',
    nameAr: 'تفسير ابن كثير',
    authorAr: 'الحافظ ابن كثير',
    shortNoteAr: 'التفسير بالمأثور مع الآيات والأحاديث',
    provider: 'quran_com',
    editionKey: '14',
  },
  {
    id: 'qurtubi',
    nameAr: 'تفسير القرطبي',
    authorAr: 'الإمام القرطبي (مالكي)',
    shortNoteAr: 'الجامع لأحكام القرآن والفقه المالكي',
    provider: 'alquran_cloud',
    editionKey: 'ar.qurtubi',
  },
  {
    id: 'baghawi',
    nameAr: 'تفسير البغوي',
    authorAr: 'الإمام البغوي',
    shortNoteAr: 'معالم التنزيل — متوسط ومتوازن بالمأثور',
    provider: 'alquran_cloud',
    editionKey: 'ar.baghawi',
  },
  {
    id: 'waseet',
    nameAr: 'التفسير الوسيط',
    authorAr: 'د. محمد سيد طنطاوي',
    shortNoteAr: 'تفسير عصري سلس البيان والتقسيم',
    provider: 'alquran_cloud',
    editionKey: 'ar.waseet',
  },
  {
    id: 'tabari',
    nameAr: 'تفسير الطبري',
    authorAr: 'الإمام ابن جرير الطبري',
    shortNoteAr: 'جامع البيان عن تأويل آي القرآن',
    provider: 'quran_com',
    editionKey: '15',
  },
];

export function getTafsirOption(id: TafsirId): TafsirOption {
  return TAFSIR_OPTIONS.find((t) => t.id === id) ?? TAFSIR_OPTIONS[0];
}

// Lightweight in-memory caches so toggling Tafsirs or Tajweed is instant
const surahTextCache = new Map<number, AyahItem[]>();
const tafsirCache = new Map<string, Record<number, string>>();
const tajweedCache = new Map<number, Record<number, string>>();

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchTafsirMap(
  surahNumber: number,
  tafsirId: TafsirId
): Promise<Record<number, string>> {
  const cacheKey = `${surahNumber}:${tafsirId}`;
  const cached = tafsirCache.get(cacheKey);
  if (cached) return cached;

  const option = getTafsirOption(tafsirId);
  const map: Record<number, string> = {};

  if (option.provider === 'alquran_cloud') {
    const payload = await fetchJsonWithTimeout<{
      data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
    }>(`https://api.alquran.cloud/v1/surah/${surahNumber}/${option.editionKey}`);
    const list = payload.data?.ayahs ?? [];
    for (const item of list) {
      const cleaned = stripHtmlToText(item.text);
      if (cleaned) map[item.numberInSurah] = cleaned;
    }
  } else {
    const payload = await fetchJsonWithTimeout<{
      tafsirs?: Array<{ verse_key: string; text: string }>;
    }>(`https://api.quran.com/api/v4/tafsirs/${option.editionKey}/by_chapter/${surahNumber}?per_page=300`);
    const list = payload.tafsirs ?? [];
    for (const item of list) {
      const parts = item.verse_key.split(':');
      const ayahNum = Number(parts[1]);
      const cleaned = stripHtmlToText(item.text);
      if (Number.isFinite(ayahNum) && cleaned) {
        map[ayahNum] = cleaned;
      }
    }
  }

  if (Object.keys(map).length === 0) {
    throw new Error('Empty tafsir response');
  }
  tafsirCache.set(cacheKey, map);
  return map;
}

export async function fetchTajweedMap(surahNumber: number): Promise<Record<number, string>> {
  const cached = tajweedCache.get(surahNumber);
  if (cached) return cached;

  const payload = await fetchJsonWithTimeout<{
    data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
  }>(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-tajweed`);

  const map: Record<number, string> = {};
  for (const item of payload.data?.ayahs ?? []) {
    map[item.numberInSurah] = item.text;
  }

  if (Object.keys(map).length === 0) {
    throw new Error('Empty tajweed response');
  }
  tajweedCache.set(surahNumber, map);
  return map;
}

/**
 * Loads a surah's base verses (offline Qalun text immediately when bundled, else API).
 */
export async function fetchSurahWithTafsir(
  surahNumber: number,
  tafsirId: TafsirId = 'muyassar'
): Promise<{
  ayahs: AyahItem[];
  source: 'api' | 'offline';
  tafsirSource: 'api' | 'offline';
  errorMessage?: string;
  tafsirWarning?: string;
}> {
  const offline = OFFLINE_SURAHS[surahNumber];
  let baseAyahs: AyahItem[] | null = offline ? offline.map((a) => ({ ...a })) : (surahTextCache.get(surahNumber)?.map((a) => ({ ...a })) ?? null);
  let source: 'api' | 'offline' = offline ? 'offline' : 'api';

  if (!baseAyahs) {
    try {
      const payload = await fetchJsonWithTimeout<{
        data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
      }>(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-simple`);
      const textEdition = payload.data?.ayahs ?? [];
      if (textEdition.length === 0) throw new Error('Empty surah response');
      baseAyahs = textEdition
        .map((a) => ({
          numberInSurah: a.numberInSurah,
          text: stripLeadingBasmalah(a.text, surahNumber),
        }))
        .filter((a) => a.text.trim().length > 0);
      surahTextCache.set(surahNumber, baseAyahs);
      source = 'api';
    } catch {
      return {
        ayahs: [],
        source: 'offline',
        tafsirSource: 'offline',
        errorMessage:
          'تعذّر تحميل هذه السورة حالياً بدون اتصال بالإنترنت. يمكنك قراءة السور المتوفرة دون اتصال (الفاتحة، الضحى، الشرح، القدر، العصر، الكوثر، المعوذات).',
      };
    }
  }

  // If offline Qalun + default Muyassar, use bundled tafsir immediately with zero network wait
  if (offline && tafsirId === 'muyassar') {
    return { ayahs: baseAyahs, source: 'offline', tafsirSource: 'offline' };
  }

  try {
    const map = await fetchTafsirMap(surahNumber, tafsirId);
    const aligned = alignTafsirToAyahs(surahNumber, baseAyahs, map, Boolean(offline));
    return { ayahs: aligned, source, tafsirSource: 'api' };
  } catch {
    if (offline) {
      return {
        ayahs: baseAyahs,
        source: 'offline',
        tafsirSource: 'offline',
        tafsirWarning: `تعذّر تحميل «${getTafsirOption(tafsirId).nameAr}» حالياً، يتم عرض التفسير الميسّر المحفوظ محلياً.`,
      };
    }
    return {
      ayahs: baseAyahs,
      source,
      tafsirSource: 'offline',
      tafsirWarning: `تعذّر تحميل «${getTafsirOption(tafsirId).nameAr}» حالياً. تأكد من الاتصال بالإنترنت أو اختر التفسير الميسّر.`,
    };
  }
}
