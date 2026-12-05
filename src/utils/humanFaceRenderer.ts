import type { AnatomicalPins, FacePalette, Point2D } from '../types/face';
import type { CanvasRect } from './canvasOverlays';

export const DEFAULT_HUMAN_PALETTE: FacePalette = {
  skinBase: 'rgb(219, 173, 144)',
  skinHighlight: 'rgb(239, 199, 173)',
  skinMidShadow: 'rgb(184, 134, 107)',
  skinDeepShadow: 'rgb(138, 92, 70)',
  lipUpper: 'rgb(168, 92, 94)',
  lipLower: 'rgb(191, 108, 108)',
  browHair: 'rgb(52, 38, 32)',
  irisColor: 'rgb(96, 122, 114)',
  scleraTint: 'rgb(242, 239, 236)',
};

let cachedTextureCanvas: HTMLCanvasElement | null = null;

function getSkinTexturePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedTextureCanvas) {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const tctx = c.getContext('2d');
    if (tctx) {
      // Deterministic pseudo-random pore & subsurface micro-texture
      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 1400; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 0.4 + rand() * 0.9;
        const light = rand() > 0.48;
        tctx.fillStyle = light
          ? `rgba(255, 235, 220, ${(0.04 + rand() * 0.08).toFixed(3)})`
          : `rgba(85, 45, 32, ${(0.05 + rand() * 0.09).toFixed(3)})`;
        tctx.beginPath();
        tctx.arc(x, y, r, 0, Math.PI * 2);
        tctx.fill();
      }
    }
    cachedTextureCanvas = c;
  }
  return ctx.createPattern(cachedTextureCanvas, 'repeat');
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbStr(r: number, g: number, b: number, alpha = 1): string {
  const rr = clampByte(r);
  const gg = clampByte(g);
  const bb = clampByte(b);
  return alpha < 1
    ? `rgba(${rr}, ${gg}, ${bb}, ${alpha})`
    : `rgb(${rr}, ${gg}, ${bb})`;
}

function shiftRgb(rgb: [number, number, number], delta: number): [number, number, number] {
  return [
    clampByte(rgb[0] + delta),
    clampByte(rgb[1] + delta * 0.88),
    clampByte(rgb[2] + delta * 0.78),
  ];
}

