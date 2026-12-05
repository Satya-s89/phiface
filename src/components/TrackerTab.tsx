import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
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
import {
  computeTrackingStats,
  exportReportsAsCsv,
  getLocalDateKey,
  getRatioValue,
} from '../utils/reportStorage';

interface TrackerTabProps {
  reports: SavedFacialReport[];
  hasActiveAnalysis: boolean;
  baselineReportId: string | null;
  onToggleBaseline: (reportId: string) => void;
  onSaveCurrentClick: () => void;
  onLoadReportOnCanvas: (report: SavedFacialReport) => void;
  onOpenFullReport: (report: SavedFacialReport) => void;
  onCompareReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
  onImportReports: (imported: SavedFacialReport[]) => void;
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
    unit: '/100',
    color: '#fbbf24',
    extract: (r) => r.analysis.overallHarmonyScore,
  },
  {
    key: 'symmetry',
    label: 'Bilateral Symmetry',
    unit: '%',
    color: '#34d399',
    extract: (r) => r.analysis.symmetry.overallScore,
  },
  {
    key: 'golden',
    label: 'Golden Ratio (φ)',
    unit: '%',
    color: '#38bdf8',
    extract: (r) => r.analysis.goldenRatioIndex,
  },
  {
    key: 'canthal',
    label: 'Mean Canthal Tilt',
    unit: '°',
    color: '#a78bfa',
    extract: (r) =>
      (r.analysis.canthalTiltLeftDeg + r.analysis.canthalTiltRightDeg) / 2,
  },
  {
    key: 'fwhr',
    label: 'fWHR',
    unit: ':1',
    color: '#fb7185',
    extract: (r) => getRatioValue(r.analysis, 'fwhr') ?? 0,
  },
  {
    key: 'jawCheek',
    label: 'Jaw : Cheekbone',
    unit: ':1',
    color: '#2dd4bf',
    extract: (r) => getRatioValue(r.analysis, 'jaw-to-cheek') ?? 0,
  },
  {
    key: 'midface',
    label: 'Midface Ratio',
    unit: ':1',
    color: '#f472b6',
    extract: (r) => getRatioValue(r.analysis, 'midface-ratio') ?? 0,
  },
  {
    key: 'thirdsBalance',
    label: 'Thirds Balance',
    unit: '/100',
    color: '#facc15',
    extract: (r) => r.analysis.thirds.balanceScore,
  },
];

