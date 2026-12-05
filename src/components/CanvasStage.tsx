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
  UserCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AnatomicalPins,
  CanvasViewMode,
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
import {
  DEFAULT_HUMAN_PALETTE,
  renderHumanFaceReplica,
  samplePaletteFromImage,
} from '../utils/humanFaceRenderer';

interface CanvasStageProps {
  imageElement: HTMLImageElement | null;
  imageSize: { width: number; height: number };
  isDemoMode: boolean;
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
  onLoadDemo: () => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  imageElement,
  imageSize,
  isDemoMode,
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
  onLoadDemo,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [viewMode, setViewMode] = useState<CanvasViewMode>('photo');
  const [splitPos, setSplitPos] = useState(0.5);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [hoveringSplit, setHoveringSplit] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<PinKey | null>(null);
  const [draggingPin, setDraggingPin] = useState<PinKey | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasDim, setCanvasDim] = useState({ width: 720, height: 600 });

  const hasContent = Boolean(imageElement || isDemoMode);

  // Sample realistic palette once per uploaded image + initial landmark set
  const sampledPalette = useMemo(() => {
    if (!imageElement || !pins) return DEFAULT_HUMAN_PALETTE;
    return samplePaletteFromImage(imageElement, pins);
    // Re-sample only when imageElement changes (not on every pin drag pixel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageElement]);

  // Reset zoom/pan/mode when a new image or demo loads
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSplitPos(0.5);
    setViewMode(imageElement ? 'photo' : 'replica');
  }, [imageElement, isDemoMode]);

  // Observe container resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        const h = Math.max(380, Math.floor(entry.contentRect.height));
        setCanvasDim({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Native non-passive wheel listener for smooth zoom without page scroll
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

  const layout = useMemo<CanvasRect>(() => {
    const padX = 28;
    const topPad = hasContent ? 56 : 24;
    const botPad = hasContent ? 64 : 24;
    const availW = Math.max(canvasDim.width - padX * 2, 100);
    const availH = Math.max(canvasDim.height - topPad - botPad, 100);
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
    const offsetY = topPad + (availH - drawH) / 2 + pan.y;

    return { offsetX, offsetY, drawW, drawH };
  }, [canvasDim, imageSize, zoom, pan, hasContent]);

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
      ctx.fillStyle = '#090c12';
      ctx.fillRect(0, 0, width, height);

      if (!forExport) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
        ctx.lineWidth = 1;
        const step = 32;
        for (let x = 0; x < width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      if (imageElement && pins && viewMode === 'split') {
        const leftW = rect.drawW * splitPos;
        const rightW = rect.drawW - leftW;
        const splitX = rect.offsetX + leftW;

        // Left side: Real Photo
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH, forExport ? 0 : 12);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(rect.offsetX, rect.offsetY, leftW, rect.drawH);
        ctx.clip();
        ctx.drawImage(imageElement, rect.offsetX, rect.offsetY, rect.drawW, rect.drawH);
        ctx.restore();

        // Right side: Human-Textured Replica
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH, forExport ? 0 : 12);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(splitX, rect.offsetY, rightW, rect.drawH);
        ctx.clip();
        renderHumanFaceReplica({
          ctx,
          rect,
          pins,
          rawLandmarks,
          palette: sampledPalette,
          roundClip: false,
        });
        ctx.restore();

        // Split divider line & draggable studio knob
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(splitX, rect.offsetY);
        ctx.lineTo(splitX, rect.offsetY + rect.drawH);
        ctx.stroke();

        if (!forExport) {
          const drawCornerLabel = (txt: string, x: number, align: CanvasTextAlign) => {
            ctx.font = '600 10px Inter, sans-serif';
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
            ctx.fillText(txt, x, rect.offsetY + 12);
          };
          if (leftW > 65) drawCornerLabel('PHOTO', rect.offsetX + 12, 'left');
          if (rightW > 65) drawCornerLabel('REPLICA', rect.offsetX + rect.drawW - 12, 'right');

          const handleY = rect.offsetY + rect.drawH * 0.5;
          ctx.fillStyle = '#0d111a';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(splitX, handleY, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.font = '700 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('‹ ›', splitX, handleY + 0.5);
        }
        ctx.restore();
      } else if (pins && (viewMode === 'replica' || !imageElement)) {
        renderHumanFaceReplica({
          ctx,
          rect,
          pins,
          rawLandmarks,
          palette: imageElement ? sampledPalette : DEFAULT_HUMAN_PALETTE,
          roundClip: !forExport,
        });
      } else if (imageElement) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH, forExport ? 0 : 12);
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
    [
      analysis,
      draggingPin,
      hoveredPin,
      imageElement,
      overlays,
      pins,
      rawLandmarks,
      sampledPalette,
      splitPos,
      viewMode,
    ]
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
      let bestDist = 13;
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

  const isNearSplitLine = useCallback(
    (cx: number, cy: number): boolean => {
      if (!imageElement || !pins || viewMode !== 'split') return false;
      const splitX = layout.offsetX + layout.drawW * splitPos;
      return (
        Math.abs(cx - splitX) <= 16 &&
        cy >= layout.offsetY &&
        cy <= layout.offsetY + layout.drawH
      );
    },
    [imageElement, layout, pins, splitPos, viewMode]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerPos(e);
    const hit = findNearestPin(x, y);
    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraggingPin(hit);
      setHoveredPin(hit);
      return;
    }
    if (isNearSplitLine(x, y)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraggingSplit(true);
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
    if (draggingSplit) {
      const next = (x - layout.offsetX) / Math.max(layout.drawW, 1);
      setSplitPos(Math.max(0.08, Math.min(0.92, next)));
      return;
    }
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    setHoveringSplit(isNearSplitLine(x, y));
    const hit = findNearestPin(x, y);
    setHoveredPin(hit);
  };

  const handlePointerUp = () => {
    setDraggingPin(null);
    setDraggingSplit(false);
    setIsPanning(false);
  };

  const handleExportPng = () => {
    if (!pins || !analysis) return;
    const exportW = imageElement ? imageSize.width : 900;
    const exportH = imageElement ? imageSize.height : 1200;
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
      label: 'Golden Ratio',
      icon: <Sparkles className="h-3.5 w-3.5" />,
      active: overlays.goldenRatio,
      activeClass: 'border-amber-400/45 bg-amber-400/15 text-amber-300',
      onClick: () =>
        onSetOverlays((prev) => ({ ...prev, goldenRatio: !prev.goldenRatio })),
    },
    {
      id: 'balance',
      label: 'Thirds & Symmetry',
      icon: <Scale className="h-3.5 w-3.5" />,
      active: overlays.thirds || overlays.symmetry,
      activeClass: 'border-emerald-400/45 bg-emerald-400/15 text-emerald-300',
      onClick: () =>
        onSetOverlays((prev) => {
          const next = !(prev.thirds || prev.symmetry);
          return { ...prev, thirds: next, symmetry: next };
        }),
    },
    {
      id: 'contours',
      label: 'Face Contours',
      icon: <Eye className="h-3.5 w-3.5" />,
      active: overlays.eyeAndJawVectors,
      activeClass: 'border-sky-400/45 bg-sky-400/15 text-sky-300',
      onClick: () =>
        onSetOverlays((prev) => ({
          ...prev,
          eyeAndJawVectors: !prev.eyeAndJawVectors,
        })),
    },
    {
      id: 'pins',
      label: 'Adjust Points',
      icon: <Move className="h-3.5 w-3.5" />,
      active: overlays.pins,
      activeClass: 'border-rose-400/45 bg-rose-400/15 text-rose-300',
      onClick: () => onSetOverlays((prev) => ({ ...prev, pins: !prev.pins })),
    },
  ];

  return (
    <div
      ref={containerRef}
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
      className={`relative flex h-full min-h-[420px] w-full flex-col overflow-hidden rounded-2xl border bg-[#090c12] transition-colors ${
        isDragOver ? 'border-amber-400 ring-2 ring-amber-400/20' : 'border-slate-800/80'
      }`}
    >
      {/* Top Floating Action & View Mode Bar */}
      {hasContent && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/90 bg-[#0d111a]/90 px-2 py-1.5 backdrop-blur-md">
            <button
              onClick={onUploadClick}
              className="flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-300 transition hover:bg-amber-400/25"
            >
              <Upload className="h-3.5 w-3.5" />
              {isDemoMode ? 'Upload Photo' : 'New'}
            </button>
            <button
              onClick={onWebcamClick}
              className="flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Camera className="h-3.5 w-3.5" />
              Camera
            </button>

            {imageElement && pins && (
              <div className="ml-1 flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-0.5">
                {(
                  [
                    { id: 'photo', label: 'Photo' },
                    { id: 'replica', label: 'Replica' },
                    { id: 'split', label: 'Split' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setViewMode(mode.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                      viewMode === mode.id
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode.id === 'replica' && <UserCheck className="h-3 w-3" />}
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {isDemoMode && (
              <span className="hidden rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300 sm:inline-block">
                Sample Face
              </span>
            )}
          </div>

          {pins && (
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-800/90 bg-[#0d111a]/90 p-1 backdrop-blur-md">
              <button
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
                title="Zoom Out"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[38px] text-center font-mono text-[11px] text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
                title="Zoom In"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {isViewModified && (
                <button
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  title="Fit to Canvas"
                  className="rounded-lg p-1.5 text-sky-300 transition hover:bg-slate-800"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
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
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-amber-300 transition hover:bg-amber-400/15"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Pins
                </button>
              )}
              <button
                onClick={handleExportPng}
                title="Download Annotated PNG"
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
            </div>
          )}
        </div>
      )}

      {/* Interactive Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`h-full w-full touch-none ${
          draggingPin
            ? 'cursor-grabbing'
            : draggingSplit || hoveringSplit
              ? 'cursor-ew-resize'
              : hoveredPin
                ? 'cursor-grab'
                : zoom > 1
                  ? 'cursor-move'
                  : 'cursor-default'
        }`}
      />

      {/* Empty State Dropzone */}
      {!hasContent && !isDetecting && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <div className="pointer-events-auto max-w-md rounded-2xl border border-dashed border-slate-700/80 bg-[#0d121c]/92 p-7 shadow-2xl backdrop-blur-md">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-500/5 text-amber-300 ring-1 ring-amber-400/35">
              <Upload className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-white">
              Analyze Your Face Ratios
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Everything runs privately on your device—photos are never uploaded.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-slate-900/60 p-2.5 text-left text-[11px]">
              <div>
                <div className="font-semibold text-amber-300">1. Upload</div>
                <div className="mt-0.5 text-slate-400">Straight-on photo or camera</div>
              </div>
              <div>
                <div className="font-semibold text-emerald-300">2. Explore</div>
                <div className="mt-0.5 text-slate-400">Ratios &amp; human replica</div>
              </div>
              <div>
                <div className="font-semibold text-sky-300">3. Track</div>
                <div className="mt-0.5 text-slate-400">Daily log &amp; compare</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={onUploadClick}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-300"
              >
                <Upload className="h-4 w-4" />
                Choose Photo
              </button>
              <button
                onClick={onWebcamClick}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                <Camera className="h-4 w-4" />
                Use Camera
              </button>
              <button
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-sky-300 transition hover:border-sky-500/40 hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4" />
                Try Sample Face
              </button>
            </div>
            <p className="mt-4 text-[11px] text-slate-500">
              Tip: Neutral expression, hair off forehead, camera at eye level.
            </p>
          </div>
        </div>
      )}

      {/* Loading Indicator */}
      {isDetecting && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#080a0f]/75 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-[#0f1420] px-7 py-5 shadow-2xl">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
            <p className="text-sm font-medium text-slate-200">
              Mapping facial proportions &amp; building replica...
            </p>
          </div>
        </div>
      )}

      {/* Detection Error Banner */}
      {detectionError && (
        <div className="absolute inset-x-4 bottom-4 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/90 px-4 py-3 text-xs text-rose-200 backdrop-blur-md">
          <span>{detectionError}</span>
          <button
            onClick={onUploadClick}
            className="rounded-lg bg-rose-500/25 px-3 py-1 font-semibold text-white hover:bg-rose-500/40"
          >
            Try Another Photo
          </button>
        </div>
      )}

      {/* Floating Pin Tooltip or Adjust-Points Hint */}
      {hoveredMeta ? (
        <div className="pointer-events-none absolute bottom-14 left-3 right-3 z-20 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700/90 bg-[#0d111a]/95 px-3 py-1.5 text-xs shadow-lg backdrop-blur-md">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: PIN_GROUP_COLOR[hoveredMeta.group] }}
            />
            <span className="font-semibold text-white">{hoveredMeta.label}:</span>
            <span className="text-slate-300">{hoveredMeta.description}</span>
          </div>
        </div>
      ) : (
        hasContent &&
        pins &&
        overlays.pins && (
          <div className="pointer-events-none absolute bottom-14 left-3 right-3 z-20 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-xl border border-rose-400/25 bg-[#0d111a]/90 px-3 py-1 text-[11px] text-slate-300 shadow-lg backdrop-blur-md">
              <Move className="h-3 w-3 text-rose-300" />
              <span>Drag any dot to adjust hairline, eyes, nose, or jaw</span>
            </div>
          </div>
        )
      )}

      {/* Bottom Docked Simple Overlay Strip */}
      {hasContent && pins && !detectionError && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto no-scrollbar rounded-xl border border-slate-800/90 bg-[#0d111a]/92 p-1.5 backdrop-blur-md">
            {simpleToggles.map((item) => (
              <button
                key={item.id}
                onClick={item.onClick}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  item.active
                    ? item.activeClass
                    : 'border-transparent bg-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
