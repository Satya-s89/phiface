import React, { useEffect, useState } from 'react';
import { Check, Sparkles, User, X } from 'lucide-react';
import type {
  FocusGoal,
  SavedFacialReport,
  StylePreference,
  UserProfile,
} from '../types/face';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  reports: SavedFacialReport[];
  onSave: (next: UserProfile) => void;
}

const GOAL_OPTIONS: Array<{ id: FocusGoal; label: string; desc: string }> = [
  {
    id: 'balance',
    label: 'Overall Balance',
    desc: 'Hair, framing, and proportions',
  },
  {
    id: 'jawline',
    label: 'Jawline & Posture',
    desc: 'Definition, neck alignment, de-bloating',
  },
  {
    id: 'symmetry',
    label: 'Symmetry & Habits',
    desc: 'Left-right balance & sleep posture',
  },
  {
    id: 'consistency',
    label: 'Daily Progress',
    desc: 'Consistent check-ins & comparison',
  },
];

const STYLE_OPTIONS: Array<{ id: StylePreference; label: string }> = [
  { id: 'natural', label: 'Natural & Minimal' },
  { id: 'structured', label: 'Sharp & Structured' },
  { id: 'soft', label: 'Soft & Balanced' },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  reports,
  onSave,
}) => {
  const [name, setName] = useState(profile.name);
  const [focusGoal, setFocusGoal] = useState<FocusGoal>(profile.focusGoal);
  const [stylePreference, setStylePreference] = useState<StylePreference>(
    profile.stylePreference
  );
  const [baselineReportId, setBaselineReportId] = useState<string>(
    profile.baselineReportId ?? ''
  );

  useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setFocusGoal(profile.focusGoal);
    setStylePreference(profile.stylePreference);
    setBaselineReportId(profile.baselineReportId ?? '');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, profile, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      focusGoal,
      stylePreference,
      baselineReportId: baselineReportId || null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d121c] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <User className="h-4 w-4 text-amber-300" />
            Personalize Your Experience
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 text-xs">
          <div>
            <label className="mb-1.5 block font-medium text-slate-300">
              Your Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Alex"
              maxLength={32}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 font-medium text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              What matters most to you?
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GOAL_OPTIONS.map((g) => {
                const active = focusGoal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFocusGoal(g.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-amber-400/50 bg-amber-400/12 text-amber-200'
                        : 'border-white/[0.06] bg-slate-900/60 text-slate-300 hover:border-white/[0.12]'
                    }`}
                  >
                    <div className="font-semibold">{g.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {g.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-medium text-slate-300">
              Preferred Grooming &amp; Framing Style
            </label>
            <div className="grid grid-cols-3 gap-2">
              {STYLE_OPTIONS.map((s) => {
                const active = stylePreference === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStylePreference(s.id)}
                    className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-medium transition ${
                      active
                        ? 'border-emerald-400/50 bg-emerald-400/12 text-emerald-200'
                        : 'border-white/[0.06] bg-slate-900/60 text-slate-300 hover:border-white/[0.12]'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {reports.length > 0 && (
            <div>
              <label className="mb-1.5 block font-medium text-slate-300">
                Baseline Check-In (for automatic progress deltas)
              </label>
              <select
                value={baselineReportId}
                onChange={(e) => setBaselineReportId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              >
                <option value="">Oldest saved check-in (default)</option>
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.dateKey} · {r.title} ({r.analysis.overallHarmonyScore}/100)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            <Check className="h-3.5 w-3.5" />
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
};
