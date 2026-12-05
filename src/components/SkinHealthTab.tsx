import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Eye,
  Info,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ImageDiagnostics, SkinIssueSeverity, SkinZoneMetrics } from '../types/face';

interface SkinHealthTabProps {
  diagnostics: ImageDiagnostics | null;
  onGoToDashboard: () => void;
}

const SEVERITY_STYLE: Record<
  SkinIssueSeverity,
  { label: string; badgeCls: string; borderCls: string }
> = {
  moderate: {
    label: 'MODERATE FOCUS',
    badgeCls: 'border-rose-200 bg-rose-50 text-rose-700',
    borderCls: 'border-l-rose-500',
  },
  mild: {
    label: 'MILD FOCUS',
    badgeCls: 'border-amber-200 bg-amber-50 text-amber-800',
    borderCls: 'border-l-amber-500',
  },
  optimal: {
    label: 'OPTIMAL',
    badgeCls: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    borderCls: 'border-l-emerald-500',
  },
};

const ZONE_BADGE: Record<SkinZoneMetrics['status'], string> = {
  Optimal: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  'Mild Focus': 'border-amber-200 bg-amber-50 text-amber-800',
  'Needs Care': 'border-rose-200 bg-rose-50 text-rose-700',
};

export const SkinHealthTab: React.FC<SkinHealthTabProps> = ({
  diagnostics,
  onGoToDashboard,
}) => {
  if (!diagnostics) {
    return (
      <div className="bento-card mx-auto max-w-xl rounded-md p-6 text-center sm:p-8">
        <ScanSearch className="mx-auto h-7 w-7 text-[#5f747d]" />
        <h3 className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
          No Skin Scan Loaded
        </h3>
        <p className="mt-1 text-xs text-[#68737d]">
          Upload or capture a clear, front-facing portrait in even daylight to scan skin texture, redness, pore grain, and facial zones.
        </p>
        <button
          onClick={onGoToDashboard}
          className="mt-4 rounded bg-[#181c22] px-4 py-2 text-xs font-medium text-white"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const metricBars = [
    {
      label: 'Surface Smoothness',
      val: diagnostics.skinSmoothness,
      hint: 'Micro-texture grain across cheeks, forehead, and chin',
    },
    {
      label: 'Pore & Spot Clarity',
      val: diagnostics.poreClarity,
      hint: 'Low isolated spot or dilated-pore contrast anomalies',
    },
    {
      label: 'Tone Uniformity',
      val: diagnostics.toneEvenness,
      hint: 'Evenness of brightness and pigment across zones',
    },
    {
      label: 'Redness Calmness',
      val: diagnostics.rednessCalmness,
      hint: 'Absence of localized redness flares relative to baseline',
    },
    {
      label: 'T-Zone Oil Control',
      val: diagnostics.tZoneOilControl,
      hint: 'Balanced reflectivity across forehead and nasal bridge',
    },
    {
      label: 'Under-Eye Freshness',
      val: diagnostics.underEyeFreshness,
      hint: 'Periorbital brightness vs mid-cheek transition',
    },
    {
      label: 'Lip Hydration',
      val: diagnostics.lipHydration,
      hint: 'Smooth lip texture and natural vermilion tone',
    },
  ];

  const activeConcernsCount = diagnostics.skinIssues.filter(
    (issue) => issue.severity !== 'optimal'
  ).length;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-3.5">
      {/* Top 4 Summary Bento Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        <div className="bento-card rounded-md p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            <span>SKIN TEXTURE INDEX</span>
            <Sparkles className="h-3.5 w-3.5 text-[#5f747d]" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#181c22] tabular-nums">
            {diagnostics.skinOverallScore}%
          </div>
          <div className="mt-0.5 text-[11px] text-[#68737d]">
            {activeConcernsCount === 0
              ? 'All 6 skin dimensions balanced'
              : `${activeConcernsCount} focus area${activeConcernsCount > 1 ? 's' : ''} flagged`}
          </div>
        </div>

        <div className="bento-card rounded-md p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            <span>ESTIMATED SKIN TYPE</span>
            <Droplets className="h-3.5 w-3.5 text-[#5f747d]" />
          </div>
          <div className="mt-1.5 text-sm font-bold text-[#181c22] sm:text-base">
            {diagnostics.skinTypeEstimate}
          </div>
          <div className="mt-1 text-[11px] text-[#68737d]">
            Undertone: <strong className="text-[#181c22]">{diagnostics.skinUndertone}</strong> ·{' '}
            {diagnostics.seasonName}
          </div>
        </div>

        <div className="bento-card rounded-md p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            <span>PORE &amp; REDNESS CALM</span>
            <ShieldCheck className="h-3.5 w-3.5 text-[#5f747d]" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-[#181c22] tabular-nums sm:text-2xl">
            {diagnostics.poreClarity}%{' '}
            <span className="text-sm font-normal text-[#68737d]">
              / {diagnostics.rednessCalmness}%
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#68737d]">
            Clarity score / Redness calm
          </div>
        </div>

        <div className="bento-card rounded-md p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            <span>EYE &amp; LIP FRESHNESS</span>
            <Eye className="h-3.5 w-3.5 text-[#5f747d]" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-[#181c22] tabular-nums sm:text-2xl">
            {diagnostics.underEyeFreshness}%{' '}
            <span className="text-sm font-normal text-[#68737d]">
              / {diagnostics.lipHydration}%
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#68737d]">
            Under-eye / Lip hydration
          </div>
        </div>
      </div>

      {/* Middle Section: 7-Dimension Breakdown + 6-Zone Face Map */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <div className="bento-card rounded-md p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              SURFACE TEXTURE &amp; BARRIER SIGNALS
            </h3>
            <span className="font-mono text-[10px] text-[#68737d]">0–100 SCALE</span>
          </div>

          <div className="mt-4 space-y-3.5">
            {metricBars.map((bar) => {
              const barColor =
                bar.val >= 79 ? '#5f747d' : bar.val >= 66 ? '#d97706' : '#e11d48';
              return (
                <div key={bar.label}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#181c22]">{bar.label}</span>
                    <span className="font-mono font-semibold text-[#181c22] tabular-nums">
                      {bar.val}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(6, Math.min(98, bar.val))}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-[10.5px] text-[#68737d]">{bar.hint}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 6 Facial Zones */}
        <div className="bento-card rounded-md p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#181c22]">
                ZONE-BY-ZONE SKIN MAP
              </h3>
              <p className="mt-0.5 text-xs text-[#68737d]">
                Sampled directly around your forehead, T-zone, cheeks, under-eyes, and chin landmarks
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#5f747d]">
              <Sun className="h-3 w-3" />
              Best in neutral daylight
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {diagnostics.zoneScores.map((zone) => (
              <div
                key={zone.zone}
                className="rounded border border-slate-200 bg-[#f8f9fa] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#181c22]">
                    {zone.zone}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[9.5px] font-semibold uppercase ${ZONE_BADGE[zone.status]}`}
                  >
                    {zone.status}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { k: 'Smooth', v: zone.smoothness },
                    { k: 'Tone', v: zone.evenness },
                    { k: 'Calm', v: zone.rednessCalmness },
                    { k: 'Clarity', v: zone.clarity },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="rounded border border-slate-200/80 bg-white px-1 py-1"
                    >
                      <div className="text-[9px] uppercase text-[#68737d]">
                        {item.k}
                      </div>
                      <div className="font-mono text-[11px] font-semibold text-[#181c22] tabular-nums">
                        {item.v}%
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-[#68737d]">
                  {zone.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Detected Issues & Care Guidance */}
      <div className="bento-card rounded-md p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#181c22]">
              DETECTED SKIN OBSERVATIONS &amp; CARE PLAN
            </h3>
            <p className="mt-0.5 text-xs text-[#68737d]">
              Ordered from highest-priority areas to optimal traits
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {diagnostics.skinIssues.map((issue) => {
            const st = SEVERITY_STYLE[issue.severity];
            return (
              <div
                key={issue.id}
                className={`flex flex-col justify-between rounded border border-slate-200 border-l-4 ${st.borderCls} bg-[#f8f9fa] p-3.5`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[9.5px] font-semibold uppercase ${st.badgeCls}`}
                    >
                      {issue.severity === 'optimal' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {st.label}
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold text-[#181c22] tabular-nums">
                      {issue.zone} · {issue.score}%
                    </span>
                  </div>

                  <h4 className="mt-2 text-xs font-semibold text-[#181c22]">
                    {issue.title}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#68737d]">
                    {issue.summary}
                  </p>
                </div>

                <div className="mt-3 rounded border border-slate-200 bg-white px-2.5 py-2 text-[11px] leading-relaxed text-[#181c22]">
                  <span className="font-semibold text-[#3b5bdb]">Suggested Care: </span>
                  {issue.careTip}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-[#68737d]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5f747d]" />
          <span>
            Cosmetic surface analysis is computed locally from pixel contrast, shine, and color uniformity. Harsh flash, overhead shadows, makeup, or heavy beauty filters can alter readings — for medical skin conditions or persistent irritation, consult a dermatologist.
          </span>
        </div>
      </div>
    </div>
  );
};
