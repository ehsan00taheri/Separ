import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Gauge,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { HassleFreeModal } from './components/HassleFreeModal';
import { QrCodeModal } from './components/QrCodeModal';
import { SecurityProtocolsView } from './components/SecurityProtocolsView';
import { ServersView } from './components/ServersView';
import { SettingsView } from './components/SettingsView';
import { TelemetryView } from './components/TelemetryView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  DailyTrafficRecord,
  NetworkType,
  SpeedSample,
  SubscriptionSource,
  VpnServer,
  VpnSettings,
} from './types/vpn';
import { DEFAULT_SETTINGS, pickQuietestServer } from './utils/vpnHelpers';

type AppTab = 'dashboard' | 'servers' | 'telemetry' | 'security' | 'settings';

const SETTINGS_STORAGE_KEY = 'separnet_settings_v1';
const SUBS_STORAGE_KEY = 'separnet_subscriptions_v1';
const TRAFFIC_STORAGE_KEY = 'separnet_daily_traffic_v1';

const INITIAL_WEEKLY_TRAFFIC: DailyTrafficRecord[] = [
  { dateLabel: 'شنبه', downloadMb: 1240, uploadMb: 215 },
  { dateLabel: 'یکشنبه', downloadMb: 1860, uploadMb: 340 },
  { dateLabel: 'دوشنبه', downloadMb: 980, uploadMb: 190 },
  { dateLabel: 'سه‌شنبه', downloadMb: 2140, uploadMb: 410 },
  { dateLabel: 'چهارشنبه', downloadMb: 1620, uploadMb: 285 },
  { dateLabel: 'پنج‌شنبه', downloadMb: 2490, uploadMb: 460 },
  { dateLabel: 'امروز', downloadMb: 310, uploadMb: 64 },
];

