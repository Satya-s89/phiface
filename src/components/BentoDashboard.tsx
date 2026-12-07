import React, { useState } from 'react';
import type {
  FacialAnalysisResult,
  ImageDiagnostics,
  UserProfile,
} from '../types/face';

interface BentoDashboardProps {
  analysis: FacialAnalysisResult;
  diagnostics: ImageDiagnostics;
  profile: UserProfile;
  canvasSlot: React.ReactNode;
  onOpenSkinTab: () => void;
  onOpenRatiosTab: () => void;
}

type MobileSectionFilter = 'all' | 'skin' | 'balance' | 'palette';

export const BentoDashboard: React.FC<BentoDashboardProps> = ({
  analysis,
  diagnostics,
  profile,
  canvasSlot,
  onOpenSkinTab,
  onOpenRatiosTab,
}) => {
  const [hoveredSwatch, setHoveredSwatch] = useState<string | null>(null);
  const [mobileSection, setMobileSection] = useState<MobileSectionFilter>('all');

  const goldenLabel =
    analysis.goldenRatioIndex >= 88
      ? 'EXCELLENT'
      : analysis.goldenRatioIndex >= 76
        ? 'BALANCED'
        : 'DISTINCTIVE';

  const scleraLabel =
    diagnostics.scleraFreshness >= 80
      ? 'OPTIMAL'
      : diagnostics.scleraFreshness >= 68
        ? 'GOOD'
        : 'TIRED';

  // Find strongest facial third (A, B, or C)
  const thirdsArr = [
    { code: 'A', pct: analysis.thirds.upperPct },
    { code: 'B', pct: analysis.thirds.middlePct },
    { code: 'C', pct: analysis.thirds.lowerPct },
  ];
  const strongestThird = thirdsArr.reduce((best, cur) =>
    Math.abs(cur.pct - 33.33) < Math.abs(best.pct - 33.33) ? cur : best
  ).code;

  const showMobileGroup = (group: Exclude<MobileSectionFilter, 'all'>) =>
    mobileSection === 'all' || mobileSection === group;

  return (
    <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-3 sm:gap-3.5 md:grid-cols-2 xl:grid-cols-12">
      {/* LEFT COLUMN: On mobile/tablet portrait leads first; on desktop Quadrant sits top-left */}
      <div className="flex flex-col-reverse gap-3 sm:gap-3.5 md:col-span-2 xl:col-span-4 xl:flex-col">
        {/* Card 1: Contrast & Dimorphism Quadrant */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('palette') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22] sm:text-xs">
                {profile.name ? `${profile.name.toUpperCase()}'S FACE IS ` : 'YOUR FACE IS '}
                {diagnostics.contrastLabel} {diagnostics.structureLabel}
              </h2>
              <p className="mt-0.5 text-[10.5px] text-[#68737d]">
                Feature contrast level &amp; structural balance
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center">
            <span className="mb-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-[#68737d]">
              HIGH CONTRAST
            </span>
            <div className="flex w-full items-center justify-center gap-2">
              <span className="hidden text-[9px] font-medium uppercase tracking-[0.1em] text-[#68737d] sm:inline">
                MASCULINE
              </span>

              <div className="relative grid grid-cols-12 gap-[2px] p-1">
                {/* Centered Crosshair Axes */}
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-slate-400/70" />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-slate-400/70" />

                {Array.from({ length: 144 }).map((_, idx) => {
                  const row = Math.floor(idx / 12);
                  const col = idx % 12;
                  const dist = Math.hypot(
                    col - diagnostics.gridCol,
                    row - diagnostics.gridRow
                  );
                  let bg = '#f1f3f5';
                  if (dist < 0.5) bg = '#6b7f88';
                  else if (dist < 1.5) bg = '#a5b5bc';
                  else if (dist < 2.3) bg = '#cfd9de';
                  else if (dist < 3.0) bg = '#e4eaed';

                  return (
                    <div
                      key={idx}
                      className="h-3.5 w-3.5 rounded-[1px] sm:h-4 sm:w-4"
                      style={{ backgroundColor: bg }}
                    />
                  );
                })}
              </div>

              <span className="hidden text-[9px] font-medium uppercase tracking-[0.1em] text-[#68737d] sm:inline">
                FEMININE
              </span>
            </div>
            <div className="mt-1 flex w-full max-w-[260px] items-center justify-between text-[9px] font-medium uppercase tracking-[0.1em] text-[#68737d] sm:justify-center">
              <span className="sm:hidden">MASCULINE</span>
              <span>LOW CONTRAST</span>
              <span className="sm:hidden">FEMININE</span>
            </div>
          </div>
        </div>

        {/* Mobile Quick Glance Strip & Filter Pills (shown right after Portrait on mobile) */}
        <div className="space-y-2.5 md:hidden">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenRatiosTab}
              className="bento-card flex min-h-[78px] flex-col justify-between rounded-xl p-3.5 text-left transition active:scale-[0.98]"
            >
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
                Golden φ
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold text-[#3b5bdb] tabular-nums">
                {analysis.goldenRatioIndex}%
              </span>
              <span className="text-[10px] text-[#5f747d]">{goldenLabel} →</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkinTab}
              className="bento-card flex min-h-[78px] flex-col justify-between rounded-xl p-3.5 text-left transition active:scale-[0.98]"
            >
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
                Skin Clarity
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold text-[#181c22] tabular-nums">
                {diagnostics.skinOverallScore}%
              </span>
              <span className="truncate text-[10px] text-[#3b5bdb]">
                Skin Map →
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenRatiosTab}
              className="bento-card flex min-h-[78px] flex-col justify-between rounded-xl p-3.5 text-left transition active:scale-[0.98]"
            >
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#68737d]">
                Symmetry
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold text-[#181c22] tabular-nums">
                {analysis.symmetry.overallScore}%
              </span>
              <span className="truncate text-[10px] text-[#5f747d]">
                {analysis.faceShape.shape}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {(
              [
                { id: 'all', label: 'All Insights' },
                { id: 'skin', label: 'Skin & Eyes' },
                { id: 'balance', label: 'Symmetry & Ratios' },
                { id: 'palette', label: 'Colors & Style' },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setMobileSection(pill.id)}
                className={`min-h-[40px] shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
                  mobileSection === pill.id
                    ? 'border-[#181c22] bg-[#181c22] text-white shadow-xs'
                    : 'border-slate-300/80 bg-white text-[#68737d]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Card 2: Golden Ratio Overlay Portrait Stage */}
        <div className="bento-card flex flex-1 flex-col rounded-xl p-3.5 sm:rounded-md sm:p-5">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 sm:mb-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22] sm:text-xs">
                GOLDEN RATIO OVERLAY
              </div>
              <div className="mt-0.5 text-lg font-medium tracking-tight text-[#181c22] tabular-nums">
                {analysis.goldenRatioIndex}%:{' '}
                <span className="font-normal text-[#68737d]">{goldenLabel}</span>
              </div>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#5f747d]">
              {analysis.faceShape.shape} · {diagnostics.seasonName}
            </span>
          </div>

          <div className="h-[430px] overflow-hidden rounded-lg border border-slate-200/80 sm:h-[480px] sm:rounded xl:h-auto xl:min-h-[380px] xl:flex-1">
            {canvasSlot}
          </div>
        </div>
      </div>

      {/* CENTER COLUMN: Symmetry, Lip Fullness, Sclera Freshness, 5-Axis Radar */}
      <div className="flex flex-col gap-3 sm:gap-3.5 xl:col-span-4">
        {/* Card 3: Facial Symmetry */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('balance') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              FACIAL SYMMETRY
            </div>
            <span className="text-[10px] text-[#68737d]">Left–right parity</span>
          </div>
          <div className="mt-1 text-xl font-medium text-[#181c22] tabular-nums">
            {analysis.symmetry.overallScore}%
          </div>
          <MarkerProgressTrack value={analysis.symmetry.overallScore} />
        </div>

        {/* Card 4: Lip Fullness Comparison */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('balance') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              LIP FULLNESS
            </div>
            <span className="text-[10px] text-[#68737d]">
              Hydration {diagnostics.lipHydration}%
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {[
              { label: 'IDEAL', pct: diagnostics.lipIdealPct, accent: '#7e929b' },
              { label: 'YOU', pct: diagnostics.lipFullnessPct, accent: '#627780' },
              { label: 'AVERAGE', pct: diagnostics.lipAveragePct, accent: '#adb8bd' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="relative h-1.5 w-full rounded-full bg-[#e6eaec]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: row.accent,
                    }}
                  />
                </div>
                <div
                  className="text-[9px] font-semibold uppercase tracking-wider text-[#68737d]"
                  style={{ paddingLeft: `${Math.max(0, Math.min(78, row.pct - 8))}%` }}
                >
                  {row.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 5: Sclera Freshness */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('skin') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              SCLERA FRESHNESS
            </div>
            <span className="text-[10px] text-[#68737d]">Eye brightness</span>
          </div>
          <div className="mt-1 text-xl font-medium text-[#181c22] tabular-nums">
            {diagnostics.scleraFreshness}%:{' '}
            <span className="font-normal text-[#68737d]">{scleraLabel}</span>
          </div>
          <MarkerProgressTrack value={diagnostics.scleraFreshness} />
        </div>

        {/* Card 6: Facial Optimization 5-Axis Radar */}
        <div
          className={`bento-card flex flex-1 flex-col justify-between rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('balance') ? 'flex' : 'hidden md:flex'
          }`}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              FACIAL OPTIMIZATION
            </div>
            <div className="mt-0.5 text-xs text-[#68737d] tabular-nums">
              Current Optimization Profile:{' '}
              <span className="font-semibold text-[#181c22]">
                {diagnostics.optimizationScore}%
              </span>
            </div>
          </div>

          <div className="my-2 flex items-center justify-center">
            <PentagonRadarChart scores={diagnostics.radarScores} />
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Color Palette, Hair Density, Skin Smoothness, Fifths, Thirds */}
      <div className="flex flex-col gap-3 sm:gap-3.5 xl:col-span-4">
        {/* Card 7: Seasonal Color Palette 10x5 Matrix */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('palette') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
                YOUR COLOR PALETTE: {diagnostics.seasonName.toUpperCase()}
              </h2>
              <p className="mt-0.5 text-[10px] text-[#68737d]">
                {diagnostics.skinUndertone} undertone · tap any swatch to copy/inspect hex
              </p>
            </div>
            {hoveredSwatch && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#181c22]">
                {hoveredSwatch}
              </span>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-10 gap-[2px] sm:gap-[3px]">
            {diagnostics.seasonSwatches.map((hex, idx) => (
              <button
                key={`${hex}-${idx}`}
                type="button"
                title={hex}
                aria-label={`Color swatch ${hex}`}
                onClick={() =>
                  setHoveredSwatch((prev) => (prev === hex ? null : hex))
                }
                onMouseEnter={() => setHoveredSwatch(hex)}
                onMouseLeave={() => setHoveredSwatch(null)}
                className={`aspect-square w-full rounded-[1px] transition-transform hover:scale-110 hover:ring-1 hover:ring-slate-900 ${
                  hoveredSwatch === hex ? 'scale-105 ring-1 ring-slate-900' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        {/* Card 8: Hair Density */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('palette') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
            HAIR DENSITY
          </div>
          <div className="mt-1 text-xl font-medium text-[#181c22] tabular-nums">
            {diagnostics.hairDensity}%
          </div>
          <BenchmarkBar
            value={diagnostics.hairDensity}
            expected={88}
            leftLabel="Thin (0%)"
            rightLabel="Full (100%)"
          />
        </div>

        {/* Card 9: Skin Smoothness & Detected Surface Issues */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('skin') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              SKIN TEXTURE &amp; CLARITY
            </div>
            <button
              type="button"
              onClick={onOpenSkinTab}
              className="min-h-[36px] rounded px-2.5 py-1 text-xs font-semibold text-[#3b5bdb] hover:bg-slate-100 sm:min-h-0 sm:px-0 sm:py-0 sm:text-[10.5px] sm:hover:bg-transparent sm:hover:underline"
            >
              Skin Map →
            </button>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2 text-xl font-medium text-[#181c22] tabular-nums">
            <span>{diagnostics.skinSmoothness}%</span>
            <span className="text-[11px] font-normal text-[#68737d]">
              {diagnostics.skinTypeEstimate}
            </span>
          </div>
          <BenchmarkBar
            value={diagnostics.skinSmoothness}
            expected={78}
            leftLabel="Rough (0%)"
            rightLabel="Smooth (100%)"
          />

          <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
            {[
              { label: 'Pores', val: diagnostics.poreClarity },
              { label: 'Tone', val: diagnostics.toneEvenness },
              { label: 'Calm', val: diagnostics.rednessCalmness },
              { label: 'Under-Eye', val: diagnostics.underEyeFreshness },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded border border-slate-200/80 bg-[#f8f9fa] px-1 py-1"
              >
                <div className="truncate text-[8.5px] uppercase text-[#68737d]">
                  {m.label}
                </div>
                <div className="font-mono text-[10.5px] font-semibold text-[#181c22] tabular-nums">
                  {m.val}%
                </div>
              </div>
            ))}
          </div>

          {diagnostics.skinIssues[0] && (
            <button
              type="button"
              onClick={onOpenSkinTab}
              className="mt-2.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#f8f9fa] px-3 py-2 text-left text-xs transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5 sm:text-[10.5px]"
            >
              <span className="truncate text-[#181c22]">
                <strong className="font-semibold">
                  {diagnostics.skinIssues[0].severity === 'optimal' ? 'Status:' : 'Focus:'}
                </strong>{' '}
                {diagnostics.skinIssues[0].title}
              </span>
              <span className="shrink-0 font-mono text-[10px] font-semibold text-[#3b5bdb] tabular-nums">
                {diagnostics.skinIssues[0].score}%
              </span>
            </button>
          )}
        </div>

        {/* Card 10: Facial Fifths */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('balance') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              FACIAL FIFTHS
            </div>
            <span className="text-[10px] text-[#68737d]">Ideal ≈ 0.20 each</span>
          </div>
          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-[#68737d] tabular-nums">
            FIFTHS ALIGNMENT SCORE: {analysis.fifths.balanceScore}%
          </div>

          <div className="mt-3.5 grid grid-cols-5 gap-1">
            {analysis.fifths.segmentsPct.map((pct, i) => {
              const codes = ['LEFT OUTER (A)', 'LEFT EYE (B)', 'CENTER (C)', 'RIGHT EYE (D)', 'RIGHT OUTER (E)'];
              const shortCodes = ['L Outer', 'L Eye', 'Center', 'R Eye', 'R Outer'];
              const barTone = i % 2 === 0 ? '#9aa9b0' : '#6c8089';
              return (
                <div key={codes[i]} className="min-w-0 text-center">
                  <div className="truncate text-[8px] font-medium uppercase tracking-tight text-[#68737d]">
                    <span className="sm:hidden">{shortCodes[i]}</span>
                    <span className="hidden sm:inline">{codes[i]}</span>
                  </div>
                  <div
                    className="my-1.5 h-1.5 w-full rounded-full"
                    style={{ backgroundColor: barTone }}
                  />
                  <div className="font-mono text-[10px] font-medium text-[#181c22] tabular-nums">
                    {(pct / 100).toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 11: Facial Thirds */}
        <div
          className={`bento-card rounded-xl p-4 sm:rounded-md sm:p-5 ${
            showMobileGroup('balance') ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              FACIAL THIRDS
            </div>
            <span className="text-[10px] text-[#68737d]">Ideal ≈ 0.33 each</span>
          </div>
          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-[#68737d]">
            YOUR STRONGEST THIRD: {strongestThird}
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-1.5">
            {[
              { label: 'UPPER THIRD (A)', shortLabel: 'UPPER (A)', pct: analysis.thirds.upperPct, tone: '#9aa9b0' },
              { label: 'MIDDLE THIRD (B)', shortLabel: 'MIDDLE (B)', pct: analysis.thirds.middlePct, tone: '#6c8089' },
              { label: 'LOWER THIRD (C)', shortLabel: 'LOWER (C)', pct: analysis.thirds.lowerPct, tone: '#9aa9b0' },
            ].map((t) => (
              <div key={t.label} className="min-w-0 text-center">
                <div className="truncate text-[8.5px] font-medium uppercase tracking-tight text-[#68737d]">
                  <span className="sm:hidden">{t.shortLabel}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </div>
                <div
                  className="my-1.5 h-1.5 w-full rounded-full"
                  style={{ backgroundColor: t.tone }}
                />
                <div className="font-mono text-[10px] font-medium text-[#181c22] tabular-nums">
                  {(t.pct / 100).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const MarkerProgressTrack: React.FC<{ value: number }> = ({ value }) => {
  const pct = Math.max(4, Math.min(96, value));
  return (
    <div className="relative mt-4 pt-3">
      {/* Dark indicator square above bar */}
      <div
        className="absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-[1px] bg-[#181c22] transition-all duration-300"
        style={{ left: `${pct}%` }}
      />
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
        <div
          className="h-full rounded-full bg-[#7f939c] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

const BenchmarkBar: React.FC<{
  value: number;
  expected: number;
  leftLabel: string;
  rightLabel: string;
}> = ({ value, expected, leftLabel, rightLabel }) => {
  const vPct = Math.max(4, Math.min(96, value));
  const ePct = Math.max(10, Math.min(92, expected));
  return (
    <div className="mt-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9px] text-[#68737d] tabular-nums">
        <span>{leftLabel}</span>
        <span>
          <strong className="text-[#181c22]">{value}% (YOU)</strong> · {expected}% (Expected)
        </span>
        <span>{rightLabel}</span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
        <div
          className="h-full rounded-full bg-[#7f939c] transition-all duration-300"
          style={{ width: `${vPct}%` }}
        />
        <div
          className="absolute inset-y-0 w-0.5 bg-[#181c22]/60"
          style={{ left: `${ePct}%` }}
        />
      </div>
    </div>
  );
};

const PentagonRadarChart: React.FC<{
  scores: ImageDiagnostics['radarScores'];
}> = ({ scores }) => {
  const size = 250;
  const cx = size / 2;
  const cy = size / 2 + 6;
  const rMax = 76;

  const axes = [
    { label: 'Skin Health', val: scores.skinHealth, dx: 0, dy: -16, anchor: 'middle' as const },
    { label: 'Eye Harmony', val: scores.eyeHarmony, dx: 12, dy: -4, anchor: 'start' as const },
    { label: 'Lip Balance', val: scores.lipBalance, dx: 10, dy: 14, anchor: 'start' as const },
    { label: 'Facial Balance', val: scores.facialBalance, dx: -10, dy: 14, anchor: 'end' as const },
    { label: 'Symmetry', val: scores.symmetry, dx: -12, dy: -4, anchor: 'end' as const },
  ];

  const getPoint = (idx: number, pct: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    const r = (pct / 100) * rMax;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const rings = [25, 50, 75, 100];
  const polyPoints = axes
    .map((a, idx) => {
      const pt = getPoint(idx, a.val);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`-26 -8 ${size + 52} ${size + 16}`} className="w-full max-w-[300px]">
      {/* Concentric Pentagon Web */}
      {rings.map((ring) => {
        const pts = axes
          .map((_, idx) => {
            const p = getPoint(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <g key={ring}>
            <polygon
              points={pts}
              fill="none"
              stroke="rgba(104, 115, 125, 0.22)"
              strokeWidth="1"
            />
            <text
              x={cx + 4}
              y={cy - (ring / 100) * rMax + 3}
              fontSize="7.5"
              fill="#68737d"
              fontFamily="JetBrains Mono, monospace"
            >
              {ring}%
            </text>
          </g>
        );
      })}

      {/* Radial Axis Lines */}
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

      {/* Data Polygon */}
      <polygon
        points={polyPoints}
        fill="rgba(127, 147, 156, 0.24)"
        stroke="#6c8089"
        strokeWidth="1.6"
      />

      {/* Vertex Dots & Labels */}
      {axes.map((a, idx) => {
        const pt = getPoint(idx, a.val);
        const outer = getPoint(idx, 100);
        return (
          <g key={a.label}>
            <circle cx={pt.x} cy={pt.y} r="3.2" fill="#5f747d" />
            <text
              x={outer.x + a.dx}
              y={outer.y + a.dy}
              textAnchor={a.anchor}
              fontSize="9.5"
              fontWeight="500"
              fill="#181c22"
            >
              {a.label}
            </text>
            <text
              x={outer.x + a.dx}
              y={outer.y + a.dy + 11}
              textAnchor={a.anchor}
              fontSize="9.5"
              fontWeight="600"
              fill="#5f747d"
              fontFamily="JetBrains Mono, monospace"
            >
              {a.val}%
            </text>
          </g>
        );
      })}
    </svg>
  );
};
