import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Compass,
  Download,
  FlipHorizontal2,
  Maximize2,
  Move,
  RotateCcw,
  Ruler,
  ScanLine,
  SlidersHorizontal,
  Tag,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  Point2D,
  SideOverlayOptions,
  SidePinKey,
  SideProfileAnalysisResult,
  SideProfilePins,
} from '../types/face';
import type { CanvasRect } from '../utils/canvasOverlays';
import { SIDE_PIN_METADATA } from '../utils/sideProfileGeometry';
import {
  drawSideProfileOverlays,
  SIDE_PIN_GROUP_COLOR,
} from '../utils/sideProfileOverlays';

interface SideProfileCanvasStageProps {
  imageElement: HTMLImageElement | null;
  imageSize: { width: number; height: number };
  isDemoMode: boolean;
  isDetecting: boolean;
  pins: SideProfilePins;
  analysis: SideProfileAnalysisResult;
  overlays: SideOverlayOptions;
  onSetOverlays: React.Dispatch<React.SetStateAction<SideOverlayOptions>>;
  onPinMove: (key: SidePinKey, next: Point2D) => void;
  onFlipDirection: () => void;
  onResetPins: () => void;
  onLoadSampleProfile: () => void;
  onUploadClick: () => void;
  onFileDrop: (file: File) => void;
  onWebcamClick: () => void;
}