export function samplePaletteFromImage(
  img: HTMLImageElement,
  pins: AnatomicalPins
): FacePalette {
  const w = 160;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return DEFAULT_HUMAN_PALETTE;

  try {
    ctx.drawImage(img, 0, 0, w, h);
    const sampleAvg = (pts: Point2D[], radius = 2): [number, number, number] | null => {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (const p of pts) {
        const cx = Math.max(radius, Math.min(w - radius - 1, Math.round(p.x * w)));
        const cy = Math.max(radius, Math.min(h - radius - 1, Math.round(p.y * h)));
        const data = ctx.getImageData(
          cx - radius,
          cy - radius,
          radius * 2 + 1,
          radius * 2 + 1
        ).data;
        for (let i = 0; i < data.length; i += 4) {
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count++;
        }
      }
      if (count === 0) return null;
      return [rSum / count, gSum / count, bSum / count];
    };

    const midPt = (a: Point2D, b: Point2D, t = 0.5): Point2D => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });

    const cheekL = midPt(pins.zygionLeft, pins.noseAlarLeft, 0.45);
    const cheekR = midPt(pins.zygionRight, pins.noseAlarRight, 0.45);
    const foreheadMid = midPt(pins.trichion, pins.glabella, 0.55);
    const chinMid = midPt(pins.lowerLipBottom, pins.menton, 0.5);

    const skinRaw = sampleAvg([cheekL, cheekR, foreheadMid, chinMid], 2);
    if (!skinRaw) return DEFAULT_HUMAN_PALETTE;

    // Normalize slightly if photo is very dark/overexposed so features stay legible
    const luma = 0.299 * skinRaw[0] + 0.587 * skinRaw[1] + 0.114 * skinRaw[2];
    const boost = luma < 75 ? 75 - luma : luma > 230 ? 225 - luma : 0;
    const base: [number, number, number] = [
      clampByte(skinRaw[0] + boost),
      clampByte(skinRaw[1] + boost),
      clampByte(skinRaw[2] + boost),
    ];

    const hi = shiftRgb(base, 26);
    const midS = shiftRgb(base, -32);
    const deepS = shiftRgb(base, -68);

    const lipUpPt = midPt(pins.upperLipTop, pins.stomion, 0.5);
    const lipLoPt = midPt(pins.stomion, pins.lowerLipBottom, 0.5);
    const lipSample = sampleAvg([lipUpPt, lipLoPt], 1);
    const lipLowerRgb: [number, number, number] = lipSample
      ? [
          clampByte(Math.max(lipSample[0], base[0] * 0.72 + 24)),
          clampByte(lipSample[1] * 0.85),
          clampByte(lipSample[2] * 0.85),
        ]
      : [188, 106, 106];
    const lipUpperRgb = shiftRgb(lipLowerRgb, -18);

    const browSample = sampleAvg([pins.browLeftPeak, pins.browRightPeak], 1);
    const browRgb: [number, number, number] = browSample
      ? [
          clampByte(Math.min(browSample[0], 110)),
          clampByte(Math.min(browSample[1], 95)),
          clampByte(Math.min(browSample[2], 85)),
        ]
      : [52, 38, 32];

    const irisPtL = midPt(pins.pupilLeft, pins.eyeLeftOuter, 0.24);
    const irisPtR = midPt(pins.pupilRight, pins.eyeRightOuter, 0.24);
    const irisSample = sampleAvg([irisPtL, irisPtR], 1);
    const irisRgb: [number, number, number] = irisSample
      ? [
          clampByte(Math.max(45, Math.min(165, irisSample[0]))),
          clampByte(Math.max(45, Math.min(165, irisSample[1]))),
          clampByte(Math.max(40, Math.min(165, irisSample[2]))),
        ]
      : [96, 122, 114];

    return {
      skinBase: rgbStr(base[0], base[1], base[2]),
      skinHighlight: rgbStr(hi[0], hi[1], hi[2]),
      skinMidShadow: rgbStr(midS[0], midS[1], midS[2]),
      skinDeepShadow: rgbStr(deepS[0], deepS[1], deepS[2]),
      lipUpper: rgbStr(lipUpperRgb[0], lipUpperRgb[1], lipUpperRgb[2]),
      lipLower: rgbStr(lipLowerRgb[0], lipLowerRgb[1], lipLowerRgb[2]),
      browHair: rgbStr(browRgb[0], browRgb[1], browRgb[2]),
      irisColor: rgbStr(irisRgb[0], irisRgb[1], irisRgb[2]),
      scleraTint: 'rgb(242, 239, 236)',
    };
  } catch {
    return DEFAULT_HUMAN_PALETTE;
  }
}

