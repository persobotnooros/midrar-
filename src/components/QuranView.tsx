import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  GraduationCap,
  LayoutGrid,
  Minus,
  Palette,
  Plus,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  OFFLINE_SURAHS,
  SURAH_LIST,
  TAFSIR_OPTIONS,
  fetchSurahWithTafsir,
  fetchTajweedMap,
  getSurahPageRange,
  getTafsirOption,
} from '../data/quran';
import { TAJWEED_LEGEND } from '../data/tajweed';
import type { AyahItem, BookmarkInfo, KhatmaRecord, SurahMeta, TafsirId } from '../types';
import {
  getTajweedStyleMeta,
  parseTajweedText,
  stripLeadingBasmalah,
} from '../utils/tajweedParser';
import { QalunAudioPlayer } from './QalunAudioPlayer';
import { TajweedGuideView } from './TajweedGuideView';

interface QuranViewProps {
  bookmark: BookmarkInfo | null;
  onSaveBookmark: (bookmark: BookmarkInfo) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  selectedTafsir: TafsirId;
  onSelectTafsir: (tafsirId: TafsirId) => void;
  showTafsir: boolean;
  onToggleShowTafsir: (show: boolean) => void;
  tajweedEnabled: boolean;
  onToggleTajweed: () => void;
  selectedReciterId: string;
  onChangeReciter: (reciterId: string) => void;
  initialSurahNumber?: number | null;
  onClearInitialSurah?: () => void;
  activeKhatma?: KhatmaRecord;
  onConfirmSurahPagesRead?: (surahNumber: number, startPage: number, endPage: number, versesCount: number) => void;
  onOpenKhatma?: () => void;
}

type SurahFilter = 'all' | 'offline' | 'makki' | 'madani' | 'bookmarked';
type QuranSubTab = 'reader' | 'tajweed';

