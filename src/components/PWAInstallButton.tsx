import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
        برنامه روی دستگاه نصب شده است
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
          compact ? '' : 'w-full sm:w-auto justify-center'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>نصب اپلیکیشن سپر نت</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
          compact ? '' : 'w-full sm:w-auto justify-center'
        }`}
      >
        <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
        <span>{isIOS ? 'نصب در صفحه اصلی آیفون' : 'نصب روی صفحه اصلی'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-5 text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold">نصب اپلیکیشن سپر نت (PWA)</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
              {isIOS ? (
                <>
                  <p>۱. در مرورگر Safari دکمه <strong>Share</strong> (مربع با فلش بالا) را لمس کنید.</p>
                  <p>۲. گزینه <strong>Add to Home Screen</strong> (افزودن به صفحه اصلی) را بزنید تا آیکون سپر نت نصب شود.</p>
                </>
              ) : (
                <>
                  <p>۱. از منوی سه نقطه مرورگر (Chrome / Edge / Samsung Internet) گزینه <strong>Install App</strong> یا <strong>Add to Home screen</strong> را انتخاب کنید.</p>
                  <p>۲. برنامه بدون نوار مرورگر و دقیقاً مثل یک اپ مستقل اجرا می‌شود.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