export function renderHumanFaceReplica(params: {
  ctx: CanvasRenderingContext2D;
  rect: CanvasRect;
  pins: AnatomicalPins;
  rawLandmarks?: Point2D[];
  palette?: FacePalette;
  roundClip?: boolean;
}) {
  const {
    ctx,
    rect,
    pins,
    rawLandmarks = [],
    palette = DEFAULT_HUMAN_PALETTE,
    roundClip = true,
  } = params;

  const mapPt = (p: Point2D) => ({
    x: rect.offsetX + p.x * rect.drawW,
    y: rect.offsetY + p.y * rect.drawH,
  });

  const tri = mapPt(pins.trichion);
  const gla = mapPt(pins.glabella);
  const nas = mapPt(pins.nasion);
  const nTip = mapPt(pins.noseTip);
  const sub = mapPt(pins.subnasale);
  const uLip = mapPt(pins.upperLipTop);
  const sto = mapPt(pins.stomion);
  const lLip = mapPt(pins.lowerLipBottom);
  const men = mapPt(pins.menton);

  const fL = mapPt(pins.foreheadLeft);
  const fR = mapPt(pins.foreheadRight);
  const zL = mapPt(pins.zygionLeft);
  const zR = mapPt(pins.zygionRight);
  const gL = mapPt(pins.gonionLeft);
  const gR = mapPt(pins.gonionRight);

  const faceW = Math.max(Math.hypot(zR.x - zL.x, zR.y - zL.y), 40);
  const faceH = Math.max(Math.hypot(men.x - tri.x, men.y - tri.y), 60);
  const headCenter = { x: (zL.x + zR.x) / 2, y: (tri.y + men.y) / 2 };

  // Upward unit vector from menton -> trichion for cranial dome extension
  const upLen = Math.max(Math.hypot(tri.x - men.x, tri.y - men.y), 1);
  const up = { x: (tri.x - men.x) / upLen, y: (tri.y - men.y) / upLen };
  const rightVec = { x: -up.y, y: up.x };
  const crown = {
    x: tri.x + up.x * faceH * 0.24,
    y: tri.y + up.y * faceH * 0.24,
  };

  ctx.save();
  if (roundClip) {
    ctx.beginPath();
    ctx.roundRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH, 12);
    ctx.clip();
  }

  // 1. Studio Portrait Backdrop
  const bgGrad = ctx.createRadialGradient(
    headCenter.x,
    headCenter.y - faceH * 0.08,
    faceW * 0.15,
    headCenter.x,
    headCenter.y,
    Math.max(rect.drawW, rect.drawH) * 0.8
  );
  bgGrad.addColorStop(0, '#1e2536');
  bgGrad.addColorStop(0.65, '#111622');
  bgGrad.addColorStop(1, '#080b11');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH);

  // 2. Neck & Subtle Shoulders Silhouette
  const neckTopL = {
    x: gL.x + (men.x - gL.x) * 0.22,
    y: gL.y + (men.y - gL.y) * 0.35,
  };
  const neckTopR = {
    x: gR.x + (men.x - gR.x) * 0.22,
    y: gR.y + (men.y - gR.y) * 0.35,
  };
  const neckBotY = Math.min(rect.offsetY + rect.drawH + 10, men.y + faceH * 0.52);
  const shoulderSpan = faceW * 0.95;

  const neckGrad = ctx.createLinearGradient(
    headCenter.x,
    men.y - faceH * 0.04,
    headCenter.x,
    neckBotY
  );
  neckGrad.addColorStop(0, palette.skinDeepShadow);
  neckGrad.addColorStop(0.45, palette.skinMidShadow);
  neckGrad.addColorStop(1, palette.skinDeepShadow);

  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(neckTopL.x, neckTopL.y);
  ctx.quadraticCurveTo(
    neckTopL.x - faceW * 0.03,
    men.y + faceH * 0.2,
    headCenter.x - shoulderSpan * 0.45,
    neckBotY
  );
  ctx.lineTo(headCenter.x + shoulderSpan * 0.45, neckBotY);
  ctx.quadraticCurveTo(
    neckTopR.x + faceW * 0.03,
    men.y + faceH * 0.2,
    neckTopR.x,
    neckTopR.y
  );
  ctx.closePath();
  ctx.fill();

  // 3. Anatomical Ears
  const drawEar = (zy: { x: number; y: number }, side: -1 | 1) => {
    const earW = faceW * 0.075;
    const earH = faceH * 0.2;
    const cx = zy.x + side * earW * 0.35;
    const cy = zy.y + faceH * 0.03;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(side * -0.09);

    const earGrad = ctx.createLinearGradient(-earW, 0, earW, 0);
    earGrad.addColorStop(0, side < 0 ? palette.skinDeepShadow : palette.skinMidShadow);
    earGrad.addColorStop(0.5, palette.skinMidShadow);
    earGrad.addColorStop(1, side > 0 ? palette.skinDeepShadow : palette.skinMidShadow);

    ctx.fillStyle = earGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, earW, earH * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner concha shadow
    ctx.fillStyle = 'rgba(35, 16, 12, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-side * earW * 0.12, earH * 0.03, earW * 0.48, earH * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawEar(zL, -1);
  drawEar(zR, 1);

  // 4. Head Silhouette Path (Uses MediaPipe lower/side oval if available, plus smooth cranial dome)
  const buildHeadPath = () => {
    ctx.beginPath();
    if (rawLandmarks.length >= 468) {
      // Lower & lateral face oval from forehead left -> chin -> forehead right
      const contourIndices = [
        54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152,
        377, 400, 378, 379, 365, 397, 288, 361, 323, 454, 356, 389, 251, 284,
      ];
      const pts = contourIndices.map((i) => rawLandmarks[i]).filter(Boolean).map(mapPt);
      if (pts.length > 6) {
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) / 2;
          const yc = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.quadraticCurveTo(
          last.x + up.x * faceH * 0.24,
          crown.y,
          crown.x,
          crown.y
        );
        ctx.quadraticCurveTo(
          pts[0].x + up.x * faceH * 0.24,
          crown.y,
          pts[0].x,
          pts[0].y
        );
        ctx.closePath();
        return;
      }
    }

    ctx.moveTo(fL.x, fL.y);
    ctx.quadraticCurveTo(fL.x - rightVec.x * faceW * 0.04, (fL.y + zL.y) / 2, zL.x, zL.y);
    ctx.quadraticCurveTo(zL.x, (zL.y + gL.y) * 0.52, gL.x, gL.y);
    ctx.quadraticCurveTo((gL.x + men.x) * 0.47, men.y - faceH * 0.01, men.x, men.y);
    ctx.quadraticCurveTo((gR.x + men.x) * 0.53, men.y - faceH * 0.01, gR.x, gR.y);
    ctx.quadraticCurveTo(zR.x, (zR.y + gR.y) * 0.52, zR.x, zR.y);
    ctx.quadraticCurveTo(fR.x + rightVec.x * faceW * 0.04, (fR.y + zR.y) / 2, fR.x, fR.y);
    ctx.quadraticCurveTo(fR.x + up.x * faceH * 0.22, crown.y, crown.x, crown.y);
    ctx.quadraticCurveTo(fL.x + up.x * faceH * 0.22, crown.y, fL.x, fL.y);
    ctx.closePath();
  };

  ctx.save();
  buildHeadPath();
  ctx.clip();

  // Base 3D spherical-style skin lighting
  const skinBaseGrad = ctx.createRadialGradient(
    nas.x - faceW * 0.04,
    nas.y + faceH * 0.04,
    faceW * 0.08,
    headCenter.x,
    headCenter.y,
    faceH * 0.72
  );
  skinBaseGrad.addColorStop(0, palette.skinHighlight);
  skinBaseGrad.addColorStop(0.55, palette.skinBase);
  skinBaseGrad.addColorStop(0.86, palette.skinMidShadow);
  skinBaseGrad.addColorStop(1, palette.skinDeepShadow);
  ctx.fillStyle = skinBaseGrad;
  ctx.fillRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH);

  // Forehead, malar cheekbone & chin studio highlights
  const paintSoftLight = (
    center: { x: number; y: number },
    rx: number,
    ry: number,
    color: string,
    alpha: number
  ) => {
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(1, ry / Math.max(rx, 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  paintSoftLight(
    { x: (tri.x + gla.x) / 2, y: (tri.y + gla.y) / 2 },
    faceW * 0.24,
    faceH * 0.12,
    palette.skinHighlight,
    0.55
  );
  // Malar cheek highlights
  paintSoftLight(
    { x: zL.x + (nTip.x - zL.x) * 0.35, y: zL.y + faceH * 0.04 },
    faceW * 0.16,
    faceH * 0.1,
    palette.skinHighlight,
    0.45
  );
  paintSoftLight(
    { x: zR.x + (nTip.x - zR.x) * 0.35, y: zR.y + faceH * 0.04 },
    faceW * 0.16,
    faceH * 0.1,
    palette.skinHighlight,
    0.45
  );
  // Cheek hollow contour shadows
  paintSoftLight(
    { x: gL.x + (sto.x - gL.x) * 0.28, y: (zL.y + gL.y) * 0.55 },
    faceW * 0.15,
    faceH * 0.13,
    palette.skinDeepShadow,
    0.26
  );
  paintSoftLight(
    { x: gR.x + (sto.x - gR.x) * 0.28, y: (zR.y + gR.y) * 0.55 },
    faceW * 0.15,
    faceH * 0.13,
    palette.skinDeepShadow,
    0.26
  );
  // Chin highlight
  paintSoftLight(
    { x: men.x, y: (lLip.y + men.y) * 0.52 },
    faceW * 0.11,
    faceH * 0.06,
    palette.skinHighlight,
    0.5
  );

  // Subtle organic skin micro-pore texture
  const skinPattern = getSkinTexturePattern(ctx);
  if (skinPattern) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = skinPattern;
    ctx.fillRect(rect.offsetX, rect.offsetY, rect.drawW, rect.drawH);
    ctx.restore();
  }

  // Hairline & Crown Hair Mass above Trichion
  ctx.save();
  const hairGrad = ctx.createLinearGradient(crown.x, crown.y, tri.x, fL.y);
  hairGrad.addColorStop(0, 'rgba(18, 14, 14, 0.96)');
  hairGrad.addColorStop(0.6, palette.browHair);
  hairGrad.addColorStop(1, 'rgba(28, 22, 20, 0.92)');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(fL.x - faceW * 0.08, fL.y + faceH * 0.05);
  ctx.quadraticCurveTo(
    (fL.x + tri.x) * 0.5,
    tri.y - faceH * 0.02,
    tri.x,
    tri.y
  );
  ctx.quadraticCurveTo(
    (fR.x + tri.x) * 0.5,
    tri.y - faceH * 0.02,
    fR.x + faceW * 0.08,
    fR.y + faceH * 0.05
  );
  ctx.lineTo(fR.x + faceW * 0.15, crown.y - faceH * 0.06);
  ctx.lineTo(fL.x - faceW * 0.15, crown.y - faceH * 0.06);
  ctx.closePath();
  ctx.fill();

  // Soft hairline feathering
  ctx.strokeStyle = palette.browHair;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fL.x, fL.y);
  ctx.quadraticCurveTo(tri.x, tri.y + 3, fR.x, fR.y);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // End head clip

  // Soft jawline ambient edge separation
  ctx.save();
  buildHeadPath();
  ctx.strokeStyle = 'rgba(20, 14, 12, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 5. Sculpted Eyes (Orbital socket, sclera, fibrous iris, pupil, catchlight, lids)
  const drawRealisticEye = (
    outer: Point2D,
    inner: Point2D,
    top: Point2D,
    bottom: Point2D,
    pupilPt: Point2D
  ) => {
    const o = mapPt(outer);
    const i = mapPt(inner);
    const t = mapPt(top);
    const b = mapPt(bottom);
    const p = mapPt(pupilPt);

    const eyeW = Math.max(Math.hypot(i.x - o.x, i.y - o.y), 10);
    const eyeH = Math.max(Math.hypot(b.x - t.x, b.y - t.y), 4);

    // Soft orbital shadow around eye
    paintSoftLight(
      { x: (o.x + i.x) / 2, y: t.y - eyeH * 0.35 },
      eyeW * 0.72,
      eyeH * 1.1,
      palette.skinDeepShadow,
      0.28
    );

    const traceEyeAperture = () => {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.quadraticCurveTo(t.x, t.y - eyeH * 0.28, i.x, i.y);
      ctx.quadraticCurveTo(b.x, b.y + eyeH * 0.25, o.x, o.y);
      ctx.closePath();
    };

    ctx.save();
    traceEyeAperture();
    ctx.clip();

    // Sclera gradient with subtle upper lid shadow & medial caruncle warmth
    const scleraGrad = ctx.createLinearGradient(t.x, t.y - eyeH * 0.2, b.x, b.y + eyeH * 0.2);
    scleraGrad.addColorStop(0, 'rgba(170, 155, 152, 1)');
    scleraGrad.addColorStop(0.28, palette.scleraTint);
    scleraGrad.addColorStop(0.85, palette.scleraTint);
    scleraGrad.addColorStop(1, 'rgba(206, 192, 188, 1)');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(
      Math.min(o.x, i.x) - 4,
      t.y - eyeH,
      eyeW + 8,
      eyeH * 2.5
    );

    // Iris
    const irisR = Math.max(eyeH * 0.62, eyeW * 0.22);
    const irisGrad = ctx.createRadialGradient(
      p.x,
      p.y,
      irisR * 0.22,
      p.x,
      p.y,
      irisR
    );
    irisGrad.addColorStop(0, palette.irisColor);
    irisGrad.addColorStop(0.75, palette.irisColor);
    irisGrad.addColorStop(1, '#12161c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Radial iris fiber striations
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 0.7;
    for (let a = 0; a < 18; a++) {
      const ang = (a / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(ang) * irisR * 0.38, p.y + Math.sin(ang) * irisR * 0.38);
      ctx.lineTo(p.x + Math.cos(ang) * irisR * 0.88, p.y + Math.sin(ang) * irisR * 0.88);
      ctx.stroke();
    }

    // Pupil
    ctx.fillStyle = '#07090d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, irisR * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Corneal specular catchlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(p.x - irisR * 0.28, p.y - irisR * 0.28, Math.max(1.3, irisR * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(p.x + irisR * 0.26, p.y + irisR * 0.22, Math.max(0.8, irisR * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Soft upper lid cast shadow across top of sclera/iris
    ctx.fillStyle = 'rgba(25, 16, 14, 0.22)';
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.quadraticCurveTo(t.x, t.y - eyeH * 0.22, i.x, i.y);
    ctx.quadraticCurveTo(t.x, t.y + eyeH * 0.12, o.x, o.y);
    ctx.fill();

    ctx.restore();

    // Upper lash line & eyelid crease
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(28, 20, 18, 0.82)';
    ctx.lineWidth = Math.max(1.5, eyeH * 0.14);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.quadraticCurveTo(t.x, t.y - eyeH * 0.28, i.x, i.y);
    ctx.stroke();

    // Eyelid fold crease above eye
    ctx.strokeStyle = palette.skinDeepShadow;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(o.x + (i.x - o.x) * 0.08, o.y - eyeH * 0.35);
    ctx.quadraticCurveTo(t.x, t.y - eyeH * 0.72, i.x - (i.x - o.x) * 0.06, i.y - eyeH * 0.3);
    ctx.stroke();

    // Subtle lower waterline rim
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = palette.skinDeepShadow;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.quadraticCurveTo(b.x, b.y + eyeH * 0.24, i.x, i.y);
    ctx.stroke();
    ctx.restore();
  };

  drawRealisticEye(
    pins.eyeLeftOuter,
    pins.eyeLeftInner,
    pins.eyeLeftTop,
    pins.eyeLeftBottom,
    pins.pupilLeft
  );
  drawRealisticEye(
    pins.eyeRightOuter,
    pins.eyeRightInner,
    pins.eyeRightTop,
    pins.eyeRightBottom,
    pins.pupilRight
  );

  // 6. Natural Eyebrows (Soft shadow + directional hair strokes)
  const drawRealisticBrow = (inner: Point2D, peak: Point2D, outer: Point2D) => {
    const bI = mapPt(inner);
    const bP = mapPt(peak);
    const bO = mapPt(outer);
    const browLen = Math.max(Math.hypot(bO.x - bI.x, bO.y - bI.y), 12);
    const thickness = Math.max(4, browLen * 0.14);

    ctx.save();
    // Soft brow shadow underlayer
    ctx.lineCap = 'round';
    ctx.strokeStyle = palette.browHair;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = thickness * 1.15;
    ctx.beginPath();
    ctx.moveTo(bI.x, bI.y);
    ctx.quadraticCurveTo(bP.x, bP.y, bO.x, bO.y);
    ctx.stroke();

    // Fine directional brow hairs
    const steps = 36;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const cx = omt * omt * bI.x + 2 * omt * t * bP.x + t * t * bO.x;
      const cy = omt * omt * bI.y + 2 * omt * t * bP.y + t * t * bO.y;

      // Tangent along brow
      const tx = 2 * omt * (bP.x - bI.x) + 2 * t * (bO.x - bP.x);
      const ty = 2 * omt * (bP.y - bI.y) + 2 * t * (bO.y - bP.y);
      const tLen = Math.max(Math.hypot(tx, ty), 1);
      const ux = tx / tLen;
      const uy = ty / tLen;

      // Taper thickness toward outer tail
      const taper = t < 0.2 ? 0.7 + t * 1.5 : 1 - (t - 0.2) * 0.75;
      const hLen = thickness * 1.05 * Math.max(0.35, taper);
      const angleBias = (1 - t) * 0.55; // inner hairs angle slightly upward

      ctx.globalAlpha = 0.65 - t * 0.2;
      ctx.lineWidth = Math.max(0.9, thickness * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx - ux * hLen * 0.3, cy - uy * hLen * 0.3 + hLen * 0.42);
      ctx.lineTo(
        cx + ux * hLen * 0.75,
        cy + uy * hLen * 0.75 - hLen * (0.42 + angleBias * 0.32)
      );
      ctx.stroke();
    }
    ctx.restore();
  };

  drawRealisticBrow(pins.browLeftInner, pins.browLeftPeak, pins.browLeftOuter);
  drawRealisticBrow(pins.browRightInner, pins.browRightPeak, pins.browRightOuter);

  // 7. Sculpted Nose (Lateral shadows, dorsal bridge highlight, alae, nostrils, philtrum)
  const nL = mapPt(pins.noseAlarLeft);
  const nR = mapPt(pins.noseAlarRight);
  const noseW = Math.max(Math.hypot(nR.x - nL.x, nR.y - nL.y), 14);

  // Lateral nasal wall shading
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = palette.skinDeepShadow;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = noseW * 0.22;
  ctx.beginPath();
  ctx.moveTo(nas.x - noseW * 0.22, nas.y);
  ctx.quadraticCurveTo(nTip.x - noseW * 0.28, (nas.y + nTip.y) * 0.55, nL.x, nL.y);
  ctx.moveTo(nas.x + noseW * 0.22, nas.y);
  ctx.quadraticCurveTo(nTip.x + noseW * 0.28, (nas.y + nTip.y) * 0.55, nR.x, nR.y);
  ctx.stroke();

  // Nasal bridge dorsal highlight
  const bridgeGrad = ctx.createLinearGradient(nas.x, nas.y, nTip.x, nTip.y);
  bridgeGrad.addColorStop(0, palette.skinHighlight);
  bridgeGrad.addColorStop(1, 'rgba(255, 240, 230, 0.9)');
  ctx.globalAlpha = 0.48;
  ctx.strokeStyle = bridgeGrad;
  ctx.lineWidth = noseW * 0.16;
  ctx.beginPath();
  ctx.moveTo(nas.x, nas.y + 3);
  ctx.lineTo(nTip.x, nTip.y);
  ctx.stroke();
  ctx.restore();

  // Nasal tip & columella shadow
  paintSoftLight(
    { x: nTip.x, y: nTip.y - noseW * 0.05 },
    noseW * 0.24,
    noseW * 0.22,
    palette.skinHighlight,
    0.58
  );
  paintSoftLight(
    { x: sub.x, y: sub.y - noseW * 0.06 },
    noseW * 0.48,
    noseW * 0.22,
    palette.skinDeepShadow,
    0.34
  );

  // Alar wing crease & subtle nostrils
  ctx.save();
  ctx.strokeStyle = palette.skinDeepShadow;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(nL.x, nL.y - noseW * 0.16);
  ctx.quadraticCurveTo(nL.x - noseW * 0.06, nL.y + 2, sub.x - noseW * 0.24, sub.y);
  ctx.moveTo(nR.x, nR.y - noseW * 0.16);
  ctx.quadraticCurveTo(nR.x + noseW * 0.06, nR.y + 2, sub.x + noseW * 0.24, sub.y);
  ctx.stroke();

  ctx.fillStyle = 'rgba(32, 16, 14, 0.52)';
  ctx.beginPath();
  ctx.ellipse(sub.x - noseW * 0.22, sub.y - 2, noseW * 0.11, noseW * 0.055, -0.25, 0, Math.PI * 2);
  ctx.ellipse(sub.x + noseW * 0.22, sub.y - 2, noseW * 0.11, noseW * 0.055, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Philtrum dimple
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = palette.skinDeepShadow;
  ctx.beginPath();
  ctx.ellipse(
    (sub.x + uLip.x) / 2,
    (sub.y + uLip.y) / 2,
    noseW * 0.09,
    Math.max(3, Math.hypot(uLip.x - sub.x, uLip.y - sub.y) * 0.42),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // 8. Sculpted Lips & Mouth
  const mL = mapPt(pins.mouthLeft);
  const mR = mapPt(pins.mouthRight);
  const mouthW = Math.max(Math.hypot(mR.x - mL.x, mR.y - mL.y), 16);
  const cupidOffset = mouthW * 0.11;

  // Upper lip
  const upperGrad = ctx.createLinearGradient(uLip.x, uLip.y, sto.x, sto.y);
  upperGrad.addColorStop(0, palette.lipUpper);
  upperGrad.addColorStop(1, 'rgba(92, 38, 42, 0.92)');

  ctx.save();
  ctx.fillStyle = upperGrad;
  ctx.beginPath();
  ctx.moveTo(mL.x, mL.y);
  ctx.quadraticCurveTo(
    mL.x + (uLip.x - mL.x) * 0.55,
    uLip.y + (mL.y - uLip.y) * 0.18,
    uLip.x - cupidOffset,
    uLip.y - 1.5
  );
  ctx.quadraticCurveTo(uLip.x, uLip.y + 2, uLip.x + cupidOffset, uLip.y - 1.5);
  ctx.quadraticCurveTo(
    mR.x - (mR.x - uLip.x) * 0.55,
    uLip.y + (mR.y - uLip.y) * 0.18,
    mR.x,
    mR.y
  );
  ctx.quadraticCurveTo(sto.x, sto.y + 1, mL.x, mL.y);
  ctx.closePath();
  ctx.fill();

  // Lower lip
  const lowerGrad = ctx.createLinearGradient(sto.x, sto.y, lLip.x, lLip.y);
  lowerGrad.addColorStop(0, palette.lipUpper);
  lowerGrad.addColorStop(0.45, palette.lipLower);
  lowerGrad.addColorStop(1, palette.lipUpper);

  ctx.fillStyle = lowerGrad;
  ctx.beginPath();
  ctx.moveTo(mL.x, mL.y);
  ctx.quadraticCurveTo(sto.x, sto.y + 1, mR.x, mR.y);
  ctx.quadraticCurveTo(
    mR.x - (mR.x - lLip.x) * 0.45,
    lLip.y,
    lLip.x,
    lLip.y
  );
  ctx.quadraticCurveTo(
    mL.x + (lLip.x - mL.x) * 0.45,
    lLip.y,
    mL.x,
    mL.y
  );
  ctx.closePath();
  ctx.fill();

  // Subtle lower lip sheen
  paintSoftLight(
    { x: lLip.x, y: (sto.y + lLip.y) * 0.52 },
    mouthW * 0.24,
    Math.max(3, Math.hypot(lLip.x - sto.x, lLip.y - sto.y) * 0.35),
    'rgba(255, 225, 225, 0.8)',
    0.35
  );

  // Mouth parting crease & corner dimples
  ctx.strokeStyle = 'rgba(42, 16, 18, 0.72)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(mL.x, mL.y);
  ctx.quadraticCurveTo(sto.x, sto.y + 1.2, mR.x, mR.y);
  ctx.stroke();

  // Mentolabial shadow beneath lower lip
  paintSoftLight(
    { x: lLip.x, y: lLip.y + Math.max(5, faceH * 0.025) },
    mouthW * 0.35,
    faceH * 0.025,
    palette.skinDeepShadow,
    0.35
  );
  ctx.restore();
}
