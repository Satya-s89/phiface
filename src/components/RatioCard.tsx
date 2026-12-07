import React from 'react';
import type { RatioMetric, SideRatioMetric } from '../types/face';

interface RatioCardProps {
  metric: RatioMetric | SideRatioMetric;
}

export const RatioCard: React.FC<RatioCardProps> = ({ metric }) => {
  const [idealMin, idealMax] = metric.idealRange;
  const span = Math.max(idealMax - idealMin, 0.01);
  const scaleMin = idealMin - span * 0.75;
  const scaleMax = idealMax + span * 0.75;
  const totalScale = scaleMax - scaleMin;

  const toPct = (v: number) =>
    Math.max(3, Math.min(97, ((v - scaleMin) / totalScale) * 100));

  const idealStartPct = toPct(idealMin);
  const idealWidthPct = Math.max(6, toPct(idealMax) - idealStartPct);
  const markerPct = toPct(metric.value);

  const inRange = metric.value >= idealMin && metric.value <= idealMax;
  const positionHint = inRange
    ? 'OPTIMAL RANGE'
    : metric.value < idealMin
      ? 'BELOW TARGET'
      : 'ABOVE TARGET';

  const statusLabel =
    metric.status === 'harmonic'
      ? 'OPTIMAL'
      : metric.status === 'slight-variance'
        ? 'SLIGHT SHIFT'
        : 'DISTINCTIVE';

  const formattedVal =
    metric.unit === '%' || metric.unit === '°'
      ? `${metric.value.toFixed(1)}${metric.unit}`
      : `${metric.value.toFixed(2)} ${metric.unit}`;

  const formattedRange =
    metric.unit === '%' || metric.unit === '°'
      ? `${idealMin.toFixed(1)}–${idealMax.toFixed(1)}${metric.unit}`
      : `${idealMin.toFixed(2)}–${idealMax.toFixed(2)}`;

  return (
    <div className="bento-card rounded-md p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#181c22]">
              {metric.name}
            </h4>
            {'phiAlignment' in metric && metric.phiAlignment !== undefined && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5f747d]">
                φ {metric.phiAlignment}%
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#68737d]">
            {metric.interpretation}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <div className="font-mono text-base font-semibold text-[#181c22] tabular-nums">
            {formattedVal}
          </div>
          <span className="mt-0.5 inline-block text-[9.5px] font-semibold uppercase tracking-wider text-[#5f747d]">
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Reference-style light track with dark square marker */}
      <div className="relative mt-4 pt-3">
        <div
          className="absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-[1px] bg-[#181c22]"
          style={{ left: `${markerPct}%` }}
        />
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
          <div
            className="absolute inset-y-0 rounded-full bg-[#7f939c]/45"
            style={{ left: `${idealStartPct}%`, width: `${idealWidthPct}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#68737d] tabular-nums">
          <span>Target: {formattedRange}</span>
          <span>{positionHint}</span>
        </div>
      </div>
    </div>
  );
};
