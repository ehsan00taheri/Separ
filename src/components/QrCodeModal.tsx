import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Smartphone, Monitor, X } from 'lucide-react';
import type { TargetPlatform, VpnServer, VpnSettings } from '../types/vpn';
import {
  buildClashMetaYaml,
  buildServerShareUri,
  buildSingBoxProfile,
  buildWireGuardConf,
  getPlatformClients,
} from '../utils/configExport';

interface QrCodeModalProps {
  server: VpnServer | null;
  settings: VpnSettings;
  onClose: () => void;
}

const PLATFORM_TABS: Array<{ id: TargetPlatform; label: string }> = [
  { id: 'android', label: 'اندروید' },
  { id: 'ios', label: 'iOS' },
  { id: 'windows', label: 'ویندوز' },
  { id: 'macos', label: 'مک' },
  { id: 'linux', label: 'لینوکس' },
];

export function QrCodeModal({ server, settings, onClose }: QrCodeModalProps) {
  const [platform, setPlatform] = useState<TargetPlatform>('android');
  const [format, setFormat] = useState<'uri' | 'singbox' | 'wireguard' | 'clash'>('uri');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const exportPayload = useMemo(() => {
    if (!server) return '';
    if (format === 'uri') return buildServerShareUri(server, settings);
    if (format === 'wireguard') return buildWireGuardConf(server, settings);
    if (format === 'clash') return buildClashMetaYaml(server, settings);
    return buildSingBoxProfile(server, settings, platform);
  }, [server, settings, format, platform]);

  const qrContent = useMemo(() => {
    if (!server) return '';
    // Keep QR dense-safe: URI or WireGuard conf works cleanly in scanners
    if (format === 'wireguard') return buildWireGuardConf(server, settings);
    return buildServerShareUri(server, settings);
  }, [server, settings, format]);

  useEffect(() => {
    if (!qrContent) return;
    let cancelled = false;
    QRCode.toDataURL(qrContent, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [qrContent]);

  if (!server) return null;

  const clients = getPlatformClients(platform);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    const ext =
      format === 'singbox' ? 'json' : format === 'clash' ? 'yaml' : format === 'wireguard' ? 'conf' : 'txt';
    const blob = new Blob([exportPayload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `separnet-${server.countryCode.toLowerCase()}-${platform}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="خروجی کانفیگ و کد QR"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-t-3xl md:rounded-2xl max-h-[90vh] overflow-y-auto p-5 md:p-6 text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 md:hidden" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>اتصال و دریافت کانفیگ برای دستگاه‌ها</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {server.name} · {server.cipher} · پینگ {server.pingMs} ms
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="بستن پنجره"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform selector */}
        <div className="mt-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            انتخاب سیستم‌عامل مقصد
          </div>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
            {PLATFORM_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPlatform(tab.id);
                  if (tab.id === 'windows' || tab.id === 'linux') {
                    setFormat('singbox');
                  } else {
                    setFormat('uri');
                  }
                }}
                className={`flex-1 min-w-[68px] min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  platform === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Recommended clients + QR grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
            {qrDataUrl ? (
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <img
                  src={qrDataUrl}
                  alt={`کد QR اتصال به ${server.name}`}
                  className="w-44 h-44 object-contain"
                />
              </div>
            ) : (
              <div className="w-44 h-44 flex items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800 text-xs text-slate-500">
                در حال ساخت QR...
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-3 leading-relaxed">
              {platform === 'android' || platform === 'ios' ? (
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>اسکن مستقیم در اپلیکیشن موبایل</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Monitor className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>اسکن یا دانلود فایل پیکربندی</span>
                </span>
              )}
            </p>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              فرمت خروجی سازگار (شامل تنظیمات کیل‌سوئیچ و DNS شما)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'uri' as const, label: 'لینک مستقیم URI' },
                { id: 'singbox' as const, label: 'Sing-box JSON' },
                { id: 'wireguard' as const, label: 'WireGuard .conf' },
                { id: 'clash' as const, label: 'Clash Meta YAML' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormat(item.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border text-right transition-colors whitespace-nowrap ${
                    format === item.id
                      ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                اپلیکیشن‌های پیشنهادی برای {PLATFORM_TABS.find((t) => t.id === platform)?.label}
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {clients.map((client) => (
                  <button
                    key={client.name}
                    type="button"
                    onClick={() => setFormat(client.format)}
                    className="w-full px-3 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {client.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {client.note}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Preview + actions */}
        <div className="mt-5">
          <pre
            dir="ltr"
            className="p-3 rounded-xl bg-slate-950 text-slate-200 text-[11px] leading-relaxed overflow-x-auto max-h-36 border border-slate-800 font-mono"
          >
            {exportPayload}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>دانلود فایل کانفیگ</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'کپی شد' : 'کپی کانفیگ'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
