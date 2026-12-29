import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HADITH_CATEGORY_LABELS, HADITH_LIST } from '../data/hadith';
import type { HadithCategory, HabitItem } from '../types';
import { calculateStreak } from '../utils/prayerMath';

interface HabitsHadithViewProps {
  todayKey: string;
  habits: HabitItem[];
  habitCompletions: Record<string, string[]>;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string, subtitle: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsHadithView({
  todayKey,
  habits,
  habitCompletions,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}: HabitsHadithViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [hadithCategory, setHadithCategory] = useState<HadithCategory>('all');
  const [hadithQuery, setHadithQuery] = useState('');

  const completedTodayCount = habits.filter((h) =>
    (habitCompletions[h.id] ?? []).includes(todayKey)
  ).length;
  const percent = habits.length > 0 ? Math.round((completedTodayCount / habits.length) * 100) : 0;

  const handleSubmitHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (trimmed.length < 2) {
      setFormError('يرجى كتابة اسم العادة (حرفان على الأقل).');
      return;
    }
    setFormError(null);
    onAddHabit(trimmed, newSubtitle.trim() || 'عادة إيمانية يومية');
    setNewTitle('');
    setNewSubtitle('');
  };

  const filteredHadiths = useMemo(() => {
    const q = hadithQuery.trim();
    return HADITH_LIST.filter((h) => {
      if (hadithCategory !== 'all' && h.category !== hadithCategory) return false;
      if (!q) return true;
      return h.text.includes(q) || h.source.includes(q) || h.benefit.includes(q) || h.narrator.includes(q);
    });
  }, [hadithCategory, hadithQuery]);

  return (
    <div className="space-y-8">
      <div className="border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
          العادات الإيمانية ومكتبة الحديث
        </h1>
        <p className="mt-1 text-sm text-emerald-950/70 dark:text-emerald-100/70">
          تابع وردك اليومي وسلاسل الاستمرارية، واستلهم من أحاديث نبوية صحيحة من البخاري ومسلم وموطأ الإمام مالك.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Daily Habits Tracker */}
        <section className="space-y-5 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold text-emerald-950 dark:text-white">عادات اليوم</h2>
            <span className="text-sm font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              {completedTodayCount} من {habits.length} ({percent}%)
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-900/50">
            <div
              className="h-full bg-emerald-700 transition-transform duration-200 origin-right dark:bg-amber-400"
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>

          <ul className="divide-y divide-emerald-950/10 rounded-2xl border border-emerald-950/10 bg-white dark:divide-emerald-900/40 dark:border-emerald-900/50 dark:bg-[#072118]">
            {habits.map((habit) => {
              const dates = habitCompletions[habit.id] ?? [];
              const done = dates.includes(todayKey);
              const streak = calculateStreak(dates, todayKey);
              return (
                <li key={habit.id} className="flex items-center justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    aria-pressed={done}
                    className="flex flex-1 items-start gap-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        done
                          ? 'border-emerald-800 bg-emerald-800 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-[#04150f]'
                          : 'border-emerald-950/25 dark:border-emerald-700'
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-bold ${
                          done
                            ? 'text-emerald-900/70 line-through dark:text-emerald-100/60'
                            : 'text-emerald-950 dark:text-white'
                        }`}
                      >
                        {habit.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-emerald-950/60 dark:text-emerald-200/60">
                        {habit.subtitle}
                        {streak > 0 && ` · سلسلة ${streak} ${streak === 1 ? 'يوم' : 'أيام'}`}
                      </span>
                    </span>
                  </button>

                  {habit.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`حذف عادة ${habit.title}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-emerald-950/45 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-emerald-200/45 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Add Custom Habit Form */}
          <form
            onSubmit={handleSubmitHabit}
            className="space-y-3 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]"
          >
            <h3 className="text-sm font-bold text-emerald-950 dark:text-white">إضافة عادة جديدة</h3>
            <div className="space-y-2.5">
              <div>
                <label htmlFor="habit-title-input" className="sr-only">
                  عنوان العادة
                </label>
                <input
                  id="habit-title-input"
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="مثال: قيام الليل ركعتين"
                  className="h-11 w-full rounded-xl border border-emerald-950/12 bg-[#f6f7f4] px-3.5 text-sm text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#04150f] dark:text-white dark:placeholder:text-emerald-200/45"
                />
              </div>
              <div>
                <label htmlFor="habit-subtitle-input" className="sr-only">
                  وصف مختصر (اختياري)
                </label>
                <input
                  id="habit-subtitle-input"
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="وصف أو نية قصيرة (اختياري)"
                  className="h-10 w-full rounded-xl border border-emerald-950/12 bg-[#f6f7f4] px-3.5 text-xs text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#04150f] dark:text-white dark:placeholder:text-emerald-200/45"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة إلى قائمة اليوم</span>
            </button>
          </form>
        </section>

        {/* Hadith Library */}
        <section className="space-y-4 lg:col-span-6">
          <h2 className="text-xl font-bold text-emerald-950 dark:text-white">مختارات من الحديث النبوي</h2>

          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/45 dark:text-emerald-200/45" />
              <label htmlFor="hadith-search" className="sr-only">
                ابحث في الأحاديث
              </label>
              <input
                id="hadith-search"
                type="search"
                value={hadithQuery}
                onChange={(e) => setHadithQuery(e.target.value)}
                placeholder="ابحث في نص الحديث أو المصدر..."
                className="h-11 w-full rounded-xl border border-emerald-950/12 bg-white pe-3 ps-9 text-sm text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-900/60 dark:bg-[#072118] dark:text-white dark:placeholder:text-emerald-200/45"
              />
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl bg-emerald-950/5 p-1 dark:bg-[#072118]" role="tablist" aria-label="تصنيف الأحاديث">
              {(Object.keys(HADITH_CATEGORY_LABELS) as HadithCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={hadithCategory === cat}
                  onClick={() => setHadithCategory(cat)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    hadithCategory === cat
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'text-emerald-950/70 hover:text-emerald-950 dark:text-emerald-100/70 dark:hover:text-white'
                  }`}
                >
                  {HADITH_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredHadiths.length === 0 ? (
              <p className="rounded-2xl border border-emerald-950/10 bg-white py-10 text-center text-sm text-emerald-950/60 dark:border-emerald-900/50 dark:bg-[#072118] dark:text-emerald-200/60">
                لا توجد أحاديث مطابقة لبحثك.
              </p>
            ) : (
              filteredHadiths.map((h) => (
                <article
                  key={h.id}
                  className="space-y-2.5 rounded-2xl border border-emerald-950/10 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#072118]"
                >
                  <p className="font-quran text-xl leading-loose text-emerald-950 dark:text-amber-100">
                    «{h.text}»
                  </p>
                  <p className="text-sm leading-6 text-emerald-950/75 dark:text-emerald-100/75">
                    {h.benefit}
                  </p>
                  <p className="pt-1 text-xs text-emerald-950/55 dark:text-emerald-200/60">
                    {h.narrator} · {h.source} · {HADITH_CATEGORY_LABELS[h.category]}
                  </p>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
