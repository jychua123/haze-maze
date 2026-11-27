import React from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { REGION_ORDER } from '../services/psiService';
import { RegionId, RegionStationData } from '../types/airQuality';
import { getPm25Band, getPsiBand } from '../utils/psiBands';

interface RegionInspectorProps {
  regions: Record<RegionId, RegionStationData>;
  selectedRegion: RegionId;
  onSelectRegion: (id: RegionId) => void;
}

export const RegionInspector: React.FC<RegionInspectorProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
}) => {
  const station = regions[selectedRegion];
  const psiBand = getPsiBand(station.current.psi24h);
  const pm25Band = getPm25Band(station.current.pm25Hourly);

  const pollutants = [
    {
      name: 'PM2.5 (1-hr)',
      value: station.current.pm25Hourly.toFixed(0),
      unit: 'µg/m³',
      subIndex: station.current.pm25SubIndex,
      ratio: Math.min(100, (station.current.pm25Hourly / 250) * 100),
    },
    {
      name: 'PM10 (24-hr)',
      value: station.current.pm10_24h.toFixed(0),
      unit: 'µg/m³',
      subIndex: station.current.pm10SubIndex,
      ratio: Math.min(100, (station.current.pm10_24h / 350) * 100),
    },
    {
      name: 'Ozone O₃ (8-hr max)',
      value: station.current.o3_8hMax.toFixed(0),
      unit: 'µg/m³',
      subIndex: station.current.o3SubIndex,
      ratio: Math.min(100, (station.current.o3_8hMax / 240) * 100),
    },
    {
      name: 'Sulphur Dioxide SO₂',
      value: station.current.so2_24h.toFixed(0),
      unit: 'µg/m³',
      subIndex: station.current.so2SubIndex,
      ratio: Math.min(100, (station.current.so2_24h / 120) * 100),
    },
    {
      name: 'Nitrogen Dioxide NO₂',
      value: station.current.no2HourlyMax.toFixed(0),
      unit: 'µg/m³',
      subIndex: null,
      ratio: Math.min(100, (station.current.no2HourlyMax / 200) * 100),
    },
    {
      name: 'Carbon Monoxide CO',
      value: station.current.co8hMax.toFixed(2),
      unit: 'mg/m³',
      subIndex: station.current.coSubIndex,
      ratio: Math.min(100, (station.current.co8hMax / 10) * 100),
    },
  ];

  return (
    <aside
      aria-label="Selected region pollutant breakdown"
      className="flex h-full flex-col justify-between border border-slate-200 bg-white rounded-xl p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        {/* Quick Region Selector Tabs */}
        <div
          role="tablist"
          aria-label="Singapore regions"
          className="grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
        >
          {REGION_ORDER.map((id) => {
            const active = id === selectedRegion;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRegion(id)}
                className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {regions[id].name}
              </button>
            );
          })}
        </div>

        {/* Region Header & Primary Metrics */}
        <div className="mt-5 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {station.name} Region
            </h3>
            <span
              className="text-xs font-semibold"
              style={{ color: psiBand.hex }}
            >
              {psiBand.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Covers {station.planningAreas.join(' · ')}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                24-Hour PSI
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums">
                  {station.current.psi24h}
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {station.delta1h > 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  ) : station.delta1h < 0 ? (
                    <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  )}
                  {station.delta1h > 0 ? `+${station.delta1h}` : station.delta1h}/1h
                </span>
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                1-Hour PM2.5
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums">
                  {station.current.pm25Hourly}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  µg/m³
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium" style={{ color: pm25Band.hex }}>
                {pm25Band.label} ({pm25Band.rangeLabel})
              </p>
            </div>
          </div>
        </div>

        {/* Pollutant Sub-Index Breakdown */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Pollutant Concentrations
            </span>
            <span>Primary driver: {station.dominantPollutant}</span>
          </div>

          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {pollutants.map((item) => (
              <div key={item.name} className="py-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                  <div className="flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.value}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.unit}
                    </span>
                    {item.subIndex !== null && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        · idx {item.subIndex}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.max(4, item.ratio)}%`,
                      backgroundColor: psiBand.hex,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        24-hour PSI incorporates six criteria pollutants; the highest sub-index determines the regional rating.
      </p>
    </aside>
  );
};
