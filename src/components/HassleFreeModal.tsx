import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HassleFreeModalProps {
  open: boolean;
  onClose: () => void;
}

export function HassleFreeModal({ open, onClose }: HassleFreeModalProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const autoSubUrl = `${origin}/api/sub/auto`;

  useEffect(() => {
    if (!open || !autoSubUrl) return;
    let cancelled = false;
    QRCode.toDataURL(autoSubUrl, {
      width: 200,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, autoSubUrl]);

  if (!open) return null;

  const handleCopySub = async () => {
    try {
      await navigator.clipboard.writeText(autoSubUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const encodedSub = encodeURIComponent(autoSubUrl);
  const deepLinks = [
    {
      label: 'اتصال یک‌لمسی در Hiddify',
      href: `hiddify://import/${autoSubUrl}#SeparNet`,
    },
    {
      label: 'نصب اشتراک در v2rayNG (اندروید)',
      href: `v2rayng://install-sub?url=${encodedSub}&name=SeparNet`,
    },
    {
      label: 'افزودن به Sing-box',
      href: `sing-box://import-remote-profile?url=${encodedSub}#SeparNet`,
    },
    {
      label: 'افزودن به Shadowrocket (آیفون)',
      href: `shadowrocket://add/sub://${btoa(autoSubUrl)}?remark=SeparNet`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="نصب و اتصال بدون دردسر"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-t-3xl md:rounded-2xl max-h-[90vh] overflow-y-auto p-5 md:p-6 text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 md:hidden" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>راه‌اندازی بدون دردسر (پرتابل، نصب اپ و اشتراک دائمی)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              بدون نیاز به کپی مداوم کانفیگ: نسخه پرتابل دسکتاپ را دانلود کنید یا لینک زنده را فقط یک‌بار به گوشی بدهید
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* 1. Install Panel as Standalone PWA */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                ۱. نصب پنل سپر نت روی صفحه اصلی (PWA)
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                اجرا به‌صورت اپلیکیشن مستقل بدون نوار مرورگر روی Android، iOS، Windows و macOS
              </p>
            </div>
            <PWAInstallButton compact />
          </div>

          {/* 2. Zero-Config Portable Desktop Launcher */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>۲. نسخه پرتابل واقعی کامپیوتر (بدون نیاز به نصب هیچ برنامه جانبی)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  فایل پرتابل مخصوص سیستم‌عامل خود را دانلود و اجرا کنید؛ خودش هسته رمزنگاری را دانلود کرده، خلوت‌ترین سرور را از اینجا می‌گیرد و فوراً تونل را روشن می‌کند.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <a
                href="/api/portable/download?os=windows"
                download="SeparNet-Portable.ps1"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>پرتابل Windows (.ps1)</span>
              </a>
              <a
                href="/api/portable/download?os=macos"
                download="SeparNet-Portable.command"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>پرتابل macOS (.command)</span>
              </a>
              <a
                href="/api/portable/download?os=linux"
                download="separnet-portable.sh"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>پرتابل Linux (.sh)</span>
              </a>
            </div>
          </div>

          {/* 3. One-Time Auto-Updating Subscription for Mobile */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
            <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>۳. اتصال یک‌باره همیشگی برای اندروید و آیفون</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              سیستم‌عامل اندروید و iOS به مرورگر اجازه ساخت تونل VPN نمی‌دهند؛ اما با زدن یکی از دکمه‌های زیر فقط <strong>یک‌بار</strong> اشتراک خودکار سپر نت متصل می‌شود و دیگر نیازی به جابه‌جایی دستی کانفیگ نخواهید داشت.
            </p>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-4 flex flex-col items-center justify-center p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="QR اشتراک دائمی سپر نت"
                    className="w-36 h-36 object-contain rounded-lg bg-white p-1"
                  />
                ) : (
                  <div className="w-36 h-36 flex items-center justify-center text-xs text-slate-400">
                    در حال ساخت QR...
                  </div>
                )}
                <span className="text-[11px] text-slate-500 mt-2">اسکن یک‌باره با گوشی</span>
              </div>

              <div className="md:col-span-8 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={autoSubUrl}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={handleCopySub}
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {deepLinks.map((dl) => (
                    <a
                      key={dl.label}
                      href={dl.href}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">{dl.label}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