export function QuranView({
  bookmark,
  onSaveBookmark,
  fontSize,
  onChangeFontSize,
  selectedTafsir,
  onSelectTafsir,
  showTafsir,
  onToggleShowTafsir,
  tajweedEnabled,
  onToggleTajweed,
  selectedReciterId,
  onChangeReciter,
  initialSurahNumber,
  onClearInitialSurah,
  activeKhatma,
  onConfirmSurahPagesRead,
  onOpenKhatma,
}: QuranViewProps) {
  const [subTab, setSubTab] = useState<QuranSubTab>('reader');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta>(() => {
    const found = SURAH_LIST.find((s) => s.number === (initialSurahNumber ?? bookmark?.surahNumber ?? 1));
    return found ?? SURAH_LIST[0];
  });
  const [showListOnMobile, setShowListOnMobile] = useState(false);
  const [ayahs, setAyahs] = useState<AyahItem[]>(() => OFFLINE_SURAHS[selectedSurah.number] ?? OFFLINE_SURAHS[1]);
  const [source, setSource] = useState<'api' | 'offline'>(
    OFFLINE_SURAHS[selectedSurah.number] ? 'offline' : 'api'
  );
  const [tafsirSource, setTafsirSource] = useState<'api' | 'offline'>('offline');
  const [loading, setLoading] = useState(false);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tafsirWarning, setTafsirWarning] = useState<string | null>(null);
  const [tajweedMap, setTajweedMap] = useState<Record<number, string> | null>(null);
  const [tajweedLoading, setTajweedLoading] = useState(false);
  const [tajweedWarning, setTajweedWarning] = useState<string | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const activeTafsirOption = useMemo(() => getTafsirOption(selectedTafsir), [selectedTafsir]);

  useEffect(() => {
    if (initialSurahNumber) {
      const target = SURAH_LIST.find((s) => s.number === initialSurahNumber);
      if (target) {
        setSelectedSurah(target);
        setShowListOnMobile(false);
        setSubTab('reader');
      }
      onClearInitialSurah?.();
    }
  }, [initialSurahNumber, onClearInitialSurah]);

  // Fetch base Surah text + selected Tafsir
  useEffect(() => {
    let active = true;
    const offline = OFFLINE_SURAHS[selectedSurah.number];
    const effectiveTafsir: TafsirId = showTafsir ? selectedTafsir : 'muyassar';

    if (offline) {
      // Show Qalun local verses immediately with zero flicker
      setAyahs((prev) => {
        if (prev.length === offline.length && selectedTafsir !== 'muyassar') {
          return offline.map((a, i) => ({ ...a, tafsir: prev[i]?.tafsir ?? a.tafsir }));
        }
        return offline;
      });
      setSource('offline');
      setErrorMessage(null);
      setLoading(false);
      setTafsirWarning(null);

      if (!showTafsir || selectedTafsir === 'muyassar') {
        setTafsirSource('offline');
        setTafsirLoading(false);
        return;
      }

      setTafsirLoading(true);
      fetchSurahWithTafsir(selectedSurah.number, effectiveTafsir).then((res) => {
        if (!active) return;
        setAyahs(res.ayahs);
        setTafsirSource(res.tafsirSource);
        setTafsirWarning(res.tafsirWarning ?? null);
        setTafsirLoading(false);
      });

      return () => {
        active = false;
      };
    }

    setLoading((prevLoading) => (ayahs.length === 0 ? true : prevLoading || true));
    setErrorMessage(null);
    setTafsirWarning(null);
    setTafsirLoading(showTafsir);
    fetchSurahWithTafsir(selectedSurah.number, effectiveTafsir).then((res) => {
      if (!active) return;
      setAyahs(res.ayahs);
      setSource(res.source);
      setTafsirSource(res.tafsirSource);
      setErrorMessage(res.errorMessage ?? null);
      setTafsirWarning(res.tafsirWarning ?? null);
      setLoading(false);
      setTafsirLoading(false);
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSurah, selectedTafsir, showTafsir]);

  // Fetch color-coded Tajweed markup only when Tajweed toggle is active
  useEffect(() => {
    let active = true;
    if (!tajweedEnabled) {
      setTajweedWarning(null);
      setTajweedLoading(false);
      return;
    }
    setTajweedMap(null);
    setTajweedWarning(null);
    setTajweedLoading(true);
    fetchTajweedMap(selectedSurah.number)
      .then((map) => {
        if (!active) return;
        setTajweedMap(map);
        setTajweedLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setTajweedMap(null);
        setTajweedWarning('تعذّر تحميل ألوان التجويد لهذه السورة بدون اتصال بالإنترنت. يتم عرض النص العادي.');
        setTajweedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSurah, tajweedEnabled]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SURAH_LIST.filter((s) => {
      if (filter === 'offline' && !s.offlineAvailable) return false;
      if (filter === 'makki' && s.revelation !== 'makki') return false;
      if (filter === 'madani' && s.revelation !== 'madani') return false;
      if (filter === 'bookmarked' && s.number !== bookmark?.surahNumber) return false;
      if (!q) return true;
      return (
        s.nameAr.includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        String(s.number) === q
      );
    });
  }, [search, filter, bookmark]);

  const handleCopyAyah = async (ayah: AyahItem) => {
    const text = `﴿${ayah.text}﴾ [سورة ${selectedSurah.nameAr}: ${ayah.numberInSurah}]`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayah.numberInSurah);
      window.setTimeout(() => setCopiedAyah(null), 1600);
    } catch {
      // Clipboard unavailable in some sandboxes
    }
  };

  const handleSelectSurah = (surah: SurahMeta) => {
    setSelectedSurah(surah);
    setShowListOnMobile(false);
    setSubTab('reader');
  };

  const handleTafsirDropdownChange = (value: string) => {
    if (value === 'none') {
      onToggleShowTafsir(false);
      return;
    }
    onSelectTafsir(value as TafsirId);
  };

  const isBookmarked = (ayahNum: number) =>
    bookmark?.surahNumber === selectedSurah.number && bookmark?.ayahNumber === ayahNum;

  const renderAyahText = (ayah: AyahItem) => {
    if (!tajweedEnabled || !tajweedMap) {
      return ayah.text;
    }
    // Preserve authentic Qalun Al-Fatihah wording for ayahs 3, 6 & 7 where numbering/wording differs
    if (selectedSurah.number === 1 && source === 'offline') {
      if (ayah.numberInSurah === 3 || ayah.numberInSurah >= 6) {
        return ayah.text;
      }
      const rawFatihah = tajweedMap[ayah.numberInSurah + 1];
      if (!rawFatihah) return ayah.text;
      return parseTajweedText(rawFatihah).map((seg, idx) => {
        if (!seg.ruleCode) return <span key={idx}>{seg.text}</span>;
        const meta = getTajweedStyleMeta(seg.ruleCode);
        return (
          <span key={idx} className={meta?.className ?? ''} title={meta?.labelAr}>
            {seg.text}
          </span>
        );
      });
    }

    const raw = tajweedMap[ayah.numberInSurah];
    if (!raw) return ayah.text;
    const cleanedRaw = stripLeadingBasmalah(raw, selectedSurah.number);
    return parseTajweedText(cleanedRaw).map((seg, idx) => {
      if (!seg.ruleCode) return <span key={idx}>{seg.text}</span>;
      const meta = getTajweedStyleMeta(seg.ruleCode);
      return (
        <span key={idx} className={meta?.className ?? ''} title={meta?.labelAr}>
          {seg.text}
        </span>
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
            القرآن الكريم والتفسير والتجويد
          </h1>
          <p className="text-sm text-emerald-950/70 dark:text-emerald-100/70">
            قراءة وتلاوة صوتية برواية قالون عن نافع، مع اختيار التفسير والمصحف الملوّن وأحكام التجويد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-view Switcher */}
          <div
            className="flex rounded-xl border border-emerald-950/12 bg-white p-1 dark:border-emerald-800/80 dark:bg-[#072118]"
            role="tablist"
            aria-label="أقسام صفحة القرآن"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'reader'}
              onClick={() => setSubTab('reader')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                subTab === 'reader'
                  ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                  : 'text-emerald-950/75 hover:text-emerald-950 dark:text-emerald-100/75 dark:hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>المصحف والتفسير</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'tajweed'}
              onClick={() => setSubTab('tajweed')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                subTab === 'tajweed'
                  ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                  : 'text-emerald-950/75 hover:text-emerald-950 dark:text-emerald-100/75 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>أحكام التجويد وأصول قالون</span>
            </button>
          </div>

          {subTab === 'reader' && (
            <button
              type="button"
              onClick={() => setShowListOnMobile((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-emerald-900 lg:hidden dark:border-emerald-800 dark:bg-[#072118] dark:text-amber-300"
            >
              <ArrowRight className={`h-4 w-4 transition-transform ${showListOnMobile ? 'rotate-180' : ''}`} />
              <span>{showListOnMobile ? 'العودة للقراءة' : 'فهرس السور (114)'}</span>
            </button>
          )}
        </div>
      </div>

      {subTab === 'tajweed' ? (
        <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-7 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="mb-5 border-b border-emerald-950/10 pb-4 dark:border-emerald-900/50">
            <h2 className="text-xl font-bold text-emerald-950 dark:text-amber-200">
              أحكام التجويد وأصول رواية قالون عن نافع
            </h2>
            <p className="mt-1 text-xs leading-6 text-emerald-950/65 dark:text-emerald-200/65">
              مرجع مبسّط وسريع لأحكام التلاوة الأساسية وما يميّز رواية قالون المعتمدة في تونس وليبيا.
            </p>
          </div>
          <TajweedGuideView />
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Surah Index Sidebar */}
          <aside
            className={`${
              showListOnMobile ? 'block' : 'hidden'
            } lg:block lg:col-span-4 rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/50 dark:bg-[#072118]`}
          >
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/45 dark:text-emerald-200/45" />
                <label htmlFor="surah-search" className="sr-only">
                  ابحث عن سورة
                </label>
                <input
                  id="surah-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث باسم السورة أو رقمها..."
                  className="h-11 w-full rounded-xl border border-emerald-950/12 bg-[#f6f7f4] pe-3 ps-9 text-sm text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#04150f] dark:text-white dark:placeholder:text-emerald-200/45"
                />
              </div>

              <div className="flex flex-wrap gap-1 rounded-xl bg-[#f6f7f4] p-1 dark:bg-[#04150f]" role="tablist" aria-label="تصفية السور">
                {(
                  [
                    ['all', 'الكل'],
                    ['offline', 'بدون نت'],
                    ['makki', 'مكية'],
                    ['madani', 'مدنية'],
                    ['bookmarked', 'المحفوظة'],
                  ] as Array<[SurahFilter, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={filter === id}
                    onClick={() => setFilter(id)}
                    className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      filter === id
                        ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                        : 'text-emerald-950/70 hover:text-emerald-950 dark:text-emerald-100/70 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <ul className="mt-4 max-h-[580px] divide-y divide-emerald-950/8 overflow-y-auto pe-1 dark:divide-emerald-900/40">
              {filteredSurahs.length === 0 ? (
                <li className="py-8 text-center text-sm text-emerald-950/60 dark:text-emerald-200/60">
                  لا توجد سور مطابقة لبحثك.
                </li>
              ) : (
                filteredSurahs.map((s) => {
                  const isActive = selectedSurah.number === s.number;
                  return (
                    <li key={s.number}>
                      <button
                        type="button"
                        onClick={() => handleSelectSurah(s)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isActive
                            ? 'bg-emerald-900/10 text-emerald-950 dark:bg-amber-500/15 dark:text-amber-200'
                            : 'text-emerald-950 hover:bg-emerald-950/5 dark:text-emerald-50 dark:hover:bg-emerald-900/30'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-950/12 text-xs font-bold tabular-nums dark:border-emerald-800/80">
                            {s.number}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{s.nameAr}</p>
                            <p className="truncate text-xs text-emerald-950/55 dark:text-emerald-200/55">
                              {s.revelation === 'makki' ? 'مكية' : 'مدنية'} · {s.ayahCount} آية
                              {s.offlineAvailable ? ' · محفوظة' : ''}
                            </p>
                          </div>
                        </div>
                        {bookmark?.surahNumber === s.number && (
                          <Bookmark className="h-4 w-4 shrink-0 fill-amber-500 text-amber-500" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </aside>

          {/* Surah Reading Panel */}
          <section
            className={`${
              showListOnMobile ? 'hidden lg:block' : 'block'
            } lg:col-span-8 rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-8 dark:border-emerald-900/50 dark:bg-[#072118]`}
          >
            {/* Reader Header & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
              <div>
                <h2 className="font-quran text-3xl font-bold text-emerald-950 dark:text-amber-200">
                  سورة {selectedSurah.nameAr}
                </h2>
                <p className="mt-1 text-xs text-emerald-950/60 dark:text-emerald-200/65">
                  {selectedSurah.revelation === 'makki' ? 'مكية' : 'مدنية'} ·{' '}
                  {selectedSurah.ayahCount} آية ·{' '}
                  {source === 'offline'
                    ? 'رواية قالون عن نافع (نسخة محلية)'
                    : 'النص القرآني (مباشر)'}
                  {showTafsir ? ` · ${activeTafsirOption.nameAr}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Tafsir Selector */}
                <div className="relative w-full sm:w-auto sm:min-w-[230px]">
                  <label htmlFor="tafsir-select" className="sr-only">
                    اختيار التفسير
                  </label>
                  <select
                    id="tafsir-select"
                    value={showTafsir ? selectedTafsir : 'none'}
                    onChange={(e) => handleTafsirDropdownChange(e.target.value)}
                    className="h-10 w-full appearance-none rounded-xl border border-emerald-950/15 bg-white pe-8 ps-3 text-xs font-semibold text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#04150f] dark:text-emerald-50"
                  >
                    <option value="none">بدون تفسير</option>
                    {TAFSIR_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameAr} — {t.authorAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-900/60 dark:text-emerald-200/70"
                    aria-hidden="true"
                  />
                </div>

                {/* Color-coded Tajweed Toggle */}
                <button
                  type="button"
                  onClick={onToggleTajweed}
                  aria-pressed={tajweedEnabled}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    tajweedEnabled
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>تلوين التجويد</span>
                </button>

                {/* Font Size Control */}
                <div className="flex items-center rounded-xl border border-emerald-950/15 dark:border-emerald-800">
                  <button
                    type="button"
                    onClick={() => onChangeFontSize(Math.max(20, fontSize - 2))}
                    aria-label="تصغير خط الآيات"
                    className="flex h-10 w-10 items-center justify-center rounded-s-xl text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-semibold tabular-nums text-emerald-950/75 dark:text-emerald-100/75">
                    {fontSize}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeFontSize(Math.min(42, fontSize + 2))}
                    aria-label="تكبير خط الآيات"
                    className="flex h-10 w-10 items-center justify-center rounded-e-xl text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Riwayat Qalun Audio Recitation Bar */}
            <QalunAudioPlayer
              surah={selectedSurah}
              selectedReciterId={selectedReciterId}
              onChangeReciter={onChangeReciter}
              onSelectSurahNumber={(num) => {
                const next = SURAH_LIST.find((s) => s.number === num);
                if (next) handleSelectSurah(next);
              }}
            />

            {/* Tajweed Legend (shown only when color-coded Tajweed mode is active) */}
            {tajweedEnabled && (
              <div
                className="mt-4 rounded-xl border border-emerald-950/10 bg-[#f6f7f4] px-4 py-3 dark:border-emerald-800/70 dark:bg-[#04150f]"
                data-testid="tajweed-legend"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-emerald-950 dark:text-amber-200">
                    دليل ألوان التجويد {tajweedLoading ? '(جارٍ التحميل...)' : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubTab('tajweed')}
                    className="text-[11px] font-semibold text-emerald-800 underline-offset-2 hover:underline dark:text-amber-300"
                  >
                    فتح شرح الأحكام وأصول قالون
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
                  {TAJWEED_LEGEND.map((item) => (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-1.5 text-[11px] text-emerald-950/80 dark:text-emerald-100/80"
                    >
                      <span className={`h-2 w-2 rounded-full ${item.swatchClass}`} aria-hidden="true" />
                      <span>{item.labelAr}</span>
                    </span>
                  ))}
                </div>
                {tajweedWarning && (
                  <p className="mt-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {tajweedWarning}
                  </p>
                )}
              </div>
            )}

            {/* Tafsir Loading / Warning Notice */}
            {showTafsir && (tafsirLoading || tafsirWarning) && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-50/70 px-4 py-2 text-xs text-amber-950 dark:bg-amber-950/25 dark:text-amber-200">
                {tafsirLoading
                  ? `جارٍ تحميل ${activeTafsirOption.nameAr}...`
                  : tafsirWarning}
              </div>
            )}

            {/* Integrated Qalun Khatma Explicit Reading Confirmation Bar */}
            {activeKhatma && onConfirmSurahPagesRead && (() => {
              const range = getSurahPageRange(selectedSurah.number);
              let allRead = true;
              for (let p = range.startPage; p <= range.endPage; p += 1) {
                if (activeKhatma.pageProgress[p]?.status !== 'read') {
                  allRead = false;
                  break;
                }
              }
              const pageLabel =
                range.startPage === range.endPage
                  ? `صفحة ${range.startPage}`
                  : `صفحات ${range.startPage}–${range.endPage}`;
              return (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-950/10 bg-[#f6f7f4] px-4 py-3 dark:border-emerald-800/70 dark:bg-[#04150f]">
                  <div className="text-xs text-emerald-950/80 dark:text-emerald-100/80">
                    <span className="font-bold text-emerald-950 dark:text-amber-200">{activeKhatma.name}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="tabular-nums">{pageLabel} (مصحف المدينة)</span>
                    {allRead && (
                      <span className="ms-2 font-semibold text-emerald-700 dark:text-emerald-400">
                        مُسجّلة كمقروءة
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onConfirmSurahPagesRead(
                          selectedSurah.number,
                          range.startPage,
                          range.endPage,
                          selectedSurah.ayahCount
                        )
                      }
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        allRead
                          ? 'bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-700'
                          : 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{allRead ? 'مكتملة في الختمة' : 'تأكيد إتمام القراءة'}</span>
                    </button>
                    {onOpenKhatma && (
                      <button
                        type="button"
                        onClick={onOpenKhatma}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-950/15 px-3 text-xs font-semibold text-emerald-900 hover:bg-white dark:border-emerald-800 dark:text-amber-200 dark:hover:bg-[#0d3326]"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>الختمة</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Basmalah (except At-Tawbah 9) */}
            {selectedSurah.number !== 9 && (
              <p className="font-quran my-6 text-center text-2xl sm:text-3xl text-emerald-900 dark:text-amber-300">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
            )}

            {loading ? (
              <div className="py-16 text-center text-sm text-emerald-950/65 dark:text-emerald-200/65">
                جارٍ تحميل آيات سورة {selectedSurah.nameAr} و{activeTafsirOption.nameAr}...
              </div>
            ) : errorMessage ? (
              <div className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-50 p-6 text-center dark:bg-amber-950/25">
                <p className="text-sm leading-7 text-amber-950 dark:text-amber-100">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => setSelectedSurah(SURAH_LIST[0])}
                  className="inline-flex h-10 items-center rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f]"
                >
                  فتح سورة الفاتحة
                </button>
              </div>
            ) : (
              <div className="divide-y divide-emerald-950/10 dark:divide-emerald-900/40">
                {ayahs.map((ayah) => {
                  const marked = isBookmarked(ayah.numberInSurah);
                  return (
                    <article key={ayah.numberInSurah} className="space-y-3 py-6 first:pt-2">
                      <p
                        className="font-quran text-emerald-950 dark:text-emerald-50"
                        style={{ fontSize: `${fontSize}px`, lineHeight: 2.25 }}
                      >
                        {renderAyahText(ayah)}{' '}
                        <span
                          className="inline-flex items-center justify-center align-middle text-[0.65em] font-bold text-amber-700 dark:text-amber-300 tabular-nums"
                          aria-label={`آية ${ayah.numberInSurah}`}
                        >
                          ﴿{ayah.numberInSurah}﴾
                        </span>
                      </p>

                      {showTafsir && ayah.tafsir && (
                        <p className="text-sm leading-7 text-emerald-950/75 dark:text-emerald-100/75 whitespace-pre-line">
                          <span className="font-semibold text-emerald-900 dark:text-amber-300">
                            {tafsirSource === 'offline' ? 'التفسير الميسّر' : activeTafsirOption.nameAr}:{' '}
                          </span>
                          {ayah.tafsir}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveBookmark({
                              surahNumber: selectedSurah.number,
                              ayahNumber: ayah.numberInSurah,
                              surahNameAr: selectedSurah.nameAr,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          aria-pressed={marked}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            marked
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-950/60 hover:text-emerald-900 dark:text-emerald-200/60 dark:hover:text-amber-200'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${marked ? 'fill-current' : ''}`} />
                          <span>{marked ? 'علامة القراءة محفوظة' : 'حفظ كعلامة قراءة'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopyAyah(ayah)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded font-semibold text-emerald-950/60 transition-colors hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-200/60 dark:hover:text-amber-200"
                        >
                          {copiedAyah === ayah.numberInSurah ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>نسخ الآية</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
