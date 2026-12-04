import { useState } from 'react';
import {
  AppWindow,
  Check,
  Monitor,
  Plus,
  RotateCcw,
  Sliders,
  Smartphone,
  Sun,
  Moon,
  Trash2,
  Zap,
} from 'lucide-react';
import type { AppSplitMode, RoutingMode, VpnServer, VpnSettings } from '../types/vpn';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: VpnSettings;
  activeServer: VpnServer | null;
  onUpdateSettings: (patch: Partial<VpnSettings>) => void;
  onResetSettings: () => void;
  onOpenQr: (server: VpnServer) => void;
  onOpenHassleFree: () => void;
}

const DNS_PRESETS = [
  { label: 'Cloudflare DoH (1.1.1.1)', url: 'https://1.1.1.1/dns-query' },
  { label: 'Quad9 Security (9.9.9.9)', url: 'https://dns.quad9.net/dns-query' },
  { label: 'AdGuard بدون تبلیغات', url: 'https://dns.adguard-dns.com/dns-query' },
];

export function SettingsView({
  settings,
  activeServer,
  onUpdateSettings,
  onResetSettings,
  onOpenQr,
  onOpenHassleFree,
}: SettingsViewProps) {
  const [customAppName, setCustomAppName] = useState('');
  const [customAppId, setCustomAppId] = useState('');

  const appRules = settings.appRules || [];
  const selectedAppCount = appRules.filter((a) => a.selected).length;

  const handleToggleApp = (appId: string) => {
    onUpdateSettings({
      appRules: appRules.map((app) =>
        app.id === appId ? { ...app, selected: !app.selected } : app,
      ),
    });
  };

  const handleAddCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customAppName.trim();
    const idOrProcess = customAppId.trim();
    if (!name || !idOrProcess) return;

    const newEntry = {
      id: `app-custom-${Date.now()}`,
      name,
      packageId: idOrProcess,
      processName: idOrProcess,
      category: 'custom' as const,
      selected: true,
    };

    onUpdateSettings({
      appRules: [newEntry, ...appRules],
    });
    setCustomAppName('');
    setCustomAppId('');
  };

  const handleRemoveCustomApp = (appId: string) => {
    onUpdateSettings({
      appRules: appRules.filter((a) => a.id !== appId),
    });
  };

  return (
    <div className="space-y-6">
      {/* Install & Portable Quick Banner */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            نصب اپلیکیشن (PWA) و نسخه پرتابل کامپیوتر
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            نصب سپر نت روی صفحه اصلی Android و iOS، یا دانلود نسخه پرتابل یک‌کلیکی برای ویندوز، مک و لینوکس
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onOpenHassleFree}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>دریافت نسخه پرتابل و اشتراک دائمی</span>
          </button>
        </div>
      </section>

      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>تنظیمات شخصی‌سازی و سازگاری پلتفرم‌ها</span>
            </h1>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
              سفارشی‌سازی مسیریابی، تفکیک برنامه‌ها، MTU، ضدسانسور Fragment، DNS و خروجی یکپارچه
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSettings}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازگشت به پیش‌فرض</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Appearance & Auto-Sync */}
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  ظاهر برنامه (تم تاریک / روشن)
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  هماهنگ با محیط موبایل و دسکتاپ برای خوانایی در شب و روز
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                    settings.theme === 'dark'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>تاریک</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                    settings.theme === 'light'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>روشن</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    دریافت خودکار کانفیگ‌های جدید
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    به‌روزرسانی زمان‌بندی‌شده فهرست سرورها در پس‌زمینه
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autoSyncConfigs}
                  onClick={() =>
                    onUpdateSettings({ autoSyncConfigs: !settings.autoSyncConfigs })
                  }
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
                    settings.autoSyncConfigs
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {settings.autoSyncConfigs ? 'فعال' : 'خاموش'}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {([1, 6, 12, 24] as const).map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => onUpdateSettings({ syncIntervalHours: hrs })}
                    className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                      settings.syncIntervalHours === hrs
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    هر {hrs} ساعت
                  </button>
                ))}
              </div>
            </div>

            {/* Routing Mode */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                حالت مسیریابی و دامنه‌ها (Domain Split Tunneling)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'bypass-iran' as RoutingMode, label: 'دور زدن سایت‌های داخلی' },
                    { id: 'global' as RoutingMode, label: 'تونل کامل (Global)' },
                    { id: 'custom' as RoutingMode, label: 'استثناهای سفارشی' },
                  ]
                ).map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => onUpdateSettings({ routingMode: rm.id })}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      settings.routingMode === rm.id
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {rm.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  دامنه‌ها و IPهای بدون فیلترشکن (جداشده با کاما)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.bypassDomains}
                  onChange={(e) => onUpdateSettings({ bypassDomains: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Tunnel, DNS, MTU & Fragment */}
          <div className="space-y-5">
            <div className="space-y-2.5">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                سرور DNS رمزنگاری‌شده (DNS-over-HTTPS)
              </div>
              <div className="flex flex-wrap gap-2">
                {DNS_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => onUpdateSettings({ customDns: preset.url })}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors ${
                      settings.customDns === preset.url
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                type="url"
                dir="ltr"
                value={settings.customDns}
                onChange={(e) => onUpdateSettings({ customDns: e.target.value })}
                placeholder="https://1.1.1.1/dns-query"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  اندازه بسته شبکه (MTU)
                </span>
                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-bold">
                  {settings.mtu} بایت
                </span>
              </div>
              <input
                type="range"
                min={1280}
                max={1500}
                step={20}
                value={settings.mtu}
                onChange={(e) => onUpdateSettings({ mtu: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                <span>1280 (پایدار 4G)</span>
                <span>1420 (استاندارد)</span>
                <span>1500</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    تکه‌سازی بسته‌های TLS (Anti-DPI Fragment)
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    عبور مطمئن از سیستم‌های فیلترینگ عمیق اینترنت همراه و خانگی
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.tlsFragmentEnabled}
                  onClick={() =>
                    onUpdateSettings({
                      tlsFragmentEnabled: !settings.tlsFragmentEnabled,
                    })
                  }
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
                    settings.tlsFragmentEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {settings.tlsFragmentEnabled ? 'فعال' : 'خاموش'}
                </button>
              </div>

              {settings.tlsFragmentEnabled && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      طول قطعه (Length)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.fragmentLength}
                      onChange={(e) => onUpdateSettings({ fragmentLength: e.target.value })}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      فاصله ارسال (ms)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.fragmentInterval}
                      onChange={(e) =>
                        onUpdateSettings({ fragmentInterval: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Per-App Split Tunneling Section */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AppWindow className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>تنظیمات دسترسی برنامه‌ها و نرم‌افزارها (Per-App Split Tunneling)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              مشخص کنید کدام اپلیکیشن‌ها از فیلترشکن استفاده کنند و کدام نرم‌افزارها مستقیماً با اینترنت اصلی باز شوند (در خروجی Sing-box و Clash اعمال می‌شود)
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            {selectedAppCount} برنامه انتخاب‌شده
          </div>
        </div>

        {/* Mode Selector */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'exclude' as AppSplitMode,
                title: 'همه برنامه‌ها به‌جز استثناها (توصیه‌شده)',
                desc: 'تمام اپ‌ها از فیلترشکن عبور می‌کنند؛ فقط موارد تیک‌خورده زیر مستقیم و بدون فیلترشکن باز می‌شوند.',
              },
              {
                id: 'include' as AppSplitMode,
                title: 'فقط برنامه‌های انتخاب‌شده (Proxy-Only)',
                desc: 'فقط اپ‌های تیک‌خورده از فیلترشکن استفاده می‌کنند و بقیه سیستم مستقیم متصل می‌ماند.',
              },
              {
                id: 'all' as AppSplitMode,
                title: 'همه برنامه‌ها بدون استثنا',
                desc: 'تمام نرم‌افزارها و سرویس‌های دستگاه بدون استثنا از تونل عبور می‌کنند.',
              },
            ]
          ).map((mode) => {
            const active = settings.appSplitMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onUpdateSettings({ appSplitMode: mode.id })}
                className={`p-4 rounded-xl border text-right transition-colors ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {mode.title}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {mode.desc}
                </p>
              </button>
            );
          })}
        </div>

        {settings.appSplitMode !== 'all' && (
          <div className="mt-5 space-y-4">
            {/* Add Custom App Form */}
            <form
              onSubmit={handleAddCustomApp}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
            >
              <input
                type="text"
                value={customAppName}
                onChange={(e) => setCustomAppName(e.target.value)}
                placeholder="نام برنامه (مثلاً: بازی پابجی یا بانک ملی)"
                className="sm:col-span-5 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                dir="ltr"
                value={customAppId}
                onChange={(e) => setCustomAppId(e.target.value)}
                placeholder="Package ID / Process (e.g. com.tencent.ig or app.exe)"
                className="sm:col-span-5 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن اپ</span>
              </button>
            </form>

            {/* App Checklist Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {appRules.map((app) => (
                <div
                  key={app.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    app.selected
                      ? 'border-emerald-500/60 bg-emerald-500/[0.06]'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleApp(app.id)}
                    className="flex-1 min-w-0 text-right flex items-center gap-3 min-h-[40px]"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        app.selected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {app.selected && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {app.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                        {app.packageId} · {app.processName}
                      </div>
                    </div>
                  </button>

                  {app.category === 'custom' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomApp(app.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                      aria-label={`حذف ${app.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Platform Compatibility Matrix */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>سازگاری کامل با تمامی پلتفرم‌های محبوب</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تمام تنظیمات شخصی‌سازی بالا به صورت خودکار در فایل خروجی و کد QR هر سیستم‌عامل اعمال می‌شود
            </p>
          </div>
          {activeServer && (
            <button
              type="button"
              onClick={() => onOpenQr(activeServer)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              دریافت خروجی QR و فایل برای دستگاه‌ها
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              title: 'Android',
              icon: Smartphone,
              apps: 'v2rayNG · NekoBox · Hiddify · WireGuard',
              detail: 'سوئیچ خودکار Wi-Fi/5G و جداسازی اپ‌های بانکی و داخلی',
            },
            {
              title: 'iOS / iPadOS',
              icon: Smartphone,
              apps: 'Shadowrocket · Streisand · V2Box · WireGuard',
              detail: 'پروفایل Network Extension و اتصال آنی On-Demand',
            },
            {
              title: 'Windows 10/11',
              icon: Monitor,
              apps: 'Clash Verge · v2rayN · Hiddify · WireGuard',
              detail: 'حالت TUN سیستمی، جداسازی فرآیندهای .exe و کیل‌سوئیچ',
            },
            {
              title: 'macOS',
              icon: Monitor,
              apps: 'Sing-box · ClashX Meta · WireGuard',
              detail: 'سازگاری بومی با پردازنده‌های Apple Silicon',
            },
            {
              title: 'Linux',
              icon: Monitor,
              apps: 'Sing-box CLI · Mihomo · wg-quick',
              detail: 'مسیریابی کرنل و nftables Kill Switch',
            },
          ].map((plat) => {
            const Icon = plat.icon;
            return (
              <div
                key={plat.title}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                      {plat.title}
                    </span>
                    <Icon className="w-4 h-4 text-emerald-500 shrink-0" />
                  </div>
                  <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-2">
                    {plat.apps}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
                  {plat.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
