import type { AyahItem } from '../types';

export interface TajweedSegment {
  text: string;
  ruleCode: string | null;
}

export interface TajweedStyleMeta {
  labelAr: string;
  className: string;
}

const TAJWEED_STYLE_MAP: Record<string, TajweedStyleMeta> = {
  // Silent / non-pronounced in continuous reading
  h: { labelAr: 'همزة وصل', className: 'text-slate-400 dark:text-slate-500' },
  s: { labelAr: 'حرف ساكن لا يُلفظ', className: 'text-slate-400 dark:text-slate-500' },
  l: { labelAr: 'لام شمسية', className: 'text-slate-400 dark:text-slate-500' },
  u: { labelAr: 'إدغام بلا غنة', className: 'text-slate-400 dark:text-slate-500' },
  d: { labelAr: 'إدغام متجانسين / متقاربين', className: 'text-slate-400 dark:text-slate-500' },

  // Ghunnah & Idgham with Ghunnah
  g: { labelAr: 'غنة (حركتان)', className: 'text-emerald-700 dark:text-emerald-300 font-semibold' },
  a: { labelAr: 'إدغام بغنة', className: 'text-emerald-700 dark:text-emerald-300 font-semibold' },
  w: { labelAr: 'إدغام شفوي بغنة', className: 'text-emerald-700 dark:text-emerald-300 font-semibold' },

  // Ikhfa
  f: { labelAr: 'إخفاء حقيقي', className: 'text-amber-700 dark:text-amber-300 font-semibold' },
  c: { labelAr: 'إخفاء شفوي', className: 'text-amber-700 dark:text-amber-300 font-semibold' },

  // Iqlab
  i: { labelAr: 'إقلاب', className: 'text-sky-700 dark:text-sky-300 font-semibold' },

  // Qalqalah
  q: { labelAr: 'قلقلة', className: 'text-cyan-700 dark:text-cyan-300 font-semibold' },

  // Madd (Prolongation)
  n: { labelAr: 'مد طبيعي / صلة صغرى', className: 'text-teal-700 dark:text-teal-300' },
  p: { labelAr: 'مد عارض للسكون', className: 'text-indigo-700 dark:text-indigo-300' },
  o: { labelAr: 'مد متصل / منفصل', className: 'text-rose-700 dark:text-rose-300 font-semibold' },
  m: { labelAr: 'مد لازم (6 حركات)', className: 'text-purple-700 dark:text-purple-300 font-semibold' },
};

export function getTajweedStyleMeta(code: string): TajweedStyleMeta | null {
  return TAJWEED_STYLE_MAP[code] ?? null;
}

/**
 * Parses Al-Quran Cloud `quran-tajweed` inline bracket syntax:
 *   e.g. `بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ`
 * into typed segments suitable for safe React rendering (no HTML injection).
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  if (!raw) return [];
  const segments: TajweedSegment[] = [];
  const pattern = /\[([a-z]+)(?::\d+)?\[([^\]]*)\]/g;
  let lastIndex = 0;

  let match: RegExpExecArray | null = pattern.exec(raw);
  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index), ruleCode: null });
    }
    const code = match[1];
    const inner = match[2];
    if (inner) {
      segments.push({ text: inner, ruleCode: code });
    }
    // Consume optional trailing closing bracket `]` from `quran-tajweed` double-bracket form `[code[text]]`
    const nextIdx = match.index + match[0].length;
    if (raw[nextIdx] === ']') {
      lastIndex = nextIdx + 1;
    } else {
      lastIndex = nextIdx;
    }
    pattern.lastIndex = lastIndex;
    match = pattern.exec(raw);
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex);
    if (tail) {
      segments.push({ text: tail, ruleCode: null });
    }
  }

  return segments;
}

/**
 * Safely strips HTML tags and decodes common HTML entities from third-party tafsir APIs
 * (such as api.quran.com) so tafsir always renders as clean plain text.
 */
export function stripHtmlToText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Maps standard API tafsir (indexed by 1..N where Al-Fatihah starts with Basmalah as 1
 * and ends with merged ayah 7) onto the rendered ayah list. When Al-Fatihah is rendered
 * in Qalun/Madani 7-ayah count (no Basmalah ayah, split 6 & 7), aligns each verse cleanly.
 */
export function alignTafsirToAyahs(
  surahNumber: number,
  ayahs: AyahItem[],
  tafsirByNumber: Record<number, string>,
  isQalunFatihahLayout: boolean
): AyahItem[] {
  if (surahNumber === 1 && isQalunFatihahLayout) {
    return ayahs.map((ayah) => {
      if (ayah.numberInSurah <= 5) {
        // API 2..6 correspond to Qalun/Madani 1..5
        const text = tafsirByNumber[ayah.numberInSurah + 1];
        return text ? { ...ayah, tafsir: text } : ayah;
      }
      const combined = tafsirByNumber[7];
      if (!combined) return ayah;
      if (ayah.numberInSurah === 6) {
        return { ...ayah, tafsir: 'مشمولة في تفسير الآية (7) أدناه لاقتران الآيتين في أكثر التفاسير.' };
      }
      return { ...ayah, tafsir: combined };
    });
  }

  return ayahs.map((ayah) => {
    const text = tafsirByNumber[ayah.numberInSurah];
    return text ? { ...ayah, tafsir: text } : ayah;
  });
}

/**
 * Strips leading Basmalah from API ayah 1 text for non-Fatihah/non-Tawbah surahs,
 * keeping clean plain text and Tajweed-annotated text consistent.
 */
export function stripLeadingBasmalah(text: string, surahNumber: number): string {
  if (surahNumber === 1 || surahNumber === 9) return text.trim();
  const plainPattern = /^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/u;
  const uthmaniPattern = /^بِسْمِ\s+ٱللَّهِ\s+ٱلرَّحْمَـٰنِ\s+ٱلرَّحِيمِ\s*/u;
  return text.replace(plainPattern, '').replace(uthmaniPattern, '').trim();
}
