import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import { REGION_ORDER } from '../services/psiService';
import { PsiBandKey, RegionId, RegionStationData } from '../types/airQuality';
import { getPm25Band, getPsiBand } from '../utils/psiBands';

interface RegionalTableProps {
  regions: Record<RegionId, RegionStationData>;
  selectedRegion: RegionId;
  onSelectRegion: (id: RegionId) => void;
}

type SortColumn = 'name' | 'psi24h' | 'pm25Hourly' | 'pm10_24h' | 'o3_8hMax';
type BandFilter = 'all' | 'good' | 'moderate' | 'elevated_plus';

export const RegionalTable: React.FC<RegionalTableProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [bandFilter, setBandFilter] = useState<BandFilter>('all');
  const [sortCol, setSortCol] = useState<SortColumn>('psi24h');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const toggleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(col === 'name');
    }
  };

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REGION_ORDER.map((id) => regions[id])
      .filter((station) => {
        if (q) {
          const matchName = station.name.toLowerCase().includes(q);
          const matchTown = station.planningAreas.some((area) =>
            area.toLowerCase().includes(q)
          );
          if (!matchName && !matchTown) return false;
        }
        const bandKey: PsiBandKey = getPsiBand(station.current.psi24h).key;
        if (bandFilter === 'good') return bandKey === 'good';
        if (bandFilter === 'moderate') return bandKey === 'moderate';
        if (bandFilter === 'elevated_plus') {
          return (
            bandKey === 'unhealthy' ||
            bandKey === 'very_unhealthy' ||
            bandKey === 'hazardous'
          );
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortCol === 'name') {
          diff = a.name.localeCompare(b.name);
        } else {
          diff = a.current[sortCol] - b.current[sortCol];
        }
        return sortAsc ? diff : -diff;
      });
  }, [bandFilter, regions, searchQuery, sortAsc, sortCol]);

  const resetFilters = () => {
    setSearchQuery('');
    setBandFilter('all');
  };

  return (
    <section className="border border-slate-200 bg-white rounded-xl overflow-hidden dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Regional Air Quality Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Search by planning area (e.g., Tampines, Jurong, Woodlands, Bishan) or sort by index
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Planning area search */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter town or region..."
              aria-label="Filter Singapore planning area or region"
              className="w-48 sm:w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Band Filter Segmented Buttons */}
          <div
            role="group"
            aria-label="Filter by PSI band"
            className="flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
          >
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'good', label: 'Good' },
                { key: 'moderate', label: 'Moderate' },
                { key: 'elevated_plus', label: 'Unhealthy+' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setBandFilter(opt.key)}
                className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  bandFilter === opt.key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No regions match your current filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try searching for another Singapore town or resetting the PSI band filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="py-3 pl-5 pr-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>Region &amp; Towns</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('psi24h')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>24h PSI</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold">1h Change</th>
                <th className="px-3 py-3 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('pm25Hourly')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>1h PM2.5</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('pm10_24h')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>24h PM10</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('o3_8hMax')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>8h O₃</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 font-semibold">Primary Driver</th>
                <th className="py-3 pl-3 pr-5 text-right font-semibold">Air Quality Band</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {rows.map((station) => {
                const isSelected = station.id === selectedRegion;
                const psiBand = getPsiBand(station.current.psi24h);
                const pm25Band = getPm25Band(station.current.pm25Hourly);

                return (
                  <tr
                    key={station.id}
                    onClick={() => onSelectRegion(station.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50/70 dark:bg-sky-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {station.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {station.planningAreas.join(' · ')}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-sm font-bold text-slate-950 dark:text-white tabular-nums">
                      {station.current.psi24h}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {station.delta1h > 0 ? `+${station.delta1h}` : station.delta1h}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {station.current.pm25Hourly}
                      </span>{' '}
                      <span className="text-[11px] text-slate-400">µg/m³</span>
                      <div className="text-[10px]" style={{ color: pm25Band.hex }}>
                        {pm25Band.label}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {station.current.pm10_24h}{' '}
                      <span className="text-[11px] text-slate-400">µg/m³</span>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {station.current.o3_8hMax}{' '}
                      <span className="text-[11px] text-slate-400">µg/m³</span>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-slate-700 dark:text-slate-300">
                      {station.dominantPollutant}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <span
                        className="font-semibold"
                        style={{ color: psiBand.hex }}
                      >
                        {psiBand.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
