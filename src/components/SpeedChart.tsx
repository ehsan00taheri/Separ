import { useMemo, useState } from 'react';
import type { SpeedSample } from '../types/vpn';

interface SpeedChartProps {
  samples: SpeedSample[];
  height?: number;
}

export function SpeedChart({ samples, height = 220 }: SpeedChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 640;
  const padTop = 18;
  const padBottom = 26;
  const padLeft = 44;
  const padRight = 16;

  const { maxVal, dlPath, ulPath, dlArea, ulArea, points } = useMemo(() => {
    const data = samples.length ? samples : [{ timestamp: Date.now(), label: '00:00', downloadMbps: 0, uploadMbps: 0, pingMs: 0 }];
    const peak = Math.max(
      20,
      ...data.map((d) => Math.max(d.downloadMbps, d.uploadMbps)),
    );
    const roundedMax = Math.ceil(peak / 20) * 20;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const pts = data.map((d, i) => {
      const x =
        data.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (data.length - 1)) * innerW;
      const yDl = padTop + innerH - (d.downloadMbps / roundedMax) * innerH;
      const yUl = padTop + innerH - (d.uploadMbps / roundedMax) * innerH;
      return { x, yDl, yUl, sample: d };
    });

    const buildLine = (coords: Array<{ x: number; y: number }>) =>
      coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    const dlLine = buildLine(pts.map((p) => ({ x: p.x, y: p.yDl })));
    const ulLine = buildLine(pts.map((p) => ({ x: p.x, y: p.yUl })));

    const baselineY = padTop + innerH;
    const dlAreaStr =
      pts.length > 0
        ? `${dlLine} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`
        : '';
    const ulAreaStr =
      pts.length > 0
        ? `${ulLine} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`
        : '';

    return {
      maxVal: roundedMax,
      dlPath: dlLine,
      ulPath: ulLine,
      dlArea: dlAreaStr,
      ulArea: ulAreaStr,
      points: pts,
    };
  }, [samples, height]);

  const activePoint =
    hoverIndex !== null && points[hoverIndex]
      ? points[hoverIndex]
      : points[points.length - 1];

  const yTicks = [0, 0.5, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padTop + (height - padTop - padBottom) * (1 - ratio),
  }));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
            <span>دانلود (Mbps)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
            <span>آپلود (Mbps)</span>
          </span>
        </div>
        {activePoint && (
          <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 flex items-center gap-3" dir="ltr">
            <span>↓ {activePoint.sample.downloadMbps.toFixed(1)} Mbps</span>
            <span>↑ {activePoint.sample.uploadMbps.toFixed(1)} Mbps</span>
            <span className="text-slate-400">{activePoint.sample.label}</span>
          </div>
        )}
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="نمودار لحظه‌ای سرعت دانلود و آپلود"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="ulGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {dlArea && <path d={dlArea} fill="url(#dlGrad)" />}
          {ulArea && <path d={ulArea} fill="url(#ulGrad)" />}

          {dlPath && (
            <path
              d={dlPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {ulPath && (
            <path
              d={ulPath}
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={height - padBottom}
                stroke="currentColor"
                className="text-slate-300 dark:text-slate-700"
                strokeWidth="1"
              />
              <circle cx={activePoint.x} cy={activePoint.yDl} r="4" fill="#10b981" />
              <circle cx={activePoint.x} cy={activePoint.yUl} r="3.5" fill="#0ea5e9" />
            </g>
          )}

          {/* Hover capture columns */}
          {points.map((pt, idx) => {
            const colWidth = points.length > 1 ? (width - padLeft - padRight) / points.length : width;
            return (
              <rect
                key={pt.sample.timestamp + '-' + idx}
                x={pt.x - colWidth / 2}
                y={padTop}
                width={Math.max(12, colWidth)}
                height={height - padTop - padBottom}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(idx)}
              />
            );
          })}

          {/* Sparse X axis labels */}
          {points
            .filter((_, idx) => idx === 0 || idx === points.length - 1 || idx % Math.max(1, Math.floor(points.length / 4)) === 0)
            .map((pt, idx) => (
              <text
                key={`${pt.sample.label}-${idx}`}
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
              >
                {pt.sample.label}
              </text>
            ))}
        </svg>
      </div>
    </div>
  );
}
