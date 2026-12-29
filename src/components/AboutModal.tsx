import { MapPin, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { APP_DEVELOPER, APP_RELEASE_DATE, APP_VERSION } from '../constants/appInfo';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-emerald-950/15 bg-white p-6 shadow-2xl dark:border-emerald-800/80 dark:bg-[#072118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="أيقونة تطبيق مِدْرَار"
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-xl border border-amber-500/35 object-cover shadow-sm"
            />
            <div>
              <h2
                id="about-modal-title"
                className="text-lg font-extrabold text-emerald-950 dark:text-emerald-50"
              >
                عن تطبيق مِدْرَار والمطوّر
              </h2>
              <p className="text-xs font-medium text-emerald-950/60 dark:text-emerald-200/65">
                رفيقك اليومي للقرآن والعبادة والتدبّر
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-950/10 text-emerald-950/70 transition-colors hover:bg-emerald-950/5 hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800 dark:text-emerald-200/75 dark:hover:bg-emerald-900/50 dark:hover:text-emerald-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/25 bg-amber-50/80 p-4 dark:border-amber-400/20 dark:bg-amber-500/10">
            <p className="font-quran text-balance text-center text-xl leading-[2.2] text-emerald-950 dark:text-amber-100">
              ﴿وَمَا تُقَدِّمُوا لِأَنْفُسِكُمْ مِنْ خَيْرٍ تَجِدُوهُ عِنْدَ اللَّهِ هُوَ خَيْرًا وَأَعْظَمَ أَجْرًا﴾
            </p>
            <p className="mt-2 text-center text-xs font-semibold text-amber-800 dark:text-amber-300/90">
              سورة المزمل — الآية 20
            </p>
          </div>

          <div className="rounded-xl border border-emerald-950/10 bg-[#f6f7f4] p-4 space-y-2.5 dark:border-emerald-800/60 dark:bg-[#04150f]">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-amber-300">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>تطبيق مجاني لوجه الله — صدقة جارية</span>
            </div>
            <p className="text-sm leading-7 text-emerald-950/85 dark:text-emerald-100/85">
              تطبيق <strong className="font-bold text-emerald-950 dark:text-white">مِدْرَار (Midrar)</strong> هو
              تطبيق إسلامي شامل ومجاني تماماً، دون أي إعلانات أو اشتراكات، أُعدّ خالصاً لوجه الله تعالى ليكون{' '}
              <strong className="font-bold text-emerald-900 dark:text-amber-300">صدقة جارية</strong> بإذن الله.
              لا نرجو منكم سوى صالح الدعاء لنا ولوالدينا ولجميع المسلمين.
            </p>
          </div>

          <div className="divide-y divide-emerald-950/10 rounded-xl border border-emerald-950/10 text-sm dark:divide-emerald-800/60 dark:border-emerald-800/60">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span className="text-xs font-semibold text-emerald-950/60 dark:text-emerald-200/65">
                تطوير وبرمجة
              </span>
              <div className="flex items-center gap-1.5 font-bold text-emerald-950 dark:text-emerald-50" dir="ltr">
                <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{APP_DEVELOPER}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-950/70 dark:text-emerald-200/75">
                <span className="font-semibold">رقم الإصدار:</span>
                <span className="font-bold tabular-nums text-emerald-900 dark:text-amber-300" dir="ltr">
                  v{APP_VERSION}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-950/70 dark:text-emerald-200/75">
                <span className="font-semibold">تاريخ الإصدار:</span>
                <span className="font-bold tabular-nums text-emerald-950 dark:text-emerald-100" dir="ltr">
                  {APP_RELEASE_DATE}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
