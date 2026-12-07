import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Droplets,
  Scissors,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type {
  FacialAnalysisResult,
  ImageDiagnostics,
  UserProfile,
} from '../types/face';
import {
  DAILY_PREP_HABITS,
  generateImprovementPlan,
  loadTodayHabits,
  saveTodayHabits,
  type ImprovementRecommendation,
} from '../utils/improvementCoach';
import { getLocalDateKey } from '../utils/reportStorage';

interface ActionPlanTabProps {
  analysis: FacialAnalysisResult | null;
  diagnostics?: ImageDiagnostics | null;
  profile: UserProfile;
  onActivityLogged?: () => void;
}

const CATEGORY_ICON: Record<ImprovementRecommendation['category'], React.ReactNode> = {
  photoPrep: <Camera className="h-4 w-4 text-[#5f747d]" />,
  posture: <UserCheck className="h-4 w-4 text-[#5f747d]" />,
  lifestyle: <Droplets className="h-4 w-4 text-[#5f747d]" />,
  grooming: <Scissors className="h-4 w-4 text-[#5f747d]" />,
};

const PRIORITY_STYLE: Record<
  ImprovementRecommendation['priority'],
  { label: string; cls: string }
> = {
  high: {
    label: 'PRIORITY FOCUS',
    cls: 'border-[#5f747d]/35 bg-[#7f939c]/15 text-[#181c22]',
  },
  medium: {
    label: 'RECOMMENDED',
    cls: 'border-slate-200 bg-slate-100 text-[#5f747d]',
  },
  maintain: {
    label: 'OPTIMAL',
    cls: 'border-slate-200 bg-slate-50 text-[#68737d]',
  },
};

export const ActionPlanTab: React.FC<ActionPlanTabProps> = ({
  analysis,
  diagnostics,
  profile,
  onActivityLogged,
}) => {
  const todayKey = getLocalDateKey();
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    loadTodayHabits(todayKey)
  );

  const toggleHabit = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      saveTodayHabits(next, todayKey);
      if (next.length > 0 && onActivityLogged) {
        onActivityLogged();
      }
      return next;
    });
  };

  const completionPct = Math.round(
    (checkedIds.length / DAILY_PREP_HABITS.length) * 100
  );

  const recommendations = useMemo(
    () =>
      analysis
        ? generateImprovementPlan(analysis, profile, diagnostics)
        : [],
    [analysis, profile, diagnostics]
  );

  return (
    <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-3.5 lg:grid-cols-12">
      {/* Left: Daily Preparation Checklist */}
      <div className="bento-card rounded-md p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#5f747d]" />
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#181c22]">
                TODAY&apos;S PREPARATION CHECKLIST
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#68737d]">
              Daily habits for posture, de-puffing, symmetry, and consistent photos
            </p>
          </div>
          <span className="rounded bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-[#181c22] tabular-nums">
            {checkedIds.length}/{DAILY_PREP_HABITS.length}
          </span>
        </div>

        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e6eaec]">
          <div
            className="h-full rounded-full bg-[#7f939c] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="mt-4 space-y-2">
          {DAILY_PREP_HABITS.map((habit) => {
            const done = checkedIds.includes(habit.id);
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => toggleHabit(habit.id)}
                className={`flex w-full items-start gap-3 rounded border p-3 text-left transition ${
                  done
                    ? 'border-[#7f939c]/40 bg-[#f2f5f6]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                    done
                      ? 'border-[#181c22] bg-[#181c22] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {done && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-xs font-semibold ${
                      done ? 'text-[#68737d] line-through' : 'text-[#181c22]'
                    }`}
                  >
                    {habit.label}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-[#68737d]">
                    {habit.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Personalized Recommendations */}
      <div className="space-y-3.5 lg:col-span-7">
        {!analysis ? (
          <div className="bento-card rounded-md p-8 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#5f747d]" />
            <h4 className="mt-2.5 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
              Upload a Photo for Your Personal Plan
            </h4>
            <p className="mt-1 text-xs text-[#68737d]">
              Once your face is analyzed, tailored styling, posture, symmetry, and photo
              preparation steps will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#181c22]">
                {profile.name
                  ? `TAILORED PLAN FOR ${profile.name.toUpperCase()}`
                  : 'TAILORED PLAN FROM YOUR SCAN'}
              </h3>
              <span className="font-mono text-[11px] text-[#68737d]">
                {analysis.faceShape.shape} · {analysis.overallHarmonyScore}%
              </span>
            </div>

            {recommendations.map((rec) => {
              const p = PRIORITY_STYLE[rec.priority];
              return (
                <div key={rec.id} className="bento-card rounded-md p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50">
                        {CATEGORY_ICON[rec.category]}
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#181c22]">
                          {rec.title}
                        </h4>
                        <p className="mt-0.5 font-mono text-[10px] text-[#68737d]">
                          {rec.metricContext}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${p.cls}`}
                    >
                      {p.label}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                    {rec.whyItMatters}
                  </p>

                  <ul className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5">
                    {rec.whatToDo.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#68737d]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7f939c]" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};
