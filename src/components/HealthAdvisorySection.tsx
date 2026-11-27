import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, Users, Wind, Activity } from 'lucide-react';
import { RegionStationData } from '../types/airQuality';
import { getPsiBand, NEA_PSI_BANDS } from '../utils/psiBands';

interface HealthAdvisorySectionProps {
  selectedStation: RegionStationData;
  nationalMaxPsi: number;
}

export const HealthAdvisorySection: React.FC<HealthAdvisorySectionProps> = ({
  selectedStation,
  nationalMaxPsi,
}) => {
  const [showApiBlueprint, setShowApiBlueprint] = useState(false);

  const activeBand = getPsiBand(selectedStation.current.psi24h);
  const nationalMaxBand = getPsiBand(nationalMaxPsi);

  const advisoryCards = [
    {
      title: 'General Public',
      detail: activeBand.generalAdvisory,
      Icon: Users,
    },
    {
      title: 'Vulnerable Groups',
      detail: activeBand.vulnerableAdvisory,
      Icon: ShieldAlert,
    },
    {
      title: 'Outdoor Exertion & Sports',
      detail: activeBand.outdoorActivity,
      Icon: Activity,
    },
    {
      title: 'Respiratory & Mask Guidance',
      detail: activeBand.maskGuidance,
      Icon: Wind,
    },
  ];

  return (
    <section
      id="advisory"
      className="space-y-6"
    >
      {/* Active Health Advisory Panel */}
      <div className="border border-slate-200 bg-white rounded-xl p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              NEA Health Advisory · {selectedStation.name} Region
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Active guidance for 24-hour PSI{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {selectedStation.current.psi24h}
              </span>{' '}
              ({activeBand.label}) · Islandwide peak{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {nationalMaxPsi}
              </span>{' '}
              ({nationalMaxBand.label})
            </p>
          </div>

          <span
            className="text-xs font-semibold"
            style={{ color: activeBand.hex }}
          >
            Band {activeBand.rangeLabel} · {activeBand.label}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {advisoryCards.map(({ title, detail, Icon }) => (
            <div key={title} className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>{title}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {detail}
              </p>
            </div>
          ))}
        </div>

        {/* Full 5-Band NEA PSI Classification Scale */}
        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Singapore NEA 24-Hour PSI Classification Scale
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
            {NEA_PSI_BANDS.map((band) => {
              const isCurrent = band.key === activeBand.key;
              return (
                <div
                  key={band.key}
                  className={`rounded-lg border p-3 transition-colors ${
                    isCurrent
                      ? 'border-slate-900 bg-slate-50 dark:border-slate-200 dark:bg-slate-800/80'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: band.hex }}
                    >
                      {band.label}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                      {band.rangeLabel}
                    </span>
                  </div>
                  <div className="mt-2 h-1 w-full rounded-full" style={{ backgroundColor: band.hex }} />
                  <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {isCurrent ? 'Current regional band' : band.generalAdvisory}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible Serverless Endpoint Details */}
      <div className="border border-slate-200 bg-white rounded-xl dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setShowApiBlueprint((v) => !v)}
          aria-expanded={showApiBlueprint}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white cursor-pointer"
        >
          <span>
            Serverless Telemetry Proxy · Connected to data.gov.sg Real-Time PSI API
          </span>
          {showApiBlueprint ? (
            <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {showApiBlueprint && (
          <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300 space-y-2">
            <p>
              Live readings are fetched server-side via{' '}
              <code className="font-mono text-slate-900 dark:text-slate-100">
                /api/psi
              </code>{' '}
              (handler in <code className="font-mono text-slate-900 dark:text-slate-100">/api/psi.ts</code>) from{' '}
              <code className="font-mono text-slate-900 dark:text-slate-100">
                https://api-open.data.gov.sg/v2/real-time/api/psi
              </code>
              . Service health is available at{' '}
              <code className="font-mono text-slate-900 dark:text-slate-100">
                /api/health
              </code>{' '}
              (<code className="font-mono text-slate-900 dark:text-slate-100">/api/health.ts</code>).
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
