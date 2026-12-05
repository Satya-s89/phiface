import type {
  AnatomicalPins,
  FacialAnalysisResult,
  OverlayOptions,
  PinKey,
  Point2D,
} from '../types/face';
import { PIN_METADATA } from './faceGeometry';

export const PIN_GROUP_COLOR: Record<string, string> = {
  midline: '#f5c97b',
  contour: '#38bdf8',
  eyes: '#34d399',
  brows: '#a78bfa',
  noseMouth: '#fb7185',
};

export interface CanvasRect {
  offsetX: number;
  offsetY: number;
  drawW: number;
  drawH: number;
}

export function drawVectorSegment(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  color: string,
  lineWidth = 1.6,
  dashed = false
) {
  ctx.save();
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = 'rgba(6, 8, 14, 0.52)';
  ctx.lineWidth = lineWidth + 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawSmoothSpline(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  strokeStyle: string | CanvasGradient,
  lineWidth: number,
  closed = false
) {
  if (pts.length < 2) return;
  const trace = () => {
    ctx.beginPath();
    if (closed) {
      const startMidX = (pts[pts.length - 1].x + pts[0].x) / 2;
      const startMidY = (pts[pts.length - 1].y + pts[0].y) / 2;
      ctx.moveTo(startMidX, startMidY);
      for (let i = 0; i < pts.length; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];
        ctx.quadraticCurveTo(
          curr.x,
          curr.y,
          (curr.x + next.x) / 2,
          (curr.y + next.y) / 2
        );
      }
      ctx.closePath();
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 2) {
        ctx.lineTo(pts[1].x, pts[1].y);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) / 2;
          const yc = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      }
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  trace();
  ctx.strokeStyle = 'rgba(6, 8, 14, 0.58)';
  ctx.lineWidth = lineWidth + 2.4;
  ctx.stroke();

  trace();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawOverlays(params: {
  ctx: CanvasRenderingContext2D;
  canvasWidth: number;
  canvasHeight: number;
  rect: CanvasRect;
  pins: AnatomicalPins;
  rawLandmarks: Point2D[];
  analysis: FacialAnalysisResult;
  overlays: OverlayOptions;
  hoveredPin: PinKey | null;
  draggingPin: PinKey | null;
  forExport?: boolean;
}) {
  const {
    ctx,
    canvasWidth,
    canvasHeight,
    rect,
    pins,
    rawLandmarks,
    analysis,
    overlays,
    hoveredPin,
    draggingPin,
    forExport = false,
  } = params;

  const mapPt = (p: Point2D) => ({
    x: rect.offsetX + p.x * rect.drawW,
    y: rect.offsetY + p.y * rect.drawH,
  });

  const pL = mapPt(pins.pupilLeft);
  const pR = mapPt(pins.pupilRight);
  const ipdPx = Math.max(Math.hypot(pR.x - pL.x, pR.y - pL.y), 1);
  const ux = { x: (pR.x - pL.x) / ipdPx, y: (pR.y - pL.y) / ipdPx };
  const uy = { x: -ux.y, y: ux.x };
  const origin = { x: (pL.x + pR.x) / 2, y: (pL.y + pR.y) / 2 };

  const project = (pt: { x: number; y: number }) => ({
    x: (pt.x - origin.x) * ux.x + (pt.y - origin.y) * ux.y,
    y: (pt.x - origin.x) * uy.x + (pt.y - origin.y) * uy.y,
  });

  const unproject = (u: number, v: number) => ({
    x: origin.x + u * ux.x + v * uy.x,
    y: origin.y + u * ux.y + v * uy.y,
  });

  const zyL = project(mapPt(pins.zygionLeft));
  const zyR = project(mapPt(pins.zygionRight));
  const tri = project(mapPt(pins.trichion));
  const gla = project(mapPt(pins.glabella));
  const sub = project(mapPt(pins.subnasale));
  const men = project(mapPt(pins.menton));

  const leftBound = zyL.x - rect.drawW * 0.06;
  const rightBound = zyR.x + rect.drawW * 0.06;
  const topBound = tri.y - rect.drawH * 0.04;
  const botBound = men.y + rect.drawH * 0.04;

  const drawBadge = (text: string, rawX: number, rawY: number, color: string) => {
    if (!overlays.labels) return;
    ctx.save();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    const m = ctx.measureText(text);
    const padX = 6;
    const boxW = m.width + padX * 2;
    const boxH = 18;
    const minX = boxW / 2 + 8;
    const maxX = canvasWidth - boxW / 2 - 8;
    const minY = (forExport ? 14 : 60) + boxH / 2;
    const maxY = canvasHeight - (forExport ? 14 : 68) - boxH / 2;
    const x = Math.max(minX, Math.min(maxX, rawX));
    const y = Math.max(minY, Math.min(maxY, rawY));

    ctx.fillStyle = 'rgba(9, 12, 18, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  };

  // 1. Mesh points
  if (overlays.mesh && rawLandmarks.length > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
    for (const lm of rawLandmarks) {
      const c = mapPt(lm);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Facial Thirds
  if (overlays.thirds) {
    const yLevels = [tri.y, gla.y, sub.y, men.y];
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 201, 123, 0.72)';
    ctx.lineWidth = 1.35;
    ctx.setLineDash([6, 4]);
    for (const yLvl of yLevels) {
      const a = unproject(leftBound, yLvl);
      const b = unproject(rightBound, yLvl);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    const thirdMids = [
      { y: (tri.y + gla.y) / 2, text: `U ${analysis.thirds.upperPct.toFixed(1)}%` },
      { y: (gla.y + sub.y) / 2, text: `M ${analysis.thirds.middlePct.toFixed(1)}%` },
      { y: (sub.y + men.y) / 2, text: `L ${analysis.thirds.lowerPct.toFixed(1)}%` },
    ];
    for (const tm of thirdMids) {
      const pos = unproject(rightBound + 26, tm.y);
      drawBadge(tm.text, pos.x, pos.y, '#f5c97b');
    }
    ctx.restore();
  }

  // 3. Facial Fifths
  if (overlays.fifths) {
    const eLO = project(mapPt(pins.eyeLeftOuter));
    const eLI = project(mapPt(pins.eyeLeftInner));
    const eRI = project(mapPt(pins.eyeRightInner));
    const eRO = project(mapPt(pins.eyeRightOuter));
    const xs = [zyL.x, eLO.x, eLI.x, eRI.x, eRO.x, zyR.x];

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    for (const x of xs) {
      const a = unproject(x, topBound);
      const b = unproject(x, botBound);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (let i = 0; i < 5; i++) {
      const midX = (xs[i] + xs[i + 1]) / 2;
      const pos = unproject(midX, topBound - 14);
      drawBadge(`${analysis.fifths.segmentsPct[i].toFixed(0)}%`, pos.x, pos.y, '#38bdf8');
    }
    ctx.restore();
  }

  // 4. Golden Ratio Frame & Phi Dividers
  if (overlays.goldenRatio) {
    ctx.save();
    const tl = unproject(zyL.x, tri.y);
    const tr = unproject(zyR.x, tri.y);
    const br = unproject(zyR.x, men.y);
    const bl = unproject(zyL.x, men.y);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.stroke();

    const bracketLen = Math.min(22, (zyR.x - zyL.x) * 0.14);
    const corners: Array<[number, number, number, number]> = [
      [zyL.x, tri.y, 1, 1],
      [zyR.x, tri.y, -1, 1],
      [zyR.x, men.y, -1, -1],
      [zyL.x, men.y, 1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      const c0 = unproject(cx, cy);
      const ch = unproject(cx + sx * bracketLen, cy);
      const cv = unproject(cx, cy + sy * bracketLen);
      drawVectorSegment(ctx, c0, ch, 'rgba(251, 191, 36, 0.92)', 1.9);
      drawVectorSegment(ctx, c0, cv, 'rgba(251, 191, 36, 0.92)', 1.9);
    }

    const faceH = men.y - tri.y;
    const phiLineY = men.y - faceH / 1.618034;
    const pA = unproject(zyL.x, phiLineY);
    const pB = unproject(zyR.x, phiLineY);
    drawVectorSegment(ctx, pA, pB, 'rgba(251, 191, 36, 0.6)', 1.25, true);

    const labelPos = unproject(zyL.x - 24, phiLineY);
    drawBadge('φ 1.618', labelPos.x, labelPos.y, '#fbbf24');

    const mL = mapPt(pins.mouthLeft);
    const mR = mapPt(pins.mouthRight);
    const nL = mapPt(pins.noseAlarLeft);
    const nR = mapPt(pins.noseAlarRight);
    const mA = { x: mL.x, y: mL.y + 14 };
    const mB = { x: mR.x, y: mR.y + 14 };
    const nA = { x: nL.x, y: nL.y + 6 };
    const nB = { x: nR.x, y: nR.y + 6 };
    drawVectorSegment(ctx, mA, mB, 'rgba(251, 113, 133, 0.85)', 1.4);
    drawVectorSegment(
      ctx,
      { x: mA.x, y: mA.y - 4 },
      { x: mA.x, y: mA.y + 4 },
      'rgba(251, 113, 133, 0.85)',
      1.4
    );
    drawVectorSegment(
      ctx,
      { x: mB.x, y: mB.y - 4 },
      { x: mB.x, y: mB.y + 4 },
      'rgba(251, 113, 133, 0.85)',
      1.4
    );
    drawVectorSegment(ctx, nA, nB, 'rgba(251, 113, 133, 0.72)', 1.3);

    ctx.restore();
  }

  // 5. Bilateral Symmetry Axis
  if (overlays.symmetry) {
    const nas = project(mapPt(pins.nasion));
    const midX = (nas.x + sub.x + men.x) / 3;
    const topSym = unproject(midX, topBound - 8);
    const botSym = unproject(midX, botBound + 8);

    drawVectorSegment(ctx, topSym, botSym, 'rgba(52, 211, 153, 0.85)', 1.45);

    const pairs: Array<[Point2D, Point2D]> = [
      [pins.pupilLeft, pins.pupilRight],
      [pins.zygionLeft, pins.zygionRight],
      [pins.mouthLeft, pins.mouthRight],
      [pins.gonionLeft, pins.gonionRight],
    ];
    for (const [lPt, rPt] of pairs) {
      drawVectorSegment(
        ctx,
        mapPt(lPt),
        mapPt(rPt),
        'rgba(52, 211, 153, 0.35)',
        1,
        true
      );
    }
  }

  // 6. Canthal Tilt, Brows, Side Contours & Jawline Vectors
  if (overlays.eyeAndJawVectors) {
    ctx.save();
    const eLO = mapPt(pins.eyeLeftOuter);
    const eLI = mapPt(pins.eyeLeftInner);
    const eRI = mapPt(pins.eyeRightInner);
    const eRO = mapPt(pins.eyeRightOuter);

    const eyeLeftSpan = Math.hypot(eLI.x - eLO.x, eLI.y - eLO.y);
    const eyeRightSpan = Math.hypot(eRO.x - eRI.x, eRO.y - eRI.y);
    drawVectorSegment(
      ctx,
      eLI,
      { x: eLI.x - ux.x * eyeLeftSpan, y: eLI.y - ux.y * eyeLeftSpan },
      'rgba(52, 211, 153, 0.38)',
      1,
      true
    );
    drawVectorSegment(
      ctx,
      eRI,
      { x: eRI.x + ux.x * eyeRightSpan, y: eRI.y + ux.y * eyeRightSpan },
      'rgba(52, 211, 153, 0.38)',
      1,
      true
    );

    drawVectorSegment(ctx, eLO, eLI, '#34d399', 1.75);
    drawVectorSegment(ctx, eRI, eRO, '#34d399', 1.75);

    drawBadge(
      `${analysis.canthalTiltLeftDeg >= 0 ? '+' : ''}${analysis.canthalTiltLeftDeg.toFixed(1)}°`,
      eLO.x - 22,
      eLO.y - 18,
      '#34d399'
    );
    drawBadge(
      `${analysis.canthalTiltRightDeg >= 0 ? '+' : ''}${analysis.canthalTiltRightDeg.toFixed(1)}°`,
      eRO.x + 22,
      eRO.y - 18,
      '#34d399'
    );

    const bLI = mapPt(pins.browLeftInner);
    const bLP = mapPt(pins.browLeftPeak);
    const bLO = mapPt(pins.browLeftOuter);
    const bRI = mapPt(pins.browRightInner);
    const bRP = mapPt(pins.browRightPeak);
    const bRO = mapPt(pins.browRightOuter);

    drawSmoothSpline(ctx, [bLO, bLP, bLI], 'rgba(167, 139, 250, 0.9)', 1.8);
    drawSmoothSpline(ctx, [bRI, bRP, bRO], 'rgba(167, 139, 250, 0.9)', 1.8);

    const fL = mapPt(pins.foreheadLeft);
    const fR = mapPt(pins.foreheadRight);
    const zL = mapPt(pins.zygionLeft);
    const zR = mapPt(pins.zygionRight);
    const gL = mapPt(pins.gonionLeft);
    const gR = mapPt(pins.gonionRight);
    const chin = mapPt(pins.menton);

    const jawGrad = ctx.createLinearGradient(zL.x, zL.y, zR.x, chin.y);
    jawGrad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
    jawGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.95)');
    jawGrad.addColorStop(1, 'rgba(56, 189, 248, 0.92)');

    if (rawLandmarks.length >= 468) {
      const leftSideIndices = [54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152];
      const rightSideIndices = [284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152];
      drawSmoothSpline(
        ctx,
        leftSideIndices.map((i) => rawLandmarks[i]).filter(Boolean).map(mapPt),
        jawGrad,
        2.0
      );
      drawSmoothSpline(
        ctx,
        rightSideIndices.map((i) => rawLandmarks[i]).filter(Boolean).map(mapPt),
        jawGrad,
        2.0
      );
    } else {
      drawSmoothSpline(ctx, [fL, zL, gL, chin], jawGrad, 2.0);
      drawSmoothSpline(ctx, [fR, zR, gR, chin], jawGrad, 2.0);
    }

    drawVectorSegment(ctx, gL, chin, 'rgba(56, 189, 248, 0.48)', 1.2, true);
    drawVectorSegment(ctx, gR, chin, 'rgba(56, 189, 248, 0.48)', 1.2, true);

    const drawJawCalipers = (
      gonionPt: { x: number; y: number },
      dirSign: -1 | 1,
      angleDeg: number
    ) => {
      const refLen = Math.max(24, rect.drawW * 0.045);
      const horizPt = {
        x: gonionPt.x - dirSign * refLen * ux.x,
        y: gonionPt.y - dirSign * refLen * ux.y,
      };
      drawVectorSegment(ctx, gonionPt, horizPt, 'rgba(56, 189, 248, 0.45)', 1, true);

      const baseAng = Math.atan2(chin.y - gonionPt.y, chin.x - gonionPt.x);
      const refAng = Math.atan2(horizPt.y - gonionPt.y, horizPt.x - gonionPt.x);
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const arcR = 16;
      if (dirSign === -1) {
        ctx.arc(gonionPt.x, gonionPt.y, arcR, refAng, baseAng, false);
      } else {
        ctx.arc(gonionPt.x, gonionPt.y, arcR, baseAng, refAng, false);
      }
      ctx.stroke();
      ctx.restore();

      drawBadge(`${angleDeg.toFixed(0)}°`, gonionPt.x + dirSign * 26, gonionPt.y + 8, '#38bdf8');
    };

    drawJawCalipers(gL, -1, analysis.jawTaperLeftDeg);
    drawJawCalipers(gR, 1, analysis.jawTaperRightDeg);

    if (Math.abs(analysis.pose.yawDeg) >= 7) {
      const glaPt = mapPt(pins.glabella);
      const nasPt = mapPt(pins.nasion);
      const tipPt = mapPt(pins.noseTip);
      const subPt = mapPt(pins.subnasale);
      const uLipPt = mapPt(pins.upperLipTop);
      const lLipPt = mapPt(pins.lowerLipBottom);

      drawSmoothSpline(
        ctx,
        [glaPt, nasPt, tipPt, subPt, uLipPt, lLipPt, chin],
        'rgba(244, 114, 182, 0.9)',
        1.8
      );
      drawVectorSegment(ctx, tipPt, chin, 'rgba(251, 191, 36, 0.85)', 1.4, true);
      drawBadge(
        'E-Line',
        (tipPt.x + chin.x) / 2 + (analysis.pose.yawDeg > 0 ? 28 : -28),
        (tipPt.y + chin.y) / 2,
        '#fbbf24'
      );
    }

    ctx.restore();
  }

  // 7. Interactive Anatomical Pins
  if (overlays.pins) {
    for (const meta of PIN_METADATA) {
      const pt = mapPt(pins[meta.key]);
      const isActive = hoveredPin === meta.key || draggingPin === meta.key;
      const color = PIN_GROUP_COLOR[meta.group] ?? '#f8fafc';
      const radius = isActive ? 6 : 3.4;

      ctx.save();
      if (isActive) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = `${color}38`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#090c12';
      ctx.fill();
      ctx.lineWidth = isActive ? 2.4 : 1.7;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();
    }
  }
}
