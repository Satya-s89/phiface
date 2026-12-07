import type {
  SideOverlayOptions,
  SidePinKey,
  SideProfileAnalysisResult,
  SideProfilePins,
} from '../types/face';
import { type CanvasRect, drawSmoothSpline, drawVectorSegment } from './canvasOverlays';

export const SIDE_PIN_GROUP_COLOR: Record<string, string> = {
  profileLine: '#3b5bdb',
  jawNeck: '#0f766e',
  eyeReference: '#64748b',
};

function drawLightPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  textColor: string,
  borderColor = 'rgba(15, 23, 42, 0.14)'
) {
  ctx.save();
  ctx.font = '600 10.5px "JetBrains Mono", monospace';
  const metrics = ctx.measureText(text);
  const padX = 6;
  const boxW = metrics.width + padX * 2;
  const boxH = 18;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawAngleArc(
  ctx: CanvasRenderingContext2D,
  vertex: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  radius: number,
  color: string
) {
  const a1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
  const a2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
  let diff = a2 - a1;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(vertex.x, vertex.y, radius, a1, a1 + diff, diff < 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawSideProfileOverlays(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  pins: SideProfilePins,
  analysis: SideProfileAnalysisResult,
  options: SideOverlayOptions,
  activePin: SidePinKey | null
) {
  const p = (k: SidePinKey) => ({
    x: rect.offsetX + pins[k].x * rect.drawW,
    y: rect.offsetY + pins[k].y * rect.drawH,
  });

  const trichion = p('trichion');
  const glabella = p('glabella');
  const nasion = p('nasion');
  const noseTip = p('noseTip');
  const subnasale = p('subnasale');
  const upperLip = p('upperLip');
  const lowerLip = p('lowerLip');
  const pogonion = p('pogonion');
  const menton = p('menton');
  const gonion = p('gonion');
  const tragion = p('tragion');
  const orbitale = p('orbitale');
  const cervicale = p('cervicale');
  const neckBase = p('neckBase');

  const dir = analysis.facing === 'right' ? 1 : -1;

  // 1. Frankfort Horizontal & Vertical Thirds
  if (options.frankfortAndThirds) {
    const ext = rect.drawW * 0.16;
    drawVectorSegment(
      ctx,
      { x: tragion.x - ext * 0.4 * dir, y: tragion.y },
      { x: orbitale.x + ext * dir, y: orbitale.y },
      'rgba(100, 116, 139, 0.72)',
      1.15,
      true
    );

    const xMin = Math.min(tragion.x, gonion.x) - rect.drawW * 0.06;
    const xMax = Math.max(noseTip.x, glabella.x) + rect.drawW * 0.07;
    [trichion.y, glabella.y, subnasale.y, menton.y].forEach((yVal) => {
      drawVectorSegment(
        ctx,
        { x: xMin, y: yVal },
        { x: xMax, y: yVal },
        'rgba(148, 163, 184, 0.5)',
        0.95,
        true
      );
    });

    if (options.labels) {
      drawLightPill(ctx, 'FRANKFORT', orbitale.x + 28 * dir, orbitale.y - 12, '#475569');
    }
  }

  // 2. Jawline, Ramus, Cervicomental & Cervical Posture Plumb
  if (options.jawAndNeck) {
    // Ramus (tragion -> gonion) & Mandibular body (gonion -> menton -> pogonion)
    drawSmoothSpline(
      ctx,
      [tragion, gonion, menton, pogonion],
      'rgba(59, 91, 219, 0.85)',
      1.8
    );

    // Cervicomental submental line (menton -> cervicale -> neckBase)
    drawVectorSegment(ctx, menton, cervicale, '#0f766e', 1.6);
    drawVectorSegment(ctx, cervicale, neckBase, '#0f766e', 1.6);

    // Craniovertebral / Ear-over-Neck Plumb Line
    drawVectorSegment(
      ctx,
      tragion,
      { x: neckBase.x, y: tragion.y },
      'rgba(100, 116, 139, 0.55)',
      1.0,
      true
    );
    drawVectorSegment(ctx, neckBase, { x: neckBase.x, y: tragion.y }, 'rgba(15, 118, 110, 0.65)', 1.2, true);
    drawVectorSegment(ctx, tragion, neckBase, '#5f747d', 1.35, true);

    // Profile silhouette triangulation
    drawSmoothSpline(
      ctx,
      [trichion, glabella, nasion, noseTip, subnasale, upperLip, lowerLip, pogonion],
      'rgba(59, 91, 219, 0.55)',
      1.1
    );
    drawVectorSegment(ctx, tragion, nasion, 'rgba(59, 91, 219, 0.38)', 0.9);
    drawVectorSegment(ctx, tragion, subnasale, 'rgba(59, 91, 219, 0.34)', 0.9);
    drawVectorSegment(ctx, gonion, orbitale, 'rgba(59, 91, 219, 0.32)', 0.9);
  }

  // 3. Ricketts E-Line (Nose Tip -> Chin Pogonion) & Nasal-Facial Angles
  if (options.eLine) {
    // Extend E-Line slightly above nose tip and below pogonion
    const vx = pogonion.x - noseTip.x;
    const vy = pogonion.y - noseTip.y;
    const eStart = { x: noseTip.x - vx * 0.14, y: noseTip.y - vy * 0.14 };
    const eEnd = { x: pogonion.x + vx * 0.14, y: pogonion.y + vy * 0.14 };
    drawVectorSegment(ctx, eStart, eEnd, '#3b5bdb', 2.0);

    // Nasolabial legs
    drawVectorSegment(ctx, noseTip, subnasale, 'rgba(59, 91, 219, 0.72)', 1.35);
    drawVectorSegment(ctx, subnasale, upperLip, 'rgba(59, 91, 219, 0.72)', 1.35);

    if (options.labels) {
      drawLightPill(
        ctx,
        `E-LINE (L ${analysis.lowerLipELineMm > 0 ? '+' : ''}${analysis.lowerLipELineMm}mm)`,
        noseTip.x + 42 * dir,
        noseTip.y - 16,
        '#3b5bdb',
        'rgba(59, 91, 219, 0.25)'
      );
    }
  }

  // 4. Geometric Angle Arcs & Degree Badges
  if (options.angles) {
    drawAngleArc(ctx, gonion, tragion, menton, 24, '#3b5bdb');
    drawAngleArc(ctx, subnasale, noseTip, upperLip, 18, '#6366f1');
    drawAngleArc(ctx, cervicale, menton, neckBase, 20, '#0f766e');

    if (options.labels) {
      drawLightPill(
        ctx,
        `GONIAL ${analysis.gonialAngleDeg}°`,
        gonion.x - 36 * dir,
        gonion.y + 18,
        '#3b5bdb',
        'rgba(59, 91, 219, 0.28)'
      );
      drawLightPill(
        ctx,
        `NL ${analysis.nasolabialAngleDeg}°`,
        subnasale.x + 36 * dir,
        subnasale.y + 6,
        '#4338ca'
      );
      drawLightPill(
        ctx,
        `NECK ${analysis.cervicomentalAngleDeg}°`,
        cervicale.x - 38 * dir,
        cervicale.y + 18,
        '#0f766e'
      );
    }
  }

  // 5. Draggable Anatomical Landmark Pins
  if (options.pins) {
    (Object.keys(pins) as SidePinKey[]).forEach((key) => {
      const pt = p(key);
      const isActive = activePin === key;
      const color =
        key === 'gonion' || key === 'menton' || key === 'cervicale' || key === 'neckBase'
          ? SIDE_PIN_GROUP_COLOR.jawNeck
          : key === 'tragion' || key === 'orbitale'
            ? SIDE_PIN_GROUP_COLOR.eyeReference
            : SIDE_PIN_GROUP_COLOR.profileLine;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isActive ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#ffffff' : color;
      ctx.fill();
      ctx.lineWidth = isActive ? 2.5 : 1.8;
      ctx.strokeStyle = isActive ? color : '#ffffff';
      ctx.stroke();
      ctx.restore();
    });
  }
}
