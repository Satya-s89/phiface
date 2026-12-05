import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarDays,
  Compass,
  GitCompareArrows,
  ListChecks,
  Ruler,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import type {
  AnatomicalPins,
  FacialAnalysisResult,
  RatioMetric,
  SavedFacialReport,
  UserProfile,
} from '../types/face';
import { getPersonalizedHighlights } from '../utils/improvementCoach';
import { ActionPlanTab } from './ActionPlanTab';
import { CompareTab } from './CompareTab';
import { RatioCard } from './RatioCard';
import { TrackerTab } from './TrackerTab';

export type AnalyticsTabId = 'summary' | 'ratios' | 'plan' | 'tracker' | 'compare';

interface AnalyticsPanelProps {
  analysis: FacialAnalysisResult | null;
  pins: AnatomicalPins | null;
  profile: UserProfile;
  onOpenProfile: () => void;
  activeTab: AnalyticsTabId;
  onTabChange: (tab: AnalyticsTabId) => void;
  reports: SavedFacialReport[];
  currentThumbnail?: string;
  compareAId: string;
  compareBId: string;
  onCompareAChange: (id: string) => void;
  onCompareBChange: (id: string) => void;
  onToggleBaseline: (reportId: string) => void;
  onSaveCurrentClick: () => void;
  onLoadReportOnCanvas: (report: SavedFacialReport) => void;
  onOpenSavedReport: (report: SavedFacialReport) => void;
  onCompareReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
  onImportReports: (imported: SavedFacialReport[]) => void;
  onSeedSampleWeek: () => void;
}

type CategoryFilter = 'all' | RatioMetric['category'];

const TOP_SUMMARY_IDS = new Set([
  'facial-golden-index',
  'jaw-to-cheek',
  'mouth-to-nose',
  'eye-spacing-ratio',
  'canthal-tilt',
  'lip-balance',
]);

