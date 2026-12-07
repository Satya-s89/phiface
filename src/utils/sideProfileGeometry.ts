import type {
  FacialThirds,
  MetricStatus,
  Point2D,
  SidePinKey,
  SidePinMetadata,
  SideProfileAnalysisResult,
  SideProfilePins,
  SideRatioMetric,
} from '../types/face';

export const SIDE_PIN_METADATA: Record<SidePinKey, SidePinMetadata> = {
  trichion: {
    key: 'trichion',
    label: 'Forehead Hairline',
    group: 'profileLine',
    description: 'Top hairline edge at center-side forehead.',
  },
  glabella: {
    key: 'glabella',
    label: 'Brow Bridge (Glabella)',
    group: 'profileLine',
    description: 'Most forward brow-ridge curve above nose bridge.',
  },
  nasion: {
    key: 'nasion',
    label: 'Nasal Root (Nasion)',
    group: 'profileLine',
    description: 'Deepest inward curve between forehead and nasal bridge.',
  },
  noseTip: {
    key: 'noseTip',
    label: 'Nose Tip (Pronasale)',
    group: 'profileLine',
    description: 'Furthest projecting tip of the nose & top of E-line.',
  },
  subnasale: {
    key: 'subnasale',
    label: 'Nose Base (Subnasale)',
    group: 'profileLine',
    description: 'Junction where the bottom of the nose meets upper lip.',
  },
  upperLip: {
    key: 'upperLip',
    label: 'Upper Lip Peak',
    group: 'profileLine',
    description: 'Most anterior forward edge of the upper lip.',
  },
  lowerLip: {
    key: 'lowerLip',
    label: 'Lower Lip Peak',
    group: 'profileLine',
    description: 'Most anterior forward edge of the lower lip.',
  },
  pogonion: {
    key: 'pogonion',
    label: 'Chin Tip (Pogonion)',
    group: 'profileLine',
    description: 'Most forward point of the chin & bottom of E-line.',
  },
  menton: {
    key: 'menton',
    label: 'Chin Base (Menton)',
    group: 'jawNeck',
    description: 'Lowest underside border of the chin.',
  },
  gonion: {
    key: 'gonion',
    label: 'Jaw Corner (Gonion)',
    group: 'jawNeck',
    description: 'Back lower corner of the jaw below the ear.',
  },
  tragion: {
    key: 'tragion',
    label: 'Ear Canal (Tragion)',
    group: 'eyeReference',
    description: 'Front notch of the ear opening (Frankfort & posture anchor).',
  },
  orbitale: {
    key: 'orbitale',
    label: 'Eye Rim (Orbitale)',
    group: 'eyeReference',
    description: 'Lower bony eye-socket rim directly below the pupil.',
  },
  cervicale: {
    key: 'cervicale',
    label: 'Throat Corner',
    group: 'jawNeck',
    description: 'Inner corner where under-chin meets front of neck.',
  },
  neckBase: {
    key: 'neckBase',
    label: 'Lower Neck Plumb',
    group: 'jawNeck',
    description: 'Front-midline neck base for posture alignment.',
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function toPx(pt: Point2D, w: number, h: number) {
  return { x: pt.x * w, y: pt.y * h };
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function angleAtVertexDeg(
  a: { x: number; y: number },
  vertex: { x: number; y: number },
  b: { x: number; y: number }
): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v2x = b.x - vertex.x;
  const v2y = b.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-4 || mag2 < 1e-4) return 0;
  const cos = clamp((v1x * v2x + v1y * v2y) / (mag1 * mag2), -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

function scoreRange(
  val: number,
  idealRange: [number, number],
  idealTarget: number,
  toleranceSpan: number
): { score: number; status: MetricStatus } {
  const [min, max] = idealRange;
  if (val >= min && val <= max) {
    const half = Math.max((max - min) / 2, 0.01);
    const distFromTarget = Math.abs(val - idealTarget);
    const score = Math.round(clamp(100 - (distFromTarget / half) * 14, 86, 100));
    return { score, status: 'harmonic' };
  }
  const distOut = val < min ? min - val : val - max;
  const penalty = (distOut / Math.max(toleranceSpan, 0.01)) * 45;
  const score = Math.round(clamp(85 - penalty, 32, 85));
  return {
    score,
    status: score >= 68 ? 'slight-variance' : 'distinct',
  };
}

export function createDefaultSideProfilePins(facing: 'left' | 'right' = 'right'): SideProfilePins {
  // Normalized coordinates calibrated cleanly to studio lateral profile (/sample-profile.jpg)
  const baseRight: SideProfilePins = {
    trichion: { x: 0.745, y: 0.19 },
    glabella: { x: 0.805, y: 0.32 },
    nasion: { x: 0.79, y: 0.365 },
    noseTip: { x: 0.868, y: 0.452 },
    subnasale: { x: 0.818, y: 0.48 },
    upperLip: { x: 0.832, y: 0.51 },
    lowerLip: { x: 0.818, y: 0.545 },
    pogonion: { x: 0.794, y: 0.602 },
    menton: { x: 0.755, y: 0.625 },
    gonion: { x: 0.525, y: 0.55 },
    tragion: { x: 0.46, y: 0.415 },
    orbitale: { x: 0.75, y: 0.39 },
    cervicale: { x: 0.635, y: 0.618 },
    neckBase: { x: 0.445, y: 0.78 },
  };

  if (facing === 'right') return baseRight;

  const flipped = {} as SideProfilePins;
  (Object.keys(baseRight) as SidePinKey[]).forEach((k) => {
    flipped[k] = { x: 1 - baseRight[k].x, y: baseRight[k].y };
  });
  return flipped;
}

export function mirrorSideProfilePins(pins: SideProfilePins): SideProfilePins {
  const next = {} as SideProfilePins;
  (Object.keys(pins) as SidePinKey[]).forEach((k) => {
    next[k] = { x: clamp(1 - pins[k].x, 0.03, 0.97), y: pins[k].y };
  });
  return next;
}

export function extractSidePinsFromLandmarks(landmarks: Point2D[]): SideProfilePins | null {
  if (!landmarks || landmarks.length < 468) return null;
  const get = (idx: number): Point2D => landmarks[idx] ?? { x: 0.5, y: 0.5 };

  const noseTip = get(1);
  const tragusL = get(234);
  const tragusR = get(454);
  const facingRight = noseTip.x >= (tragusL.x + tragusR.x) / 2;

  const gonion = facingRight ? get(58) : get(288);
  const ear = facingRight ? tragusL : tragusR;
  const orbitale = facingRight ? get(111) : get(340);
  const menton = get(152);
  const pogonion = get(199);

  // Estimate neck points smoothly below chin and below ear
  const chinHeight = Math.max(0.05, menton.y - get(10).y);
  const cervicale: Point2D = {
    x: clamp(menton.x + (facingRight ? -0.11 : 0.11), 0.08, 0.92),
    y: clamp(menton.y + chinHeight * 0.04, 0.1, 0.94),
  };
  const neckBase: Point2D = {
    x: clamp(cervicale.x + (facingRight ? -0.01 : 0.01), 0.08, 0.92),
    y: clamp(menton.y + chinHeight * 0.25, 0.12, 0.96),
  };

  return {
    trichion: get(10),
    glabella: get(9),
    nasion: get(168),
    noseTip,
    subnasale: get(2),
    upperLip: get(0),
    lowerLip: get(17),
    pogonion,
    menton,
    gonion,
    tragion: ear,
    orbitale,
    cervicale,
    neckBase,
  };
}

export function analyzeSideProfile(
  pins: SideProfilePins,
  imgW: number,
  imgH: number
): SideProfileAnalysisResult {
  const trichion = toPx(pins.trichion, imgW, imgH);
  const glabella = toPx(pins.glabella, imgW, imgH);
  const nasion = toPx(pins.nasion, imgW, imgH);
  const noseTip = toPx(pins.noseTip, imgW, imgH);
  const subnasale = toPx(pins.subnasale, imgW, imgH);
  const upperLip = toPx(pins.upperLip, imgW, imgH);
  const lowerLip = toPx(pins.lowerLip, imgW, imgH);
  const pogonion = toPx(pins.pogonion, imgW, imgH);
  const menton = toPx(pins.menton, imgW, imgH);
  const gonion = toPx(pins.gonion, imgW, imgH);
  const tragion = toPx(pins.tragion, imgW, imgH);
  const orbitale = toPx(pins.orbitale, imgW, imgH);
  const cervicale = toPx(pins.cervicale, imgW, imgH);
  const neckBase = toPx(pins.neckBase, imgW, imgH);

  const facing: 'left' | 'right' = noseTip.x >= tragion.x ? 'right' : 'left';
  const dir = facing === 'right' ? 1 : -1;

  // Frankfort horizontal plane unit vector pointing anteriorly (towards face front)
  const fhDx = orbitale.x - tragion.x;
  const fhDy = orbitale.y - tragion.y;
  const fhLen = Math.max(Math.hypot(fhDx, fhDy), 1);
  const fx = fhDx / fhLen;
  const fy = fhDy / fhLen;

  // Pitch angle of Frankfort plane vs true horizontal
  const frankfortPitchDeg = Number(
    ((Math.atan2(fhDy, Math.abs(fhDx) > 1 ? fhDx * dir : 1) * 180) / Math.PI).toFixed(1)
  );

  // Face height calibration (~185 mm typical trichion-menton vertical height)
  const totalFaceHeightPx = Math.max(dist(trichion, menton), 40);
  const pxToMm = 185 / totalFaceHeightPx;

  // 1. Gonial (Jaw) Angle: tragion -> gonion -> menton
  const gonialAngleDeg = Number(angleAtVertexDeg(tragion, gonion, menton).toFixed(1));

  // 2. Mandibular Plane Angle relative to Frankfort horizontal
  const mpDx = menton.x - gonion.x;
  const mpDy = menton.y - gonion.y;
  const mpLen = Math.max(Math.hypot(mpDx, mpDy), 1);
  const cosMp = clamp((mpDx * fx + mpDy * fy) / mpLen, -1, 1);
  const mandibularPlaneDeg = Number(((Math.acos(cosMp) * 180) / Math.PI).toFixed(1));

  // 3. Nasolabial Angle: noseTip -> subnasale -> upperLip
  const nasolabialAngleDeg = Number(angleAtVertexDeg(noseTip, subnasale, upperLip).toFixed(1));

  // 4. Nasofrontal Angle: glabella -> nasion -> noseTip
  const nasofrontalAngleDeg = Number(angleAtVertexDeg(glabella, nasion, noseTip).toFixed(1));

  // 5. Soft-Tissue Facial Convexity: glabella -> subnasale -> pogonion
  const facialConvexityDeg = Number(angleAtVertexDeg(glabella, subnasale, pogonion).toFixed(1));

  // 6. Cervicomental (Submental / Neck-Jaw) Angle: menton -> cervicale -> neckBase
  const cervicomentalAngleDeg = Number(
    angleAtVertexDeg(menton, cervicale, neckBase).toFixed(1)
  );

  // 7. Ricketts E-Line signed lip distances in mm (negative = behind noseTip->pogonion line)
  const signedDistanceToELinePx = (pt: { x: number; y: number }) => {
    const ex = pogonion.x - noseTip.x;
    const ey = pogonion.y - noseTip.y;
    const len = Math.max(Math.hypot(ex, ey), 1);
    // Outward normal pointing toward anterior face direction
    // If facing right (ey > 0 downward), vector pointing right (anterior) is (+ey, -ex)
    const nx = facing === 'right' ? ey / len : -ey / len;
    const ny = facing === 'right' ? -ex / len : ex / len;
    return (pt.x - noseTip.x) * nx + (pt.y - noseTip.y) * ny;
  };

  const upperLipELineMm = Number((signedDistanceToELinePx(upperLip) * pxToMm).toFixed(1));
  const lowerLipELineMm = Number((signedDistanceToELinePx(lowerLip) * pxToMm).toFixed(1));

  // 8. Forward-head / Cervical posture angle: tragion -> neckBase vs true vertical downward (0, 1)
  // Vertical alignment means tragion.x is close to neckBase.x; forward-head moves tragion anteriorly relative to neckBase
  const forwardOffsetPx = (tragion.x - neckBase.x) * dir;
  const verticalSpanPx = Math.max(neckBase.y - tragion.y, 20);
  const neckPostureDeg = Number(
    clamp((Math.atan2(forwardOffsetPx, verticalSpanPx) * 180) / Math.PI, -12, 48).toFixed(1)
  );

  // Side-Profile Thirds along Frankfort vertical
  const upperPx = Math.max(4, Math.abs(glabella.y - trichion.y));
  const middlePx = Math.max(4, Math.abs(subnasale.y - glabella.y));
  const lowerPx = Math.max(4, Math.abs(menton.y - subnasale.y));
  const sumThirds = upperPx + middlePx + lowerPx;
  const upperPct = (upperPx / sumThirds) * 100;
  const middlePct = (middlePx / sumThirds) * 100;
  const lowerPct = (lowerPx / sumThirds) * 100;
  const thirdsDev =
    Math.abs(upperPct - 33.33) +
    Math.abs(middlePct - 33.33) +
    Math.abs(lowerPct - 33.33);
  const thirdsBalanceScore = Math.round(clamp(100 - thirdsDev * 2.1, 45, 99));

  const thirds: FacialThirds = {
    upperPct,
    middlePct,
    lowerPct,
    upperPx,
    middlePx,
    lowerPx,
    balanceScore: thirdsBalanceScore,
  };

  const gonialEval = scoreRange(gonialAngleDeg, [118, 130], 124, 14);
  const mpEval = scoreRange(mandibularPlaneDeg, [18, 28], 23, 12);
  const eUpperEval = scoreRange(upperLipELineMm, [-4.5, -1.0], -3.0, 4.0);
  const eLowerEval = scoreRange(lowerLipELineMm, [-3.0, 0.5], -1.5, 3.8);
  const nlEval = scoreRange(nasolabialAngleDeg, [92, 108], 100, 16);
  const nfEval = scoreRange(nasofrontalAngleDeg, [118, 136], 127, 16);
  const convexEval = scoreRange(facialConvexityDeg, [164, 175], 169.5, 11);
  const cmEval = scoreRange(cervicomentalAngleDeg, [102, 122], 112, 18);
  const postureEval = scoreRange(Math.max(0, neckPostureDeg), [0, 14], 6, 16);

  const ratios: SideRatioMetric[] = [
    {
      id: 'gonial-angle',
      name: 'Gonial (Jaw Corner) Angle',
      shortName: 'Gonial Angle',
      category: 'jaw',
      value: gonialAngleDeg,
      unit: '°',
      idealRange: [118, 130],
      idealTarget: 124,
      status: gonialEval.status,
      score: gonialEval.score,
      formula: '∠(Tragion, Gonion, Menton)',
      interpretation:
        gonialAngleDeg < 118
          ? 'Strong, compact square jaw corner with high posterior ramus height.'
          : gonialAngleDeg <= 130
            ? 'Crisp, balanced mandibular angle framing the lower third.'
            : 'Obtuse, softer jaw slope (~130°+) — chin-tuck posture & camera angle affect clarity.',
    },
    {
      id: 'mandibular-plane',
      name: 'Mandibular Plane Slope',
      shortName: 'Jaw Slope',
      category: 'jaw',
      value: mandibularPlaneDeg,
      unit: '°',
      idealRange: [18, 28],
      idealTarget: 23,
      status: mpEval.status,
      score: mpEval.score,
      formula: '∠(Gonion–Menton, Frankfort Plane)',
      interpretation:
        mandibularPlaneDeg <= 28
          ? 'Well-supported horizontal jawline projection relative to the eye-ear plane.'
          : 'Steeper downward jaw inclination — can reflect downward chin rotation.',
    },
    {
      id: 'cervicomental-angle',
      name: 'Cervicomental (Throat) Angle',
      shortName: 'Neck–Jaw Angle',
      category: 'posture',
      value: cervicomentalAngleDeg,
      unit: '°',
      idealRange: [102, 122],
      idealTarget: 112,
      status: cmEval.status,
      score: cmEval.score,
      formula: '∠(Menton, Throat Corner, Neck Base)',
      interpretation:
        cervicomentalAngleDeg <= 122
          ? 'Defined submental contour separating jawline cleanly from the neck.'
          : 'Softer throat-to-chin transition — head-level posture, tongue rest, and leanness accentuate sharpness.',
    },
    {
      id: 'upper-lip-eline',
      name: 'Upper Lip to Ricketts E-Line',
      shortName: 'Upper E-Line',
      category: 'projection',
      value: upperLipELineMm,
      unit: ' mm',
      idealRange: [-4.5, -1.0],
      idealTarget: -3.0,
      status: eUpperEval.status,
      score: eUpperEval.score,
      formula: 'Signed distance from Nose Tip → Pogonion line',
      interpretation:
        upperLipELineMm <= 0
          ? 'Upper lip rests neatly behind the nose-to-chin E-line for harmonious projection.'
          : 'Upper lip sits ahead of the E-line — either fuller lip volume or milder chin projection.',
    },
    {
      id: 'lower-lip-eline',
      name: 'Lower Lip to Ricketts E-Line',
      shortName: 'Lower E-Line',
      category: 'projection',
      value: lowerLipELineMm,
      unit: ' mm',
      idealRange: [-3.0, 0.5],
      idealTarget: -1.5,
      status: eLowerEval.status,
      score: eLowerEval.score,
      formula: 'Signed distance from Nose Tip → Pogonion line',
      interpretation:
        lowerLipELineMm >= -3.5 && lowerLipELineMm <= 0.5
          ? 'Balanced lower lip & chin relationship against Ricketts aesthetic line.'
          : lowerLipELineMm > 0.5
            ? 'Lower lip protrudes past E-line; slightly more chin projection balances it.'
            : 'Lower lip is set further back relative to nose and chin.',
    },
    {
      id: 'facial-convexity',
      name: 'Soft-Tissue Profile Convexity',
      shortName: 'Chin Convexity',
      category: 'projection',
      value: facialConvexityDeg,
      unit: '°',
      idealRange: [164, 175],
      idealTarget: 169.5,
      status: convexEval.status,
      score: convexEval.score,
      formula: '∠(Glabella, Subnasale, Pogonion)',
      interpretation:
        facialConvexityDeg < 164
          ? 'Convex profile curvature — chin sits slightly posterior to the midface line.'
          : facialConvexityDeg <= 175
            ? 'Orthognathic straight profile indicating strong forward chin-midface harmony.'
            : 'Straight-to-concave profile with prominent anterior chin projection.',
    },
    {
      id: 'nasolabial-angle',
      name: 'Nasolabial Angle',
      shortName: 'Nasolabial',
      category: 'noseLips',
      value: nasolabialAngleDeg,
      unit: '°',
      idealRange: [92, 108],
      idealTarget: 100,
      status: nlEval.status,
      score: nlEval.score,
      formula: '∠(Nose Tip, Subnasale, Upper Lip)',
      interpretation:
        nasolabialAngleDeg <= 108 && nasolabialAngleDeg >= 92
          ? 'Balanced nasal-tip rotation and upper lip support.'
          : nasolabialAngleDeg < 92
            ? 'Acute nasolabial angle (downward-angled nasal base or fuller upper lip).'
            : 'Open obtuse nasolabial angle with slightly upturned nasal base.',
    },
    {
      id: 'nasofrontal-angle',
      name: 'Nasofrontal (Brow–Nose) Angle',
      shortName: 'Nasofrontal',
      category: 'noseLips',
      value: nasofrontalAngleDeg,
      unit: '°',
      idealRange: [118, 136],
      idealTarget: 127,
      status: nfEval.status,
      score: nfEval.score,
      formula: '∠(Glabella, Nasion, Nose Tip)',
      interpretation:
        'Measures the brow-ridge to nasal-bridge transition depth across the upper-mid face.',
    },
    {
      id: 'neck-posture',
      name: 'Forward-Head Cervical Posture',
      shortName: 'Neck Posture',
      category: 'posture',
      value: neckPostureDeg,
      unit: '°',
      idealRange: [0, 14],
      idealTarget: 6,
      status: postureEval.status,
      score: postureEval.score,
      formula: 'Ear (Tragion) forward offset vs Neck Plumb vertical',
      interpretation:
        neckPostureDeg <= 14
          ? 'Ear sits cleanly stacked over the neck column — optimal upright alignment.'
          : 'Forward-head shift detected; stacking ears over shoulders tightens the throat line.',
    },
  ];

  const overallProfileScore = Math.round(
    ratios.reduce((s, r) => s + r.score, 0) / ratios.length * 0.85 +
      thirds.balanceScore * 0.15
  );

  const profileClass: SideProfileAnalysisResult['profileClass'] =
    facialConvexityDeg < 164
      ? 'Convex / Retrognathic'
      : facialConvexityDeg > 175
        ? 'Concave / Prominent'
        : 'Straight / Balanced';

  return {
    overallProfileScore,
    facing,
    frankfortPitchDeg,
    profileClass,
    gonialAngleDeg,
    mandibularPlaneDeg,
    nasolabialAngleDeg,
    nasofrontalAngleDeg,
    facialConvexityDeg,
    cervicomentalAngleDeg,
    upperLipELineMm,
    lowerLipELineMm,
    neckPostureDeg,
    thirds,
    ratios,
  };
}
