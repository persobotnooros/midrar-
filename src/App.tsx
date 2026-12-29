import { useEffect, useMemo, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AdhkarView } from './components/AdhkarView';
import { FastingDashboardView } from './components/FastingDashboardView';
import { HabitsHadithView } from './components/HabitsHadithView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { KhatmaTrackerView } from './components/KhatmaTrackerView';
import { QiblaFastingView } from './components/QiblaFastingView';
import { QuranView } from './components/QuranView';
import { ADHKAR_LIST } from './data/adhkar';
import { CITIES } from './data/cities';
import { getSurahForPage } from './data/quran';
import { useOnlineStatus } from './hooks/usePWAInstall';
import type {
  ActiveTab,
  AdhkarCategory,
  BookmarkInfo,
  CalcMethodId,
  FastingEntry,
  FastingNotificationPrefs,
  FastingReason,
  FastingScheduleSettings,
  KhatmaGoalPreset,
  PrayerName,
  QuranReminderPrefs,
  TafsirId,
} from './types';
import { getUpcomingFastingOccasions } from './utils/fastingEngine';
import {
  computeKhatmaStats,
  createNewKhatma,
  getTargetDaysCount,
  markPageRangeRead,
  TOTAL_MUSHAF_PAGES,
  updateKhatmaPageProgress,
} from './utils/khatmaEngine';
import {
  calculatePrayerTimes,
  calculateQibla,
  getDateKey,
  getNextPrayer,
} from './utils/prayerMath';
import { type StoredAppState, loadAppState, saveAppState } from './utils/storage';

