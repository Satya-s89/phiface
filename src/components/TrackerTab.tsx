import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  GitCompareArrows,
  Search,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type { SavedFacialReport } from '../types/face';
import { exportFileToDevice } from '../utils/persistentDb';
import {
  computeTrackingStats,
  exportReportsAsCsv,
  getLocalDateKey,
  getRatioValue,
} from '../utils/reportStorage';

interface TrackerTabProps {
  reports: SavedFacialReport[];
  activityDays: string[];
  bestStreak: number;
  storageLocationLabel: string;
  hasActiveAnalysis: boolean;
  baselineReportId: string | null;
  onDailyQuickCheckIn: () => void;
  onToggleBaseline: (reportId: string) => void;
  onSaveCurrentClick: () => void;
  onLoadReportOnCanvas: (report: SavedFacialReport) => void;
  onOpenFullReport: (report: SavedFacialReport) => void;
  onCompareReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
  onImportReports: (imported: SavedFacialReport[], importedActivityDays?: string[]) => void;
  onSeedSampleWeek: () => void;
}

type TrendMetricKey =
  | 'harmony'
  | 'symmetry'
  | 'golden'
  | 'canthal'
  | 'fwhr'
  | 'jawCheek'
  | 'midface'
  | 'thirdsBalance';

const TREND_METRICS: Array<{
  key: TrendMetricKey;
  label: string;
  unit: string;
  color: string;
  extract: (r: SavedFacialReport) => number;
}> = [
  {
    key: 'harmony',
    label: 'Harmony Score',
    unit: '%',
    color: '#5f747d',
    extract: (r) => r.analysis.overallHarmonyScore,
  },
  {
    key: 'symmetry',
    label: 'Facial Symmetry',
    unit: '%',
    color: '#3b5bdb',
    extract: (r) => r.analysis.symmetry.overallScore,
  },
  {
    key: 'golden',
    label: 'Golden Ratio',
    unit: '%',
    color: '#181c22',
    extract: (r) => r.analysis.goldenRatioIndex,
  },
  {
    key: 'canthal',
    label: 'Eye Tilt',
    unit: '°',
    color: '#5f747d',
    extract: (r) =>
      (r.analysis.canthalTiltLeftDeg + r.analysis.canthalTiltRightDeg) / 2,
  },
  {
    key: 'fwhr',
    label: 'Face Breadth',
    unit: ':1',
    color: '#5f747d',
    extract: (r) => getRatioValue(r.analysis, 'fwhr') ?? 0,
  },
  {
    key: 'jawCheek',
    label: 'Jaw : Cheek',
    unit: ':1',
    color: '#5f747d',
    extract: (r) => getRatioValue(r.analysis, 'jaw-to-cheek') ?? 0,
  },
  {
    key: 'midface',
    label: 'Midface Ratio',
    unit: ':1',
    color: '#5f747d',
    extract: (r) => getRatioValue(r.analysis, 'midface-ratio') ?? 0,
  },
  {
    key: 'thirdsBalance',
    label: 'Thirds Balance',
    unit: '%',
    color: '#5f747d',
    extract: (r) => r.analysis.thirds.balanceScore,
  },
];

