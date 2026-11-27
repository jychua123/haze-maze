import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Moon, Sun } from 'lucide-react';
import { HealthAdvisorySection } from './components/HealthAdvisorySection';
import { RegionalTable } from './components/RegionalTable';
import { RegionInspector } from './components/RegionInspector';
import { SingaporeMap } from './components/SingaporeMap';
import { TopBar } from './components/TopBar';
import { TrendChart } from './components/TrendChart';
import {
  createSimulatedSnapshot,
  fetchAirQualitySnapshot,
  REGION_ORDER,
} from './services/psiService';
import {
  AirQualitySnapshot,
  RegionId,
  ScenarioPreset,
} from './types/airQuality';
import { getPm25Band, getPsiBand } from './utils/psiBands';

export default function App() {
  const [scenario, setScenario] = useState<ScenarioPreset>('live');
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('central');
  const [jitterSeed, setJitterSeed] = useState<number>(0);
  const [snapshot, setSnapshot] = useState<AirQualitySnapshot>(() =>
    createSimulatedSnapshot('baseline', 0)
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const loadScenario = useCallback(
    async (nextScenario: ScenarioPreset, nextSeed: number) => {
      setIsRefreshing(true);
      setApiError(null);
      try {
        const data = await fetchAirQualitySnapshot(nextScenario, nextSeed);
        setSnapshot(data);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to fetch live readings from /api/psi';
        setApiError(msg);
      } finally {
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadScenario('live', 0);
  }, [loadScenario]);

  const handleScenarioChange = (nextScenario: ScenarioPreset) => {
    setScenario(nextScenario);
    setJitterSeed(0);
    void loadScenario(nextScenario, 0);
  };

  const handleRefresh = () => {
    const nextSeed = jitterSeed + 1;
    setJitterSeed(nextSeed);
    void loadScenario(scenario, nextSeed);
  };

  const handleExportCsv = () => {
    const headers = [
      'Timestamp (SGT)',
      'Region',
      'Planning Areas',
      '24h PSI',
      'Band',
      '1h PM2.5 (ug/m3)',
      '24h PM10 (ug/m3)',
      '8h O3 Max (ug/m3)',
      '24h SO2 (ug/m3)',
      '1h NO2 Max (ug/m3)',
      '8h CO Max (mg/m3)',
    ];
    const lines = REGION_ORDER.map((id) => {
      const r = snapshot.regions[id];
      const band = getPsiBand(r.current.psi24h).label;
      return [
        `"${snapshot.updatedAtSgt}"`,
        r.name,
        `"${r.planningAreas.join(', ')}"`,
        r.current.psi24h,
        band,
        r.current.pm25Hourly,
        r.current.pm10_24h,
        r.current.o3_8hMax,
        r.current.so2_24h,
        r.current.no2HourlyMax,
        r.current.co8hMax,
      ].join(',');
    });

    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `singapore-psi-${scenario}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const peakRegion = useMemo(() => {
    let highest = snapshot.regions[REGION_ORDER[0]];
    for (const id of REGION_ORDER) {
      if (snapshot.regions[id].current.psi24h > highest.current.psi24h) {
        highest = snapshot.regions[id];
      }
    }
    return highest;
  }, [snapshot]);

  const maxPsiBand = getPsiBand(snapshot.nationalPsiRange.max);
  const maxPm25Band = getPm25Band(snapshot.nationalPm25Range.max);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {apiError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <span>
              Live API warning: {apiError}. Displaying last available readings.
            </span>
            <button
              type="button"
              onClick={() => void loadScenario('live', 0)}
              className="rounded-md border border-rose-300 bg-white px-3 py-1 font-medium text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 cursor-pointer"
            >
              Retry Live Feed
            </button>
          </div>
        )}

        {/* Overview Header & Workspace Controls */}
        <section
          id="overview"
          className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Singapore Islandwide Air Quality</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Updated {snapshot.updatedAtSgt}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {snapshot.sourceMode === 'api'
                  ? 'Live data.gov.sg Feed'
                  : 'Simulated Scenario Preview'}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white text-balance">
              Singapore Live PSI &amp; Haze Tracker
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Data Source / Scenario Switcher */}
            <div
              role="group"
              aria-label="Data source and scenario preview"
              className="flex items-center rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800"
            >
              {(
                [
                  { id: 'live', label: 'Live NEA Feed' },
                  { id: 'moderate_haze', label: 'Moderate Haze' },
                  { id: 'severe_haze', label: 'Severe Haze' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleScenarioChange(item.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    scenario === item.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* CSV Export */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </section>

        {/* 4-Column National Summary Strip */}
        <section
          aria-label="Islandwide summary metrics"
          className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="p-5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Islandwide 24-Hour PSI
            </span>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                {snapshot.nationalPsiRange.min}–{snapshot.nationalPsiRange.max}
              </span>
              <span className="text-xs font-semibold" style={{ color: maxPsiBand.hex }}>
                {maxPsiBand.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              NEA standard 24-hour range across 5 regions
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              1-Hour PM2.5 Concentration
            </span>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                {snapshot.nationalPm25Range.min}–{snapshot.nationalPm25Range.max}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                µg/m³
              </span>
            </div>
            <p className="mt-1 text-xs font-medium" style={{ color: maxPm25Band.hex }}>
              {maxPm25Band.label} ({maxPm25Band.rangeLabel})
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Highest Regional Reading
            </span>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedRegion(peakRegion.id)}
                className="font-mono text-2xl font-bold text-slate-950 hover:underline dark:text-white tabular-nums cursor-pointer"
              >
                {peakRegion.name} · {peakRegion.current.psi24h}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {peakRegion.planningAreas.slice(0, 2).join(', ')} · Dominant:{' '}
              {peakRegion.dominantPollutant}
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Prevailing Wind &amp; Visibility
            </span>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                {snapshot.wind.compassLabel} {snapshot.wind.speedKmh}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                km/h
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                {snapshot.wind.visibilityKm.toFixed(1)} km
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {snapshot.wind.monsoonPhase} · {snapshot.wind.humidityPct}% RH
            </p>
          </div>
        </section>

        {/* Primary Split Stage: Interactive Singapore Map + Selected Region Inspector */}
        <section
          id="regional-map"
          className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-8">
            <SingaporeMap
              regions={snapshot.regions}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              wind={snapshot.wind}
              isLoading={isRefreshing}
            />
          </div>

          <div className="lg:col-span-4 flex">
            <div className="w-full flex flex-col">
              <RegionInspector
                regions={snapshot.regions}
                selectedRegion={selectedRegion}
                onSelectRegion={setSelectedRegion}
              />
            </div>
          </div>
        </section>

        {/* 24-Hour Trajectory Chart */}
        <TrendChart
          regions={snapshot.regions}
          selectedRegion={selectedRegion}
          onSelectRegion={setSelectedRegion}
        />

        {/* Regional Comparison Data Grid */}
        <RegionalTable
          regions={snapshot.regions}
          selectedRegion={selectedRegion}
          onSelectRegion={setSelectedRegion}
        />

        {/* NEA Health Advisory & Classification Scale */}
        <HealthAdvisorySection
          selectedStation={snapshot.regions[selectedRegion]}
          nationalMaxPsi={snapshot.nationalPsiRange.max}
        />
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6 lg:px-8 dark:text-slate-400">
          <span>
            SG HazeWatch · Singapore Regional PSI &amp; PM2.5 Air Quality Dashboard
          </span>
          <span>
            Live PSI telemetry sourced from data.gov.sg via /api/psi · NEA PSI band thresholds
          </span>
        </div>
      </footer>
    </div>
  );
}
