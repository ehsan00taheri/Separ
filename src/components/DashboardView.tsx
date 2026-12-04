import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  BatteryCharging,
  Power,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wifi,
  Zap,
} from 'lucide-react';
import type {
  BatteryMode,
  NetworkType,
  SpeedSample,
  VpnServer,
  VpnSettings,
} from '../types/vpn';
import {
  PROTOCOL_DETAILS,
  computeServerScore,
  formatBytesCompact,
  formatDuration,
  getBatteryProfileLabel,
  getKillSwitchLabel,
  getNetworkLabel,
} from '../utils/vpnHelpers';
import { SpeedChart } from './SpeedChart';

interface DashboardViewProps {
  connectionState: 'disconnected' | 'connecting' | 'connected';
  connectedSeconds: number;
  activeServer: VpnServer | null;
  servers: VpnServer[];
  settings: VpnSettings;
  networkType: NetworkType;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  currentDownloadMbps: number;
  currentUploadMbps: number;
  sessionDownloadMb: number;
  sessionUploadMb: number;
  speedSamples: SpeedSample[];
  isSyncing: boolean;
  lastSyncedAt: string | null;
  onToggleConnect: () => void;
  onConnectServer: (server: VpnServer) => void;
  onSyncAndPickBest: () => void;
  onOpenQr: (server: VpnServer) => void;
  onOpenHassleFree: () => void;
  onUpdateSettings: (patch: Partial<VpnSettings>) => void;
  onSwitchNetworkType: (type: NetworkType) => void;
  onNavigateTab: (tab: 'dashboard' | 'servers' | 'telemetry' | 'security' | 'settings') => void;
}