const GOAL_LABEL: Record<UserProfile['focusGoal'], string> = {
  balance: 'Overall Balance',
  jawline: 'Jawline & Posture',
  symmetry: 'Symmetry & Habits',
  consistency: 'Daily Progress',
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  analysis,
  pins,
  profile,
  onOpenProfile,
  activeTab,
  onTabChange,
  reports,
  currentThumbnail,
  compareAId,
  compareBId,
  onCompareAChange,
  onCompareBChange,
  onToggleBaseline,
  onSaveCurrentClick,
  onLoadReportOnCanvas,
  onOpenSavedReport,
  onCompareReport,
  onDeleteReport,
  onImportReports,
  onSeedSampleWeek,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const tabs: Array<{
    id: AnalyticsTabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'summary', label: 'Summary', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'ratios', label: 'Ratios', icon: <Ruler className="h-3.5 w-3.5" /> },
    { id: 'plan', label: 'Action Plan', icon: <ListChecks className="h-3.5 w-3.5" /> },
    {
      id: 'tracker',
      label: 'Daily Log',
      icon: <CalendarDays className="h-3.5 w-3.5" />,
      badge: reports.length > 0 ? reports.length : undefined,
    },
    {
      id: 'compare',
      label: 'Compare',
      icon: <GitCompareArrows className="h-3.5 w-3.5" />,
    },
  ];

  const needsActiveFace = activeTab === 'summary' || activeTab === 'ratios';

  const summaryRatios =
    analysis?.ratios.filter((r) => TOP_SUMMARY_IDS.has(r.id)) ?? [];

  const filteredRatios =
    analysis && categoryFilter === 'all'
      ? analysis.ratios
      : analysis?.ratios.filter((r) => r.category === categoryFilter) ?? [];

  const highlights = useMemo(
    () => (analysis ? getPersonalizedHighlights(analysis) : null),
    [analysis]
  );

  // Baseline comparison (pinned baseline or oldest saved report)
  const baselineReport = useMemo(() => {
    if (reports.length === 0) return null;
    if (profile.baselineReportId) {
      const pinned = reports.find((r) => r.id === profile.baselineReportId);
      if (pinned) return pinned;
    }
    return [...reports].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  }, [reports, profile.baselineReportId]);

  const harmonyVsBaseline =
    analysis && baselineReport
      ? analysis.overallHarmonyScore - baselineReport.analysis.overallHarmonyScore
      : null;
  const symmetryVsBaseline =
    analysis && baselineReport
      ? analysis.symmetry.overallScore - baselineReport.analysis.symmetry.overallScore
      : null;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0a0e16]">
      {/* Segmented 5-Tab Bar */}
      <div className="border-b border-white/[0.06] bg-[#0d121d] p-2">
        <div className="flex items-center gap-1 rounded-xl bg-[#070a10] p-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'bg-slate-800/95 text-amber-300 shadow-sm ring-1 ring-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] leading-none text-amber-300 tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {needsActiveFace && (!analysis || !pins) ? (
          <div className="flex h-full min-h-[340px] flex-col items-center justify-center p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.06] bg-slate-900/70 text-slate-500">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-200">
              {profile.name ? `Ready when you are, ${profile.name}` : 'Ready for Analysis'}
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
              Upload a photo, use your camera, or try the sample face to see your harmony
              score, personal strengths, and tailored action plan.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
              >
                <User className="h-3.5 w-3.5 text-amber-300" />
                {profile.name ? 'Edit Profile' : 'Personalize Profile'}
              </button>
              {reports.length > 0 && (
                <button
                  onClick={() => onTabChange('tracker')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-400/20"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Daily Log ({reports.length})
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {analysis && needsActiveFace && analysis.pose.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <div className="flex items-center gap-2 font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Photo Angle Tip
                </div>
                <p className="mt-1 text-amber-200/90">{analysis.pose.warnings[0]}</p>
              </div>
            )}

            {activeTab === 'summary' && analysis && (
              <>
                {/* Personalized Greeting & Baseline Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-slate-900/50 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      {profile.name
                        ? `${profile.name}'s Personal Snapshot`
                        : 'Your Personal Snapshot'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Goal: <span className="text-amber-300">{GOAL_LABEL[profile.focusGoal]}</span>
                      {baselineReport && harmonyVsBaseline !== null && symmetryVsBaseline !== null && (
                        <span className="ml-2 font-mono text-[10px] text-slate-300 tabular-nums">
                          · vs. {baselineReport.dateKey}:{' '}
                          <span
                            className={
                              harmonyVsBaseline >= 0 ? 'text-emerald-300' : 'text-rose-300'
                            }
                          >
                            {harmonyVsBaseline >= 0 ? '+' : ''}
                            {harmonyVsBaseline} Harm
                          </span>{' '}
                          /{' '}
                          <span
                            className={
                              symmetryVsBaseline >= 0 ? 'text-sky-300' : 'text-rose-300'
                            }
                          >
                            {symmetryVsBaseline >= 0 ? '+' : ''}
                            {symmetryVsBaseline}% Sym
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={onOpenProfile}
                    className="shrink-0 rounded-lg border border-white/[0.08] bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700"
                  >
                    {profile.name ? 'Edit Goal' : 'Personalize'}
                  </button>
                </div>

                {/* Hero Harmony Ring + Quick Stats */}
                <div className="studio-card rounded-2xl p-4">
                  <div className="flex flex-col items-center gap-4 sm:flex-row">
                    <HarmonyRing score={analysis.overallHarmonyScore} />

                    <div className="grid w-full flex-1 grid-cols-3 gap-2">
                      <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-2.5 text-center">
                        <div className="text-[10px] font-medium text-slate-400">
                          Symmetry
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-emerald-300 tabular-nums">
                          {analysis.symmetry.overallScore}%
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-2.5 text-center">
                        <div className="text-[10px] font-medium text-slate-400">
                          Golden φ
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                          {analysis.goldenRatioIndex}%
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-2.5 text-center">
                        <div className="text-[10px] font-medium text-slate-400">
                          Shape
                        </div>
                        <div className="mt-1 font-mono text-base font-bold text-violet-300">
                          {analysis.faceShape.shape}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3.5 border-t border-white/[0.05] pt-3 text-xs leading-relaxed text-slate-400">
                    <strong className="text-slate-200">
                      {analysis.faceShape.shape} silhouette:
                    </strong>{' '}
                    {analysis.faceShape.summary}
                  </p>

                  {/* Facial Thirds Bar with Ideal 33/66 Tick Marks */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        Vertical Thirds (Forehead · Midface · Jaw)
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Ideal: 33% each
                      </span>
                    </div>
                    <div className="relative flex h-7 w-full overflow-hidden rounded-lg border border-white/[0.08] font-mono text-[11px] font-semibold tabular-nums">
                      <div
                        style={{ width: `${analysis.thirds.upperPct}%` }}
                        className="flex items-center justify-center bg-amber-400/25 text-amber-200"
                      >
                        {analysis.thirds.upperPct.toFixed(0)}%
                      </div>
                      <div
                        style={{ width: `${analysis.thirds.middlePct}%` }}
                        className="flex items-center justify-center border-x border-slate-950/80 bg-sky-400/25 text-sky-200"
                      >
                        {analysis.thirds.middlePct.toFixed(0)}%
                      </div>
                      <div
                        style={{ width: `${analysis.thirds.lowerPct}%` }}
                        className="flex items-center justify-center bg-emerald-400/25 text-emerald-200"
                      >
                        {analysis.thirds.lowerPct.toFixed(0)}%
                      </div>
                      <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px border-l border-dashed border-white/35" />
                      <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px border-l border-dashed border-white/35" />
                    </div>
                  </div>
                </div>

                {/* Personalized Standout Strengths & Focus Opportunities */}
                {highlights && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="studio-card rounded-xl p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <Award className="h-3.5 w-3.5" />
                        Your Standout Strengths
                      </div>
                      <ul className="mt-2 space-y-2">
                        {highlights.strengths.map((item) => (
                          <li key={item.label} className="text-xs">
                            <div className="font-medium text-slate-100">{item.label}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {item.detail}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="studio-card rounded-xl p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Target className="h-3.5 w-3.5" />
                        Focus Opportunities
                      </div>
                      <ul className="mt-2 space-y-2">
                        {highlights.opportunities.map((item) => (
                          <li key={item.label} className="text-xs">
                            <div className="font-medium text-slate-100">{item.label}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {item.detail}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Action Plan Callout */}
                <button
                  type="button"
                  onClick={() => onTabChange('plan')}
                  className="flex w-full items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-left transition hover:bg-emerald-400/15"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-300">
                      <ListChecks className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-emerald-200">
                        {profile.name
                          ? `${profile.name}'s Daily Action & Prep Plan`
                          : 'Your Daily Action & Prep Plan'}
                      </div>
                      <div className="text-[11px] text-emerald-200/75">
                        Tailored posture, de-puffing, framing &amp; photo checklist
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-300">Open →</span>
                </button>

                {/* Top 6 Easy-to-Read Ratios */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Key Proportions
                    </h3>
                    <button
                      onClick={() => onTabChange('ratios')}
                      className="text-xs font-medium text-amber-300 transition hover:text-amber-200"
                    >
                      All {analysis.ratios.length} measurements →
                    </button>
                  </div>
                  <div className="grid gap-2.5">
                    {summaryRatios.map((m) => (
                      <RatioCard key={m.id} metric={m} />
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'ratios' && analysis && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${analysis.ratios.length})` },
                      { id: 'golden', label: 'Golden Ratio' },
                      { id: 'structure', label: 'Face Frame' },
                      { id: 'eyes', label: 'Eyes & Brows' },
                      { id: 'lowerFace', label: 'Nose & Lips' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setCategoryFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        categoryFilter === f.id
                          ? 'bg-slate-100 text-slate-950'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="grid gap-2.5">
                  {filteredRatios.map((metric) => (
                    <RatioCard key={metric.id} metric={metric} />
                  ))}
                </div>

                <div className="studio-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Horizontal Width Balance (Fifths)
                    </h3>
                    <span className="font-mono text-xs text-sky-300 tabular-nums">
                      {analysis.fifths.balanceScore}/100
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Ideally your face width spans 5 equal eye widths (~20% each).
                  </p>
                  <div className="mt-3 grid grid-cols-5 gap-1.5 text-center">
                    {analysis.fifths.segmentsPct.map((pct, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-white/[0.06] bg-slate-900/60 p-2"
                      >
                        <div className="truncate text-[10px] text-slate-400">
                          {analysis.fifths.labels[idx]}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                          {pct.toFixed(0)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="studio-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Symmetry by Feature
                    </h3>
                    <span className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                      {analysis.symmetry.overallScore}%
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {analysis.symmetry.regions.map((reg) => (
                      <div key={reg.region}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">{reg.region}</span>
                          <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                            {reg.score}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-400/80 transition-all"
                            style={{ width: `${reg.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'plan' && (
              <ActionPlanTab analysis={analysis} profile={profile} />
            )}

            {activeTab === 'tracker' && (
              <TrackerTab
                reports={reports}
                hasActiveAnalysis={Boolean(analysis)}
                baselineReportId={profile.baselineReportId}
                onToggleBaseline={onToggleBaseline}
                onSaveCurrentClick={onSaveCurrentClick}
                onLoadReportOnCanvas={onLoadReportOnCanvas}
                onOpenFullReport={onOpenSavedReport}
                onCompareReport={onCompareReport}
                onDeleteReport={onDeleteReport}
                onImportReports={onImportReports}
                onSeedSampleWeek={onSeedSampleWeek}
              />
            )}

            {activeTab === 'compare' && (
              <CompareTab
                reports={reports}
                currentAnalysis={analysis}
                currentThumbnail={currentThumbnail}
                selectedAId={compareAId}
                selectedBId={compareBId}
                onSelectA={onCompareAChange}
                onSelectB={onCompareBChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

const HarmonyRing: React.FC<{ score: number }> = ({ score }) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="7"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="url(#harmonyGrad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500"
        />
        <defs>
          <linearGradient id="harmonyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold leading-none text-white tabular-nums">
          {score}
        </span>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
          Harmony
        </span>
      </div>
    </div>
  );
};
