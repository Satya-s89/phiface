import React from 'react';
import type { RatioMetric } from '../types/face';

interface RatioCardProps {
  metric: RatioMetric;
}

export const RatioCard: React.FC<RatioCardProps> = ({ metric }) => {
  const [idealMin, idealMax] = metric.idealRange;
  const span = Math.max(idealMax - idealMin, 0.01);
  const scaleMin = idealMin - span * 0.75;
  const scaleMax = idealMax + span * 0.75;
  const totalScale = scaleMax - scaleMin;

  const toPct = (v: number) =>
    Math.max(2, Math.min(98, ((v - scaleMin) / totalScale) * 100));

  const idealStartPct = toPct(idealMin);
  const idealWidthPct = Math.max(6, toPct(idealMax) - idealStartPct);
  const markerPct = toPct(metric.value);

  const inRange = metric.value >= idealMin && metric.value <= idealMax;
  const positionHint = inRange
    ? 'Within balanced range'
    : metric.value < idealMin
      ? 'Slightly below range'
      : 'Slightly above range';

  const badgeStyles =
    metric.status === 'harmonic'
      ? 'bg-emerald-400/12 text-emerald-300 border-emerald-400/25'
      : metric.status === 'slight-variance'
        ? 'bg-amber-400/12 text-amber-300 border-amber-400/25'
        : 'bg-sky-400/12 text-sky-300 border-sky-400/25';

  const statusLabel =
    metric.status === 'harmonic'
      ? 'Balanced'
      : metric.status === 'slight-variance'
        ? 'Slight Shift'
        : 'Distinctive';

  const markerColor =
    metric.status === 'harmonic'
      ? 'bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
      : 'bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]';

  const formattedVal =
    metric.unit === '%' || metric.unit === '°'
      ? `${metric.value.toFixed(1)}${metric.unit}`
      : `${metric.value.toFixed(2)} ${metric.unit}`;

  const formattedRange =
    metric.unit === '%' || metric.unit === '°'
      ? `${idealMin.toFixed(1)}–${idealMax.toFixed(1)}${metric.unit}`
      : `${idealMin.toFixed(2)}–${idealMax.toFixed(2)}`;

  return (
    <div className="studio-card rounded-xl p-3.5 transition-all hover:border-white/[0.12]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="text-[13px] font-semibold text-slate-100">
              {metric.name}
            </h4>
            {metric.phiAlignment !== undefined && (
              <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300 tabular-nums">
                φ {metric.phiAlignment}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {metric.interpretation}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <div className="font-mono text-base font-bold text-white tabular-nums">
            {formattedVal}
          </div>
          <span
            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${badgeStyles}`}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Clear Visual Range Bar */}
      <div className="mt-3">
        <div className="relative h-2 w-full rounded-full bg-slate-900/90 ring-1 ring-white/[0.05]">
          <div
            className="absolute inset-y-0 rounded-full bg-emerald-400/25 ring-1 ring-emerald-400/35"
            style={{ left: `${idealStartPct}%`, width: `${idealWidthPct}%` }}
          />
          <div
            className={`absolute top-1/2 h-3.5 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all ${markerColor}`}
            style={{ left: `${markerPct}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
          <span>Target: {formattedRange}</span>
          <span className={inRange ? 'text-emerald-400/80' : 'text-slate-400'}>
            {positionHint}
          </span>
        </div>
      </div>
    </div>
  );
};
