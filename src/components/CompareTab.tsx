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
        label: 'Current Live Photo',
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
      <div className="bento-card mx-auto max-w-2xl rounded-md p-8 text-center">
        <GitCompareArrows className="mx-auto h-8 w-8 text-[#5f747d]" />
        <h3 className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
          Need At Least Two Check-Ins to Compare
        </h3>
        <p className="mt-1.5 text-xs text-[#68737d]">
          Save a report in the <strong>Daily Log</strong> tab (or load the 7-Day Sample
          Log) and upload another photo to compare them side-by-side.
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
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Golden Ratio',
      valA: A.goldenRatioIndex,
      valB: B.goldenRatioIndex,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Facial Symmetry',
      valA: A.symmetry.overallScore,
      valB: B.symmetry.overallScore,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Thirds Alignment',
      valA: A.thirds.balanceScore,
      valB: B.thirds.balanceScore,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Fifths Alignment',
      valA: A.fifths.balanceScore,
      valB: B.fifths.balanceScore,
      unit: '%',
      decimals: 0,
    },
    {
      label: 'Eye Tilt',
      valA: (A.canthalTiltLeftDeg + A.canthalTiltRightDeg) / 2,
      valB: (B.canthalTiltLeftDeg + B.canthalTiltRightDeg) / 2,
      unit: '°',
      decimals: 1,
    },
  ];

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

  const symRows = A.symmetry.regions.map((ra) => {
    const rb = B.symmetry.regions.find((r) => r.region === ra.region);
    return {
      region: ra.region,
      valA: ra.score,
      valB: rb?.score ?? ra.score,
    };
  });

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-3.5">
      {/* Selector Bar */}
      <div className="bento-card grid grid-cols-1 gap-2.5 rounded-md p-4 sm:grid-cols-11 sm:items-center">
        <div className="sm:col-span-5">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            BASELINE (A)
          </label>
          <select
            value={entryA.id}
            onChange={(e) => onSelectA(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5"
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
            aria-label="Swap Baseline and Comparison"
            onClick={() => {
              onSelectA(entryB.id);
              onSelectB(entryA.id);
            }}
            className="inline-flex min-h-[42px] min-w-[48px] items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1.5"
          >
            <ArrowLeftRight className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
        </div>

        <div className="sm:col-span-5">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            COMPARISON (B)
          </label>
          <select
            value={entryB.id}
            onChange={(e) => onSelectB(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Side-by-Side Previews + Net Shift */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {[
          { tag: 'BASELINE A', entry: entryA },
          { tag: 'TARGET B', entry: entryB },
        ].map(({ tag, entry }) => (
          <div key={tag} className="bento-card rounded-md p-3.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider">
              <span className="text-[#5f747d]">{tag}</span>
              <span className="font-mono text-[#68737d]">{entry.dateKey}</span>
            </div>
            <div className="mt-2 aspect-[4/3] w-full overflow-hidden rounded border border-slate-200 bg-[#f8f9fa]">
              {entry.thumbnail ? (
                <img
                  src={entry.thumbnail}
                  alt={entry.label}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[#68737d]">
                  Sample Geometry Data
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[#181c22]">
                {entry.analysis.faceShape.shape}
              </span>
              <span className="font-mono font-semibold text-[#181c22]">
                {entry.analysis.overallHarmonyScore}%
              </span>
            </div>
          </div>
        ))}

        {/* Net Shift Summary Card */}
        <div className="bento-card flex flex-col justify-center gap-3 rounded-md p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            NET CHANGE (A → B)
          </div>
          {[
            {
              label: 'Harmony',
              delta: B.overallHarmonyScore - A.overallHarmonyScore,
              unit: '%',
            },
            {
              label: 'Symmetry',
              delta: B.symmetry.overallScore - A.symmetry.overallScore,
              unit: '%',
            },
            {
              label: 'Golden Ratio',
              delta: B.goldenRatioIndex - A.goldenRatioIndex,
              unit: '%',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"
            >
              <span className="text-xs font-medium text-[#68737d]">{item.label}</span>
              <span
                className={`font-mono text-lg font-semibold tabular-nums ${
                  item.delta > 0
                    ? 'text-emerald-700'
                    : item.delta < 0
                      ? 'text-rose-700'
                      : 'text-[#181c22]'
                }`}
              >
                {item.delta > 0 ? '+' : ''}
                {item.delta}
                {item.unit}
              </span>
            </div>
          ))}
        </div>
      </div>

      {angleWarning && (
        <div className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            Camera angle shifted between A and B (Δ Yaw {yawDiff.toFixed(1)}°, Δ Pitch{' '}
            {pitchDiff.toFixed(1)}°). Keep straight-on eye-level framing for cleanest
            comparisons.
          </div>
        </div>
      )}

      {/* Delta Tables */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        <div className="bento-card rounded-md p-4">
          <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#181c22]">
            CORE SCORES
          </h4>
          <div className="space-y-1.5">
            {summaryRows.map((row) => (
              <DeltaRow key={row.label} {...row} />
            ))}
          </div>
        </div>

        <div className="bento-card rounded-md p-4">
          <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#181c22]">
            FACIAL RATIOS
          </h4>
          <div className="space-y-1.5">
            {ratioRows.slice(0, 8).map((row) => (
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

        <div className="bento-card rounded-md p-4">
          <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#181c22]">
            SYMMETRY BY FEATURE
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
    <div className="flex flex-col gap-1 rounded bg-[#f8f9fa] px-2.5 py-2 text-[11px] sm:grid sm:grid-cols-12 sm:items-center sm:py-1.5">
      <div className="truncate font-medium text-[#181c22] sm:col-span-5">{label}</div>
      <div className="flex items-center justify-between gap-2 sm:col-span-7 sm:grid sm:grid-cols-7 sm:items-center sm:gap-1">
        <div className="font-mono text-[#68737d] tabular-nums sm:col-span-2 sm:text-right">
          <span className="mr-1 text-[9px] uppercase sm:hidden">A:</span>
          {valA.toFixed(decimals)}
          {unit}
        </div>
        <div className="font-mono font-semibold text-[#181c22] tabular-nums sm:col-span-2 sm:text-right">
          <span className="mr-1 text-[9px] font-normal uppercase text-[#68737d] sm:hidden">B:</span>
          {valB.toFixed(decimals)}
          {unit}
        </div>
        <div
          className={`flex items-center justify-end gap-0.5 font-mono font-semibold tabular-nums sm:col-span-3 ${
            isFlat
              ? 'text-[#68737d]'
              : delta > 0
                ? 'text-emerald-700'
                : 'text-rose-700'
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
    </div>
  );
};
