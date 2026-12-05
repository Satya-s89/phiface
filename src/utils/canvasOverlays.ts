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
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = lineWidth + 1.2;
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
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = lineWidth + 1.3;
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
    const minY = 12 + boxH / 2;
    const maxY = canvasHeight - 12 - boxH / 2;
    const x = Math.max(minX, Math.min(maxX, rawX));
    const y = Math.max(minY, Math.min(maxY, rawY));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  };

  // 1. Royal-Blue Golden Ratio Geometric Wireframe Mesh (Reference style)
  if (overlays.goldenRatio) {
    drawBlueGeometricMesh(ctx, mapPt, pins, rawLandmarks);
  }

  // 2. Mesh points
  if (overlays.mesh && rawLandmarks.length > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(74, 101, 214, 0.45)';
    for (const lm of rawLandmarks) {
      const c = mapPt(lm);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Facial Thirds
  if (overlays.thirds) {
    const yLevels = [tri.y, gla.y, sub.y, men.y];
    ctx.save();
    ctx.strokeStyle = 'rgba(95, 116, 125, 0.8)';
    ctx.lineWidth = 1.3;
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
      drawBadge(tm.text, pos.x, pos.y, '#334155');
    }
    ctx.restore();
  }

  // 4. Facial Fifths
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
      drawBadge(`${analysis.fifths.segmentsPct[i].toFixed(0)}%`, pos.x, pos.y, '#0369a1');
    }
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

    drawVectorSegment(ctx, eLO, eLI, '#059669', 1.4);
    drawVectorSegment(ctx, eRI, eRO, '#059669', 1.4);

    drawBadge(
      `${analysis.canthalTiltLeftDeg >= 0 ? '+' : ''}${analysis.canthalTiltLeftDeg.toFixed(1)}°`,
      eLO.x - 28,
      eLO.y + 4,
      '#047857'
    );
    drawBadge(
      `${analysis.canthalTiltRightDeg >= 0 ? '+' : ''}${analysis.canthalTiltRightDeg.toFixed(1)}°`,
      eRO.x + 28,
      eRO.y + 4,
      '#047857'
    );

    const bLI = mapPt(pins.browLeftInner);
    const bLP = mapPt(pins.browLeftPeak);
    const bLO = mapPt(pins.browLeftOuter);
    const bRI = mapPt(pins.browRightInner);
    const bRP = mapPt(pins.browRightPeak);
    const bRO = mapPt(pins.browRightOuter);

    drawSmoothSpline(ctx, [bLO, bLP, bLI], 'rgba(109, 40, 217, 0.78)', 1.5);
    drawSmoothSpline(ctx, [bRI, bRP, bRO], 'rgba(109, 40, 217, 0.78)', 1.5);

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

      drawBadge(`${angleDeg.toFixed(0)}°`, gonionPt.x + dirSign * 30, gonionPt.y + 6, '#0369a1');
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

