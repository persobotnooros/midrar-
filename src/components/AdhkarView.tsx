import { Check, ChevronDown, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { ADHKAR_CATEGORY_LABELS, ADHKAR_LIST, TASBIH_PHRASES } from '../data/adhkar';
import type { AdhkarCategory } from '../types';

interface AdhkarViewProps {
  todayProgress: Record<string, number>;
  onIncrementDhikr: (dhikrId: string, target: number) => void;
  onResetCategory: (category: AdhkarCategory) => void;
  tasbihCount: number;
  tasbihTarget: number;
  tasbihPhraseIndex: number;
  tasbihTotalToday: number;
  onTapTasbih: () => void;
  onResetTasbih: () => void;
  onChangeTasbihTarget: (target: number) => void;
  onChangeTasbihPhrase: (idx: number) => void;
}

const CATEGORIES: AdhkarCategory[] = ['morning', 'evening', 'after_prayer', 'sleep'];
const TARGET_OPTIONS = [33, 99, 100, 0];

export function AdhkarView({
  todayProgress,
  onIncrementDhikr,
  onResetCategory,
  tasbihCount,
  tasbihTarget,
  tasbihPhraseIndex,
  tasbihTotalToday,
  onTapTasbih,
  onResetTasbih,
  onChangeTasbihTarget,
  onChangeTasbihPhrase,
}: AdhkarViewProps) {
  const [activeCategory, setActiveCategory] = useState<AdhkarCategory>('morning');

  const items = ADHKAR_LIST.filter((d) => d.category === activeCategory);
  const completedInCategory = items.filter((d) => (todayProgress[d.id] ?? 0) >= d.target).length;
  const activePhrase = TASBIH_PHRASES[tasbihPhraseIndex] ?? TASBIH_PHRASES[0];

  const ringRadius = 78;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ratio = tasbihTarget > 0 ? Math.min(1, (tasbihCount % tasbihTarget || (tasbihCount > 0 && tasbihCount % tasbihTarget === 0 ? tasbihTarget : 0)) / tasbihTarget) : 0;
  const strokeDashoffset = ringCircumference * (1 - ratio);
  const completedRounds = tasbihTarget > 0 ? Math.floor(tasbihCount / tasbihTarget) : 0;

  return (
    <div className="space-y-6">
      <div className="border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
          الأذكار والمسبحة الإلكترونية
        </h1>
        <p className="mt-1 text-sm text-emerald-950/70 dark:text-emerald-100/70">
          أذكار الصباح والمساء وبعد الصلاة والنوم مع عدّاد ذكي يُحفظ تلقائياً في جهازك.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Adhkar List Column */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="تصنيفات الأذكار"
              className="flex flex-wrap gap-1 rounded-xl bg-emerald-950/5 p-1 dark:bg-[#072118]"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    activeCategory === cat
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'text-emerald-950/75 hover:text-emerald-950 dark:text-emerald-100/75 dark:hover:text-white'
                  }`}
                >
                  {ADHKAR_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onResetCategory(activeCategory)}
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-emerald-950/65 hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded dark:text-emerald-200/70 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إعادة ضبط القسم</span>
            </button>
          </div>

          <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 tabular-nums">
            مكتمل: {completedInCategory} من {items.length} أذكار في {ADHKAR_CATEGORY_LABELS[activeCategory]}
          </p>

          <div className="space-y-3">
            {items.map((item) => {
              const current = todayProgress[item.id] ?? 0;
              const done = current >= item.target;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    done
                      ? 'border-emerald-700/40 bg-emerald-50/70 dark:border-emerald-600/40 dark:bg-[#0a2c20]'
                      : 'border-emerald-950/10 bg-white dark:border-emerald-900/50 dark:bg-[#072118]'
                  }`}
                >
                  <p className="font-quran text-xl sm:text-2xl leading-loose text-emerald-950 dark:text-emerald-50">
                    {item.arabic}
                  </p>
                  <p className="mt-2 text-xs leading-6 text-emerald-950/65 dark:text-emerald-200/65">
                    {item.virtue} · {item.source}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="h-1.5 flex-1 min-w-[120px] overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-950">
                      <div
                        className="h-full bg-emerald-700 transition-transform duration-150 origin-right dark:bg-amber-400"
                        style={{
                          transform: `scaleX(${Math.min(1, current / item.target)})`,
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onIncrementDhikr(item.id, item.target)}
                      disabled={done}
                      className={`inline-flex min-h-[44px] min-w-[124px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold tabular-nums transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        done
                          ? 'bg-emerald-800 text-white cursor-default dark:bg-emerald-700'
                          : 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400'
                      }`}
                    >
                      {done ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>مكتمل ({item.target})</span>
                        </>
                      ) : (
                        <span>
                          تسبيح · <span dir="ltr" className="inline-block tabular-nums">{current} / {item.target}</span>
                        </span>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Interactive Digital Tasbih Column */}
        <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-6 lg:col-span-5 lg:sticky lg:top-20 dark:border-emerald-900/50 dark:bg-[#072118]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-emerald-950 dark:text-white">المسبحة الرقمية</h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65 tabular-nums">
                مجموع اليوم: {tasbihTotalToday} تسبيحة
              </p>
            </div>
            <button
              type="button"
              onClick={onResetTasbih}
              aria-label="تصفير عداد المسبحة"
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-950/15 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>تصفير</span>
            </button>
          </div>

          <div className="space-y-2">
            <label htmlFor="tasbih-phrase" className="block text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/75">
              اختر صيغة الذكر
            </label>
            <div className="relative">
              <select
                id="tasbih-phrase"
                value={tasbihPhraseIndex}
                onChange={(e) => onChangeTasbihPhrase(Number(e.target.value))}
                className="h-11 w-full appearance-none rounded-xl border border-emerald-950/15 bg-[#f6f7f4] pe-9 ps-3 text-sm font-medium text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#04150f] dark:text-white"
              >
                {TASBIH_PHRASES.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {p.arabic} — {p.meaning}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/55 dark:text-emerald-200/60" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-5 py-2">
            <p className="font-quran text-center text-2xl font-bold text-emerald-950 dark:text-amber-200">
              {activePhrase.arabic}
            </p>

            {/* Circular SVG Tasbih Tap Button */}
            <button
              type="button"
              onClick={onTapTasbih}
              aria-label={`عدّ تسبيحة: ${activePhrase.arabic}، العدد الحالي ${tasbihCount}`}
              className="group relative flex h-48 w-48 items-center justify-center rounded-full bg-[#f6f7f4] transition-transform duration-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-[#04150f]"
            >
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-emerald-950/10 dark:text-emerald-900/60"
                />
                {tasbihTarget > 0 && (
                  <circle
                    cx="90"
                    cy="90"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="text-amber-600 transition-all duration-150 dark:text-amber-400"
                  />
                )}
              </svg>
              <div className="relative text-center">
                <span className="block text-5xl font-bold tabular-nums text-emerald-950 dark:text-white">
                  {tasbihCount}
                </span>
                <span className="mt-1 block text-xs font-semibold text-emerald-950/60 dark:text-emerald-200/65 tabular-nums">
                  {tasbihTarget > 0 ? `الهدف ${tasbihTarget}` : 'عدّ مفتوح'}
                </span>
              </div>
            </button>

            {tasbihTarget > 0 && completedRounds > 0 && (
              <p className="text-xs font-semibold text-emerald-800 dark:text-amber-300 tabular-nums">
                أتممت {completedRounds} {completedRounds === 1 ? 'دورة' : 'دورات'} كاملة
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-emerald-950/70 dark:text-emerald-200/75">
              هدف الدورة
            </p>
            <div className="grid grid-cols-4 gap-2">
              {TARGET_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChangeTasbihTarget(t)}
                  aria-pressed={tasbihTarget === t}
                  className={`h-10 rounded-xl text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    tasbihTarget === t
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]'
                  }`}
                >
                  {t === 0 ? 'مفتوح' : t}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
