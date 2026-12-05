import React, { useEffect, useState } from 'react';
import { Calendar, Check, FilePlus2, Tag, X } from 'lucide-react';
import type { FacialAnalysisResult } from '../types/face';
import { getLocalDateKey } from '../utils/reportStorage';

interface SaveReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: FacialAnalysisResult | null;
  isDemoMode: boolean;
  onSave: (payload: {
    title: string;
    dateKey: string;
    notes: string;
    tags: string[];
  }) => void;
}

const PRESET_TAGS = [
  'Morning',
  'Evening',
  'Eye-Level',
  '2x Zoom',
  'Neutral',
  'Posture',
  'Baseline',
];

export const SaveReportModal: React.FC<SaveReportModalProps> = ({
  isOpen,
  onClose,
  analysis,
  isDemoMode,
  onSave,
}) => {
  const [dateKey, setDateKey] = useState(getLocalDateKey());
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>(['Eye-Level', 'Neutral']);

  useEffect(() => {
    if (!isOpen) return;
    const today = getLocalDateKey();
    setDateKey(today);
    setTitle(isDemoMode ? `Demo Calibration (${today})` : `Daily Check-In (${today})`);
    setNotes('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isDemoMode, onClose]);

  if (!isOpen || !analysis) return null;

  const toggleTag = (t: string) => {
    setTags((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ title, dateKey, notes, tags });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-[#0d111a] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FilePlus2 className="h-4 w-4 text-amber-300" />
            Save Daily Check-In Report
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
          {/* Metrics Snapshot */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
            <div>
              <div className="text-[10px] text-slate-400">Harmony</div>
              <div className="mt-0.5 font-mono text-base font-bold text-amber-300">
                {analysis.overallHarmonyScore}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Golden φ</div>
              <div className="mt-0.5 font-mono text-base font-bold text-emerald-300">
                {analysis.goldenRatioIndex}%
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Symmetry</div>
              <div className="mt-0.5 font-mono text-base font-bold text-sky-300">
                {analysis.symmetry.overallScore}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-300">
                Report Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Morning Check-In"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 font-medium text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Check-In Date
              </label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 font-medium text-slate-300">
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              Session Conditions (for fair day-to-day comparison)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_TAGS.map((t) => {
                const active = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTag(t)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-300">
              Notes (lighting, camera distance, grooming, posture)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Window light, 2x lens, relaxed jaw..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-4 py-3">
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
            Save to Daily Log
          </button>
        </div>
      </form>
    </div>
  );
};
