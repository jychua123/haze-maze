import React, { useMemo, useState } from 'react';
import { REGION_ORDER } from '../services/psiService';
import { RegionId, RegionStationData } from '../types/airQuality';
import { getPm25Band, getPsiBand } from '../utils/psiBands';

interface TrendChartProps {
  regions: Record<RegionId, RegionStationData>;
  selectedRegion: RegionId;
  onSelectRegion: (id: RegionId) => void;
}

type TrendMetric = 'psi24h' | 'pm25Hourly';

const REGION_COLORS: Record<RegionId, string> = {
  north: '#0284C7',
  central: '#0F172A',
  east: '#16A34A',
  west: '#D97706',
  south: '#7C3AED',
};

export const TrendChart: React.FC<TrendChartProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
}) => {
  const [metric, setMetric] = useState<TrendMetric>('psi24h');
  const [compareAll, setCompareAll] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeStation = regions[selectedRegion];
  const points = activeStation.hourlyTrend;

  const { yMax, ticks } = useMemo(() => {
    let peak = 0;
    const idsToCheck = compareAll ? REGION_ORDER : [selectedRegion];
    for (const id of idsToCheck) {
      for (const pt of regions[id].hourlyTrend) {
        const val = metric === 'psi24h' ? pt.psi24h : pt.pm25Hourly;
        if (val > peak) peak = val;
      }
    }
    const minTop = metric === 'psi24h' ? 110 : 75;
    const rawMax = Math.max(minTop, Math.ceil((peak + 20) / 50) * 50);
    const step = rawMax <= 150 ? 25 : 50;
    const computedTicks: number[] = [];
    for (let v = 0; v <= rawMax; v += step) {
      computedTicks.push(v);
    }
    return { yMax: rawMax, ticks: computedTicks };
  }, [compareAll, metric, regions, selectedRegion]);

  // Chart SVG dimensions
  const width = 760;
  const height = 270;
  const pad = { top: 18, right: 20, bottom: 34, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xForIndex = (i: number) =>
    pad.left + (i / Math.max(1, points.length - 1)) * plotW;
  const yForValue = (val: number) =>
    pad.top + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;

  const buildPolyline = (id: RegionId) =>
    regions[id].hourlyTrend
      .map((pt, i) => {
        const v = metric === 'psi24h' ? pt.psi24h : pt.pm25Hourly;
        return `${xForIndex(i).toFixed(1)},${yForValue(v).toFixed(1)}`;
      })
      .join(' ');

  const buildAreaPath = (id: RegionId) => {
    const series = regions[id].hourlyTrend;
    const coords = series.map((pt, i) => {
      const v = metric === 'psi24h' ? pt.psi24h : pt.pm25Hourly;
      return `${xForIndex(i).toFixed(1)} ${yForValue(v).toFixed(1)}`;
    });
    const baseRight = `${xForIndex(series.length - 1).toFixed(1)} ${(
      pad.top + plotH
    ).toFixed(1)}`;
    const baseLeft = `${xForIndex(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)}`;
    return `M ${coords.join(' L ')} L ${baseRight} L ${baseLeft} Z`;
  };

  const inspectedIdx = hoverIdx ?? points.length - 1;
  const inspectedPoint = points[inspectedIdx];
  const inspectedVal =
    metric === 'psi24h' ? inspectedPoint.psi24h : inspectedPoint.pm25Hourly;

  const activeColor =
    metric === 'psi24h'
      ? getPsiBand(activeStation.current.psi24h).hex
      : getPm25Band(activeStation.current.pm25Hourly).hex;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const ratio = (clampedX - pad.left) / plotW;
    const idx = Math.round(ratio * (points.length - 1));
    setHoverIdx(idx);
  };

  return (
    <section
      id="trends"
      className="border border-slate-200 bg-white rounded-xl p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            24-Hour Air Quality Trajectory
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Hourly readings in Singapore Time (SGT) · Hover across timeline to inspect exact measurements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Trend metric"
            className="flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setMetric('psi24h')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                metric === 'psi24h'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              24h PSI
            </button>
            <button
              type="button"
              onClick={() => setMetric('pm25Hourly')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                metric === 'pm25Hourly'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              1h PM2.5 (µg/m³)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCompareAll((v) => !v)}
            aria-pressed={compareAll}
            className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              compareAll
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Compare All 5 Regions
          </button>
        </div>
      </div>

      {/* Live Crosshair Readout Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {inspectedPoint.hourLabel} SGT
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            |
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            {activeStation.name} Region:{' '}
            <strong className="font-mono text-slate-950 dark:text-white tabular-nums">
              {inspectedVal} {metric === 'psi24h' ? 'PSI' : 'µg/m³'}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span
            className="font-medium"
            style={{
              color:
                metric === 'psi24h'
                  ? getPsiBand(inspectedVal).hex
                  : getPm25Band(inspectedVal).hex,
            }}
          >
            {metric === 'psi24h'
              ? getPsiBand(inspectedVal).label
              : getPm25Band(inspectedVal).label}
          </span>
        </div>

        {compareAll && (
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
            {REGION_ORDER.map((id) => {
              const pt = regions[id].hourlyTrend[inspectedIdx];
              const v = metric === 'psi24h' ? pt.psi24h : pt.pm25Hourly;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectRegion(id)}
                  className={`inline-flex items-center gap-1.5 cursor-pointer hover:underline ${
                    id === selectedRegion
                      ? 'font-bold text-slate-950 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-xs"
                    style={{ backgroundColor: REGION_COLORS[id] }}
                  />
                  <span>
                    {regions[id].name}: {v}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* SVG Line Chart */}
      <div className="mt-3 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label={`24-hour ${
            metric === 'psi24h' ? 'PSI' : 'PM2.5'
          } trend chart for ${activeStation.name} region`}
        >
          <defs>
            <linearGradient id="trend-area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={activeColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Y grid lines */}
          {ticks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + plotW}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* NEA Threshold Reference Lines */}
          {metric === 'psi24h' && yMax >= 50 && (
            <g>
              <line
                x1={pad.left}
                y1={yForValue(50)}
                x2={pad.left + plotW}
                y2={yForValue(50)}
                stroke="#16A34A"
                strokeOpacity="0.45"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={pad.left + plotW - 4}
                y={yForValue(50) - 5}
                textAnchor="end"
                className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[9px]"
              >
                50 Good
              </text>
            </g>
          )}
          {metric === 'psi24h' && yMax >= 100 && (
            <g>
              <line
                x1={pad.left}
                y1={yForValue(100)}
                x2={pad.left + plotW}
                y2={yForValue(100)}
                stroke="#D97706"
                strokeOpacity="0.5"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={pad.left + plotW - 4}
                y={yForValue(100) - 5}
                textAnchor="end"
                className="fill-amber-600 dark:fill-amber-400 font-mono text-[9px]"
              >
                100 Unhealthy
              </text>
            </g>
          )}
          {metric === 'psi24h' && yMax >= 200 && (
            <g>
              <line
                x1={pad.left}
                y1={yForValue(200)}
                x2={pad.left + plotW}
                y2={yForValue(200)}
                stroke="#DC2626"
                strokeOpacity="0.55"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={pad.left + plotW - 4}
                y={yForValue(200) - 5}
                textAnchor="end"
                className="fill-rose-600 dark:fill-rose-400 font-mono text-[9px]"
              >
                200 Very Unhealthy
              </text>
            </g>
          )}

          {/* X-axis timestamps every 4 hours */}
          {points.map((pt, i) => {
            if (i % 4 !== 0 && i !== points.length - 1) return null;
            return (
              <text
                key={pt.hourLabel + i}
                x={xForIndex(i)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {pt.hourLabel}
              </text>
            );
          })}

          {/* Area fill when single region is active */}
          {!compareAll && (
            <path d={buildAreaPath(selectedRegion)} fill="url(#trend-area-fill)" />
          )}

          {/* Region lines */}
          {compareAll ? (
            REGION_ORDER.map((id) => {
              const isSelected = id === selectedRegion;
              return (
                <polyline
                  key={id}
                  fill="none"
                  stroke={REGION_COLORS[id]}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  strokeOpacity={isSelected ? 1 : 0.65}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={buildPolyline(id)}
                />
              );
            })
          ) : (
            <polyline
              fill="none"
              stroke={activeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline(selectedRegion)}
            />
          )}

          {/* Crosshair guide */}
          <line
            x1={xForIndex(inspectedIdx)}
            y1={pad.top}
            x2={xForIndex(inspectedIdx)}
            y2={pad.top + plotH}
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {/* Active point marker */}
          <circle
            cx={xForIndex(inspectedIdx)}
            cy={yForValue(inspectedVal)}
            r="4.5"
            fill={compareAll ? REGION_COLORS[selectedRegion] : activeColor}
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>
      </div>
    </section>
  );
};
