import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  GitCompareArrows,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { FacialAnalysisResult, SavedFacialReport } from '../types/face';

interface CompareTabProps {
  reports: SavedFacialReport[];
  currentAnalysis: FacialAnalysisResult | null;
  currentThumbnail?: string;
  selectedAId: string;
  selectedBId: string;
  onSelectA: (id: string) => void;
  onSelectB: (id: string) => void;
}

interface ComparableEntry {
  id: string;
  label: string;
  dateKey: string;
  thumbnail?: string;
  analysis: FacialAnalysisResult;
}

export const CompareTab: React.FC<CompareTabProps> = ({
  reports,
  currentAnalysis,
  currentThumbnail,
  selectedAId,
  selectedBId,
  onSelectA,
  onSelectB,
}) => {
  const options = useMemo<ComparableEntry[]>(() => {
    const list: ComparableEntry[] = [];
    if (currentAnalysis) {
      list.push({
        id: '__current__',
        label: 'Current Live Canvas',
        dateKey: 'Live',
        thumbnail: currentThumbnail,
        analysis: currentAnalysis,
      });
    }
    for (const r of reports) {
      list.push({
        id: r.id,
        label: `${r.dateKey} · ${r.title}`,
        dateKey: r.dateKey,
        thumbnail: r.thumbnailDataUrl,
        analysis: r.analysis,
      });
    }
    return list;
  }, [reports, currentAnalysis, currentThumbnail]);

  if (options.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 bg-[#0e131d]/60 p-6 text-center">
        <GitCompareArrows className="mx-auto h-8 w-8 text-slate-600" />
        <h3 className="mt-3 text-sm font-semibold text-white">
          Need At Least Two Analyses to Compare
        </h3>
        <p className="mt-1.5 text-xs text-slate-400">
          Save a report in the <strong className="text-slate-200">Tracker</strong> tab
          (or load the 7-Day Sample Log) and upload/analyze another photo to compare them
          side-by-side.
        </p>
      </div>
    );
  }

  const entryB = options.find((o) => o.id === selectedBId) ?? options[0];
  const fallbackA =
    options.find((o) => o.id !== entryB.id) ?? options[options.length - 1];
  const entryA = options.find((o) => o.id === selectedAId) ?? fallbackA;

  const A = entryA.analysis;
  const B = entryB.analysis;

  const yawDiff = Math.abs(A.pose.yawDeg - B.pose.yawDeg);
  const pitchDiff = Math.abs(A.pose.pitchDeg - B.pose.pitchDeg);
  const angleWarning = yawDiff > 6 || pitchDiff > 7;

  const summaryRows = [
    {
      label: 'Harmony Score',
      valA: A.overallHarmonyScore,
      valB: B.overallHarmonyScore,
      unit: '',
      decimals: 0,
    },
    {
      label: 'Golden Ratio (φ) Match',
      valA: A.goldenRatioIndex,
      valB: B.goldenRatioIndex,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Bilateral Symmetry',
      valA: A.symmetry.overallScore,
      valB: B.symmetry.overallScore,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Thirds Balance',
      valA: A.thirds.balanceScore,
      valB: B.thirds.balanceScore,
      unit: '/100',
      decimals: 0,
    },
    {
      label: 'Fifths Balance',
      valA: A.fifths.balanceScore,
      valB: B.fifths.balanceScore,
      unit: '/100',
      decimals: 0,
    },
    {
      label: 'Mean Canthal Tilt',
      valA: (A.canthalTiltLeftDeg + A.canthalTiltRightDeg) / 2,
      valB: (B.canthalTiltLeftDeg + B.canthalTiltRightDeg) / 2,
      unit: '°',
      decimals: 1,
    },
  ];

  // Match all individual ratios by id
  const ratioRows = A.ratios.map((ra) => {
    const rb = B.ratios.find((r) => r.id === ra.id);
    return {
      id: ra.id,
      name: ra.shortName,
      valA: ra.value,
      valB: rb?.value ?? ra.value,
      unit: ra.unit === '%' || ra.unit === '°' ? ra.unit : '',
      decimals: ra.unit === '%' || ra.unit === '°' ? 1 : 2,
    };
  });

  // Symmetry regions
  const symRows = A.symmetry.regions.map((ra) => {
    const rb = B.symmetry.regions.find((r) => r.region === ra.region);
    return {
      region: ra.region,
      valA: ra.score,
      valB: rb?.score ?? ra.score,
    };
  });

  return (
    <div className="space-y-4">
      {/* Selector Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/85 bg-[#0e131d] p-3 sm:grid-cols-11 sm:items-center">
        <div className="sm:col-span-5">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Baseline (A)
          </label>
          <select
            value={entryA.id}
            onChange={(e) => onSelectA(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center sm:col-span-1 sm:pt-4">
          <button
            type="button"
            title="Swap Baseline A and Target B"
            onClick={() => {
              onSelectA(entryB.id);
              onSelectB(entryA.id);
            }}
            className="rounded-lg border border-slate-700/80 bg-slate-900 p-1.5 text-amber-300 transition hover:bg-slate-800 hover:text-amber-200"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="sm:col-span-5">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Comparison (B)
          </label>
          <select
            value={entryB.id}
            onChange={(e) => onSelectB(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Side-by-Side Visual Preview */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { tag: 'Baseline A', entry: entryA },
          { tag: 'Target B', entry: entryB },
        ].map(({ tag, entry }) => (
          <div
            key={tag}
            className="overflow-hidden rounded-xl border border-slate-800 bg-[#0e131d] p-2.5"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-300">{tag}</span>
              <span className="font-mono text-slate-400">{entry.dateKey}</span>
            </div>
            <div className="mt-2 aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
              {entry.thumbnail ? (
                <img
                  src={entry.thumbnail}
                  alt={entry.label}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  Calibration Pin Data
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="truncate font-medium text-slate-200">
                {entry.analysis.faceShape.shape}
              </span>
              <span className="font-mono font-bold text-white">
                {entry.analysis.overallHarmonyScore} / 100
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Net Shift Summary Banner */}
      <div className="studio-card grid grid-cols-3 gap-2 rounded-xl p-3 text-center">
        {[
          {
            label: 'Harmony Shift',
            delta: B.overallHarmonyScore - A.overallHarmonyScore,
            unit: '',
          },
          {
            label: 'Symmetry Shift',
            delta: B.symmetry.overallScore - A.symmetry.overallScore,
            unit: '%',
          },
          {
            label: 'Golden φ Shift',
            delta: B.goldenRatioIndex - A.goldenRatioIndex,
            unit: '%',
          },
        ].map((item) => (
          <div key={item.label}>
            <div className="text-[10px] text-slate-400">{item.label}</div>
            <div
              className={`mt-0.5 font-mono text-base font-bold tabular-nums ${
                item.delta > 0
                  ? 'text-emerald-300'
                  : item.delta < 0
                    ? 'text-rose-300'
                    : 'text-slate-300'
              }`}
            >
              {item.delta > 0 ? '+' : ''}
              {item.delta}
              {item.unit}
            </div>
          </div>
        ))}
      </div>

      {/* Angle Consistency Warning */}
      {angleWarning && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            Camera angle shifted between A and B (Δ Yaw {yawDiff.toFixed(1)}°, Δ Pitch{' '}
            {pitchDiff.toFixed(1)}°). Some ratio differences may reflect head angle rather
            than facial changes.
          </div>
        </div>
      )}

      {/* Core Indices Delta Table */}
      <div className="rounded-xl border border-slate-800/85 bg-[#0e131d] p-3.5">
        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Core Scores Comparison
        </h4>
        <div className="space-y-1.5">
          {summaryRows.map((row) => (
            <DeltaRow key={row.label} {...row} />
          ))}
        </div>
      </div>

      {/* Detailed Facial Ratios Delta Table */}
      <div className="rounded-xl border border-slate-800/85 bg-[#0e131d] p-3.5">
        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          All Geometric Ratios (A vs B)
        </h4>
        <div className="space-y-1.5">
          {ratioRows.map((row) => (
            <DeltaRow
              key={row.id}
              label={row.name}
              valA={row.valA}
              valB={row.valB}
              unit={row.unit}
              decimals={row.decimals}
            />
          ))}
        </div>
      </div>

      {/* Symmetry Region Delta */}
      <div className="rounded-xl border border-slate-800/85 bg-[#0e131d] p-3.5">
        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Symmetry Regions (A vs B)
        </h4>
        <div className="space-y-1.5">
          {symRows.map((row) => (
            <DeltaRow
              key={row.region}
              label={row.region}
              valA={row.valA}
              valB={row.valB}
              unit="%"
              decimals={0}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

const DeltaRow: React.FC<{
  label: string;
  valA: number;
  valB: number;
  unit: string;
  decimals: number;
}> = ({ label, valA, valB, unit, decimals }) => {
  const delta = valB - valA;
  const isFlat = Math.abs(delta) < (decimals === 0 ? 0.5 : 0.01);
  const sign = delta > 0 ? '+' : '';

  return (
    <div className="grid grid-cols-12 items-center gap-2 rounded-lg bg-slate-900/55 px-2.5 py-1.5 text-xs">
      <div className="col-span-5 truncate font-medium text-slate-200">{label}</div>
      <div className="col-span-2 text-right font-mono text-slate-400">
        {valA.toFixed(decimals)}
        {unit}
      </div>
      <div className="col-span-2 text-right font-mono font-semibold text-white">
        {valB.toFixed(decimals)}
        {unit}
      </div>
      <div
        className={`col-span-3 flex items-center justify-end gap-1 font-mono font-semibold ${
          isFlat
            ? 'text-slate-500'
            : delta > 0
              ? 'text-emerald-300'
              : 'text-rose-300'
        }`}
      >
        {!isFlat &&
          (delta > 0 ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          ))}
        <span>
          {isFlat ? '0' : `${sign}${delta.toFixed(decimals)}`}
          {unit}
        </span>
      </div>
    </div>
  );
};
