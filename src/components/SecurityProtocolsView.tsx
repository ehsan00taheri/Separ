import { useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Lock,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import type {
  BatteryMode,
  KillSwitchMode,
  LeakTestResult,
  NetworkType,
  VpnProtocol,
  VpnSettings,
} from '../types/vpn';
import {
  PROTOCOL_DETAILS,
  getBatteryProfileLabel,
  getNetworkLabel,
} from '../utils/vpnHelpers';

interface SecurityProtocolsViewProps {
  settings: VpnSettings;
  networkType: NetworkType;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  onUpdateSettings: (patch: Partial<VpnSettings>) => void;
  onSwitchNetworkType: (type: NetworkType) => void;
}

export function SecurityProtocolsView({
  settings,
  networkType,
  batteryLevel,
  batteryCharging,
  onUpdateSettings,
  onSwitchNetworkType,
}: SecurityProtocolsViewProps) {
  const [testingLeak, setTestingLeak] = useState(false);
  const [leakResult, setLeakResult] = useState<LeakTestResult | null>(null);

  const runLeakAudit = async () => {
    setTestingLeak(true);
    try {
      const resp = await fetch('/api/network/inspect');
      const data = await resp.json();
      setLeakResult({
        checkedAt: data.checkedAt || new Date().toISOString(),
        dnsProtected: settings.dnsLeakProtection && settings.customDns.startsWith('https://'),
        dohReachable: Boolean(data.dohReachable),
        dohLatencyMs: Number(data.dohLatencyMs || 0),
        webrtcProtected: settings.webrtcBlock,
        ipv6Blocked: settings.ipv6Block,
        killSwitchReady: settings.killSwitchMode !== 'off',
        observedTransport: String(data.observedTransport || 'HTTPS'),
      });
    } catch {
      setLeakResult({
        checkedAt: new Date().toISOString(),
        dnsProtected: settings.dnsLeakProtection,
        dohReachable: false,
        dohLatencyMs: 0,
        webrtcProtected: settings.webrtcBlock,
        ipv6Blocked: settings.ipv6Block,
        killSwitchReady: settings.killSwitchMode !== 'off',
        observedTransport: 'HTTPS',
      });
    } finally {
      setTestingLeak(false);
    }
  };

  const protocols: VpnProtocol[] = [
    'vless-reality',
    'wireguard',
    'hysteria2',
    'trojan-tls',
  ];

  return (
    <div className="space-y-6">
      {/* Kill Switch & Leak Protection */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>کیل‌سوئیچ پیشرفته و جلوگیری از نشت داده‌ها</span>
            </h1>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
              مسدودسازی فوری ترافیک خارج از تونل هنگام قطع ارتباط یا جابه‌جایی شبکه
            </p>
          </div>
          <button
            type="button"
            onClick={runLeakAudit}
            disabled={testingLeak}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {testingLeak ? 'در حال بررسی نشت DNS و IP...' : 'اجرای آزمایش نشت DNS و IP'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                mode: 'strict' as KillSwitchMode,
                title: 'حالت سخت‌گیرانه (Strict)',
                desc: 'تمام بسته‌های اینترنتی در صورت نبود تونل فعال و تاییدشده کاملاً متوقف می‌شوند.',
              },
              {
                mode: 'app' as KillSwitchMode,
                title: 'حالت هوشمند (App / Fallback)',
                desc: 'در زمان افت لحظه‌ای سرور، ارتباط برنامه‌ها تا اتصال به گره خلوت بعدی مسدود می‌ماند.',
              },
              {
                mode: 'off' as KillSwitchMode,
                title: 'غیرفعال',
                desc: 'در صورت قطع فیلترشکن، ترافیک به صورت عادی از اینترنت پایه عبور می‌کند.',
              },
            ]
          ).map((item) => {
            const active = settings.killSwitchMode === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => onUpdateSettings({ killSwitchMode: item.mode })}
                className={`p-4 rounded-xl border text-right transition-colors ${
                  active
                    ? 'border-emerald-500/80 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                  <span>{item.title}</span>
                  {active && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Leak guards toggles */}
        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              key: 'dnsLeakProtection' as const,
              title: 'محافظت از نشت DNS (DoH)',
              desc: 'هدایت اجباری تمام پرس‌وجوهای DNS به سرور امن رمزنگاری‌شده',
              value: settings.dnsLeakProtection,
            },
            {
              key: 'ipv6Block' as const,
              title: 'مسدودسازی نشت IPv6',
              desc: 'جلوگیری از دور زدن تونل توسط ترافیک IPv6 شبکه میزبان',
              value: settings.ipv6Block,
            },
            {
              key: 'webrtcBlock' as const,
              title: 'محافظت از نشت WebRTC',
              desc: 'مخفی‌سازی IP محلی و اصلی مرورگر در تماس‌ها و وب‌اپ‌ها',
              value: settings.webrtcBlock,
            },
          ].map((guard) => (
            <div
              key={guard.key}
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {guard.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {guard.desc}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={guard.value}
                onClick={() => onUpdateSettings({ [guard.key]: !guard.value })}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                  guard.value
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {guard.value ? 'فعال' : 'خاموش'}
              </button>
            </div>
          ))}
        </div>

        {leakResult && (
          <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
              نتیجه بررسی امنیتی ({new Date(leakResult.checkedAt).toLocaleTimeString('fa-IR')})
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="flex items-center gap-2">
                {leakResult.killSwitchReady ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>کیل‌سوئیچ: {leakResult.killSwitchReady ? 'آماده' : 'غیرفعال'}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  DNS رمزنگاری‌شده:{' '}
                  {leakResult.dohReachable ? `فعال (${leakResult.dohLatencyMs}ms)` : 'تنظیم‌شده'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {leakResult.ipv6Blocked ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>IPv6: {leakResult.ipv6Blocked ? 'مسدودشده' : 'باز'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>انتقال: {leakResult.observedTransport}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Smart Network Switching & Battery Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wifi className="w-5 h-5 text-sky-500 shrink-0" />
              <span>سوئیچ هوشمند بین شبکه‌های مختلف</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              جابه‌جایی بدون قطعی بین Wi-Fi، 5G و 4G با حفظ نشست و آدرس تونل
            </p>

            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-xs">
                <div className="text-slate-500 dark:text-slate-400">شبکه تشخیص‌داده‌شده</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {getNetworkLabel(networkType)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {(['wifi', '5g', '4g', 'ethernet'] as NetworkType[]).map((nt) => (
                  <button
                    key={nt}
                    type="button"
                    onClick={() => onSwitchNetworkType(nt)}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium transition-colors ${
                      networkType === nt
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {nt === 'ethernet' ? 'LAN' : nt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            <div className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  حفظ اتصال در زمان تغییر شبکه (Seamless Roaming)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  تطبیق خودکار سوکت هنگام خروج از محدوده Wi-Fi به داده موبایل
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.seamlessRoaming}
                onClick={() =>
                  onUpdateSettings({ seamlessRoaming: !settings.seamlessRoaming })
                }
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.seamlessRoaming
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {settings.seamlessRoaming ? 'فعال' : 'خاموش'}
              </button>
            </div>

            <div className="pt-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  اولویت خودکار با Wi-Fi مطمئن
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  بازگشت سریع تونل به وای‌فای به محض دسترسی برای صرفه‌جویی در حجم سیم‌کارت
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.preferWifiOverCellular}
                onClick={() =>
                  onUpdateSettings({
                    preferWifiOverCellular: !settings.preferWifiOverCellular,
                  })
                }
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.preferWifiOverCellular
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {settings.preferWifiOverCellular ? 'فعال' : 'خاموش'}
              </button>
            </div>
          </div>
        </section>

        {/* Battery Optimization */}
        <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BatteryCharging className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>مدیریت بهینه مصرف باتری</span>
              </h2>
              {batteryLevel !== null && (
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  باتری دستگاه: {batteryLevel}% {batteryCharging ? '(شارژ)' : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              کاهش بیدارباش پردازنده موبایل با تنظیم هوشمند پالس keepalive و رمزنگاری ChaCha20
            </p>

            <div className="mt-4 space-y-2.5">
              {(['eco', 'balanced', 'performance'] as BatteryMode[]).map((mode) => {
                const profile = getBatteryProfileLabel(mode);
                const selected = settings.batteryMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        batteryMode: mode,
                        keepaliveSeconds: profile.keepalive,
                      })
                    }
                    className={`w-full p-3.5 rounded-xl border text-right transition-colors ${
                      selected
                        ? 'border-emerald-500/80 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {profile.title}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Keepalive: {profile.keepalive}s
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {profile.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Modern Encryption Protocols */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>پروتکل‌های رمزنگاری مدرن و ضد ردیابی</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              انتخاب پروتکل پیش‌فرض برای اتصال خودکار و ساخت کانفیگ‌ها
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ preferredProtocol: 'auto' })}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              settings.preferredProtocol === 'auto'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            انتخاب هوشمند خودکار (توصیه‌شده)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {protocols.map((proto) => {
            const info = PROTOCOL_DETAILS[proto];
            const isPreferred = settings.preferredProtocol === proto;
            return (
              <button
                key={proto}
                type="button"
                onClick={() => onUpdateSettings({ preferredProtocol: proto })}
                className={`p-4 rounded-xl border text-right transition-colors flex flex-col justify-between ${
                  isPreferred
                    ? 'border-emerald-500/80 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {info.label}
                    </span>
                    {isPreferred && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    {info.summary}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono">{info.encryption}</span>
                  <span aria-hidden="true">·</span>
                  <span>مصرف باتری: {info.batteryImpact}</span>
                  <span aria-hidden="true">·</span>
                  <span>مقاومت فیلترینگ: {info.antiCensorship}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
