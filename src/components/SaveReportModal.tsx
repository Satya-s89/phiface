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
    setTitle(isDemoMode ? `Sample Check-In (${today})` : `Daily Check-In (${today})`);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
            <FilePlus2 className="h-4 w-4 text-[#5f747d]" />
            Save Daily Check-In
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
          <div className="grid grid-cols-3 gap-2 rounded border border-slate-200 bg-[#f8f9fa] p-3 text-center">
            <div>
              <div className="text-[10px] uppercase text-[#68737d]">Harmony</div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#181c22]">
                {analysis.overallHarmonyScore}%
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#68737d]">Golden φ</div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#181c22]">
                {analysis.goldenRatioIndex}%
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#68737d]">Symmetry</div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#181c22]">
                {analysis.symmetry.overallScore}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[#181c22]">
                Report Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Morning Check-In"
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none focus:border-[#5f747d]"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 font-medium text-[#181c22]">
                <Calendar className="h-3.5 w-3.5 text-[#68737d]" />
                Date
              </label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#181c22] outline-none focus:border-[#5f747d]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 font-medium text-[#181c22]">
              <Tag className="h-3.5 w-3.5 text-[#68737d]" />
              Session Conditions
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_TAGS.map((t) => {
                const active = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTag(t)}
                    className={`rounded border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-[#181c22] bg-[#181c22] text-white'
                        : 'border-slate-200 bg-slate-50 text-[#68737d] hover:border-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-[#181c22]">
              Notes (lighting, camera distance, grooming)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Window light, 2x zoom, relaxed jaw..."
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22] outline-none focus:border-[#5f747d]"
            />
          </div>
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
            Save to Daily Log
          </button>
        </div>
      </form>
    </div>
  );
};