export const TrackerTab: React.FC<TrackerTabProps> = ({
  reports,
  hasActiveAnalysis,
  baselineReportId,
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

  const stats = useMemo(() => computeTrackingStats(reports), [reports]);

  // Sort ascending for chronological charts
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

  // Last 14 calendar days check-in strip
  const last14Days = useMemo(() => {
    const loggedDays = new Set(reports.map((r) => r.dateKey));
    const days: Array<{ dateKey: string; label: string; logged: boolean }> = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getLocalDateKey(d);
      days.push({
        dateKey: key,
        label: String(d.getDate()),
        logged: loggedDays.has(key),
      });
    }
    return days;
  }, [reports]);

  const handleExportCsv = () => {
    const csv = exportReportsAsCsv(reports);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phiface-daily-log-${getLocalDateKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(reports, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phiface-backup-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item) => item && item.id && item.analysis && item.pins
          );
          if (valid.length === 0) {
            setImportFeedback('No valid report entries found in that JSON file.');
          } else {
            onImportReports(valid);
            setImportFeedback(`Imported ${valid.length} report(s) into your log.`);
          }
        } else {
          setImportFeedback('Invalid backup format: expected a JSON array of reports.');
        }
      } catch {
        setImportFeedback('Could not parse JSON file. Please select a valid backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Chart calculations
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
    <div className="space-y-4">
      <input
        ref={importRef}
        type="file"
        accept="application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/85 bg-[#0e131d] p-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Everyday Facial Ratio Tracker
          </h3>
          <p className="text-xs text-slate-400">
            Save daily check-ins, track symmetry & proportion trends, and compare days
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveAnalysis && (
            <button
              onClick={onSaveCurrentClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Save Today&apos;s Check-In
            </button>
          )}
          {reports.length === 0 && (
            <button
              onClick={onSeedSampleWeek}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load 7-Day Sample Log
            </button>
          )}
        </div>
      </div>

      {/* KPI Streak & Delta Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0e131d] p-3">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Day Streak
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-white">
            {stats.currentStreak}
            <span className="ml-1 text-xs font-normal text-slate-400">days</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0e131d] p-3">
          <div className="text-[11px] text-slate-400">Total Reports</div>
          <div className="mt-1 font-mono text-xl font-bold text-white">
            {stats.totalReports}
            <span className="ml-1 text-xs font-normal text-slate-400">
              ({stats.uniqueDays}d)
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0e131d] p-3">
          <div className="text-[11px] text-slate-400">Harmony Shift</div>
          <div
            className={`mt-1 font-mono text-xl font-bold ${
              (stats.harmonyDeltaFromFirst ?? 0) >= 0
                ? 'text-emerald-300'
                : 'text-rose-300'
            }`}
          >
            {stats.harmonyDeltaFromFirst === null
              ? '—'
              : `${stats.harmonyDeltaFromFirst >= 0 ? '+' : ''}${stats.harmonyDeltaFromFirst}`}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0e131d] p-3">
          <div className="text-[11px] text-slate-400">Symmetry Shift</div>
          <div
            className={`mt-1 font-mono text-xl font-bold ${
              (stats.symmetryDeltaFromFirst ?? 0) >= 0
                ? 'text-sky-300'
                : 'text-rose-300'
            }`}
          >
            {stats.symmetryDeltaFromFirst === null
              ? '—'
              : `${stats.symmetryDeltaFromFirst >= 0 ? '+' : ''}${stats.symmetryDeltaFromFirst}%`}
          </div>
        </div>
      </div>

      {/* 14-Day Check-In Consistency Strip */}
      <div className="rounded-xl border border-slate-800/85 bg-[#0e131d] p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-200">Last 14 Days Consistency</span>
          <span className="text-[11px] text-slate-400">
            {last14Days.filter((d) => d.logged).length}/14 days logged
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-7 gap-1.5 sm:grid-cols-14">
          {last14Days.map((day) => (
            <div
              key={day.dateKey}
              title={`${day.dateKey}: ${day.logged ? 'Logged' : 'No entry'}`}
              className={`flex h-7 items-center justify-center rounded-md border font-mono text-[10px] ${
                day.logged
                  ? 'border-emerald-400/40 bg-emerald-400/20 font-semibold text-emerald-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-500'
              }`}
            >
              {day.label}
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Trend Chart */}
      {reports.length > 0 && chartData && (
        <div className="rounded-xl border border-slate-800/85 bg-[#0e131d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <TrendingUp className="h-4 w-4 text-amber-300" />
              Metric Trend Over Time
            </div>
            <select
              value={selectedMetricKey}
              onChange={(e) =>
                setSelectedMetricKey(e.target.value as TrendMetricKey)
              }
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 outline-none focus:border-amber-400"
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

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Mean: <strong className="font-mono text-slate-200">{chartData.avg.toFixed(2)}{activeMetric.unit}</strong>
            </span>
            {hoveredIdx !== null && chartData.values[hoveredIdx] ? (
              <span className="font-mono text-amber-300">
                {chartData.values[hoveredIdx].report.dateKey} ·{' '}
                {chartData.values[hoveredIdx].val.toFixed(2)}
                {activeMetric.unit} ({chartData.values[hoveredIdx].report.title})
              </span>
            ) : (
              <span>Hover any node to inspect day details</span>
            )}
          </div>
        </div>
      )}

      {/* Search & Data Export Controls */}
      {importFeedback && (
        <div className="flex items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
          <span>{importFeedback}</span>
          <button
            onClick={() => setImportFeedback(null)}
            className="text-sky-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter reports by date, note, or tag..."
            className="w-full rounded-lg border border-slate-800 bg-[#0e131d] py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-amber-400"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {reports.length > 0 && (
            <>
              <button
                onClick={handleExportCsv}
                title="Export CSV for Excel / Google Sheets"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" />
                CSV
              </button>
              <button
                onClick={handleExportJsonBackup}
                title="Backup all reports to JSON"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-sky-300" />
                Backup
              </button>
            </>
          )}
          <button
            onClick={() => importRef.current?.click()}
            title="Restore reports from JSON backup"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5 text-amber-300" />
            Import
          </button>
        </div>
      </div>

      {/* Saved Reports List */}
      {filteredReports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0e131d]/50 p-6 text-center text-xs text-slate-400">
          {reports.length === 0
            ? 'No saved check-ins yet. Analyze your photo (or try Demo) and click "Save Today\'s Check-In" to start tracking daily progress.'
            : 'No reports match your filter.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredReports.map((rep) => (
            <div
              key={rep.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-800/85 bg-[#0e131d] p-3 transition hover:border-slate-700 sm:flex-row sm:items-center"
            >
              {/* Thumbnail */}
              <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                {rep.thumbnailDataUrl ? (
                  <img
                    src={rep.thumbnailDataUrl}
                    alt={rep.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-slate-500">
                    {rep.isDemo ? 'DEMO' : 'PIN'}
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-amber-300">
                    {rep.dateKey}
                  </span>
                  <h4 className="truncate text-sm font-semibold text-white">
                    {rep.title}
                  </h4>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {rep.analysis.faceShape.shape}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-300">
                  <span>Harmony: {rep.analysis.overallHarmonyScore}</span>
                  <span className="text-emerald-300">
                    Sym: {rep.analysis.symmetry.overallScore}%
                  </span>
                  <span className="text-sky-300">
                    φ: {rep.analysis.goldenRatioIndex}%
                  </span>
                </div>

                {rep.notes && (
                  <p className="mt-1 truncate text-[11px] text-slate-400">
                    {rep.notes}
                  </p>
                )}

                {rep.tags.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {rep.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onToggleBaseline(rep.id)}
                    title={
                      baselineReportId === rep.id
                        ? 'Pinned as My Baseline'
                        : 'Set as My Baseline'
                    }
                    className={`rounded-lg p-1 transition ${
                      baselineReportId === rep.id
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'text-slate-500 hover:bg-slate-800 hover:text-amber-300'
                    }`}
                  >
                    <Star
                      className="h-3.5 w-3.5"
                      fill={baselineReportId === rep.id ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    onClick={() => onLoadReportOnCanvas(rep)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => onOpenFullReport(rep)}
                    title="View & Export Full Report"
                    className="rounded-lg bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-amber-300 transition hover:bg-amber-400/25"
                  >
                    <FileText className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onCompareReport(rep.id)}
                    title="Compare this report"
                    className="rounded-lg bg-sky-400/15 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-sky-400/25"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteReport(rep.id)}
                    title="Delete report"
                    className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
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
  const h = 150;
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
      className="h-40 w-full overflow-visible rounded-lg bg-[#090c12] p-1"
    >
      {/* Grid & average line */}
      <line
        x1={padX}
        y1={avgY}
        x2={w - padX}
        y2={avgY}
        stroke="rgba(148,163,184,0.28)"
        strokeDasharray="4 4"
        strokeWidth="1"
      />
      <text
        x={w - padX}
        y={avgY - 4}
        textAnchor="end"
        fill="rgba(148,163,184,0.65)"
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
      >
        avg {avg.toFixed(1)}
        {unit}
      </text>

      {areaPath && <path d={areaPath} fill={color} fillOpacity="0.12" />}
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
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )}
            <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={isHot ? 5.5 : 3.8}
              fill="#090c12"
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
                  rx={5}
                  fill="#0f172a"
                  stroke={color}
                  strokeWidth={1}
                />
                <text
                  x={Math.max(38, Math.min(w - 42, c.x))}
                  y={Math.max(14, c.y - 14)}
                  textAnchor="middle"
                  fill="#f8fafc"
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
                fill={isHot ? '#f8fafc' : 'rgba(148,163,184,0.65)'}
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
