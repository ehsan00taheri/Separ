import { useMemo, useState } from 'react';
import {
  DownloadCloud,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import type { SubscriptionSource, VpnServer, VpnSettings } from '../types/vpn';
import { PROTOCOL_DETAILS, computeServerScore } from '../utils/vpnHelpers';

interface ServersViewProps {
  servers: VpnServer[];
  activeServer: VpnServer | null;
  connectionState: 'disconnected' | 'connecting' | 'connected';
  settings: VpnSettings;
  subscriptions: SubscriptionSource[];
  isSyncing: boolean;
  isProbing: boolean;
  syncFeedback: string | null;
  onSyncAll: (rawConfigs?: string) => Promise<void>;
  onProbeServers: () => Promise<void>;
  onAddSubscription: (name: string, url: string) => void;
  onRemoveSubscription: (id: string) => void;
  onConnectServer: (server: VpnServer) => void;
  onAutoConnectQuietest: () => void;
  onOpenQr: (server: VpnServer) => void;
}

type ServerFilter = 'all' | 'quietest' | 'low-ping' | 'anti-dpi' | 'imported';

export function ServersView({
  servers,
  activeServer,
  connectionState,
  settings,
  subscriptions,
  isSyncing,
  isProbing,
  syncFeedback,
  onSyncAll,
  onProbeServers,
  onAddSubscription,
  onRemoveSubscription,
  onConnectServer,
  onAutoConnectQuietest,
  onOpenQr,
}: ServersViewProps) {
  const [filter, setFilter] = useState<ServerFilter>('quietest');
  const [searchQuery, setSearchQuery] = useState('');
  const [subName, setSubName] = useState('');
  const [subUrl, setSubUrl] = useState('');
  const [rawPaste, setRawPaste] = useState('');
  const [showImportPanel, setShowImportPanel] = useState(false);

  const filteredServers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = servers.filter((srv) => {
      if (q) {
        const hay = `${srv.name} ${srv.country} ${srv.city} ${srv.protocol} ${srv.host}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'anti-dpi') return srv.antiDpi;
      if (filter === 'imported') return srv.source !== 'auto-feed';
      return true;
    });

    if (filter === 'low-ping') {
      list = [...list].sort((a, b) => a.pingMs - b.pingMs);
    } else {
      list = [...list].sort(
        (a, b) =>
          computeServerScore(a, settings.preferredProtocol) -
          computeServerScore(b, settings.preferredProtocol),
      );
    }

    return list;
  }, [servers, searchQuery, filter, settings.preferredProtocol]);

  const handleSubSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subUrl.trim()) return;
    onAddSubscription(subName.trim() || 'لینک اشتراک شخصی', subUrl.trim());
    setSubName('');
    setSubUrl('');
  };

  const handleRawImport = async () => {
    if (!rawPaste.trim()) return;
    await onSyncAll(rawPaste);
    setRawPaste('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Auto-Sync Action */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              سرورها، کانفیگ‌های V2Ray و دریافت خودکار
            </h1>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
              پشتیبانی کامل از V2Ray / Xray (vless، vmess، trojan، ss)، Hysteria 2 و WireGuard + تست پینگ و انتخاب خلوت‌ترین سرور
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowImportPanel(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-500/50 bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن کانفیگ V2Ray / اشتراک</span>
            </button>
            <button
              type="button"
              onClick={onProbeServers}
              disabled={isProbing}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isProbing ? 'animate-spin' : ''}`} />
              <span>{isProbing ? 'در حال سنجش پینگ...' : 'تست پینگ همه'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSyncAll()}
              disabled={isSyncing}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <DownloadCloud className="w-4 h-4 text-emerald-500" />
              <span>{isSyncing ? 'در حال همگام‌سازی...' : 'به‌روزرسانی کانفیگ‌ها'}</span>
            </button>
            <button
              type="button"
              onClick={onAutoConnectQuietest}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              <span>اتصال به خلوت‌ترین سرور</span>
            </button>
          </div>
        </div>

        {syncFeedback && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
            {syncFeedback}
          </div>
        )}

        {/* Collapsible Subscription / Raw URI Importer */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowImportPanel((v) => !v)}
            className="min-h-[44px] text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>
              {showImportPanel
                ? 'بستن بخش افزودن لینک اشتراک و کانفیگ دستی'
                : 'وارد کردن کانفیگ شخصی V2Ray (vless://, vmess://, trojan://, ss://, hy2://, wg://) یا لینک اشتراک'}
            </span>
          </button>

          {showImportPanel && (
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-5">
              <form onSubmit={handleSubSubmit} className="space-y-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  لینک اشتراک خودکار (Subscription URL)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="نام منبع (اختیاری)"
                    className="min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={subUrl}
                    onChange={(e) => setSubUrl(e.target.value)}
                    placeholder="https://example.com/sub"
                    required
                    className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium transition-colors"
                >
                  افزودن و همگام‌سازی خودکار
                </button>

                {subscriptions.length > 0 && (
                  <div className="pt-2 divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                    {subscriptions.map((sub) => (
                      <div key={sub.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {sub.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono truncate" dir="ltr">
                            {sub.url}
                          </div>
                          {sub.errorMessage && (
                            <div className="text-[11px] text-rose-500 mt-0.5">{sub.errorMessage}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveSubscription(sub.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                          aria-label={`حذف ${sub.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  چسباندن مستقیم کانفیگ‌ها (Base64 یا خطوط vless://، hy2://، trojan://، wg://)
                </div>
                <textarea
                  dir="ltr"
                  rows={4}
                  value={rawPaste}
                  onChange={(e) => setRawPaste(e.target.value)}
                  placeholder="vless://uuid@host:443?security=reality#Germany-Fast"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleRawImport}
                  disabled={!rawPaste.trim() || isSyncing}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                >
                  تحلیل، تست پینگ و افزودن به فهرست
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Search & Segmented Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس کشور، شهر، پروتکل یا آدرس..."
            className="w-full min-h-[44px] pr-10 pl-4 rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'quietest', label: 'خلوت‌ترین' },
              { id: 'low-ping', label: 'کم‌ترین پینگ' },
              { id: 'anti-dpi', label: 'ضد فیلترینگ' },
              { id: 'imported', label: 'کانفیگ‌های من' },
              { id: 'all', label: 'همه' },
            ] as Array<{ id: ServerFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Server Directory List */}
      {filteredServers.length === 0 ? (
        <div className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            سروری با این فیلتر پیدا نشد
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            فیلتر را تغییر دهید یا از دکمه به‌روزرسانی کانفیگ‌ها استفاده کنید.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium"
          >
            نمایش همه سرورها
          </button>
        </div>
      ) : (
        <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {filteredServers.map((srv) => {
            const isSelected = activeServer?.id === srv.id;
            const isConnectedHere = isSelected && connectionState === 'connected';
            const loadColor =
              srv.loadPercent <= 25
                ? 'bg-emerald-500'
                : srv.loadPercent <= 55
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

            return (
              <div
                key={srv.id}
                className={`p-4 md:px-6 md:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  isConnectedHere ? 'bg-emerald-500/[0.04]' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex items-start md:items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-mono text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                    {srv.countryCode}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {srv.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{PROTOCOL_DETAILS[srv.protocol].shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{srv.cipher}</span>
                      {srv.antiDpi && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-600 dark:text-emerald-400">مقاوم در برابر DPI</span>
                        </>
                      )}
                      {srv.source !== 'auto-feed' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-600 dark:text-sky-400">کانفیگ واردشده</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 shrink-0">
                  <div className="flex items-center gap-5 text-xs tabular-nums">
                    <div>
                      <div className="text-slate-400 text-[11px]">شلوغی سرور</div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${loadColor}`}
                            style={{ width: `${srv.loadPercent}%` }}
                          />
                        </div>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                          {srv.loadPercent}%
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 text-[11px]">تاخیر (پینگ)</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5" dir="ltr">
                        {srv.pingMs >= 900 ? 'Timeout' : `${srv.pingMs} ms`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQr(srv)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      aria-label={`دریافت QR و کانفیگ ${srv.name}`}
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onConnectServer(srv)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                        isConnectedHere
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      {isConnectedHere ? 'متصل' : 'اتصال'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
