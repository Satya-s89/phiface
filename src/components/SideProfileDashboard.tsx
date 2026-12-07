import React from 'react';
import { Compass, Info } from 'lucide-react';
import type { SideProfileAnalysisResult } from '../types/face';

interface SideProfileDashboardProps {
  analysis: SideProfileAnalysisResult;
  canvasSlot: React.ReactNode;
}

export const SideProfileDashboard: React.FC<SideProfileDashboardProps> = ({
  analysis,
  canvasSlot,
}) => {
  const gonialStatus =
    analysis.gonialAngleDeg >= 118 && analysis.gonialAngleDeg <= 130
      ? 'BALANCED JAW'
      : analysis.gonialAngleDeg < 118
        ? 'COMPACT / SQUARE'
        : 'SOFT / OBTUSE';

  const neckStatus =
    analysis.neckPostureDeg <= 14 ? 'UPRIGHT STACKED' : 'FORWARD SHIFT';

  const eLineStatus =
    Math.abs(analysis.lowerLipELineMm + 1.5) <= 2.2 ? 'HARMONIOUS' : 'OFFSET SHIFT';

  // Position lips on a -8mm (behind E-line) .. +4mm (ahead of E-line) meter
  const mapMmToPct = (mm: number) =>
    Math.max(4, Math.min(96, ((mm + 8) / 12) * 100));

  const getMetric = (id: string) =>
    analysis.ratios.find((r) => r.id === id)?.score ?? 80;

  const radarScores = {
    jawAngle: getMetric('gonial-angle'),
    eLine: Math.round((getMetric('upper-lip-eline') + getMetric('lower-lip-eline')) / 2),
    neckLine: getMetric('cervicomental-angle'),
    posture: getMetric('neck-posture'),
    noseLip: Math.round((getMetric('nasolabial-angle') + getMetric('nasofrontal-angle')) / 2),
  };

  return (
    <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-3 sm:gap-3.5 md:grid-cols-2 xl:grid-cols-12">
      {/* LEFT COLUMN: Portrait leads on mobile; Profile E-Line Summary sits top-left on desktop */}
      <div className="flex flex-col-reverse gap-3 sm:gap-3.5 md:col-span-2 xl:col-span-4 xl:flex-col">
        {/* Card 1: Ricketts E-Line & Profile Type */}
        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22] sm:text-xs">
                PROFILE: {analysis.profileClass.toUpperCase()}
              </h2>
              <p className="mt-0.5 text-[10.5px] text-[#68737d]">
                Frankfort Pitch {analysis.frankfortPitchDeg >= 0 ? '+' : ''}
                {analysis.frankfortPitchDeg}° · Convexity {analysis.facialConvexityDeg}°
              </p>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3b5bdb]">
              {eLineStatus}
            </span>
          </div>

          {/* E-Line Lip Projection Gauge */}
          <div className="mt-4 space-y-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
              RICKETTS E-LINE PROJECTION (NOSE TIP → CHIN)
            </div>
            {[
              {
                label: 'Upper Lip',
                mm: analysis.upperLipELineMm,
                ideal: '-4.5 to -1.0 mm',
              },
              {
                label: 'Lower Lip',
                mm: analysis.lowerLipELineMm,
                ideal: '-3.0 to +0.5 mm',
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span className="font-medium text-[#181c22]">{item.label}</span>
                  <span className="font-mono text-[#68737d] tabular-nums">
                    <strong className="text-[#181c22]">
                      {item.mm > 0 ? `+${item.mm}` : item.mm} mm
                    </strong>{' '}
                    · Ideal {item.ideal}
                  </span>
                </div>
                <div className="relative h-2 w-full rounded-full bg-[#e6eaec]">
                  {/* Target zone */}
                  <div
                    className="absolute inset-y-0 rounded-full bg-[#3b5bdb]/20"
                    style={{ left: '29%', width: '38%' }}
                  />
                  {/* E-Line 0mm vertical tick */}
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#3b5bdb]"
                    style={{ left: `${mapMmToPct(0)}%` }}
                    title="E-Line (0 mm)"
                  />
                  {/* Lip dot */}
                  <div
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#181c22] shadow-xs"
                    style={{ left: `${mapMmToPct(item.mm)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="flex justify-between text-[9px] uppercase tracking-wider text-[#68737d]">
              <span>Behind E-Line (-8mm)</span>
              <span>E-Line (0mm)</span>
              <span>Ahead (+4mm)</span>
            </div>
          </div>
        </div>

        {/* Mobile Quick Glance Tiles */}
        <div className="grid grid-cols-3 gap-2 md:hidden">
          <div className="bento-card rounded-xl p-3">
            <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
              Profile
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#3b5bdb] tabular-nums">
              {analysis.overallProfileScore}%
            </div>
            <div className="truncate text-[10px] text-[#5f747d]">Overall</div>
          </div>
          <div className="bento-card rounded-xl p-3">
            <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
              Gonial Jaw
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#181c22] tabular-nums">
              {analysis.gonialAngleDeg}°
            </div>
            <div className="truncate text-[10px] text-[#5f747d]">Target 118–130°</div>
          </div>
          <div className="bento-card rounded-xl p-3">
            <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
              Throat Angle
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#0f766e] tabular-nums">
              {analysis.cervicomentalAngleDeg}°
            </div>
            <div className="truncate text-[10px] text-[#5f747d]">Target 102–122°</div>
          </div>
        </div>

        {/* Card 2: Interactive Side Profile Stage */}
        <div className="bento-card flex flex-1 flex-col rounded-xl p-3.5 sm:rounded-md sm:p-5">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 sm:mb-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22] sm:text-xs">
                LATERAL PROFILE GEOMETRY
              </div>
              <div className="mt-0.5 text-lg font-medium tracking-tight text-[#181c22] tabular-nums">
                {analysis.overallProfileScore}%:{' '}
                <span className="font-normal text-[#68737d]">
                  {analysis.overallProfileScore >= 82 ? 'BALANCED' : 'DISTINCTIVE'}
                </span>
              </div>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5f747d]">
              Gonial {analysis.gonialAngleDeg}°
            </span>
          </div>

          <div className="h-[430px] overflow-hidden rounded-lg border border-slate-200/80 sm:h-[480px] sm:rounded xl:h-auto xl:min-h-[380px] xl:flex-1">
            {canvasSlot}
          </div>
        </div>
      </div>

      {/* CENTER COLUMN: Gonial Angle, Cervicomental Angle, Neck Posture & Radar */}
      <div className="flex flex-col gap-3 sm:gap-3.5 xl:col-span-4">
        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              GONIAL (JAW CORNER) ANGLE
            </div>
            <span className="text-[10px] font-medium text-[#5f747d]">{gonialStatus}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-medium text-[#181c22] tabular-nums">
              {analysis.gonialAngleDeg}°
            </span>
            <span className="text-[11px] text-[#68737d]">
              Slope {analysis.mandibularPlaneDeg}° (Target 118°–130°)
            </span>
          </div>
          <AngleRangeBar
            value={analysis.gonialAngleDeg}
            min={98}
            max={148}
            idealMin={118}
            idealMax={130}
          />
        </div>

        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              CERVICOMENTAL (NECK–JAW) ANGLE
            </div>
            <span className="text-[10px] text-[#68737d]">Target 102°–122°</span>
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#181c22] tabular-nums">
            {analysis.cervicomentalAngleDeg}°
          </div>
          <AngleRangeBar
            value={analysis.cervicomentalAngleDeg}
            min={85}
            max={150}
            idealMin={102}
            idealMax={122}
          />
        </div>

        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              NECK &amp; FORWARD-HEAD POSTURE
            </div>
            <span className="text-[10px] font-medium text-[#5f747d]">{neckStatus}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-medium text-[#181c22] tabular-nums">
              {analysis.neckPostureDeg}°
            </span>
            <span className="text-[11px] text-[#68737d]">
              Ear over neck alignment (Target 0°–14°)
            </span>
          </div>
          <AngleRangeBar
            value={Math.max(0, analysis.neckPostureDeg)}
            min={0}
            max={36}
            idealMin={0}
            idealMax={14}
          />
        </div>

        {/* 5-Axis Side Profile Radar */}
        <div className="bento-card flex flex-1 flex-col justify-between rounded-xl p-4 sm:rounded-md sm:p-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              SIDE-PROFILE HARMONY RADAR
            </div>
            <div className="mt-0.5 text-xs text-[#68737d] tabular-nums">
              Overall Profile Index:{' '}
              <span className="font-semibold text-[#181c22]">
                {analysis.overallProfileScore}%
              </span>
            </div>
          </div>

          <div className="my-2 flex items-center justify-center">
            <SidePentagonRadar scores={radarScores} />
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Nasal-Lip Angles, Lateral Thirds & Insights */}
      <div className="flex flex-col gap-3 sm:gap-3.5 xl:col-span-4">
        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
            NASAL &amp; FOREHEAD ANGLES
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              {
                label: 'Nasolabial',
                val: `${analysis.nasolabialAngleDeg}°`,
                ideal: '92°–108°',
              },
              {
                label: 'Nasofrontal',
                val: `${analysis.nasofrontalAngleDeg}°`,
                ideal: '118°–136°',
              },
              {
                label: 'Convexity',
                val: `${analysis.facialConvexityDeg}°`,
                ideal: '164°–175°',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded border border-slate-200 bg-[#f8f9fa] p-2.5"
              >
                <div className="text-[10px] font-medium uppercase text-[#68737d]">
                  {item.label}
                </div>
                <div className="mt-1 font-mono text-base font-bold text-[#181c22] tabular-nums">
                  {item.val}
                </div>
                <div className="mt-0.5 font-mono text-[9.5px] text-[#5f747d]">
                  {item.ideal}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Lateral Thirds */}
        <div className="bento-card rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              LATERAL FACIAL THIRDS
            </div>
            <span className="font-mono text-[10px] text-[#68737d]">
              Balance {analysis.thirds.balanceScore}%
            </span>
          </div>
          <div className="mt-3.5 grid grid-cols-3 gap-1.5">
            {[
              { label: 'UPPER (A)', pct: analysis.thirds.upperPct, tone: '#9aa9b0' },
              { label: 'MIDDLE (B)', pct: analysis.thirds.middlePct, tone: '#6c8089' },
              { label: 'LOWER (C)', pct: analysis.thirds.lowerPct, tone: '#9aa9b0' },
            ].map((t) => (
              <div key={t.label} className="min-w-0 text-center">
                <div className="truncate text-[9px] font-medium uppercase text-[#68737d]">
                  {t.label}
                </div>
                <div
                  className="my-1.5 h-1.5 w-full rounded-full"
                  style={{ backgroundColor: t.tone }}
                />
                <div className="font-mono text-[11px] font-medium text-[#181c22] tabular-nums">
                  {(t.pct / 100).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Side-Profile Breakdown */}
        <div className="bento-card flex-1 rounded-xl p-4 sm:rounded-md sm:p-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
            <Compass className="h-3.5 w-3.5 text-[#3b5bdb]" />
            SIDE-PROFILE INSIGHTS &amp; POSTURE CUES
          </div>

          <div className="mt-3 space-y-2">
            {analysis.ratios.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="rounded border border-slate-200/80 bg-[#f8f9fa] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#181c22]">{r.shortName}</span>
                  <span className="font-mono font-semibold text-[#181c22] tabular-nums">
                    {r.value}
                    {r.unit} · <span className="text-[#3b5bdb]">{r.score}%</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#68737d]">
                  {r.interpretation}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-[#68737d]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5f747d]" />
            <span>
              Tip: Toggle <strong className="text-[#181c22]">Adjust Pins</strong> on the photo to drag any point onto your true ear notch, jaw corner, throat, or nose/chin edge.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const AngleRangeBar: React.FC<{
  value: number;
  min: number;
  max: number;
  idealMin: number;
  idealMax: number;
}> = ({ value, min, max, idealMin, idealMax }) => {
  const span = Math.max(max - min, 1);
  const toPct = (v: number) =>
    Math.max(3, Math.min(97, ((v - min) / span) * 100));
  const iStart = toPct(idealMin);
  const iWidth = Math.max(8, toPct(idealMax) - iStart);
  const vPct = toPct(value);

  return (
    <div className="relative mt-3.5 pt-3">
      <div
        className="absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-[1px] bg-[#181c22] transition-all duration-200"
        style={{ left: `${vPct}%` }}
      />
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
        <div
          className="absolute inset-y-0 rounded-full bg-[#3b5bdb]/30"
          style={{ left: `${iStart}%`, width: `${iWidth}%` }}
        />
      </div>
    </div>
  );
};

const SidePentagonRadar: React.FC<{
  scores: {
    jawAngle: number;
    eLine: number;
    neckLine: number;
    posture: number;
    noseLip: number;
  };
}> = ({ scores }) => {
  const size = 250;
  const cx = size / 2;
  const cy = size / 2 + 6;
  const rMax = 74;

  const axes = [
    { label: 'Jaw Angle', val: scores.jawAngle, dx: 0, dy: -16, anchor: 'middle' as const },
    { label: 'E-Line', val: scores.eLine, dx: 12, dy: -4, anchor: 'start' as const },
    { label: 'Neck Line', val: scores.neckLine, dx: 10, dy: 14, anchor: 'start' as const },
    { label: 'Posture', val: scores.posture, dx: -10, dy: 14, anchor: 'end' as const },
    { label: 'Nose–Lip', val: scores.noseLip, dx: -12, dy: -4, anchor: 'end' as const },
  ];

  const getPoint = (idx: number, pct: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    const r = (pct / 100) * rMax;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  };

  const polyPoints = axes
    .map((a, idx) => {
      const pt = getPoint(idx, a.val);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`-26 -8 ${size + 52} ${size + 16}`} className="w-full max-w-[300px]">
      {[25, 50, 75, 100].map((ring) => {
        const pts = axes
          .map((_, idx) => {
            const p = getPoint(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            stroke="rgba(104, 115, 125, 0.22)"
            strokeWidth="1"
          />
        );
      })}
      {axes.map((_, idx) => {
        const outer = getPoint(idx, 100);
        return (
          <line
            key={idx}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="rgba(104, 115, 125, 0.2)"
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={polyPoints}
        fill="rgba(59, 91, 219, 0.18)"
        stroke="#3b5bdb"
        strokeWidth="1.6"
      />
      {axes.map((a, idx) => {
        const pt = getPoint(idx, a.val);
        const outer = getPoint(idx, 100);
        return (
          <g key={a.label}>
            <circle cx={pt.x} cy={pt.y} r="3.5" fill="#3b5bdb" />
            <text
              x={outer.x + a.dx}
              y={outer.y + a.dy}
              textAnchor={a.anchor}
              fontSize="10"
              fontWeight="600"
              fill="#181c22"
            >
              {a.label}
            </text>
            <text
              x={outer.x + a.dx}
              y={outer.y + a.dy + 12}
              textAnchor={a.anchor}
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
              fill="#68737d"
            >
              {a.val}%
            </text>
          </g>
        );
      })}
    </svg>
  );
};
