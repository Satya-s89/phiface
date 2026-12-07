import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Eye,
  Maximize2,
  Move,
  RotateCcw,
  Scale,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AnatomicalPins,
  FacialAnalysisResult,
  OverlayOptions,
  PinKey,
  Point2D,
} from '../types/face';
import {
  drawOverlays,
  PIN_GROUP_COLOR,
  type CanvasRect,
} from '../utils/canvasOverlays';
import { PIN_METADATA } from '../utils/faceGeometry';

interface CanvasStageProps {
  imageElement: HTMLImageElement | null;
  imageSize: { width: number; height: number };
  isDemoMode: boolean;
  demoModelGender: 'female' | 'male';
  onSelectDemoModel: (gender: 'female' | 'male') => void;
  isDetecting: boolean;
  detectionError: string | null;
  pins: AnatomicalPins | null;
  rawLandmarks: Point2D[];
  analysis: FacialAnalysisResult | null;
  overlays: OverlayOptions;
  onSetOverlays: React.Dispatch<React.SetStateAction<OverlayOptions>>;
  onPinMove: (key: PinKey, next: Point2D) => void;
  onResetPins: () => void;
  canResetPins: boolean;
  onUploadClick: () => void;
  onFileDrop: (file: File) => void;
  onWebcamClick: () => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  imageElement,
  imageSize,
  isDemoMode,
  demoModelGender,
  onSelectDemoModel,
  isDetecting,
  detectionError,
  pins,
  rawLandmarks,
  analysis,
  overlays,
  onSetOverlays,
  onPinMove,
  onResetPins,
  canResetPins,
  onUploadClick,
  onFileDrop,
  onWebcamClick,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredPin, setHoveredPin] = useState<PinKey | null>(null);
  const [draggingPin, setDraggingPin] = useState<PinKey | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasDim, setCanvasDim] = useState({ width: 520, height: 460 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [imageElement]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        setCanvasDim({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      if (!pins) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) =>
        Math.max(0.8, Math.min(3.5, Number((prev + delta).toFixed(2))))
      );
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [pins]);

  // Dominant portrait framing: fill the viewport cleanly while keeping the full face centered
  const layout = useMemo<CanvasRect>(() => {
    const availW = Math.max(canvasDim.width, 100);
    const availH = Math.max(canvasDim.height, 100);
    const aspect = imageSize.width / Math.max(imageSize.height, 1);

    let baseW = availW;
    let baseH = baseW / aspect;
    if (baseH > availH) {
      baseH = availH;
      baseW = baseH * aspect;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const offsetX = (canvasDim.width - drawW) / 2 + pan.x;
    const offsetY = (canvasDim.height - drawH) / 2 + pan.y;

    return { offsetX, offsetY, drawW, drawH };
  }, [canvasDim, imageSize, zoom, pan]);

  const toCanvas = useCallback(
    (p: Point2D) => ({
      x: layout.offsetX + p.x * layout.drawW,
      y: layout.offsetY + p.y * layout.drawH,
    }),
    [layout]
  );

  const toNormalized = useCallback(
    (cx: number, cy: number): Point2D => ({
      x: Math.max(0.01, Math.min(0.99, (cx - layout.offsetX) / Math.max(layout.drawW, 1))),
      y: Math.max(0.01, Math.min(0.99, (cy - layout.offsetY) / Math.max(layout.drawH, 1))),
    }),
    [layout]
  );

  const drawScene = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      rect: CanvasRect,
      forExport = false
    ) => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(0, 0, width, height);

      if (!forExport) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.03)';
        ctx.lineWidth = 1;
        const step = 28;
        for (let x = 0; x < width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
      }

      if (imageElement) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH, forExport ? 0 : 4);
        ctx.clip();
        ctx.drawImage(imageElement, rect.offsetX, rect.offsetY, rect.drawW, rect.drawH);
        ctx.restore();
      }

      if (!pins || !analysis) return;

      drawOverlays({
        ctx,
        canvasWidth: width,
        canvasHeight: height,
        rect,
        pins,
        rawLandmarks,
        analysis,
        overlays,
        hoveredPin,
        draggingPin,
        forExport,
      });
    },
    [analysis, draggingPin, hoveredPin, imageElement, overlays, pins, rawLandmarks]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvasDim.width * dpr);
    canvas.height = Math.floor(canvasDim.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    drawScene(ctx, canvasDim.width, canvasDim.height, layout, false);
    ctx.restore();
  }, [canvasDim, drawScene, layout]);

  const findNearestPin = useCallback(
    (cx: number, cy: number): PinKey | null => {
      if (!pins || !overlays.pins) return null;
      let bestKey: PinKey | null = null;
      let bestDist = 14;
      for (const meta of PIN_METADATA) {
        const pt = toCanvas(pins[meta.key]);
        const d = Math.hypot(pt.x - cx, pt.y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestKey = meta.key;
        }
      }
      return bestKey;
    },
    [overlays.pins, pins, toCanvas]
  );

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerPos(e);
    const hit = findNearestPin(x, y);
    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraggingPin(hit);
      setHoveredPin(hit);
      return;
    }
    if (zoom > 1 || pan.x !== 0 || pan.y !== 0) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerPos(e);
    if (draggingPin) {
      onPinMove(draggingPin, toNormalized(x, y));
      return;
    }
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    const hit = findNearestPin(x, y);
    setHoveredPin(hit);
  };

  const handlePointerUp = () => {
    setDraggingPin(null);
    setIsPanning(false);
  };

  const handleExportPng = () => {
    if (!pins || !analysis || !imageElement) return;
    const exportW = imageSize.width;
    const exportH = imageSize.height;
    const offscreen = document.createElement('canvas');
    offscreen.width = exportW;
    offscreen.height = exportH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    drawScene(
      ctx,
      exportW,
      exportH,
      { offsetX: 0, offsetY: 0, drawW: exportW, drawH: exportH },
      true
    );

    const url = offscreen.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = 'phiface-ratio-analysis.png';
    link.click();
  };

  const hoveredMeta = hoveredPin
    ? PIN_METADATA.find((m) => m.key === hoveredPin) ?? null
    : null;

  const isViewModified = zoom !== 1 || pan.x !== 0 || pan.y !== 0;

  const simpleToggles = [
    {
      id: 'golden',
      label: 'Wireframe',
      mobileLabel: 'Mesh',
      icon: <Sparkles className="h-3 w-3 shrink-0" />,
      active: overlays.goldenRatio,
      activeClass: 'border-[#3b5bdb] bg-[#3b5bdb]/10 text-[#3b5bdb]',
      onClick: () =>
        onSetOverlays((prev) => ({ ...prev, goldenRatio: !prev.goldenRatio })),
    },
    {
      id: 'balance',
      label: 'Guides',
      icon: <Scale className="h-3 w-3" />,
      active: overlays.thirds || overlays.symmetry,
      activeClass: 'border-[#5f747d] bg-[#5f747d]/15 text-[#181c22]',
      onClick: () =>
        onSetOverlays((prev) => {
          const next = !(prev.thirds || prev.symmetry);
          return { ...prev, thirds: next, symmetry: next };
        }),
    },
    {
      id: 'contours',
      label: 'Contours',
      icon: <Eye className="h-3 w-3" />,
      active: overlays.eyeAndJawVectors,
      activeClass: 'border-[#5f747d] bg-[#5f747d]/15 text-[#181c22]',
      onClick: () =>
        onSetOverlays((prev) => ({
          ...prev,
          eyeAndJawVectors: !prev.eyeAndJawVectors,
        })),
    },
    {
      id: 'pins',
      label: 'Adjust',
      icon: <Move className="h-3 w-3" />,
      active: overlays.pins,
      activeClass: 'border-rose-600 bg-rose-50 text-rose-700',
      onClick: () => onSetOverlays((prev) => ({ ...prev, pins: !prev.pins })),
    },
  ];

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
      {/* Top Action & Sample Model Bar */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-slate-200/80 bg-white px-2.5 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-1.5 sm:py-1.5">
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-1">
          <div className="flex items-center gap-1.5 sm:gap-1">
            <button
              onClick={onUploadClick}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181c22] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-2.5 sm:py-1 sm:text-[11px]"
            >
              <Upload className="h-4 w-4 sm:h-3 sm:w-3" />
              <span className="sm:hidden">{isDemoMode ? 'Upload' : 'Photo'}</span>
              <span className="hidden sm:inline">
                {isDemoMode ? 'Upload Your Photo' : 'New Photo'}
              </span>
            </button>
            <button
              onClick={onWebcamClick}
              title="Use Camera"
              aria-label="Capture photo with camera"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-100 sm:min-h-0 sm:rounded sm:border-slate-200 sm:bg-slate-50 sm:px-2 sm:py-1 sm:text-[11px]"
            >
              <Camera className="h-4 w-4 sm:h-3 sm:w-3" />
              <span className="sm:hidden">Selfie</span>
            </button>
          </div>

          {/* Human Model Sample Selector */}
          <div className="flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:min-h-0 sm:rounded">
            {(
              [
                { id: 'female', label: 'Model F' },
                { id: 'male', label: 'Model M' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => onSelectDemoModel(m.id)}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-medium transition sm:min-h-0 sm:rounded sm:px-2 sm:py-0.5 sm:text-[10px] ${
                  isDemoMode && demoModelGender === m.id
                    ? 'bg-white text-[#181c22] shadow-xs'
                    : 'text-[#68737d] hover:text-[#181c22]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {pins && (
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
                  title="Fit to Canvas"
                  aria-label="Fit to Canvas"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-[#3b5bdb] transition hover:bg-slate-100 sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:p-1"
                >
                  <Maximize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                </button>
              )}
              {canResetPins && (
                <button
                  onClick={() => {
                    onResetPins();
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  title="Reset Adjusted Pins"
                  aria-label="Reset Adjusted Pins"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 p-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 sm:min-h-0 sm:min-w-0 sm:rounded sm:border-0 sm:bg-transparent sm:px-1.5 sm:py-1 sm:text-[10px]"
                >
                  <RotateCcw className="h-4 w-4 sm:h-3 sm:w-3" />
                </button>
              )}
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
        )}
      </div>

      {/* Portrait Viewport */}
      <div
        ref={viewportRef}
        className="relative min-h-[280px] flex-1 overflow-hidden sm:min-h-[340px]"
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
                Analyzing facial geometry...
              </p>
            </div>
          </div>
        )}

        {detectionError && (
          <div className="absolute inset-x-3 bottom-3 z-30 flex flex-wrap items-center justify-between gap-2 rounded border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
            <span>{detectionError}</span>
            <button
              onClick={onUploadClick}
              className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white hover:bg-rose-700"
            >
              Try Another Photo
            </button>
          </div>
        )}

        {hoveredMeta ? (
          <div className="pointer-events-none absolute bottom-2 left-3 right-3 z-20 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] shadow-sm">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: PIN_GROUP_COLOR[hoveredMeta.group] }}
              />
              <span className="font-semibold text-[#181c22]">{hoveredMeta.label}:</span>
              <span className="text-[#68737d]">{hoveredMeta.description}</span>
            </div>
          </div>
        ) : (
          pins &&
          overlays.pins && (
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-20 flex justify-center sm:left-3 sm:right-3">
              <div className="inline-flex max-w-full items-center gap-1.5 rounded border border-rose-200 bg-white/95 px-2.5 py-1 text-[10px] text-[#181c22] shadow-sm">
                <Move className="h-3 w-3 shrink-0 text-rose-600" />
                <span className="truncate sm:hidden">Drag points to adjust landmarks</span>
                <span className="hidden sm:inline">
                  Drag any point to fine-tune hairline, eyes, nose, or jaw
                </span>
              </div>
            </div>
          )
        )}
      </div>

      {/* Bottom Compact Overlay Strip (clean 4-column fit on mobile, flex on desktop) */}
      {pins && !detectionError && (
        <div className="flex shrink-0 items-center justify-center border-t border-slate-200/80 bg-white px-2 py-2 sm:px-2.5 sm:py-1.5">
          <div className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:items-center sm:gap-1">
            {simpleToggles.map((item) => (
              <button
                key={item.id}
                onClick={item.onClick}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full border px-1.5 py-1.5 text-[11px] font-medium transition sm:min-h-0 sm:rounded sm:px-2 sm:py-1 sm:text-[10.5px] ${
                  item.active
                    ? item.activeClass
                    : 'border-slate-200/70 bg-slate-50 text-[#68737d] hover:bg-slate-100 hover:text-[#181c22] sm:border-transparent'
                }`}
              >
                {item.icon}
                <span className="sm:hidden">
                  {'mobileLabel' in item ? item.mobileLabel : item.label}
                </span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
