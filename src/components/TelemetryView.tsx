import { useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Gauge,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyTrafficRecord, SpeedSample, VpnServer } from '../types/vpn';
import { formatBytesCompact } from '../utils/vpnHelpers';
import { SpeedChart } from './SpeedChart';

interface TelemetryViewProps {
  connectionState: 'disconnected' | 'connecting' | 'connected';
  activeServer: VpnServer | null;
  currentDownloadMbps: number;
  currentUploadMbps: number;
  peakDownloadMbps: number;
  peakUploadMbps: number;
  sessionDownloadMb: number;
  sessionUploadMb: number;
  speedSamples: SpeedSample[];
  dailyTraffic: DailyTrafficRecord[];
  onSpeedTestMeasured: (dlMbps: number, ulMbps: number) => void;
  onResetTrafficStats: () => void;
}

export function TelemetryView({
  connectionState,
  activeServer,
  currentDownloadMbps,
  currentUploadMbps,
  peakDownloadMbps,
  peakUploadMbps,
  sessionDownloadMb,
  sessionUploadMb,
  speedSamples,
  dailyTraffic,
  onSpeedTestMeasured,
  onResetTrafficStats,
}: TelemetryViewProps) {
  const [testing, setTesting] = useState(false);
  const [testPhase, setTestPhase] = useState<'idle' | 'download' | 'upload' | 'done'>('idle');
  const [measuredDl, setMeasuredDl] = useState<number | null>(null);
  const [measuredUl, setMeasuredUl] = useState<number | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const totalWeeklyDownloadMb = dailyTraffic.reduce((acc, r) => acc + r.downloadMb, 0);
  const totalWeeklyUploadMb = dailyTraffic.reduce((acc, r) => acc + r.uploadMb, 0);

  const chartData = dailyTraffic.map((row) => ({
    day: row.dateLabel,
    downloadMb: Number(row.downloadMb.toFixed(1)),
    uploadMb: Number(row.uploadMb.toFixed(1)),
  }));

  const runRealSpeedTest = async () => {
    if (testing) return;
    setTesting(true);
    setTestError(null);
    setTestPhase('download');

    try {
      // Real streaming download test (4 MB)
      const dlStart = performance.now();
      const dlResp = await fetch(`/api/speedtest/download?mb=4&t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!dlResp.ok || !dlResp.body) {
        throw new Error('پاسخ تست دانلود دریافت نشد');
      }

      const reader = dlResp.body.getReader();
      let receivedBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) receivedBytes += value.byteLength;
      }
      const dlSec = Math.max(0.05, (performance.now() - dlStart) / 1000);
      const dlMbps = Number(((receivedBytes * 8) / (dlSec * 1_000_000)).toFixed(1));
      setMeasuredDl(dlMbps);

      // Real upload test (2 MB payload)
      setTestPhase('upload');
      const uploadBytes = 2 * 1024 * 1024;
      const payload = new Uint8Array(uploadBytes);
      const ulStart = performance.now();
      const ulResp = await fetch('/api/speedtest/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: payload,
      });
      if (!ulResp.ok) {
        throw new Error('تست آپلود ناموفق بود');
      }
      const ulSec = Math.max(0.05, (performance.now() - ulStart) / 1000);
      const ulMbps = Number(((uploadBytes * 8) / (ulSec * 1_000_000)).toFixed(1));
      setMeasuredUl(ulMbps);

      setTestPhase('done');
      onSpeedTestMeasured(dlMbps, ulMbps);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'خطا در اجرای تست سرعت');
      setTestPhase('idle');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Speed Test Hero Card */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              آمار دقیق مصرف و سرعت لحظه‌ای
            </h1>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {activeServer
                ? `نود فعال: ${activeServer.name} · وضعیت تونل: ${connectionState === 'connected' ? 'متصل' : 'آماده'}`
                : 'سنجش واقعی پهنای باند دانلود و آپلود و گزارش مصرف روزانه'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onResetTrafficStats}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>صفر کردن آمار نشست</span>
            </button>
            <button
              type="button"
              onClick={runRealSpeedTest}
              disabled={testing}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Gauge className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} />
              <span>
                {testPhase === 'download'
                  ? 'در حال تست دانلود (4MB)...'
                  : testPhase === 'upload'
                    ? 'در حال تست آپلود (2MB)...'
                    : 'اجرای تست سرعت واقعی'}
              </span>
            </button>
          </div>
        </div>

        {testError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300">
            {testError}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>سرعت لحظه‌ای دانلود</span>
              <ArrowDownToLine className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {(measuredDl ?? currentDownloadMbps).toFixed(1)}{' '}
              <span className="text-xs font-normal text-slate-500">Mbps</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              سقف ثبت‌شده: {peakDownloadMbps.toFixed(1)} Mbps
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>سرعت لحظه‌ای آپلود</span>
              <ArrowUpFromLine className="w-4 h-4 text-sky-500 shrink-0" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {(measuredUl ?? currentUploadMbps).toFixed(1)}{' '}
              <span className="text-xs font-normal text-slate-500">Mbps</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              سقف ثبت‌شده: {peakUploadMbps.toFixed(1)} Mbps
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>مصرف نشست فعلی</span>
              <Activity className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {formatBytesCompact(sessionDownloadMb + sessionUploadMb)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              دانلود {formatBytesCompact(sessionDownloadMb)} · آپلود {formatBytesCompact(sessionUploadMb)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>مجموع ۷ روز اخیر</span>
              <Activity className="w-4 h-4 text-sky-500 shrink-0" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {formatBytesCompact(totalWeeklyDownloadMb + totalWeeklyUploadMb)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              دانلود {formatBytesCompact(totalWeeklyDownloadMb)} · آپلود {formatBytesCompact(totalWeeklyUploadMb)}
            </div>
          </div>
        </div>
      </section>

      {/* Recharts 7-Day Daily Data Usage Comparison Bar Chart */}
      <section className="bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>مقایسه مصرف روزانه داده در ۷ روز گذشته (دانلود در برابر آپلود)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مقایسه حجم ترافیک دریافتی و ارسالی بر حسب مگابایت (MB)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              <span>دانلود</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
              <span>آپلود</span>
            </span>
          </div>
        </div>

        <div className="w-full h-[270px]" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.2)" />
              <XAxis
                dataKey="day"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: 'rgba(148, 163, 184, 0.25)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}`}
                width={48}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f8fafc',
                  direction: 'rtl',
                }}
                formatter={(value, name) => [
                  formatBytesCompact(Number(value ?? 0)),
                  name === 'downloadMb' ? 'دانلود' : 'آپلود',
                ]}
              />
              <Bar
                dataKey="downloadMb"
                name="downloadMb"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="uploadMb"
                name="uploadMb"
                fill="#0ea5e9"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Live Chart + Daily Breakdown Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              نمودار نوسان سرعت لحظه‌ای
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              نمایش لحظه‌ای توان عملیاتی دانلود و آپلود بر حسب مگابیت بر ثانیه
            </p>
          </div>
          <SpeedChart samples={speedSamples} height={250} />
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              گزارش ترافیک روزانه
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تفکیک ترافیک دریافتی و ارسالی از طریق تونل رمزنگاری‌شده
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 text-right font-medium">روز</th>
                  <th className="py-2.5 text-left font-medium">دانلود</th>
                  <th className="py-2.5 text-left font-medium">آپلود</th>
                  <th className="py-2.5 text-left font-medium">مجموع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                {dailyTraffic.map((row) => (
                  <tr key={row.dateLabel} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {row.dateLabel}
                    </td>
                    <td className="py-2.5 text-left font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
                      {formatBytesCompact(row.downloadMb)}
                    </td>
                    <td className="py-2.5 text-left font-mono text-sky-600 dark:text-sky-400" dir="ltr">
                      {formatBytesCompact(row.uploadMb)}
                    </td>
                    <td className="py-2.5 text-left font-mono font-semibold text-slate-900 dark:text-white" dir="ltr">
                      {formatBytesCompact(row.downloadMb + row.uploadMb)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