export function DashboardView({
  connectionState,
  connectedSeconds,
  activeServer,
  servers,
  settings,
  networkType,
  batteryLevel,
  batteryCharging,
  currentDownloadMbps,
  currentUploadMbps,
  sessionDownloadMb,
  sessionUploadMb,
  speedSamples,
  isSyncing,
  lastSyncedAt,
  onToggleConnect,
  onConnectServer,
  onSyncAndPickBest,
  onOpenQr,
  onOpenHassleFree,
  onUpdateSettings,
  onSwitchNetworkType,
  onNavigateTab,
}: DashboardViewProps) {
  const quietestServers = [...servers]
    .sort(
      (a, b) =>
        computeServerScore(a, settings.preferredProtocol) -
        computeServerScore(b, settings.preferredProtocol),
    )
    .slice(0, 4);

  const isConnected = connectionState === 'connected';
  const isConnecting = connectionState === 'connecting';
  const batteryProfile = getBatteryProfileLabel(settings.batteryMode);

  const statusText = isConnected
    ? 'تونل رمزنگاری‌شده فعال و امن است'
    : isConnecting
      ? 'در حال برقراری دست‌دهی رمزنگاری و تست خلوت‌ترین مسیر...'
      : 'اتصال برقرار نیست';

  return (
    <div className="space-y-6">
      {/* Main Hero Split: Connection Control + Live Quick Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Connection Focal Anchor */}
        <section className="lg:col-span-7 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
                کنترل اتصال هوشمند
              </h1>
              <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {statusText}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenHassleFree}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600/10 border border-emerald-500/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>نسخه پرتابل و نصب بدون دردسر</span>
              </button>
              {activeServer && (
                <button
                  type="button"
                  onClick={() => onOpenQr(activeServer)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>QR</span>
                </button>
              )}
            </div>
          </div>

          {/* Center Tactile Connect Button */}
          <div className="my-8 flex flex-col items-center justify-center text-center">
            <button
              type="button"
              onClick={onToggleConnect}
              disabled={isConnecting}
              aria-label={isConnected ? 'قطع اتصال فیلترشکن' : 'اتصال سریع فیلترشکن'}
              className={`relative w-40 h-40 md:w-44 md:h-44 rounded-full flex flex-col items-center justify-center gap-2 border-2 transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isConnected
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-600/20'
                  : isConnecting
                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-600 dark:text-amber-300'
                    : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-emerald-500/60'
              }`}
            >
              <Power className="w-9 h-9" />
              <span className="text-sm font-bold">
                {isConnected ? 'قطع اتصال' : isConnecting ? 'در حال اتصال...' : 'اتصال سریع'}
              </span>
              <span className="text-[11px] font-mono tabular-nums opacity-85">
                {isConnected ? formatDuration(connectedSeconds) : '00:00:00'}
              </span>
            </button>

            {activeServer && (
              <div className="mt-5 space-y-1">
                <div className="text-sm md:text-base font-semibold text-slate-900 dark:text-white">
                  {activeServer.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span>{PROTOCOL_DETAILS[activeServer.protocol].shortLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeServer.cipher}</span>
                  <span aria-hidden="true">·</span>
                  <span>پینگ {activeServer.pingMs} ms</span>
                  <span aria-hidden="true">·</span>
                  <span>شلوغی سرور {activeServer.loadPercent}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Bar inside Hero */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {lastSyncedAt
                ? `آخرین دریافت خودکار کانفیگ: ${new Date(lastSyncedAt).toLocaleTimeString('fa-IR')}`
                : 'آماده دریافت خودکار جدیدترین کانفیگ‌ها'}
            </div>
            <button
              type="button"
              onClick={onSyncAndPickBest}
              disabled={isSyncing}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'در حال دریافت و تست...' : 'یافتن خلوت‌ترین سرور'}</span>
            </button>
          </div>
        </section>

        {/* Right/Secondary Operational Controls */}
        <section className="lg:col-span-5 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between divide-y divide-slate-200 dark:divide-slate-800">
          {/* Auto Quiet Server */}
          <div className="pb-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>اتصال خودکار به سرور خلوت</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                انتخاب خودکار کم‌بارترین نود بر اساس پینگ و شلوغی لحظه‌ای
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoConnectQuietServer}
              onClick={() =>
                onUpdateSettings({
                  autoConnectQuietServer: !settings.autoConnectQuietServer,
                })
              }
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.autoConnectQuietServer
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {settings.autoConnectQuietServer ? 'فعال' : 'خاموش'}
            </button>
          </div>

          {/* Kill Switch */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                {settings.killSwitchMode !== 'off' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>کیل‌سوئیچ ضد نشت داده</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {getKillSwitchLabel(settings.killSwitchMode)}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  killSwitchMode:
                    settings.killSwitchMode === 'strict'
                      ? 'app'
                      : settings.killSwitchMode === 'app'
                        ? 'off'
                        : 'strict',
                })
              }
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.killSwitchMode === 'strict'
                  ? 'bg-emerald-600 text-white'
                  : settings.killSwitchMode === 'app'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {settings.killSwitchMode === 'strict'
                ? 'سخت‌گیرانه'
                : settings.killSwitchMode === 'app'
                  ? 'هوشمند'
                  : 'خاموش'}
            </button>
          </div>

          {/* Smart Network Switching */}
          <div className="py-4 space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>سوئیچ هوشمند شبکه</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  شبکه فعلی: {getNetworkLabel(networkType)}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.smartNetworkSwitch}
                onClick={() =>
                  onUpdateSettings({ smartNetworkSwitch: !settings.smartNetworkSwitch })
                }
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  settings.smartNetworkSwitch
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {settings.smartNetworkSwitch ? 'خودکار' : 'دستی'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {(['wifi', '5g', '4g'] as NetworkType[]).map((nt) => (
                <button
                  key={nt}
                  type="button"
                  onClick={() => onSwitchNetworkType(nt)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    networkType === nt
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {nt === 'wifi' ? 'Wi-Fi' : nt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Battery Optimization */}
          <div className="pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>مدیریت بهینه باتری</span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {batteryLevel !== null
                  ? `${batteryLevel}%${batteryCharging ? ' · در حال شارژ' : ''}`
                  : batteryProfile.title}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'eco', label: 'ذخیره باتری' },
                  { id: 'balanced', label: 'متعادل' },
                  { id: 'performance', label: 'حداکثر سرعت' },
                ] as Array<{ id: BatteryMode; label: string }>
              ).map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      batteryMode: bm.id,
                      keepaliveSeconds: getBatteryProfileLabel(bm.id).keepalive,
                    })
                  }
                  className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap px-2 ${
                    settings.batteryMode === bm.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {bm.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Full-Width 4-Column Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>سرعت دانلود لحظه‌ای</span>
            <ArrowDownToLine className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
            {currentDownloadMbps.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">Mbps</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>سرعت آپلود لحظه‌ای</span>
            <ArrowUpFromLine className="w-4 h-4 text-sky-500 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
            {currentUploadMbps.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">Mbps</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>مصرف ترافیک نشست</span>
            <Activity className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
            {formatBytesCompact(sessionDownloadMb + sessionUploadMb)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>وضعیت حفاظت DNS و IP</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 text-base md:text-lg font-bold text-slate-900 dark:text-white">
            {settings.dnsLeakProtection && settings.killSwitchMode !== 'off'
              ? 'بدون نشت · رمزنگاری کامل'
              : 'نیاز به فعال‌سازی کیل‌سوئیچ'}
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Row: Speed Graph + Quietest Servers & Mobile Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                پایش لحظه‌ای سرعت تونل
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                نوسان پهنای باند دانلود و آپلود در بازه فعال
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('telemetry')}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              تست سرعت کامل و آمار
            </button>
          </div>
          <SpeedChart samples={speedSamples} height={210} />
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  خلوت‌ترین سرورهای پیشنهادی
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  رتبه‌بندی خودکار بر اساس کمترین بار و پینگ
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('servers')}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                همه سرورها
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {quietestServers.map((srv) => {
                const isSelected = activeServer?.id === srv.id;
                return (
                  <div
                    key={srv.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onConnectServer(srv)}
                      className="min-w-0 flex-1 text-right min-h-[44px] flex flex-col justify-center"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {srv.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                        {PROTOCOL_DETAILS[srv.protocol].shortLabel} · پینگ {srv.pingMs}ms · بار {srv.loadPercent}%
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenQr(srv)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`کد QR برای ${srv.name}`}
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onConnectServer(srv)}
                        className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                          isSelected && isConnected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-600 hover:text-white'
                        }`}
                      >
                        {isSelected && isConnected ? 'متصل' : 'اتصال'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>سازگار با Android، iOS، Windows، Mac و Linux</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('settings')}
              className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline whitespace-nowrap"
            >
              تنظیمات
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
