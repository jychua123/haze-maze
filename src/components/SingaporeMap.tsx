import React, { useState } from 'react';
import { Wind } from 'lucide-react';
import { REGION_ORDER } from '../services/psiService';
import { RegionId, RegionStationData, WindTelemetry } from '../types/airQuality';
import { getPm25Band, getPsiBand } from '../utils/psiBands';

interface SingaporeMapProps {
  regions: Record<RegionId, RegionStationData>;
  selectedRegion: RegionId;
  onSelectRegion: (regionId: RegionId) => void;
  wind: WindTelemetry;
  isLoading: boolean;
}

type MapMetricMode = 'psi' | 'pm25';

export const SingaporeMap: React.FC<SingaporeMapProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
  wind,
  isLoading,
}) => {
  const [metricMode, setMetricMode] = useState<MapMetricMode>('psi');
  const [showWindOverlay, setShowWindOverlay] = useState<boolean>(true);
  const [hoveredRegion, setHoveredRegion] = useState<RegionId | null>(null);

  const activePreviewId = hoveredRegion ?? selectedRegion;
  const activePreview = regions[activePreviewId];

  // Convert meteorological "blowing FROM" degrees into SVG arrow "blowing TOWARDS" angle
  const flowAngleDeg = (wind.directionDegrees + 180) % 360;

  return (
    <div className="flex h-full flex-col justify-between border border-slate-200 bg-white rounded-xl overflow-hidden dark:border-slate-800 dark:bg-slate-900">
      {/* Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Singapore Monitoring Regions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a station marker to inspect pollutant sub-indices and 24-hour trajectory
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Map metric layer"
            className="flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setMetricMode('psi')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                metricMode === 'psi'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              24h PSI
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('pm25')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                metricMode === 'pm25'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              1h PM2.5
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowWindOverlay((v) => !v)}
            aria-pressed={showWindOverlay}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showWindOverlay
                ? 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Wind Vector</span>
          </button>
        </div>
      </div>

      {/* Interactive Cartographic Canvas */}
      <div className="relative bg-slate-50/70 dark:bg-[#0b1220]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[1px] dark:bg-slate-950/60">
            <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
              Refreshing regional stations...
            </span>
          </div>
        )}

        <svg
          viewBox="0 0 800 440"
          role="img"
          aria-label="Interactive map of Singapore showing 5 air quality monitoring regions"
          className="h-auto w-full select-none"
        >
          <defs>
            <pattern
              id="sg-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>

            {REGION_ORDER.map((id) => {
              const st = regions[id];
              const color =
                metricMode === 'psi'
                  ? getPsiBand(st.current.psi24h).hex
                  : getPm25Band(st.current.pm25Hourly).hex;
              return (
                <radialGradient key={`grad-${id}`} id={`plume-${id}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={color} stopOpacity="0.24" />
                  <stop offset="65%" stopColor={color} stopOpacity="0.08" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </radialGradient>
              );
            })}
          </defs>

          {/* Subtle nautical coordinate grid */}
          <rect
            width="800"
            height="440"
            fill="url(#sg-grid)"
            className="text-slate-500 dark:text-slate-400"
          />

          {/* Strait water labels */}
          <text
            x="400"
            y="44"
            textAnchor="middle"
            className="fill-slate-400/80 dark:fill-slate-500/70 font-mono text-[10px] tracking-[0.2em]"
          >
            STRAITS OF JOHOR
          </text>
          <text
            x="400"
            y="418"
            textAnchor="middle"
            className="fill-slate-400/80 dark:fill-slate-500/70 font-mono text-[10px] tracking-[0.2em]"
          >
            SINGAPORE STRAIT
          </text>

          {/* Singapore Main Island + Major Offshore Islands */}
          <g className="fill-slate-200/85 stroke-slate-300 dark:fill-slate-800/95 dark:stroke-slate-700" strokeWidth="1.5" strokeLinejoin="round">
            {/* Main Island of Singapore */}
            <path d="M 118 228 L 130 202 L 154 186 L 176 164 L 204 148 L 236 144 L 266 132 L 302 108 L 338 94 L 372 86 L 408 82 L 444 92 L 474 108 L 512 118 L 548 128 L 584 142 L 626 154 L 664 166 L 694 186 L 686 212 L 666 234 L 640 250 L 604 264 L 566 276 L 528 288 L 494 302 L 462 318 L 434 328 L 402 332 L 372 324 L 344 312 L 314 302 L 284 294 L 252 288 L 218 282 L 184 274 L 154 262 L 130 246 Z" />

            {/* Jurong Island (SW industrial reclamation) */}
            <path d="M 176 306 L 216 298 L 244 312 L 246 332 L 214 344 L 180 332 Z" />

            {/* Pulau Bukom / Southern Islands cluster */}
            <path d="M 278 336 L 300 330 L 310 344 L 292 352 Z" />

            {/* Sentosa */}
            <path d="M 366 344 L 404 342 L 418 352 L 392 362 L 368 354 Z" />

            {/* Pulau Ubin */}
            <path d="M 556 106 L 598 100 L 616 114 L 594 126 L 558 120 Z" />

            {/* Pulau Tekong */}
            <path d="M 636 96 L 688 92 L 704 120 L 678 144 L 642 132 Z" />
          </g>

          {/* Subtle Major Expressway / Arterial Context Lines */}
          <g
            fill="none"
            className="stroke-slate-300/65 dark:stroke-slate-700/70"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          >
            {/* PIE East-West corridor */}
            <path d="M 164 232 Q 320 226 420 224 T 644 202" />
            {/* CTE / BKE North-South corridor */}
            <path d="M 412 104 Q 418 180 412 314" />
            {/* Regional boundary dividers */}
            <line x1="312" y1="98" x2="328" y2="298" />
            <line x1="510" y1="118" x2="500" y2="294" />
            <line x1="320" y1="168" x2="504" y2="168" />
            <line x1="324" y1="268" x2="500" y2="268" />
          </g>

          {/* Atmospheric Plume Diffusion Layer */}
          <g className="pointer-events-none">
            {REGION_ORDER.map((id) => {
              const st = regions[id];
              return (
                <circle
                  key={`plume-circle-${id}`}
                  cx={st.mapPosition.x}
                  cy={st.mapPosition.y}
                  r={selectedRegion === id ? 115 : 92}
                  fill={`url(#plume-${id})`}
                />
              );
            })}
          </g>

          {/* Wind Drift Vectors */}
          {showWindOverlay && (
            <g className="pointer-events-none text-sky-600/45 dark:text-sky-400/40">
              {[
                { x: 112, y: 120 },
                { x: 268, y: 82 },
                { x: 528, y: 86 },
                { x: 696, y: 288 },
                { x: 248, y: 374 },
                { x: 528, y: 368 },
              ].map((pt, idx) => (
                <g
                  key={idx}
                  transform={`translate(${pt.x}, ${pt.y}) rotate(${flowAngleDeg})`}
                >
                  <line
                    x1="0"
                    y1="14"
                    x2="0"
                    y2="-14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M -4 -8 L 0 -15 L 4 -8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
            </g>
          )}

          {/* Landmark reference labels */}
          <g className="pointer-events-none fill-slate-500/80 dark:fill-slate-400/75 text-[10px] font-medium">
            <text x="148" y="254">Tuas</text>
            <text x="348" y="106">Woodlands</text>
            <text x="646" y="192">Changi</text>
            <text x="418" y="368">Sentosa</text>
          </g>

          {/* Interactive 5-Region Station Nodes */}
          {REGION_ORDER.map((id) => {
            const station = regions[id];
            const isSelected = selectedRegion === id;
            const isHovered = hoveredRegion === id;
            const value =
              metricMode === 'psi'
                ? station.current.psi24h
                : station.current.pm25Hourly;
            const bandColor =
              metricMode === 'psi'
                ? getPsiBand(station.current.psi24h).hex
                : getPm25Band(station.current.pm25Hourly).hex;

            const boxW = 92;
            const boxH = 54;
            const bx = station.mapPosition.x - boxW / 2;
            const by = station.mapPosition.y - boxH / 2;

            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                aria-label={`${station.name} region: ${
                  metricMode === 'psi'
                    ? `24-hour PSI ${station.current.psi24h}`
                    : `1-hour PM2.5 ${station.current.pm25Hourly} micrograms per cubic meter`
                }`}
                aria-pressed={isSelected}
                onClick={() => onSelectRegion(id)}
                onMouseEnter={() => setHoveredRegion(id)}
                onMouseLeave={() => setHoveredRegion(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRegion(id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Selection ring */}
                {isSelected && (
                  <rect
                    x={bx - 4}
                    y={by - 4}
                    width={boxW + 8}
                    height={boxH + 8}
                    rx="11"
                    fill="none"
                    stroke={bandColor}
                    strokeWidth="2"
                  />
                )}

                {/* Station card */}
                <rect
                  x={bx}
                  y={by}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  className={
                    isSelected || isHovered
                      ? 'fill-white dark:fill-slate-900'
                      : 'fill-white/95 dark:fill-slate-900/95'
                  }
                  stroke={isSelected ? bandColor : '#cbd5e1'}
                  strokeWidth={isSelected ? '1.75' : '1'}
                />

                {/* Top semantic accent stripe inside marker */}
                <rect
                  x={bx + 10}
                  y={by + 7}
                  width="20"
                  height="3"
                  rx="1.5"
                  fill={bandColor}
                />

                {/* Region label */}
                <text
                  x={bx + 36}
                  y={by + 12}
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold uppercase tracking-wider"
                >
                  {station.name}
                </text>

                {/* Primary Value */}
                <text
                  x={bx + 10}
                  y={by + 40}
                  className="fill-slate-950 dark:fill-white font-mono text-[20px] font-bold"
                >
                  {value}
                </text>

                {/* Unit / Band micro-label */}
                <text
                  x={bx + boxW - 10}
                  y={by + 39}
                  textAnchor="end"
                  fill={bandColor}
                  className="font-mono text-[10px] font-semibold"
                >
                  {metricMode === 'psi'
                    ? getPsiBand(value).label.split(' ')[0]
                    : 'µg/m³'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Bottom Map Caption Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {activePreview.name} Region
            </span>
            <span aria-hidden="true">·</span>
            <span>{activePreview.planningAreas.join(', ')}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activePreview.coordinates.latitude.toFixed(4)}°N,{' '}
              {activePreview.coordinates.longitude.toFixed(4)}°E
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span>
              Wind: {wind.compassLabel} {wind.speedKmh} km/h
            </span>
            <span aria-hidden="true">·</span>
            <span>Visibility: {wind.visibilityKm.toFixed(1)} km</span>
          </div>
        </div>
      </div>
    </div>
  );
};