export const SideProfileCanvasStage: React.FC<SideProfileCanvasStageProps> = ({
  imageElement,
  imageSize,
  isDemoMode,
  isDetecting,
  pins,
  analysis,
  overlays,
  onSetOverlays,
  onPinMove,
  onFlipDirection,
  onResetPins,
  onLoadSampleProfile,
  onUploadClick,
  onFileDrop,
  onWebcamClick,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastRectRef = useRef<CanvasRect>({
    offsetX: 0,
    offsetY: 0,
    drawW: 900,
    drawH: 1200,
  });

  const [canvasDims, setCanvasDims] = useState({ width: 700, height: 600 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredPin, setHoveredPin] = useState<SidePinKey | null>(null);
  const [draggingPin, setDraggingPin] = useState<SidePinKey | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const panStartRef = useRef({ clientX: 0, clientY: 0, panX: 0, panY: 0 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [imageElement]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        setCanvasDims({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const renderFrame = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      viewW: number,
      viewH: number,
      currentZoom: number,
      currentPan: { x: number; y: number }
    ) => {
      ctx.fillStyle = '#f1f3f5';
      ctx.fillRect(0, 0, viewW, viewH);

      const srcW = imageElement?.naturalWidth || imageSize.width || 900;
      const srcH = imageElement?.naturalHeight || imageSize.height || 1200;
      const pad = 10;
      const baseScale = Math.min((viewW - pad * 2) / srcW, (viewH - pad * 2) / srcH);
      const scale = baseScale * currentZoom;
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      const offsetX = (viewW - drawW) / 2 + currentPan.x;
      const offsetY = (viewH - drawH) / 2 + currentPan.y;

      const rect: CanvasRect = { offsetX, offsetY, drawW, drawH };
      lastRectRef.current = rect;

      if (imageElement) {
        ctx.drawImage(imageElement, offsetX, offsetY, drawW, drawH);
      }

      drawSideProfileOverlays(
        ctx,
        rect,
        pins,
        analysis,
        overlays,
        draggingPin ?? hoveredPin
      );
    },
    [imageElement, imageSize, pins, analysis, overlays, draggingPin, hoveredPin]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvasDims.width * dpr;
    canvas.height = canvasDims.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFrame(ctx, canvasDims.width, canvasDims.height, zoom, pan);
  }, [canvasDims, zoom, pan, renderFrame]);

  const toLocalCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const findNearestPin = (cx: number, cy: number): SidePinKey | null => {
    if (!overlays.pins) return null;
    const rect = lastRectRef.current;
    let closest: SidePinKey | null = null;
    let bestDist = 24;
    for (const k of Object.keys(pins) as SidePinKey[]) {
      const px = rect.offsetX + pins[k].x * rect.drawW;
      const py = rect.offsetY + pins[k].y * rect.drawH;
      const d = Math.hypot(cx - px, cy - py);
      if (d < bestDist) {
        bestDist = d;
        closest = k;
      }
    }
    return closest;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toLocalCoords(e.clientX, e.clientY);
    const hit = findNearestPin(x, y);
    if (hit) {
      setDraggingPin(hit);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (zoom > 1) {
      setIsPanning(true);
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toLocalCoords(e.clientX, e.clientY);
    if (draggingPin) {
      const rect = lastRectRef.current;
      const nx = Math.max(0.02, Math.min(0.98, (x - rect.offsetX) / rect.drawW));
      const ny = Math.max(0.02, Math.min(0.98, (y - rect.offsetY) / rect.drawH));
      onPinMove(draggingPin, { x: nx, y: ny });
      return;
    }
    if (isPanning) {
      setPan({
        x: panStartRef.current.panX + (e.clientX - panStartRef.current.clientX),
        y: panStartRef.current.panY + (e.clientY - panStartRef.current.clientY),
      });
      return;
    }
    setHoveredPin(findNearestPin(x, y));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingPin || isPanning) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }
    setDraggingPin(null);
    setIsPanning(false);
  };

  const handleExportPng = () => {
    const expW = 1080;
    const expH = 1350;
    const exp = document.createElement('canvas');
    exp.width = expW;
    exp.height = expH;
    const ctx = exp.getContext('2d');
    if (!ctx) return;
    renderFrame(ctx, expW, expH, 1, { x: 0, y: 0 });
    const link = document.createElement('a');
    link.download = `phiface-side-profile-${Date.now()}.png`;
    link.href = exp.toDataURL('image/png');
    link.click();
  };

  const toggles: Array<{
    id: keyof SideOverlayOptions;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
  }> = [
    {
      id: 'eLine',
      label: 'E-Line',
      icon: <Ruler className="h-3 w-3" />,
      activeClass: 'border-[#3b5bdb]/35 bg-[#3b5bdb]/10 text-[#3b5bdb]',
    },
    {
      id: 'jawAndNeck',
      label: 'Jaw & Neck',
      icon: <ScanLine className="h-3 w-3" />,
      activeClass: 'border-[#0f766e]/35 bg-[#0f766e]/10 text-[#0f766e]',
    },
    {
      id: 'angles',
      label: 'Angles',
      icon: <Compass className="h-3 w-3" />,
      activeClass: 'border-indigo-300 bg-indigo-50 text-indigo-700',
    },
    {
      id: 'frankfortAndThirds',
      label: 'Frankfort',
      icon: <SlidersHorizontal className="h-3 w-3" />,
      activeClass: 'border-slate-400/50 bg-slate-200/70 text-[#181c22]',
    },
    {
      id: 'pins',
      label: 'Adjust Pins',
      icon: <Move className="h-3 w-3" />,
      activeClass: 'border-rose-300 bg-rose-50 text-rose-700',
    },
    {
      id: 'labels',
      label: 'Labels',
      icon: <Tag className="h-3 w-3" />,
      activeClass: 'border-slate-300 bg-slate-100 text-[#181c22]',
    },
  ];

  const activePinKey = draggingPin ?? hoveredPin;
  const activeMeta = activePinKey ? SIDE_PIN_METADATA[activePinKey] : null;
  const isViewModified = zoom !== 1 || pan.x !== 0 || pan.y !== 0;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) {
          onFileDrop(file);
        }
      }}
      className={`flex h-full w-full flex-col overflow-hidden rounded bg-[#f8f9fa] transition-colors ${
        isDragOver ? 'ring-2 ring-[#3b5bdb]' : ''
      }`}
    >
      {/* Top Action Bar */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-slate-200/80 bg-white px-2.5 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-1.5 sm:py-1.5">
        <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-1">
          <div className="flex items-center gap-1.5 sm:gap-1">
            <button
              onClick={onUploadClick}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181c22] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1 sm:text-[11px]"
            >
              <Upload className="h-4 w-4 sm:h-3 sm:w-3" />
              <span className="sm:hidden">Upload</span>
              <span className="hidden sm:inline">Upload Side Photo</span>
            </button>
            <button
              onClick={onWebcamClick}
              aria-label="Take side profile photo"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:border-slate-200 sm:bg-slate-50 sm:px-2 sm:py-1 sm:text-[11px]"
            >
              <Camera className="h-4 w-4 sm:h-3 sm:w-3" />
              <span className="sm:hidden">Selfie</span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-1">
            <button
              onClick={onLoadSampleProfile}
              className={`inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition sm:min-h-0 sm:rounded sm:px-2.5 sm:py-0.5 sm:text-[10.5px] ${
                isDemoMode
                  ? 'border-[#3b5bdb]/40 bg-[#3b5bdb]/8 text-[#3b5bdb]'
                  : 'border-slate-200 bg-slate-50 text-[#68737d] hover:text-[#181c22]'
              }`}
            >
              Sample
            </button>
            <button
              onClick={onFlipDirection}
              title="Flip landmarks Left/Right"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-2 sm:py-1 sm:text-[10.5px]"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5 text-[#5f747d] sm:h-3 sm:w-3" />
              <span>{analysis.facing === 'right' ? 'Facing R' : 'Facing L'}</span>
            </button>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:justify-end sm:gap-0.5">
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 p-2 text-[#68737d] transition hover:bg-slate-100 hover:text-[#181c22] sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:p-1"
            >
              <ZoomOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <span className="min-w-[40px] text-center font-mono text-[11px] font-medium text-[#68737d] tabular-nums sm:min-w-[34px] sm:text-[10px]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
              title="Zoom In"
              aria-label="Zoom In"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 p-2 text-[#68737d] transition hover:bg-slate-100 hover:text-[#181c22] sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:p-1"
            >
              <ZoomIn className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-0.5">
            {isViewModified && (
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Reset Zoom"
                aria-label="Reset Zoom"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-[#3b5bdb] transition hover:bg-slate-100 sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:p-1"
              >
                <Maximize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </button>
            )}
            <button
              onClick={() => {
                onResetPins();
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset Profile Pins"
              aria-label="Reset Profile Pins"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 p-2 text-rose-600 transition hover:bg-rose-50 sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:p-1"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              onClick={handleExportPng}
              title="Download PNG"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:px-2 sm:py-1 sm:text-[10px]"
            >
              <Download className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              PNG
            </button>
          </div>
        </div>
      </div>

      {/* Viewport */}
      <div
        ref={viewportRef}
        className="relative min-h-[290px] flex-1 overflow-hidden sm:min-h-[340px]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`h-full w-full ${
            overlays.pins || zoom > 1 ? 'touch-none' : 'touch-pan-y'
          } ${
            draggingPin
              ? 'cursor-grabbing'
              : hoveredPin
                ? 'cursor-grab'
                : zoom > 1
                  ? 'cursor-move'
                  : 'cursor-default'
          }`}
        />

        {isDetecting && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3 rounded border border-slate-200 bg-white px-6 py-4 shadow-lg">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#3b5bdb] border-t-transparent" />
              <p className="text-xs font-medium uppercase tracking-wider text-[#181c22]">
                Mapping side-profile landmarks...
              </p>
            </div>
          </div>
        )}

        {activeMeta ? (
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-20 flex justify-center sm:left-3 sm:right-3">
            <div className="inline-flex max-w-full items-center gap-2 rounded border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] shadow-sm">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: SIDE_PIN_GROUP_COLOR[activeMeta.group] }}
              />
              <span className="shrink-0 font-semibold text-[#181c22]">
                {activeMeta.label}:
              </span>
              <span className="truncate text-[#68737d]">{activeMeta.description}</span>
            </div>
          </div>
        ) : (
          overlays.pins && (
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-20 flex justify-center sm:left-3 sm:right-3">
              <div className="inline-flex max-w-full items-center gap-1.5 rounded border border-rose-200 bg-white/95 px-2.5 py-1 text-[10px] text-[#181c22] shadow-sm">
                <Move className="h-3 w-3 shrink-0 text-rose-600" />
                <span className="truncate sm:hidden">
                  Drag points onto ear, jaw, chin, nose &amp; neck
                </span>
                <span className="hidden sm:inline">
                  Drag landmarks onto ear, jaw corner, chin, lips, nose, and throat
                </span>
              </div>
            </div>
          )
        )}
      </div>

      {/* Bottom Overlay Toggles */}
      <div className="flex shrink-0 items-center justify-start border-t border-slate-200/80 bg-white px-2.5 py-2 sm:justify-center sm:py-1.5">
        <div className="flex max-w-full touch-pan-x items-center gap-2 overflow-x-auto no-scrollbar sm:gap-1">
          {toggles.map((item) => {
            const active = overlays[item.id];
            return (
              <button
                key={item.id}
                onClick={() =>
                  onSetOverlays((o) => ({ ...o, [item.id]: !o[item.id] }))
                }
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition sm:min-h-0 sm:gap-1 sm:rounded sm:px-2 sm:py-1 sm:text-[10.5px] ${
                  active
                    ? item.activeClass
                    : 'border-slate-200/70 bg-slate-50 text-[#68737d] hover:bg-slate-100 hover:text-[#181c22] sm:border-transparent'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