export function drawBlueGeometricMesh(
  ctx: CanvasRenderingContext2D,
  mapPt: (p: Point2D) => { x: number; y: number },
  pins: AnatomicalPins,
  rawLandmarks: Point2D[]
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(59, 91, 219, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawEdges = (pairs: Array<[Point2D, Point2D]>) => {
    ctx.beginPath();
    for (const [a, b] of pairs) {
      const pa = mapPt(a);
      const pb = mapPt(b);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
  };

  if (rawLandmarks.length >= 468) {
    // Faceted anatomical triangulation across MediaPipe landmarks matching reference mesh
    const idxEdges: Array<[number, number]> = [
      // Forehead crown & upper frame
      [10, 338], [338, 297], [297, 332], [332, 284], [284, 251], [251, 389], [389, 356], [356, 454],
      [10, 109], [109, 67], [67, 103], [103, 54], [54, 21], [21, 162], [162, 127], [127, 234],
      [10, 151], [151, 9], [9, 168], [168, 6], [6, 197], [197, 195], [195, 5], [5, 4], [4, 1], [1, 2],
      [109, 151], [338, 151], [67, 107], [336, 297], [103, 105], [334, 332], [54, 70], [300, 284],
      // Brows & upper orbital Web
      [107, 105], [105, 70], [70, 46], [46, 33], [107, 9], [9, 336], [336, 334], [334, 300], [300, 276], [276, 263],
      [107, 55], [55, 193], [193, 168], [336, 285], [285, 417], [417, 168],
      [105, 159], [70, 33], [334, 386], [300, 263],
      // Eyes & cheek triangulation
      [33, 159], [159, 133], [133, 145], [145, 33],
      [362, 386], [386, 263], [263, 374], [374, 362],
      [133, 168], [362, 168], [133, 6], [362, 6],
      [33, 127], [33, 234], [33, 116], [116, 123], [123, 234], [145, 116], [145, 50], [50, 123],
      [263, 356], [263, 454], [263, 345], [345, 352], [352, 454], [374, 345], [374, 280], [280, 352],
      // Nose & midface facets
      [6, 102], [6, 331], [195, 102], [195, 331], [4, 102], [4, 331], [102, 2], [331, 2],
      [133, 102], [362, 331], [145, 102], [374, 331], [50, 102], [280, 331],
      [50, 205], [205, 102], [280, 425], [425, 331],
      // Mouth & cheek-to-jaw mesh
      [2, 0], [0, 13], [13, 14], [14, 17], [17, 152],
      [2, 61], [2, 291], [0, 61], [0, 291], [61, 17], [291, 17], [61, 152], [291, 152],
      [102, 61], [331, 291], [205, 61], [425, 291], [50, 207], [280, 427], [207, 61], [427, 291],
      // Jawline & lower oval
      [234, 93], [93, 132], [132, 58], [58, 172], [172, 136], [136, 150], [150, 149], [149, 176], [176, 148], [148, 152],
      [454, 323], [323, 361], [361, 288], [288, 397], [397, 365], [365, 379], [379, 378], [378, 400], [400, 377], [377, 152],
      [234, 205], [132, 61], [172, 61], [172, 17], [136, 152], [172, 152],
      [454, 425], [361, 291], [397, 291], [397, 17], [365, 152], [397, 152],
    ];
    const pairs: Array<[Point2D, Point2D]> = [];
    for (const [ia, ib] of idxEdges) {
      const a = rawLandmarks[ia];
      const b = rawLandmarks[ib];
      if (a && b) pairs.push([a, b]);
    }
    drawEdges(pairs);
  } else {
    // Clean geometric wireframe from AnatomicalPins
    const p = pins;
    drawEdges([
      [p.foreheadLeft, p.trichion], [p.trichion, p.foreheadRight],
      [p.foreheadLeft, p.glabella], [p.foreheadRight, p.glabella], [p.trichion, p.glabella],
      [p.foreheadLeft, p.browLeftPeak], [p.foreheadRight, p.browRightPeak],
      [p.foreheadLeft, p.zygionLeft], [p.foreheadRight, p.zygionRight],
      [p.glabella, p.nasion], [p.nasion, p.noseTip], [p.noseTip, p.subnasale],
      [p.browLeftInner, p.browLeftPeak], [p.browLeftPeak, p.browLeftOuter],
      [p.browRightInner, p.browRightPeak], [p.browRightPeak, p.browRightOuter],
      [p.browLeftInner, p.glabella], [p.browRightInner, p.glabella],
      [p.browLeftOuter, p.eyeLeftOuter], [p.browRightOuter, p.eyeRightOuter],
      [p.eyeLeftOuter, p.eyeLeftTop], [p.eyeLeftTop, p.eyeLeftInner], [p.eyeLeftInner, p.eyeLeftBottom], [p.eyeLeftBottom, p.eyeLeftOuter],
      [p.eyeRightInner, p.eyeRightTop], [p.eyeRightTop, p.eyeRightOuter], [p.eyeRightOuter, p.eyeRightBottom], [p.eyeRightBottom, p.eyeRightInner],
      [p.eyeLeftInner, p.nasion], [p.eyeRightInner, p.nasion],
      [p.eyeLeftOuter, p.zygionLeft], [p.eyeRightOuter, p.zygionRight],
      [p.eyeLeftBottom, p.noseAlarLeft], [p.eyeRightBottom, p.noseAlarRight],
      [p.nasion, p.noseAlarLeft], [p.nasion, p.noseAlarRight],
      [p.noseTip, p.noseAlarLeft], [p.noseTip, p.noseAlarRight],
      [p.noseAlarLeft, p.subnasale], [p.noseAlarRight, p.subnasale],
      [p.zygionLeft, p.noseAlarLeft], [p.zygionRight, p.noseAlarRight],
      [p.zygionLeft, p.mouthLeft], [p.zygionRight, p.mouthRight],
      [p.zygionLeft, p.gonionLeft], [p.zygionRight, p.gonionRight],
      [p.subnasale, p.upperLipTop], [p.upperLipTop, p.stomion], [p.stomion, p.lowerLipBottom], [p.lowerLipBottom, p.menton],
      [p.noseAlarLeft, p.mouthLeft], [p.noseAlarRight, p.mouthRight],
      [p.mouthLeft, p.upperLipTop], [p.upperLipTop, p.mouthRight],
      [p.mouthLeft, p.stomion], [p.stomion, p.mouthRight],
      [p.mouthLeft, p.lowerLipBottom], [p.lowerLipBottom, p.mouthRight],
      [p.gonionLeft, p.mouthLeft], [p.gonionRight, p.mouthRight],
      [p.gonionLeft, p.menton], [p.gonionRight, p.menton],
      [p.mouthLeft, p.menton], [p.mouthRight, p.menton],
    ]);
  }
  ctx.restore();
}
