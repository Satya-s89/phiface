import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import type { FacialAnalysisResult } from '../types/face';

interface ReportCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  dateKey: string;
  notes?: string;
  profileName?: string;
  thumbnailUrl?: string;
  analysis: FacialAnalysisResult | null;
}

export const ReportCardModal: React.FC<ReportCardModalProps> = ({
  isOpen,
  onClose,
  title,
  dateKey,
  notes,
  profileName,
  thumbnailUrl,
  analysis,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !analysis) return null;

  const avgCanthal =
    (analysis.canthalTiltLeftDeg + analysis.canthalTiltRightDeg) / 2;

  const buildMarkdownSummary = () => {
    const lines = [
      `# PhiFace Anthropometric Report — ${title}`,
      `**Date:** ${dateKey}`,
      notes ? `**Notes:** ${notes}` : '',
      '',
      '## Summary Indices',
      `- **Overall Harmony Score:** ${analysis.overallHarmonyScore} / 100`,
      `- **Golden Ratio (φ) Alignment:** ${analysis.goldenRatioIndex}%`,
      `- **Bilateral Symmetry:** ${analysis.symmetry.overallScore}%`,
      `- **Face Shape:** ${analysis.faceShape.shape} (${analysis.faceShape.confidence}% confidence)`,
      `- **Mean Canthal Tilt:** ${avgCanthal >= 0 ? '+' : ''}${avgCanthal.toFixed(1)}°`,
      '',
      '## Facial Thirds & Fifths',
      `- **Thirds (Upper / Middle / Lower):** ${analysis.thirds.upperPct.toFixed(1)}% / ${analysis.thirds.middlePct.toFixed(1)}% / ${analysis.thirds.lowerPct.toFixed(1)}% (Balance ${analysis.thirds.balanceScore}/100)`,
      `- **Fifths:** ${analysis.fifths.segmentsPct.map((s) => `${s.toFixed(1)}%`).join(' | ')} (Balance ${analysis.fifths.balanceScore}/100)`,
      '',
      '## Key Ratios',
      ...analysis.ratios.map(
        (r) =>
          `- **${r.name}:** ${r.value.toFixed(r.unit === '%' || r.unit === '°' ? 1 : 2)}${r.unit} (Target ${r.idealRange[0]}–${r.idealRange[1]})`
      ),
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownSummary());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadCardPng = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 840;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#090c12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer frame
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 1152, 792);

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 26px Inter, sans-serif';
    ctx.fillText('PHIFACE STUDIO — FACIAL RATIO REPORT', 56, 76);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText(`${title}  ·  ${dateKey}`, 56, 108);

    // Left Thumbnail Box
    const thumbBox = { x: 56, y: 138, w: 330, h: 420 };
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(thumbBox.x, thumbBox.y, thumbBox.w, thumbBox.h, 16);
    ctx.fill();
    ctx.stroke();

    if (thumbnailUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = thumbnailUrl;
      });
      if (img.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(thumbBox.x, thumbBox.y, thumbBox.w, thumbBox.h, 16);
        ctx.clip();
        const scale = Math.max(
          thumbBox.w / img.naturalWidth,
          thumbBox.h / img.naturalHeight
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(
          img,
          thumbBox.x + (thumbBox.w - dw) / 2,
          thumbBox.y + (thumbBox.h - dh) / 2,
          dw,
          dh
        );
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CALIBRATION GEOMETRY', thumbBox.x + thumbBox.w / 2, thumbBox.y + 210);
      ctx.textAlign = 'left';
    }

    // Score Cards Row on Right
    const kpis = [
      { label: 'HARMONY', val: `${analysis.overallHarmonyScore}/100`, col: '#fbbf24' },
      { label: 'GOLDEN φ', val: `${analysis.goldenRatioIndex}%`, col: '#34d399' },
      { label: 'SYMMETRY', val: `${analysis.symmetry.overallScore}%`, col: '#38bdf8' },
      { label: 'FACE SHAPE', val: analysis.faceShape.shape.toUpperCase(), col: '#c084fc' },
    ];
    kpis.forEach((k, idx) => {
      const x = 420 + idx * 184;
      const y = 138;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x, y, 168, 96, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(k.label, x + 16, y + 30);

      ctx.fillStyle = k.col;
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(k.val, x + 16, y + 70);
    });

    // Thirds & Fifths Box
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(420, 256, 720, 118, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText('FACIAL THIRDS & FIFTHS PROPORTIONS', 440, 286);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(
      `Thirds (U / M / L):  ${analysis.thirds.upperPct.toFixed(1)}%  /  ${analysis.thirds.middlePct.toFixed(1)}%  /  ${analysis.thirds.lowerPct.toFixed(1)}%    [Score ${analysis.thirds.balanceScore}]`,
      440,
      320
    );
    ctx.fillText(
      `Fifths:  ${analysis.fifths.segmentsPct.map((s) => `${s.toFixed(0)}%`).join('  |  ')}    [Score ${analysis.fifths.balanceScore}]`,
      440,
      350
    );

    // Key Ratios Grid
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(420, 396, 720, 360, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText('KEY ANTHROPOMETRIC RATIOS', 440, 428);

    const topRatios = analysis.ratios.slice(0, 10);
    topRatios.forEach((r, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = 440 + col * 350;
      const ry = 468 + row * 56;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 13px Inter, sans-serif';
      ctx.fillText(r.shortName, rx, ry);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      const valStr =
        r.unit === '%' || r.unit === '°'
          ? `${r.value.toFixed(1)}${r.unit}`
          : `${r.value.toFixed(2)} ${r.unit}`;
      ctx.fillText(valStr, rx, ry + 22);
    });

    // Bottom Left Symmetry summary
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(56, 580, 330, 176, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.fillText('SYMMETRY & ORIENTATION', 74, 610);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(
      `Canthal Tilt L/R: ${analysis.canthalTiltLeftDeg.toFixed(1)}° / ${analysis.canthalTiltRightDeg.toFixed(1)}°`,
      74,
      642
    );
    ctx.fillText(
      `Jaw Taper L/R:    ${analysis.jawTaperLeftDeg.toFixed(1)}° / ${analysis.jawTaperRightDeg.toFixed(1)}°`,
      74,
      670
    );
    ctx.fillText(
      `Head Yaw / Pitch: ${analysis.pose.yawDeg.toFixed(1)}° / ${analysis.pose.pitchDeg.toFixed(1)}°`,
      74,
      698
    );
    ctx.fillText(
      `Roll Normalized:  ${analysis.pose.rollDeg.toFixed(1)}°`,
      74,
      726
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `phiface-report-${dateKey}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2.5 backdrop-blur-xs sm:p-4 print:static print:bg-white print:p-0">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-slate-200 bg-white text-[#181c22] shadow-2xl print:max-h-none print:border-0 print:bg-white print:text-black print:shadow-none">
        {/* Modal Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-3 sm:px-5 print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#181c22] sm:text-sm">
            <FileText className="h-4 w-4 text-[#5f747d]" />
            Facial Report
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600 sm:h-3.5 sm:w-3.5" />
              ) : (
                <Copy className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={() => void handleDownloadCardPng()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181c22] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-3 sm:py-1.5"
            >
              <Download className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="sm:hidden">PNG</span>
              <span className="hidden sm:inline">Report Card PNG</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1.5"
            >
              <Printer className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Print / PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close report"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 text-[#68737d] transition hover:bg-slate-100 hover:text-[#181c22] sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Report Body */}
        <div className="space-y-4 overflow-y-auto p-3.5 text-xs sm:space-y-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:gap-4 sm:pb-5">
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt={title}
                className="h-24 w-20 rounded border border-slate-200 object-cover sm:h-28 sm:w-24"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#5f747d] sm:text-[11px]">
                PhiFace Personal Report · {dateKey}
                {profileName ? ` · ${profileName}` : ''}
              </div>
              <h2 className="mt-1 text-lg font-bold text-[#181c22] sm:text-xl">
                {title}
              </h2>
              {notes && (
                <p className="mt-1 text-[#68737d]">{notes}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3">
              <div className="text-[11px] text-[#68737d]">Harmony Index</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#181c22] sm:text-2xl">
                {analysis.overallHarmonyScore}
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3">
              <div className="text-[11px] text-[#68737d]">Golden Ratio (φ)</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#3b5bdb] sm:text-2xl">
                {analysis.goldenRatioIndex}%
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3">
              <div className="text-[11px] text-[#68737d]">Symmetry</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#181c22] sm:text-2xl">
                {analysis.symmetry.overallScore}%
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3">
              <div className="text-[11px] text-[#68737d]">Face Shape</div>
              <div className="mt-1 font-mono text-lg font-bold text-[#5f747d] sm:text-xl">
                {analysis.faceShape.shape}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3.5">
              <h3 className="font-semibold text-[#181c22]">
                Facial Thirds &amp; Fifths
              </h3>
              <p className="mt-1.5 font-mono text-[#68737d]">
                Thirds (U/M/L): {analysis.thirds.upperPct.toFixed(1)}% /{' '}
                {analysis.thirds.middlePct.toFixed(1)}% /{' '}
                {analysis.thirds.lowerPct.toFixed(1)}%
              </p>
              <p className="mt-1 font-mono text-[#68737d]">
                Fifths:{' '}
                {analysis.fifths.segmentsPct
                  .map((s) => `${s.toFixed(1)}%`)
                  .join(' | ')}
              </p>
            </div>

            <div className="rounded border border-slate-200 bg-[#f8f9fa] p-3.5">
              <h3 className="font-semibold text-[#181c22]">
                Angles &amp; Orientation
              </h3>
              <p className="mt-1.5 font-mono text-[#68737d]">
                Canthal Tilt (L/R): {analysis.canthalTiltLeftDeg.toFixed(1)}° /{' '}
                {analysis.canthalTiltRightDeg.toFixed(1)}°
              </p>
              <p className="mt-1 font-mono text-[#68737d]">
                Pose (Yaw/Pitch/Roll): {analysis.pose.yawDeg.toFixed(1)}° /{' '}
                {analysis.pose.pitchDeg.toFixed(1)}° /{' '}
                {analysis.pose.rollDeg.toFixed(1)}°
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-semibold uppercase tracking-wider text-[#68737d]">
              Complete Ratio Breakdown
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {analysis.ratios.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded border border-slate-200 bg-[#f8f9fa] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#181c22]">
                      {r.name}
                    </div>
                    <div className="font-mono text-[10px] text-[#68737d]">
                      Target {r.idealRange[0]}–{r.idealRange[1]}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono font-bold text-[#181c22]">
                    {r.value.toFixed(r.unit === '%' || r.unit === '°' ? 1 : 2)}
                    {r.unit}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
