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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
            <User className="h-4 w-4 text-[#5f747d]" />
            Personalize Profile
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#68737d] transition hover:bg-slate-100 hover:text-[#181c22]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          <div>
            <label className="mb-1.5 block font-medium text-[#181c22]">
              Your Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Alex"
              maxLength={32}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none focus:border-[#5f747d]"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 font-medium text-[#181c22]">
              <Sparkles className="h-3.5 w-3.5 text-[#5f747d]" />
              Primary Focus Goal
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GOAL_OPTIONS.map((g) => {
                const active = focusGoal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFocusGoal(g.id)}
                    className={`rounded border p-2.5 text-left transition ${
                      active
                        ? 'border-[#181c22] bg-[#f2f5f6] text-[#181c22]'
                        : 'border-slate-200 bg-white text-[#68737d] hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-[#181c22]">{g.label}</div>
                    <div className="mt-0.5 text-[10px] text-[#68737d]">
                      {g.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-medium text-[#181c22]">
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
                    className={`rounded border px-2.5 py-2 text-center text-[11px] font-medium transition ${
                      active
                        ? 'border-[#181c22] bg-[#181c22] text-white'
                        : 'border-slate-200 bg-white text-[#68737d] hover:border-slate-300'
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
              <label className="mb-1.5 block font-medium text-[#181c22]">
                Baseline Check-In
              </label>
              <select
                value={baselineReportId}
                onChange={(e) => setBaselineReportId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none"
              >
                <option value="">Oldest saved check-in (default)</option>
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.dateKey} · {r.title} ({r.analysis.overallHarmonyScore}%)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-4 py-3 sm:gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-medium text-[#68737d] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-4 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#181c22] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-4 sm:py-1.5"
          >
            <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            Save
          </button>
        </div>
      </form>
    </div>
  );
};