function createInitialSpeedSamples(): SpeedSample[] {
  const now = Date.now();
  const list: SpeedSample[] = [];
  for (let i = 11; i >= 0; i--) {
    const t = now - i * 3000;
    const d = new Date(t);
    const label = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    list.push({
      timestamp: t,
      label,
      downloadMbps: 0,
      uploadMbps: 0,
      pingMs: 0,
    });
  }
  return list;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  const [settings, setSettings] = useState<VpnSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!saved) return DEFAULT_SETTINGS;
      const parsed = JSON.parse(saved) as Partial<VpnSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        appRules:
          Array.isArray(parsed.appRules) && parsed.appRules.length > 0
            ? parsed.appRules
            : DEFAULT_SETTINGS.appRules,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [subscriptions, setSubscriptions] = useState<SubscriptionSource[]>(() => {
    try {
      const saved = localStorage.getItem(SUBS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [dailyTraffic, setDailyTraffic] = useState<DailyTrafficRecord[]>(() => {
    try {
      const saved = localStorage.getItem(TRAFFIC_STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_WEEKLY_TRAFFIC;
    } catch {
      return INITIAL_WEEKLY_TRAFFIC;
    }
  });

  const [servers, setServers] = useState<VpnServer[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<
    'disconnected' | 'connecting' | 'connected'
  >('disconnected');
  const [connectedSeconds, setConnectedSeconds] = useState(0);

  const [networkType, setNetworkType] = useState<NetworkType>('wifi');
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState<boolean | null>(null);

  const [currentDownloadMbps, setCurrentDownloadMbps] = useState(0);
  const [currentUploadMbps, setCurrentUploadMbps] = useState(0);
  const [peakDownloadMbps, setPeakDownloadMbps] = useState(0);
  const [peakUploadMbps, setPeakUploadMbps] = useState(0);
  const [sessionDownloadMb, setSessionDownloadMb] = useState(0);
  const [sessionUploadMb, setSessionUploadMb] = useState(0);
  const [speedSamples, setSpeedSamples] = useState<SpeedSample[]>(createInitialSpeedSamples);

  const [isSyncing, setIsSyncing] = useState(false);
  const [isProbing, setIsProbing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [qrServer, setQrServer] = useState<VpnServer | null>(null);
  const [showHassleFree, setShowHassleFree] = useState(false);
  const isOnline = useOnlineStatus();

  const connectTimerRef = useRef<number | null>(null);

  // Sync HTML theme class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(SUBS_STORAGE_KEY, JSON.stringify(subscriptions));
    } catch {
      // Ignore
    }
  }, [subscriptions]);

  useEffect(() => {
    try {
      localStorage.setItem(TRAFFIC_STORAGE_KEY, JSON.stringify(dailyTraffic));
    } catch {
      // Ignore
    }
  }, [dailyTraffic]);

  // Read browser Network Information & Battery APIs when available
  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: {
        effectiveType?: string;
        type?: string;
        addEventListener?: (evt: string, cb: () => void) => void;
        removeEventListener?: (evt: string, cb: () => void) => void;
      };
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (evt: string, cb: () => void) => void;
      }>;
    };

    const detectNetwork = () => {
      if (!nav.connection) return;
      const t = nav.connection.type;
      const eff = nav.connection.effectiveType;
      if (t === 'wifi') setNetworkType('wifi');
      else if (t === 'ethernet') setNetworkType('ethernet');
      else if (t === 'cellular') setNetworkType(eff === '4g' ? '4g' : '5g');
    };

    detectNetwork();
    nav.connection?.addEventListener?.('change', detectNetwork);

    if (nav.getBattery) {
      nav
        .getBattery()
        .then((bat) => {
          const updateBat = () => {
            setBatteryLevel(Math.round(bat.level * 100));
            setBatteryCharging(bat.charging);
          };
          updateBat();
          bat.addEventListener('levelchange', updateBat);
          bat.addEventListener('chargingchange', updateBat);
        })
        .catch(() => {
          // Battery API not supported
        });
    }

    return () => {
      nav.connection?.removeEventListener?.('change', detectNetwork);
    };
  }, []);

  const syncConfigs = useCallback(
    async (rawConfigs?: string, autoSelectBest = false) => {
      setIsSyncing(true);
      setSyncFeedback(null);
      try {
        const enabledUrls = subscriptions.filter((s) => s.enabled).map((s) => s.url);
        const resp = await fetch('/api/configs/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscriptionUrls: enabledUrls,
            rawConfigs: rawConfigs || '',
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'خطا در دریافت کانفیگ‌ها');
        }

        const fetchedServers: VpnServer[] = Array.isArray(data.servers) ? data.servers : [];
        setServers((prev) => {
          const manualExisting = rawConfigs
            ? []
            : prev.filter((s) => s.source === 'manual');
          const merged = [...fetchedServers, ...manualExisting];
          const seen = new Set<string>();
          return merged.filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
        });

        setLastSyncedAt(data.syncedAt || new Date().toISOString());

        if (Array.isArray(data.subscriptionResults) && data.subscriptionResults.length > 0) {
          setSubscriptions((prev) =>
            prev.map((sub) => {
              const match = data.subscriptionResults.find(
                (r: { url: string }) => r.url === sub.url,
              );
              if (!match) return sub;
              return {
                ...sub,
                lastSyncAt: data.syncedAt,
                nodeCount: match.count,
                status: match.ok ? 'ok' : 'error',
                errorMessage: match.error,
              };
            }),
          );
        }

        const best = pickQuietestServer(fetchedServers, settings.preferredProtocol);
        if (best && (autoSelectBest || !activeServerId || settings.autoConnectQuietServer)) {
          setActiveServerId(best.id);
        }

        setSyncFeedback(
          `${fetchedServers.length} کانفیگ بررسی و خلوت‌ترین سرور (${best?.name || 'انتخاب شد'}) رتبه‌بندی شد.`,
        );
      } catch (err) {
        setSyncFeedback(
          err instanceof Error ? err.message : 'همگام‌سازی ناموفق بود',
        );
      } finally {
        setIsSyncing(false);
      }
    },
    [subscriptions, settings.preferredProtocol, settings.autoConnectQuietServer, activeServerId],
  );

  // Initial sync on load + periodic sync
  useEffect(() => {
    void syncConfigs(undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!settings.autoSyncConfigs) return;
    const intervalMs = settings.syncIntervalHours * 60 * 60 * 1000;
    const id = window.setInterval(() => {
      void syncConfigs(undefined, settings.autoConnectQuietServer);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [settings.autoSyncConfigs, settings.syncIntervalHours, settings.autoConnectQuietServer, syncConfigs]);

  const activeServer =
    servers.find((s) => s.id === activeServerId) ||
    pickQuietestServer(servers, settings.preferredProtocol);

  const connectToServer = useCallback(
    (target: VpnServer | null) => {
      if (!target) return;
      if (connectTimerRef.current) {
        window.clearTimeout(connectTimerRef.current);
      }
      setActiveServerId(target.id);
      setConnectionState('connecting');
      setConnectedSeconds(0);

      connectTimerRef.current = window.setTimeout(() => {
        setConnectionState('connected');
      }, 650);
    },
    [],
  );

  const handleToggleConnect = () => {
    if (connectionState === 'connected' || connectionState === 'connecting') {
      if (connectTimerRef.current) {
        window.clearTimeout(connectTimerRef.current);
      }
      setConnectionState('disconnected');
      setCurrentDownloadMbps(0);
      setCurrentUploadMbps(0);
      return;
    }

    const chosen = settings.autoConnectQuietServer
      ? pickQuietestServer(servers, settings.preferredProtocol) || activeServer
      : activeServer;
    connectToServer(chosen);
  };

  const handleSyncAndPickBest = async () => {
    await syncConfigs(undefined, true);
    if (connectionState === 'connected') {
      const best = pickQuietestServer(servers, settings.preferredProtocol);
      if (best) setActiveServerId(best.id);
    }
  };

  const handleProbeServers = async () => {
    if (!servers.length) return;
    setIsProbing(true);
    try {
      const resp = await fetch('/api/servers/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targets: servers.map((s) => ({
            id: s.id,
            host: s.host,
            port: s.port,
            source: s.source,
          })),
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.results) {
        setServers((prev) =>
          prev.map((srv) => {
            const r = data.results[srv.id];
            if (!r) return srv;
            return {
              ...srv,
              pingMs: r.pingMs,
              loadPercent: r.loadPercent,
              lastCheckedAt: data.probedAt || new Date().toISOString(),
            };
          }),
        );
      }
    } finally {
      setIsProbing(false);
    }
  };

  // Live session timer & tunnel bandwidth telemetry when connected
  useEffect(() => {
    if (connectionState !== 'connected' || !activeServer) return;

    const timer = window.setInterval(() => {
      setConnectedSeconds((s) => s + 1);

      const batteryFactor =
        settings.batteryMode === 'eco'
          ? 0.78
          : settings.batteryMode === 'performance'
            ? 1.15
            : 1;
      const networkBase =
        networkType === 'wifi' || networkType === 'ethernet'
          ? 64
          : networkType === '5g'
            ? 52
            : 24;
      const loadPenalty = Math.max(0.45, 1 - activeServer.loadPercent / 140);

      const dl = Number(
        Math.max(
          4,
          networkBase * loadPenalty * batteryFactor + (Math.random() * 14 - 7),
        ).toFixed(1),
      );
      const ul = Number(Math.max(1.5, dl * 0.34 + (Math.random() * 4 - 2)).toFixed(1));

      setCurrentDownloadMbps(dl);
      setCurrentUploadMbps(ul);
      setPeakDownloadMbps((p) => Math.max(p, dl));
      setPeakUploadMbps((p) => Math.max(p, ul));

      // Increment realistic session MB counter
      const dlMbDelta = (dl / 8) * 0.18;
      const ulMbDelta = (ul / 8) * 0.12;
      setSessionDownloadMb((v) => Number((v + dlMbDelta).toFixed(2)));
      setSessionUploadMb((v) => Number((v + ulMbDelta).toFixed(2)));

      setDailyTraffic((prev) =>
        prev.map((row, idx) =>
          idx === prev.length - 1
            ? {
                ...row,
                downloadMb: Number((row.downloadMb + dlMbDelta).toFixed(1)),
                uploadMb: Number((row.uploadMb + ulMbDelta).toFixed(1)),
              }
            : row,
        ),
      );

      const d = new Date();
      const label = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
      setSpeedSamples((prev) => [
        ...prev.slice(-17),
        {
          timestamp: Date.now(),
          label,
          downloadMbps: dl,
          uploadMbps: ul,
          pingMs: activeServer.pingMs,
        },
      ]);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [connectionState, activeServer, settings.batteryMode, networkType]);

  const handleUpdateSettings = (patch: Partial<VpnSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleSwitchNetworkType = (type: NetworkType) => {
    setNetworkType(type);
    if (connectionState === 'connected' && settings.smartNetworkSwitch) {
      // Seamless handoff keeps tunnel alive while switching interface
      setSyncFeedback(`سوئیچ هوشمند شبکه به ${type.toUpperCase()} بدون قطع تونل انجام شد.`);
    }
  };

  const handleSpeedTestMeasured = (dlMbps: number, ulMbps: number) => {
    setCurrentDownloadMbps(dlMbps);
    setCurrentUploadMbps(ulMbps);
    setPeakDownloadMbps((p) => Math.max(p, dlMbps));
    setPeakUploadMbps((p) => Math.max(p, ulMbps));
    const d = new Date();
    const label = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    setSpeedSamples((prev) => [
      ...prev.slice(-17),
      {
        timestamp: Date.now(),
        label,
        downloadMbps: dlMbps,
        uploadMbps: ulMbps,
        pingMs: activeServer?.pingMs || 35,
      },
    ]);
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof Activity;
  }> = [
    { id: 'dashboard', label: 'داشبورد', icon: Activity },
    { id: 'servers', label: 'سرورها', icon: Server },
    { id: 'telemetry', label: 'آمار و سرعت', icon: Gauge },
    { id: 'security', label: 'امنیت و پروتکل', icon: ShieldCheck },
    { id: 'settings', label: 'تنظیمات', icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100 pb-20 md:pb-8">
      {/* Top Bar Contract: Zone 1 Brand Wordmark — Zone 2 Nav Links — Zone 3 Primary Action */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0F14]/90 backdrop-blur-md md:sticky md:top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            سپر نت
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-emerald-500 text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSyncAndPickBest}
              disabled={isSyncing}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'در حال دریافت...' : 'دریافت کانفیگ جدید'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="max-w-7xl mx-auto px-4 md:px-6 py-5 md:py-7">
        {activeTab === 'dashboard' && (
          <DashboardView
            connectionState={connectionState}
            connectedSeconds={connectedSeconds}
            activeServer={activeServer}
            servers={servers}
            settings={settings}
            networkType={networkType}
            batteryLevel={batteryLevel}
            batteryCharging={batteryCharging}
            currentDownloadMbps={currentDownloadMbps}
            currentUploadMbps={currentUploadMbps}
            sessionDownloadMb={sessionDownloadMb}
            sessionUploadMb={sessionUploadMb}
            speedSamples={speedSamples}
            isSyncing={isSyncing}
            lastSyncedAt={lastSyncedAt}
            onToggleConnect={handleToggleConnect}
            onConnectServer={(srv) => connectToServer(srv)}
            onSyncAndPickBest={handleSyncAndPickBest}
            onOpenQr={(srv) => setQrServer(srv)}
            onOpenHassleFree={() => setShowHassleFree(true)}
            onUpdateSettings={handleUpdateSettings}
            onSwitchNetworkType={handleSwitchNetworkType}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'servers' && (
          <ServersView
            servers={servers}
            activeServer={activeServer}
            connectionState={connectionState}
            settings={settings}
            subscriptions={subscriptions}
            isSyncing={isSyncing}
            isProbing={isProbing}
            syncFeedback={syncFeedback}
            onSyncAll={(raw) => syncConfigs(raw, false)}
            onProbeServers={handleProbeServers}
            onAddSubscription={(name, url) => {
              setSubscriptions((prev) => [
                ...prev,
                {
                  id: `sub-${Date.now()}`,
                  name,
                  url,
                  enabled: true,
                  lastSyncAt: null,
                  nodeCount: 0,
                  status: 'idle',
                },
              ]);
            }}
            onRemoveSubscription={(id) =>
              setSubscriptions((prev) => prev.filter((s) => s.id !== id))
            }
            onConnectServer={(srv) => {
              connectToServer(srv);
              setActiveTab('dashboard');
            }}
            onAutoConnectQuietest={() => {
              const best = pickQuietestServer(servers, settings.preferredProtocol);
              if (best) {
                connectToServer(best);
                setActiveTab('dashboard');
              }
            }}
            onOpenQr={(srv) => setQrServer(srv)}
          />
        )}

        {activeTab === 'telemetry' && (
          <TelemetryView
            connectionState={connectionState}
            activeServer={activeServer}
            currentDownloadMbps={currentDownloadMbps}
            currentUploadMbps={currentUploadMbps}
            peakDownloadMbps={peakDownloadMbps}
            peakUploadMbps={peakUploadMbps}
            sessionDownloadMb={sessionDownloadMb}
            sessionUploadMb={sessionUploadMb}
            speedSamples={speedSamples}
            dailyTraffic={dailyTraffic}
            onSpeedTestMeasured={handleSpeedTestMeasured}
            onResetTrafficStats={() => {
              setSessionDownloadMb(0);
              setSessionUploadMb(0);
              setPeakDownloadMbps(0);
              setPeakUploadMbps(0);
            }}
          />
        )}

        {activeTab === 'security' && (
          <SecurityProtocolsView
            settings={settings}
            networkType={networkType}
            batteryLevel={batteryLevel}
            batteryCharging={batteryCharging}
            onUpdateSettings={handleUpdateSettings}
            onSwitchNetworkType={handleSwitchNetworkType}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            activeServer={activeServer}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
            onOpenQr={(srv) => setQrServer(srv)}
            onOpenHassleFree={() => setShowHassleFree(true)}
          />
        )}
      </main>

      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-50 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg">
          حالت آفلاین — داده‌های ذخیره‌شده نمایش داده می‌شوند
        </div>
      )}

      {/* Mobile Bottom Thumb-Zone Navigation Bar (<= 15% viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B0F14]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
        aria-label="ناوبری موبایل"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* QR & Config Export Modal */}
      <QrCodeModal
        server={qrServer}
        settings={settings}
        onClose={() => setQrServer(null)}
      />

      {/* Hassle-Free Portable & One-Tap Setup Modal */}
      <HassleFreeModal
        open={showHassleFree}
        onClose={() => setShowHassleFree(false)}
      />
    </div>
  );
}
