import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { QALUN_RECITERS, buildQalunAudioUrl, formatAudioTime } from '../data/reciters';
import type { SurahMeta } from '../types';

interface QalunAudioPlayerProps {
  surah: SurahMeta;
  selectedReciterId: string;
  onChangeReciter: (reciterId: string) => void;
  onSelectSurahNumber: (surahNumber: number) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export function QalunAudioPlayer({
  surah,
  selectedReciterId,
  onChangeReciter,
  onSelectSurahNumber,
}: QalunAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1); // 1x default
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const activeReciter =
    QALUN_RECITERS.find((r) => r.id === selectedReciterId) ?? QALUN_RECITERS[0];
  const audioUrl = buildQalunAudioUrl(activeReciter.server, surah.number);
  const playbackRate = SPEED_OPTIONS[speedIndex];

  // Reset playback state when surah or reciter changes
  useEffect(() => {
    const audio = audioRef.current;
    setAudioError(null);
    setCurrentTime(0);
    setDuration(0);
    if (!audio) return;
    audio.playbackRate = playbackRate;
    if (isPlaying) {
      setIsBuffering(true);
      audio.load();
      audio.play().catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
        setAudioError('تعذّر تشغيل التلاوة تلقائياً. اضغط زر التشغيل أو تأكد من اتصال الإنترنت.');
      });
    } else {
      audio.load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      setIsBuffering(true);
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setIsBuffering(false);
      setAudioError('تعذّر تشغيل التلاوة الصوتية حالياً. تحقق من الاتصال بالإنترنت أو جرّب قارئاً آخر.');
    }
  };

  const handleSeek = (nextValue: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(nextValue)) return;
    audio.currentTime = nextValue;
    setCurrentTime(nextValue);
  };

  const handleCycleSpeed = () => {
    setSpeedIndex((i) => (i + 1) % SPEED_OPTIONS.length);
  };

  return (
    <div
      className="mt-4 rounded-xl border border-emerald-950/10 bg-[#f6f7f4] p-3.5 sm:p-4 dark:border-emerald-800/70 dark:bg-[#04150f]"
      data-testid="qalun-audio-player"
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        loop={isLooping}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setIsBuffering(false);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setAudioError(null);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (!isLooping) setIsPlaying(false);
        }}
        onError={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioError('تعذّر تحميل ملف الصوت لهذه السورة حالياً.');
        }}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-amber-200">
          <Headphones className="h-4 w-4 shrink-0 text-emerald-800 dark:text-amber-400" />
          <span>تلاوة رواية قالون عن نافع</span>
          <span className="font-normal text-emerald-950/60 dark:text-emerald-200/65">
            · سورة {surah.nameAr}
          </span>
        </div>

        <div className="relative w-full sm:w-auto sm:min-w-[260px]">
          <label htmlFor="qalun-reciter-select" className="sr-only">
            اختيار قارئ رواية قالون
          </label>
          <select
            id="qalun-reciter-select"
            value={activeReciter.id}
            onChange={(e) => onChangeReciter(e.target.value)}
            className="h-9 w-full appearance-none rounded-lg border border-emerald-950/15 bg-white pe-8 ps-3 text-xs font-semibold text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-50"
          >
            {QALUN_RECITERS.map((reciter) => (
              <option key={reciter.id} value={reciter.id}>
                {reciter.nameAr} ({reciter.styleAr})
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-900/60 dark:text-emerald-200/70"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Controls & Progress */}
      <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={surah.number <= 1}
            onClick={() => onSelectSurahNumber(surah.number - 1)}
            aria-label="السورة السابقة"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-emerald-900 transition-colors hover:bg-emerald-50 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-100 dark:hover:bg-[#0d3326]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            aria-label={isPlaying ? 'إيقاف التلاوة مؤقتاً' : 'تشغيل التلاوة برواية قالون'}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-900 text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 -ms-0.5" />}
          </button>

          <button
            type="button"
            disabled={surah.number >= 114}
            onClick={() => onSelectSurahNumber(surah.number + 1)}
            aria-label="السورة التالية"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-emerald-900 transition-colors hover:bg-emerald-50 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-100 dark:hover:bg-[#0d3326]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-w-[160px] flex-1 items-center gap-2" dir="ltr">
          <span className="w-11 text-end text-[11px] font-semibold tabular-nums text-emerald-950/65 dark:text-emerald-200/70">
            {formatAudioTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 0}
            step={1}
            value={Math.min(currentTime, duration > 0 ? duration : 0)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="التحكم في موضع التلاوة"
            className="h-1.5 flex-1 cursor-pointer accent-emerald-800 dark:accent-amber-400"
          />
          <span className="w-11 text-start text-[11px] font-semibold tabular-nums text-emerald-950/65 dark:text-emerald-200/70">
            {formatAudioTime(duration)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label="سرعة التلاوة"
            title="تغيير سرعة التلاوة"
            className="h-9 rounded-lg border border-emerald-950/15 bg-white px-2.5 text-[11px] font-bold tabular-nums text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-100 dark:hover:bg-[#0d3326]"
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={() => setIsLooping((v) => !v)}
            aria-pressed={isLooping}
            aria-label="تكرار السورة"
            title="تكرار السورة"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              isLooping
                ? 'border-emerald-800 bg-emerald-900 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-[#04150f]'
                : 'border-emerald-950/15 bg-white text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-100 dark:hover:bg-[#0d3326]'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsMuted((v) => !v)}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:bg-[#072118] dark:text-emerald-100 dark:hover:bg-[#0d3326]"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {isBuffering && !audioError && (
        <p className="mt-2 text-[11px] text-emerald-950/60 dark:text-emerald-200/65">
          جارٍ تحميل التلاوة الصوتية...
        </p>
      )}
      {audioError && (
        <p className="mt-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          {audioError}
        </p>
      )}
    </div>
  );
}
