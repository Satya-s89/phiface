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
import type { FacialAnalysisResult, UserProfile } from '../types/face';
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
  profile: UserProfile;
}

const CATEGORY_ICON: Record<ImprovementRecommendation['category'], React.ReactNode> = {
  photoPrep: <Camera className="h-4 w-4 text-sky-300" />,
  posture: <UserCheck className="h-4 w-4 text-amber-300" />,
  lifestyle: <Droplets className="h-4 w-4 text-emerald-300" />,
  grooming: <Scissors className="h-4 w-4 text-violet-300" />,
};

const PRIORITY_STYLE: Record<
  ImprovementRecommendation['priority'],
  { label: string; cls: string }
> = {
  high: {
    label: 'Priority Focus',
    cls: 'border-amber-400/30 bg-amber-400/12 text-amber-300',
  },
  medium: {
    label: 'Recommended',
    cls: 'border-sky-400/30 bg-sky-400/12 text-sky-300',
  },
  maintain: {
    label: 'On Track',
    cls: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-300',
  },
};

export const ActionPlanTab: React.FC<ActionPlanTabProps> = ({
  analysis,
  profile,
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
      return next;
    });
  };

  const completionPct = Math.round(
    (checkedIds.length / DAILY_PREP_HABITS.length) * 100
  );

  const recommendations = useMemo(
    () => (analysis ? generateImprovementPlan(analysis, profile) : []),
    [analysis, profile]
  );

  return (
    <div className="space-y-4">
      {/* Daily Preparation Checklist */}
      <div className="studio-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <h3 className="text-sm font-semibold text-white">
                Today&apos;s Preparation Checklist
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Simple daily habits for posture, de-puffing, symmetry, and consistent photos
            </p>
          </div>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
            {checkedIds.length}/{DAILY_PREP_HABITS.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/[0.05]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="mt-3.5 space-y-2">
          {DAILY_PREP_HABITS.map((habit) => {
            const done = checkedIds.includes(habit.id);
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => toggleHabit(habit.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition ${
                  done
                    ? 'border-emerald-400/30 bg-emerald-400/10'
                    : 'border-white/[0.06] bg-slate-900/55 hover:border-white/[0.12]'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                    done
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                      : 'border-slate-600 bg-slate-950'
                  }`}
                >
                  {done && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-xs font-semibold ${
                      done ? 'text-emerald-200 line-through opacity-85' : 'text-slate-100'
                    }`}
                  >
                    {habit.label}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    {habit.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Personalized Scan Recommendations */}
      {!analysis ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0d121c]/60 p-5 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-amber-300/70" />
          <h4 className="mt-2 text-xs font-semibold text-slate-200">
            Upload a Photo to Unlock Personalized Recommendations
          </h4>
          <p className="mt-1 text-[11px] text-slate-400">
            Once your face is scanned, tailored styling, posture, symmetry, and photo-prep
            advice based on your exact proportions will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {profile.name
                ? `Tailored Plan for ${profile.name}`
                : 'Tailored Plan From Your Scan'}
            </h3>
            <span className="text-[11px] text-slate-500">
              {analysis.faceShape.shape} · {analysis.overallHarmonyScore}/100
            </span>
          </div>

          {recommendations.map((rec) => {
            const p = PRIORITY_STYLE[rec.priority];
            return (
              <div key={rec.id} className="studio-card rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-slate-900/80">
                      {CATEGORY_ICON[rec.category]}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        {rec.title}
                      </h4>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {rec.metricContext}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${p.cls}`}
                  >
                    {p.label}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  {rec.whyItMatters}
                </p>

                <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.05] pt-2.5">
                  {rec.whatToDo.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-400"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300/80" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
