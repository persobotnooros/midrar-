import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TAJWEED_CATEGORIES, TAJWEED_LEGEND, TAJWEED_RULES } from '../data/tajweed';
import type { TajweedCategoryId } from '../types';

export function TajweedGuideView() {
  const [activeCategory, setActiveCategory] = useState<TajweedCategoryId>('qalun_usool');
  const [query, setQuery] = useState('');

  const categoryMeta =
    TAJWEED_CATEGORIES.find((c) => c.id === activeCategory) ?? TAJWEED_CATEGORIES[0];

  const legendMap = useMemo(() => {
    const map = new Map<string, (typeof TAJWEED_LEGEND)[number]>();
    for (const item of TAJWEED_LEGEND) {
      map.set(item.key, item);
    }
    return map;
  }, []);

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TAJWEED_RULES.filter((rule) => {
      if (!q && rule.category !== activeCategory) return false;
      if (!q) return true;
      return (
        rule.titleAr.toLowerCase().includes(q) ||
        rule.summaryAr.toLowerCase().includes(q) ||
        rule.exampleAr.includes(q) ||
        (rule.lettersAr?.includes(q) ?? false)
      );
    });
  }, [activeCategory, query]);

  return (
    <div className="space-y-6">
      {/* Compact Color Key matching the Tajweed Mushaf view */}
      <div className="rounded-xl border border-emerald-950/10 bg-[#f6f7f4] p-4 dark:border-emerald-800/70 dark:bg-[#04150f]">
        <p className="text-xs font-bold text-emerald-950 dark:text-amber-200">
          دليل ألوان المصحف الملوّن بالتجويد
        </p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {TAJWEED_LEGEND.map((item) => (
            <div key={item.key} className="inline-flex items-center gap-2 text-xs text-emerald-950/80 dark:text-emerald-100/80">
              <span className={`h-2.5 w-2.5 rounded-full ${item.swatchClass}`} aria-hidden="true" />
              <span>{item.labelAr}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-1 rounded-xl bg-[#f6f7f4] p-1 dark:bg-[#04150f]"
          role="tablist"
          aria-label="أقسام أحكام التجويد"
        >
          {TAJWEED_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id && !query.trim();
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setQuery('');
                  setActiveCategory(cat.id);
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  active
                    ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                    : 'text-emerald-950/70 hover:text-emerald-950 dark:text-emerald-100/70 dark:hover:text-white'
                }`}
              >
                {cat.labelAr}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-60">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/45 dark:text-emerald-200/45" />
          <label htmlFor="tajweed-search" className="sr-only">
            ابحث في أحكام التجويد
          </label>
          <input
            id="tajweed-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في الأحكام..."
            className="h-10 w-full rounded-xl border border-emerald-950/15 bg-white pe-3 ps-9 text-xs text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white dark:placeholder:text-emerald-200/45"
          />
        </div>
      </div>

      {!query.trim() && (
        <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
          {categoryMeta.subtitleAr}
        </p>
      )}

      {/* Rules Grid */}
      {filteredRules.length === 0 ? (
        <div className="rounded-xl border border-emerald-950/10 bg-[#f6f7f4] py-10 text-center text-sm text-emerald-950/65 dark:border-emerald-800/70 dark:bg-[#04150f] dark:text-emerald-200/65">
          لا توجد أحكام مطابقة لكلمة البحث.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredRules.map((rule) => {
            const swatch = rule.colorKey ? legendMap.get(rule.colorKey) : undefined;
            return (
              <article
                key={rule.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#04150f]/80"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {swatch && (
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${swatch.swatchClass}`}
                          title={swatch.labelAr}
                        />
                      )}
                      <h3 className="text-sm font-bold text-emerald-950 dark:text-amber-200">
                        {rule.titleAr}
                      </h3>
                    </div>
                    {rule.harakatAr && (
                      <span className="shrink-0 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        {rule.harakatAr}
                      </span>
                    )}
                  </div>

                  {rule.lettersAr && (
                    <p className="text-xs font-semibold text-emerald-950/75 dark:text-emerald-100/75">
                      الحروف:{' '}
                      <span className="font-quran text-base font-bold text-emerald-900 dark:text-amber-300">
                        {rule.lettersAr}
                      </span>
                    </p>
                  )}

                  <p className="text-xs leading-7 text-emerald-950/75 dark:text-emerald-100/75">
                    {rule.summaryAr}
                  </p>
                </div>

                <div className="border-t border-emerald-950/8 pt-3 dark:border-emerald-900/40">
                  <p
                    className={`font-quran text-xl leading-relaxed ${
                      swatch ? swatch.textClass : 'text-emerald-900 dark:text-amber-300'
                    }`}
                  >
                    ﴿{rule.exampleAr}﴾
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                    {rule.exampleNoteAr}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