export const TrackerTab: React.FC<TrackerTabProps> = ({
  reports,
  activityDays,
  bestStreak,
  storageLocationLabel,
  hasActiveAnalysis,
  baselineReportId,
  onDailyQuickCheckIn,
  onToggleBaseline,
  onSaveCurrentClick,
  onLoadReportOnCanvas,
  onOpenFullReport,
  onCompareReport,
  onDeleteReport,
  onImportReports,
  onSeedSampleWeek,
}) => {
  const importRef = useRef<HTMLInputElement>(null);
  const [selectedMetricKey, setSelectedMetricKey] =
    useState<TrendMetricKey>('harmony');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const stats = useMemo(
    () => computeTrackingStats(reports, activityDays, bestStreak),
    [reports, activityDays, bestStreak]
  );

  const ascReports = useMemo(
    () => [...reports].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.dateKey.includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [reports, query]);

  const activeMetric =
    TREND_METRICS.find((m) => m.key === selectedMetricKey) ?? TREND_METRICS[0];

  const last14Days = useMemo(() => {
    const days: Array<{ dateKey: string; label: string; logged: boolean }> = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getLocalDateKey(d);
      days.push({
        dateKey: key,
        label: String(d.getDate()),
        logged: stats.activeDaySet.has(key),
      });
    }
    return days;
  }, [stats.activeDaySet]);

  const handleExportCsv = async () => {
    const csv = exportReportsAsCsv(reports);
    const filename = `phiface-daily-log-${getLocalDateKey()}.csv`;
    const res = await exportFileToDevice(filename, csv, 'text/csv;charset=utf-8;');
    setImportFeedback(
      res.method === 'android-documents'
        ? `Exported CSV to phone ${res.savedPath}`
        : `Downloaded ${filename}`
    );
  };

  const handleExportJsonBackup = async () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activityDays,
      bestStreak: stats.bestStreak,
      reports,
    };
    const filename = `phiface-backup-${getLocalDateKey()}.json`;
    const res = await exportFileToDevice(
      filename,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    setImportFeedback(
      res.method === 'android-documents'
        ? `Saved full backup to phone ${res.savedPath}`
        : `Downloaded ${filename}`
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidateReports = Array.isArray(parsed)
          ? parsed
          : parsed && Array.isArray(parsed.reports)
            ? parsed.reports
            : null;
        const candidateDays: string[] | undefined =
          parsed && !Array.isArray(parsed) && Array.isArray(parsed.activityDays)
            ? parsed.activityDays.filter((d: unknown): d is string => typeof d === 'string')
            : undefined;

        if (candidateReports) {
          const valid = candidateReports.filter(
            (item: SavedFacialReport) => item && item.id && item.analysis && item.pins
          );
          if (valid.length === 0 && (!candidateDays || candidateDays.length === 0)) {
            setImportFeedback('No valid report or streak entries found in that JSON file.');
          } else {
            onImportReports(valid, candidateDays);
            setImportFeedback(`Restored ${valid.length} check-in(s) into device storage.`);
          }
        } else {
          setImportFeedback('Invalid backup format: select a PhiFace JSON backup file.');
        }
      } catch {
        setImportFeedback('Could not parse JSON file. Please select a valid backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const chartData = useMemo(() => {
    const values = ascReports.map((r) => ({
      report: r,
      val: activeMetric.extract(r),
    }));
    if (values.length === 0) return null;
    const rawMin = Math.min(...values.map((v) => v.val));
    const rawMax = Math.max(...values.map((v) => v.val));
    const pad = Math.max((rawMax - rawMin) * 0.22, 0.5);
    const min = rawMin - pad;
    const max = rawMax + pad;
    const avg = values.reduce((s, v) => s + v.val, 0) / values.length;
    return { values, min, max, avg };
  }, [ascReports, activeMetric]);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-3.5">
      <input
        ref={importRef}
        type="file"
        accept="application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Header Action Bar */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-2 rounded-md p-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#181c22]">
            DAILY PROGRESS &amp; CHECK-IN LOG
          </h3>
          <p className="mt-0.5 text-xs text-[#68737d]">
            Scans, daily habits, and saved check-ins automatically update your streak
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!stats.checkedInToday && (
            <button
              onClick={onDailyQuickCheckIn}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#3b5bdb] px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 sm:min-h-0 sm:rounded sm:px-3 sm:py-1.5"
            >
              <CheckCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              Mark Today Active
            </button>
          )}
          {hasActiveAnalysis && (
            <button
              onClick={onSaveCurrentClick}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#181c22] px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-3 sm:py-1.5"
            >
              <CalendarCheck className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              Save Today&apos;s Check-In
            </button>
          )}
          {reports.length === 0 && (
            <button
              onClick={onSeedSampleWeek}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-3 sm:py-1.5"
            >
              <Sparkles className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
              Load 7-Day Sample Log
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="bento-card rounded-md p-4">
          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              DAY STREAK
            </span>
            <span className="font-mono text-[9.5px] text-[#5f747d]">
              Best {stats.bestStreak}d
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-medium text-[#181c22] tabular-nums">
            <span>{stats.currentStreak}</span>
            <span className="text-xs text-[#68737d]">days</span>
          </div>
          <div className="mt-1 text-[10.5px] font-medium text-[#3b5bdb]">
            {stats.checkedInToday ? 'Today logged' : 'Check in today to extend'}
          </div>
        </div>
        <div className="bento-card rounded-md p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            TOTAL CHECK-INS
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#181c22] tabular-nums">
            {stats.totalReports}
            <span className="ml-1 text-xs text-[#68737d]">({stats.uniqueDays}d)</span>
          </div>
        </div>
        <div className="bento-card rounded-md p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            HARMONY SHIFT
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#181c22] tabular-nums">
            {stats.harmonyDeltaFromFirst === null
              ? '—'
              : `${stats.harmonyDeltaFromFirst >= 0 ? '+' : ''}${stats.harmonyDeltaFromFirst}%`}
          </div>
        </div>
        <div className="bento-card rounded-md p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#68737d]">
            SYMMETRY SHIFT
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#181c22] tabular-nums">
            {stats.symmetryDeltaFromFirst === null
              ? '—'
              : `${stats.symmetryDeltaFromFirst >= 0 ? '+' : ''}${stats.symmetryDeltaFromFirst}%`}
          </div>
        </div>
      </div>

      {/* 14-Day Grid & Trend Chart */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <div className="bento-card rounded-md p-4 lg:col-span-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#181c22]">
              LAST 14 DAYS
            </span>
            <span className="text-[11px] text-[#68737d] tabular-nums">
              {last14Days.filter((d) => d.logged).length}/14 logged
            </span>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {last14Days.map((day) => (
              <div
                key={day.dateKey}
                title={`${day.dateKey}: ${day.logged ? 'Logged' : 'No entry'}`}
                className={`flex h-8 items-center justify-center rounded-[2px] font-mono text-[11px] ${
                  day.logged
                    ? 'bg-[#6b7f88] font-semibold text-white'
                    : 'bg-[#f1f3f5] text-[#68737d]'
                }`}
              >
                {day.label}
              </div>
            ))}
          </div>
        </div>

        {reports.length > 0 && chartData && (
          <div className="bento-card rounded-md p-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#181c22]">
                <TrendingUp className="h-4 w-4 text-[#5f747d]" />
                METRIC TREND OVER TIME
              </div>
              <select
                value={selectedMetricKey}
                onChange={(e) =>
                  setSelectedMetricKey(e.target.value as TrendMetricKey)
                }
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-[#181c22] outline-none"
              >
                {TREND_METRICS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              <TrendSvgChart
                points={chartData.values}
                min={chartData.min}
                max={chartData.max}
                avg={chartData.avg}
                color={activeMetric.color}
                unit={activeMetric.unit}
                hoveredIdx={hoveredIdx}
                onHover={setHoveredIdx}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#68737d]">
              <span>
                Average:{' '}
                <strong className="font-mono text-[#181c22]">
                  {chartData.avg.toFixed(2)}
                  {activeMetric.unit}
                </strong>
              </span>
              {hoveredIdx !== null && chartData.values[hoveredIdx] ? (
                <span className="font-mono text-[#181c22]">
                  {chartData.values[hoveredIdx].report.dateKey} ·{' '}
                  {chartData.values[hoveredIdx].val.toFixed(2)}
                  {activeMetric.unit} ({chartData.values[hoveredIdx].report.title})
                </span>
              ) : (
                <span>Hover any point to inspect check-in</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Persistent Storage Status Bar */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-2 rounded-md px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#181c22]">
          <Database className="h-4 w-4 shrink-0 text-[#3b5bdb]" />
          <span>
            Auto-saved locally in <strong>{storageLocationLabel}</strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#68737d]">
          {stats.uniqueDays} active day(s) · {reports.length} report(s)
        </span>
      </div>

      {/* Filter & Backup Bar */}
      {importFeedback && (
        <div className="flex items-center justify-between rounded border border-slate-300 bg-white px-3 py-2 text-xs text-[#181c22]">
          <span>{importFeedback}</span>
          <button
            onClick={() => setImportFeedback(null)}
            className="font-medium text-[#5f747d] hover:text-[#181c22]"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full flex-1 sm:w-auto sm:min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#68737d]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter reports by date, note, or tag..."
            className="w-full rounded border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-[#181c22] placeholder:text-[#68737d] outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-1.5">
          {reports.length > 0 && (
            <>
              <button
                onClick={() => void handleExportCsv()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5 sm:text-[11px]"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
                CSV
              </button>
              <button
                onClick={() => void handleExportJsonBackup()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5 sm:text-[11px]"
              >
                <Download className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
                Backup
              </button>
            </>
          )}
          <button
            onClick={() => importRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5 sm:text-[11px]"
          >
            <Upload className="h-3.5 w-3.5 text-[#5f747d]" />
            Import
          </button>
        </div>
      </div>

      {/* Saved Reports List */}
      {filteredReports.length === 0 ? (
        <div className="bento-card rounded-md p-8 text-center text-xs text-[#68737d]">
          {reports.length === 0
            ? 'No saved check-ins yet. Upload a photo or load the Sample Face, then click "Save Check-In" to begin tracking.'
            : 'No reports match your filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filteredReports.map((rep) => (
            <div
              key={rep.id}
              className="bento-card flex items-center gap-3 rounded-md p-3.5"
            >
              <div className="h-16 w-14 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-100">
                {rep.thumbnailDataUrl ? (
                  <img
                    src={rep.thumbnailDataUrl}
                    alt={rep.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-[#68737d]">
                    {rep.isDemo ? 'SAMPLE' : 'SCAN'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10.5px] font-semibold text-[#5f747d]">
                    {rep.dateKey}
                  </span>
                  <h4 className="truncate text-xs font-semibold text-[#181c22]">
                    {rep.title}
                  </h4>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium text-[#68737d]">
                    {rep.analysis.faceShape.shape}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#181c22]">
                  <span>Harmony {rep.analysis.overallHarmonyScore}%</span>
                  <span>Sym {rep.analysis.symmetry.overallScore}%</span>
                  <span>φ {rep.analysis.goldenRatioIndex}%</span>
                </div>

                {rep.notes && (
                  <p className="mt-1 truncate text-[11px] text-[#68737d]">{rep.notes}</p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-1">
                <button
                  onClick={() => onToggleBaseline(rep.id)}
                  title={
                    baselineReportId === rep.id
                      ? 'Pinned as Baseline'
                      : 'Pin as Baseline'
                  }
                  className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 transition sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1.5 ${
                    baselineReportId === rep.id
                      ? 'bg-[#181c22] text-white'
                      : 'text-[#68737d] hover:bg-slate-100'
                  }`}
                >
                  <Star
                    className="h-4 w-4 sm:h-3.5 sm:w-3.5"
                    fill={baselineReportId === rep.id ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  onClick={() => onLoadReportOnCanvas(rep)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-[#181c22] hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-2 sm:py-1 sm:text-[10.5px]"
                >
                  Load
                </button>
                <button
                  onClick={() => onOpenFullReport(rep)}
                  title="Export Report"
                  aria-label="Export Report"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 text-[#5f747d] hover:bg-slate-100 sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1.5"
                >
                  <FileText className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                </button>
                <button
                  onClick={() => onCompareReport(rep.id)}
                  title="Compare"
                  aria-label="Compare Report"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 text-[#3b5bdb] hover:bg-slate-100 sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1.5"
                >
                  <GitCompareArrows className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                </button>
                <button
                  onClick={() => onDeleteReport(rep.id)}
                  title="Delete"
                  aria-label="Delete Report"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 text-[#68737d] hover:bg-rose-50 hover:text-rose-600 sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1.5"
                >
                  <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const TrendSvgChart: React.FC<{
  points: Array<{ report: SavedFacialReport; val: number }>;
  min: number;
  max: number;
  avg: number;
  color: string;
  unit: string;
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
}> = ({ points, min, max, avg, color, unit, hoveredIdx, onHover }) => {
  const w = 520;
  const h = 140;
  const padX = 28;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;
  const range = Math.max(max - min, 0.001);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - ((p.val - min) / range) * plotH;
    return { x, y, ...p };
  });

  const avgY = padY + plotH - ((avg - min) / range) * plotH;
  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-36 w-full overflow-visible rounded bg-[#f8f9fa] p-1"
    >
      <line
        x1={padX}
        y1={avgY}
        x2={w - padX}
        y2={avgY}
        stroke="rgba(104,115,125,0.35)"
        strokeDasharray="4 4"
        strokeWidth="1"
      />
      <text
        x={w - padX}
        y={avgY - 4}
        textAnchor="end"
        fill="#68737d"
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
      >
        avg {avg.toFixed(1)}
        {unit}
      </text>

      {areaPath && <path d={areaPath} fill={color} fillOpacity="0.14" />}
      {coords.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {coords.map((c, idx) => {
        const isHot = hoveredIdx === idx;
        return (
          <g
            key={c.report.id}
            onMouseEnter={() => onHover(idx)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer"
          >
            {isHot && (
              <line
                x1={c.x}
                y1={padY - 4}
                x2={c.x}
                y2={padY + plotH}
                stroke={color}
                strokeOpacity="0.4"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )}
            <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={isHot ? 5 : 3.5}
              fill="#ffffff"
              stroke={color}
              strokeWidth={isHot ? 2.5 : 2}
            />
            {isHot && (
              <g>
                <rect
                  x={Math.max(4, Math.min(w - 76, c.x - 34))}
                  y={Math.max(2, c.y - 26)}
                  width={68}
                  height={18}
                  rx={3}
                  fill="#181c22"
                />
                <text
                  x={Math.max(38, Math.min(w - 42, c.x))}
                  y={Math.max(14, c.y - 14)}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {c.val.toFixed(1)}
                  {unit}
                </text>
              </g>
            )}
            {(coords.length <= 10 || isHot) && (
              <text
                x={c.x}
                y={h - 3}
                textAnchor="middle"
                fill={isHot ? '#181c22' : '#68737d'}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {c.report.dateKey.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