export default function App() {
  const [state, setState] = useState<StoredAppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [now, setNow] = useState<Date>(() => new Date());
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [jumpSurahNumber, setJumpSurahNumber] = useState<number | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const isOnline = useOnlineStatus();

  // Persist state to localStorage (lossless v2 schema)
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Update clock every second for live countdowns
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedCity = useMemo(
    () => CITIES.find((c) => c.id === state.cityId) ?? CITIES[0],
    [state.cityId]
  );

  const activeCoords = useMemo(
    () =>
      state.customCity
        ? {
            lat: state.customCity.lat,
            lng: state.customCity.lng,
            tz: state.customCity.timezoneOffsetHours,
          }
        : {
            lat: selectedCity.lat,
            lng: selectedCity.lng,
            tz: selectedCity.timezoneOffsetHours,
          },
    [state.customCity, selectedCity]
  );

  const prayerTimes = useMemo(
    () => calculatePrayerTimes(now, activeCoords.lat, activeCoords.lng, activeCoords.tz, state.calcMethod),
    [now, activeCoords, state.calcMethod]
  );

  const nextPrayer = useMemo(() => getNextPrayer(prayerTimes, now), [prayerTimes, now]);
  const qibla = useMemo(() => calculateQibla(activeCoords.lat, activeCoords.lng), [activeCoords]);

  const upcomingFasting = useMemo(
    () => getUpcomingFastingOccasions(now, state.fastingSettings),
    [now, state.fastingSettings]
  );

  const activeKhatma = useMemo(
    () =>
      state.khatmaSettings.khatmas.find((k) => k.id === state.khatmaSettings.activeKhatmaId) ??
      state.khatmaSettings.khatmas[0],
    [state.khatmaSettings]
  );

  const khatmaStats = useMemo(
    () => computeKhatmaStats(activeKhatma, state.khatmaSettings.sessions, now),
    [activeKhatma, state.khatmaSettings.sessions, now]
  );

  const todayKey = getDateKey(now);
  const prayedToday = state.prayerChecks[todayKey] ?? [];
  const todayAdhkar = state.adhkarProgress[todayKey] ?? {};
  const adhkarCompletedCount = ADHKAR_LIST.filter((d) => (todayAdhkar[d.id] ?? 0) >= d.target).length;
  const tasbihTodayTotal = state.tasbihTotalToday[todayKey] ?? 0;
  const habitsDoneToday = state.habits.filter((h) =>
    (state.habitCompletions[h.id] ?? []).includes(todayKey)
  ).length;

  const handleToggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleSelectCity = (cityId: string) => {
    const city = CITIES.find((c) => c.id === cityId);
    if (!city) return;
    setGeoStatus(null);
    setState((prev) => ({
      ...prev,
      cityId: city.id,
      customCity: undefined,
      calcMethod: city.defaultMethod,
    }));
  };

  const handleUseGeolocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('المتصفح لا يدعم تحديد الموقع الجغرافي.');
      return;
    }
    setGeoStatus('جارٍ تحديد موقعك...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzOffset = -new Date().getTimezoneOffset() / 60;
        setState((prev) => ({
          ...prev,
          customCity: {
            nameAr: 'موقعي الحالي',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timezoneOffsetHours: tzOffset,
          },
        }));
        setGeoStatus('تم تحديث المواقيت والقبلة حسب موقعك الحالي.');
      },
      () => {
        setGeoStatus('تعذّر الحصول على الموقع. يرجى اختيار المدينة من القائمة.');
      },
      { timeout: 8000 }
    );
  };

  const handleSelectMethod = (method: CalcMethodId) => {
    setState((prev) => ({ ...prev, calcMethod: method }));
  };

  const handleTogglePrayed = (prayer: PrayerName) => {
    setState((prev) => {
      const existing = prev.prayerChecks[todayKey] ?? [];
      const next = existing.includes(prayer)
        ? existing.filter((p) => p !== prayer)
        : [...existing, prayer];
      return {
        ...prev,
        prayerChecks: { ...prev.prayerChecks, [todayKey]: next },
      };
    });
  };

  const handleSaveBookmark = (bookmark: BookmarkInfo) => {
    setState((prev) => ({ ...prev, bookmark }));
  };

  const handleChangeFontSize = (quranFontSize: number) => {
    setState((prev) => ({ ...prev, quranFontSize }));
  };

  const handleSelectTafsir = (selectedTafsir: TafsirId) => {
    setState((prev) => ({ ...prev, selectedTafsir, showTafsir: true }));
  };

  const handleToggleShowTafsir = (showTafsir: boolean) => {
    setState((prev) => ({ ...prev, showTafsir }));
  };

  const handleToggleTajweed = () => {
    setState((prev) => ({ ...prev, tajweedEnabled: !prev.tajweedEnabled }));
  };

  const handleSelectQalunReciter = (selectedQalunReciterId: string) => {
    setState((prev) => ({ ...prev, selectedQalunReciterId }));
  };

  const handleIncrementDhikr = (dhikrId: string, target: number) => {
    setState((prev) => {
      const currentMap = prev.adhkarProgress[todayKey] ?? {};
      const nextVal = Math.min(target, (currentMap[dhikrId] ?? 0) + 1);
      return {
        ...prev,
        adhkarProgress: {
          ...prev.adhkarProgress,
          [todayKey]: { ...currentMap, [dhikrId]: nextVal },
        },
        tasbihTotalToday: {
          ...prev.tasbihTotalToday,
          [todayKey]: (prev.tasbihTotalToday[todayKey] ?? 0) + 1,
        },
      };
    });
  };

  const handleResetAdhkarCategory = (category: AdhkarCategory) => {
    const idsInCategory = new Set(ADHKAR_LIST.filter((d) => d.category === category).map((d) => d.id));
    setState((prev) => {
      const currentMap = { ...(prev.adhkarProgress[todayKey] ?? {}) };
      for (const id of idsInCategory) {
        delete currentMap[id];
      }
      return {
        ...prev,
        adhkarProgress: { ...prev.adhkarProgress, [todayKey]: currentMap },
      };
    });
  };

  const handleTapTasbih = () => {
    setState((prev) => ({
      ...prev,
      tasbihCount: prev.tasbihCount + 1,
      tasbihTotalToday: {
        ...prev.tasbihTotalToday,
        [todayKey]: (prev.tasbihTotalToday[todayKey] ?? 0) + 1,
      },
    }));
  };

  const handleResetTasbih = () => {
    setState((prev) => ({ ...prev, tasbihCount: 0 }));
  };

  const handleChangeTasbihTarget = (tasbihTarget: number) => {
    setState((prev) => ({ ...prev, tasbihTarget, tasbihCount: 0 }));
  };

  const handleChangeTasbihPhrase = (tasbihPhraseIndex: number) => {
    setState((prev) => ({ ...prev, tasbihPhraseIndex, tasbihCount: 0 }));
  };

  // ==========================================
  // FASTING HANDLERS
  // ==========================================
  const handleToggleFastingDay = (dateKey: string, defaultReason: FastingReason) => {
    setState((prev) => {
      const existing = prev.fastingEntries[dateKey];
      const nextCompleted = !(existing?.completed ?? false);
      return {
        ...prev,
        fastingEntries: {
          ...prev.fastingEntries,
          [dateKey]: {
            dateKey,
            completed: nextCompleted,
            reason: existing?.reason ?? defaultReason,
          },
        },
      };
    });
  };

  const handleUpdateFastingEntry = (dateKey: string, entry: FastingEntry | null) => {
    setState((prev) => {
      const nextEntries = { ...prev.fastingEntries };
      if (!entry) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = entry;
      }
      return { ...prev, fastingEntries: nextEntries };
    });
  };

  const handleUpdateFastingSettings = (patch: Partial<FastingScheduleSettings>) => {
    setState((prev) => ({
      ...prev,
      fastingSettings: { ...prev.fastingSettings, ...patch },
    }));
  };

  const handleUpdateFastingNotifications = (patch: Partial<FastingNotificationPrefs>) => {
    setState((prev) => ({
      ...prev,
      fastingSettings: {
        ...prev.fastingSettings,
        notifications: { ...prev.fastingSettings.notifications, ...patch },
      },
    }));
  };

  // ==========================================
  // KHATMA HANDLERS
  // ==========================================
  const handleSelectActiveKhatma = (id: string) => {
    setState((prev) => ({
      ...prev,
      khatmaSettings: { ...prev.khatmaSettings, activeKhatmaId: id },
    }));
  };

  const handleCreateKhatma = (name: string, preset: KhatmaGoalPreset, customDate?: string) => {
    const newKhatma = createNewKhatma(name, preset, todayKey, customDate);
    setState((prev) => ({
      ...prev,
      khatmaSettings: {
        ...prev.khatmaSettings,
        activeKhatmaId: newKhatma.id,
        khatmas: [newKhatma, ...prev.khatmaSettings.khatmas],
      },
    }));
  };

  const handleArchiveKhatma = (id: string) => {
    setState((prev) => {
      const nextList = prev.khatmaSettings.khatmas.map((k) =>
        k.id === id ? { ...k, isArchived: true } : k
      );
      const fallbackActive = nextList.find((k) => !k.isArchived)?.id ?? id;
      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          activeKhatmaId:
            prev.khatmaSettings.activeKhatmaId === id ? fallbackActive : prev.khatmaSettings.activeKhatmaId,
          khatmas: nextList,
        },
      };
    });
  };

  const handleDeleteKhatma = (id: string) => {
    setState((prev) => {
      if (prev.khatmaSettings.khatmas.length <= 1) return prev;
      const nextList = prev.khatmaSettings.khatmas.filter((k) => k.id !== id);
      const nextSessions = prev.khatmaSettings.sessions.filter((s) => s.khatmaId !== id);
      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          activeKhatmaId:
            prev.khatmaSettings.activeKhatmaId === id ? nextList[0].id : prev.khatmaSettings.activeKhatmaId,
          khatmas: nextList,
          sessions: nextSessions,
        },
      };
    });
  };

  const handleUpdateKhatmaGoal = (preset: KhatmaGoalPreset, customDate?: string) => {
    setState((prev) => {
      const days = getTargetDaysCount(preset, todayKey, customDate);
      const dailyTargetPages = Math.max(1, Math.ceil(TOTAL_MUSHAF_PAGES / days));
      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          khatmas: prev.khatmaSettings.khatmas.map((k) =>
            k.id === prev.khatmaSettings.activeKhatmaId
              ? { ...k, goalPreset: preset, customTargetDateKey: customDate, dailyTargetPages }
              : k
          ),
        },
      };
    });
  };

  const handleMarkKhatmaPage = (input: {
    pageNumber: number;
    status: 'unread' | 'partial' | 'read';
    startAyah?: number;
    endAyah?: number;
    versesReadCount?: number;
    durationMinutes?: number;
  }) => {
    const surah = getSurahForPage(input.pageNumber);
    setState((prev) => {
      const nextKhatmas = prev.khatmaSettings.khatmas.map((k) => {
        if (k.id !== prev.khatmaSettings.activeKhatmaId) return k;
        return updateKhatmaPageProgress(k, {
          pageNumber: input.pageNumber,
          status: input.status,
          surahNumber: surah.number,
          startAyah: input.startAyah,
          endAyah: input.endAyah,
          versesReadCount: input.versesReadCount,
          dateKey: todayKey,
        });
      });

      const nextSessions =
        input.status === 'unread'
          ? prev.khatmaSettings.sessions
          : [
              {
                id: `sess-${Date.now()}`,
                khatmaId: prev.khatmaSettings.activeKhatmaId,
                dateKey: todayKey,
                pages: [input.pageNumber],
                surahNumbers: [surah.number],
                versesRead: input.versesReadCount ?? 0,
                durationMinutes: input.durationMinutes,
                createdAt: new Date().toISOString(),
              },
              ...prev.khatmaSettings.sessions,
            ].slice(0, 300);

      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          khatmas: nextKhatmas,
          sessions: nextSessions,
        },
      };
    });
  };

  const handleMarkKhatmaRange = (startPage: number, endPage: number, durationMinutes?: number) => {
    const surah = getSurahForPage(startPage);
    setState((prev) => {
      let newlyAdded: number[] = [];
      const nextKhatmas = prev.khatmaSettings.khatmas.map((k) => {
        if (k.id !== prev.khatmaSettings.activeKhatmaId) return k;
        const { updated, newlyReadPages } = markPageRangeRead(k, startPage, endPage, surah.number, todayKey);
        newlyAdded = newlyReadPages;
        return updated;
      });

      const nextSessions =
        newlyAdded.length === 0
          ? prev.khatmaSettings.sessions
          : [
              {
                id: `sess-${Date.now()}`,
                khatmaId: prev.khatmaSettings.activeKhatmaId,
                dateKey: todayKey,
                pages: newlyAdded,
                surahNumbers: Array.from(new Set(newlyAdded.map((p) => getSurahForPage(p).number))),
                versesRead: 0,
                durationMinutes,
                createdAt: new Date().toISOString(),
              },
              ...prev.khatmaSettings.sessions,
            ].slice(0, 300);

      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          khatmas: nextKhatmas,
          sessions: nextSessions,
        },
      };
    });
  };

  const handleConfirmSurahPagesRead = (
    surahNumber: number,
    startPage: number,
    endPage: number,
    versesCount: number
  ) => {
    setState((prev) => {
      let newlyAdded: number[] = [];
      const nextKhatmas = prev.khatmaSettings.khatmas.map((k) => {
        if (k.id !== prev.khatmaSettings.activeKhatmaId) return k;
        const { updated, newlyReadPages } = markPageRangeRead(k, startPage, endPage, surahNumber, todayKey);
        newlyAdded = newlyReadPages;
        return updated;
      });

      const nextSessions =
        newlyAdded.length === 0
          ? prev.khatmaSettings.sessions
          : [
              {
                id: `sess-${Date.now()}`,
                khatmaId: prev.khatmaSettings.activeKhatmaId,
                dateKey: todayKey,
                pages: newlyAdded,
                surahNumbers: [surahNumber],
                versesRead: versesCount,
                createdAt: new Date().toISOString(),
              },
              ...prev.khatmaSettings.sessions,
            ].slice(0, 300);

      return {
        ...prev,
        khatmaSettings: {
          ...prev.khatmaSettings,
          khatmas: nextKhatmas,
          sessions: nextSessions,
        },
      };
    });
  };

  const handleUpdateQuranReminders = (patch: Partial<QuranReminderPrefs>) => {
    setState((prev) => ({
      ...prev,
      khatmaSettings: {
        ...prev.khatmaSettings,
        reminders: { ...prev.khatmaSettings.reminders, ...patch },
      },
    }));
  };

  const handleToggleHabit = (habitId: string) => {
    setState((prev) => {
      const existing = prev.habitCompletions[habitId] ?? [];
      const next = existing.includes(todayKey)
        ? existing.filter((d) => d !== todayKey)
        : [...existing, todayKey];
      return {
        ...prev,
        habitCompletions: { ...prev.habitCompletions, [habitId]: next },
      };
    });
  };

  const handleAddHabit = (title: string, subtitle: string) => {
    const id = `custom-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        { id, title, subtitle, category: 'custom', isCustom: true },
      ],
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    setState((prev) => {
      const nextCompletions = { ...prev.habitCompletions };
      delete nextCompletions[habitId];
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitCompletions: nextCompletions,
      };
    });
  };

  const handleOpenBookmark = () => {
    if (state.bookmark) {
      setJumpSurahNumber(state.bookmark.surahNumber);
    }
    setActiveTab('quran');
  };

  const handleOpenSurahInReader = (surahNumber: number) => {
    setJumpSurahNumber(surahNumber);
    setActiveTab('quran');
  };

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-emerald-950 transition-colors dark:bg-[#04150f] dark:text-emerald-50">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <main className="mx-auto max-w-6xl pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] sm:ps-[max(1.5rem,env(safe-area-inset-left))] sm:pe-[max(1.5rem,env(safe-area-inset-right))] md:pb-12">
        {!isOnline && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:bg-amber-950/40 dark:text-amber-200"
          >
            أنت تتصفح الآن بدون اتصال بالإنترنت — المواقيت والقبلة والسور المحفوظة والصيام والختمة تعمل محلياً.
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            now={now}
            cities={CITIES}
            selectedCity={selectedCity}
            customCityName={state.customCity?.nameAr}
            onSelectCity={handleSelectCity}
            onUseGeolocation={handleUseGeolocation}
            geoStatus={geoStatus}
            calcMethod={state.calcMethod}
            onSelectMethod={handleSelectMethod}
            prayerTimes={prayerTimes}
            nextPrayer={nextPrayer}
            qibla={qibla}
            prayedToday={prayedToday}
            onTogglePrayed={handleTogglePrayed}
            habitsDoneToday={habitsDoneToday}
            habitsTotal={state.habits.length}
            adhkarCompletedCount={adhkarCompletedCount}
            tasbihTodayTotal={tasbihTodayTotal}
            bookmark={state.bookmark}
            upcomingFasting={upcomingFasting}
            khatmaName={activeKhatma.name}
            khatmaStats={khatmaStats}
            onNavigate={setActiveTab}
            onOpenBookmark={handleOpenBookmark}
          />
        )}

        {activeTab === 'quran' && (
          <QuranView
            bookmark={state.bookmark}
            onSaveBookmark={handleSaveBookmark}
            fontSize={state.quranFontSize}
            onChangeFontSize={handleChangeFontSize}
            selectedTafsir={state.selectedTafsir}
            onSelectTafsir={handleSelectTafsir}
            showTafsir={state.showTafsir}
            onToggleShowTafsir={handleToggleShowTafsir}
            tajweedEnabled={state.tajweedEnabled}
            onToggleTajweed={handleToggleTajweed}
            selectedReciterId={state.selectedQalunReciterId}
            onChangeReciter={handleSelectQalunReciter}
            initialSurahNumber={jumpSurahNumber}
            onClearInitialSurah={() => setJumpSurahNumber(null)}
            activeKhatma={activeKhatma}
            onConfirmSurahPagesRead={handleConfirmSurahPagesRead}
            onOpenKhatma={() => setActiveTab('khatma')}
          />
        )}

        {activeTab === 'khatma' && (
          <KhatmaTrackerView
            now={now}
            settings={state.khatmaSettings}
            onSelectActiveKhatma={handleSelectActiveKhatma}
            onCreateKhatma={handleCreateKhatma}
            onArchiveKhatma={handleArchiveKhatma}
            onDeleteKhatma={handleDeleteKhatma}
            onUpdateGoal={handleUpdateKhatmaGoal}
            onMarkPage={handleMarkKhatmaPage}
            onMarkRange={handleMarkKhatmaRange}
            onUpdateReminders={handleUpdateQuranReminders}
            onOpenSurahInReader={handleOpenSurahInReader}
          />
        )}

        {activeTab === 'fasting' && (
          <FastingDashboardView
            now={now}
            entries={state.fastingEntries}
            settings={state.fastingSettings}
            onUpdateEntry={handleUpdateFastingEntry}
            onUpdateSettings={handleUpdateFastingSettings}
            onUpdateNotifications={handleUpdateFastingNotifications}
          />
        )}

        {activeTab === 'adhkar' && (
          <AdhkarView
            todayProgress={todayAdhkar}
            onIncrementDhikr={handleIncrementDhikr}
            onResetCategory={handleResetAdhkarCategory}
            tasbihCount={state.tasbihCount}
            tasbihTarget={state.tasbihTarget}
            tasbihPhraseIndex={state.tasbihPhraseIndex}
            tasbihTotalToday={tasbihTodayTotal}
            onTapTasbih={handleTapTasbih}
            onResetTasbih={handleResetTasbih}
            onChangeTasbihTarget={handleChangeTasbihTarget}
            onChangeTasbihPhrase={handleChangeTasbihPhrase}
          />
        )}

        {activeTab === 'qibla' && (
          <QiblaFastingView
            cities={CITIES}
            selectedCity={selectedCity}
            customCityName={state.customCity?.nameAr}
            onSelectCity={handleSelectCity}
            qibla={qibla}
            fastingEntries={state.fastingEntries}
            onToggleFastingDay={handleToggleFastingDay}
            now={now}
          />
        )}

        {activeTab === 'habits' && (
          <HabitsHadithView
            todayKey={todayKey}
            habits={state.habits}
            habitCompletions={state.habitCompletions}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        )}
      </main>

      <footer className="hidden border-t border-emerald-950/10 py-6 md:block dark:border-emerald-900/40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-emerald-950/60 dark:text-emerald-200/55">
          <span>مِدْرَار — تطبيق مجاني صدقة جارية بإذن الله</span>
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="font-semibold underline-offset-4 transition-colors hover:text-emerald-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded dark:hover:text-amber-300"
            dir="ltr"
          >
            About · Elayba Nizar – Tunisia
          </button>
        </div>
      </footer>

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
