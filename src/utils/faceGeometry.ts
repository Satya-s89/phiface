import type {
  AnatomicalPins,
  FaceShapeAnalysis,
  FaceShapeType,
  FacialAnalysisResult,
  FacialFifths,
  FacialThirds,
  HeadPose,
  MetricStatus,
  PinKey,
  PinMetadata,
  Point2D,
  RatioMetric,
  SymmetryAudit,
  SymmetryRegion,
} from '../types/face';

export const PHI = 1.61803398875;

export const PIN_METADATA: PinMetadata[] = [
  {
    key: 'trichion',
    label: 'Trichion (Hairline)',
    group: 'midline',
    description: 'Top of forehead at natural hairline center. Drag if hair obscures forehead.',
  },
  {
    key: 'glabella',
    label: 'Glabella',
    group: 'midline',
    description: 'Smooth midline point directly between the eyebrows.',
  },
  {
    key: 'nasion',
    label: 'Nasion',
    group: 'midline',
    description: 'Deepest bridge point of the nose between the eyes.',
  },
  {
    key: 'noseTip',
    label: 'Pronasale (Nose Tip)',
    group: 'noseMouth',
    description: 'Anterior-most tip of the nose.',
  },
  {
    key: 'subnasale',
    label: 'Subnasale',
    group: 'midline',
    description: 'Junction where the nasal septum meets the upper lip.',
  },
  {
    key: 'upperLipTop',
    label: 'Labiale Superius',
    group: 'noseMouth',
    description: 'Peak of the upper lip vermilion border.',
  },
  {
    key: 'stomion',
    label: 'Stomion (Mouth Center)',
    group: 'midline',
    description: 'Center point along the parting line of the lips.',
  },
  {
    key: 'lowerLipBottom',
    label: 'Labiale Inferius',
    group: 'noseMouth',
    description: 'Bottom border of the lower lip.',
  },
  {
    key: 'menton',
    label: 'Menton (Chin Bottom)',
    group: 'midline',
    description: 'Lowest midline point of the chin.',
  },
  {
    key: 'foreheadLeft',
    label: 'Left Temple (Ft)',
    group: 'contour',
    description: 'Left frontotemporal forehead boundary.',
  },
  {
    key: 'foreheadRight',
    label: 'Right Temple (Ft)',
    group: 'contour',
    description: 'Right frontotemporal forehead boundary.',
  },
  {
    key: 'zygionLeft',
    label: 'Left Cheekbone (Zy)',
    group: 'contour',
    description: 'Widest lateral point of the left zygomatic arch.',
  },
  {
    key: 'zygionRight',
    label: 'Right Cheekbone (Zy)',
    group: 'contour',
    description: 'Widest lateral point of the right zygomatic arch.',
  },
  {
    key: 'gonionLeft',
    label: 'Left Jaw Angle (Go)',
    group: 'contour',
    description: 'Outer angle of the left mandible.',
  },
  {
    key: 'gonionRight',
    label: 'Right Jaw Angle (Go)',
    group: 'contour',
    description: 'Outer angle of the right mandible.',
  },
  {
    key: 'pupilLeft',
    label: 'Left Pupil',
    group: 'eyes',
    description: 'Center of the viewer-left iris/pupil.',
  },
  {
    key: 'pupilRight',
    label: 'Right Pupil',
    group: 'eyes',
    description: 'Center of the viewer-right iris/pupil.',
  },
  {
    key: 'eyeLeftOuter',
    label: 'Left Outer Canthus',
    group: 'eyes',
    description: 'Lateral corner of viewer-left eye.',
  },
  {
    key: 'eyeLeftInner',
    label: 'Left Inner Canthus',
    group: 'eyes',
    description: 'Medial corner of viewer-left eye.',
  },
  {
    key: 'eyeLeftTop',
    label: 'Left Upper Lid',
    group: 'eyes',
    description: 'Upper eyelid margin of viewer-left eye.',
  },
  {
    key: 'eyeLeftBottom',
    label: 'Left Lower Lid',
    group: 'eyes',
    description: 'Lower eyelid margin of viewer-left eye.',
  },
  {
    key: 'eyeRightInner',
    label: 'Right Inner Canthus',
    group: 'eyes',
    description: 'Medial corner of viewer-right eye.',
  },
  {
    key: 'eyeRightOuter',
    label: 'Right Outer Canthus',
    group: 'eyes',
    description: 'Lateral corner of viewer-right eye.',
  },
  {
    key: 'eyeRightTop',
    label: 'Right Upper Lid',
    group: 'eyes',
    description: 'Upper eyelid margin of viewer-right eye.',
  },
  {
    key: 'eyeRightBottom',
    label: 'Right Lower Lid',
    group: 'eyes',
    description: 'Lower eyelid margin of viewer-right eye.',
  },
  {
    key: 'browLeftInner',
    label: 'Left Brow Head',
    group: 'brows',
    description: 'Inner start of viewer-left eyebrow.',
  },
  {
    key: 'browLeftPeak',
    label: 'Left Brow Arch',
    group: 'brows',
    description: 'Highest arch point of viewer-left eyebrow.',
  },
  {
    key: 'browLeftOuter',
    label: 'Left Brow Tail',
    group: 'brows',
    description: 'Outer tail of viewer-left eyebrow.',
  },
  {
    key: 'browRightInner',
    label: 'Right Brow Head',
    group: 'brows',
    description: 'Inner start of viewer-right eyebrow.',
  },
  {
    key: 'browRightPeak',
    label: 'Right Brow Arch',
    group: 'brows',
    description: 'Highest arch point of viewer-right eyebrow.',
  },
  {
    key: 'browRightOuter',
    label: 'Right Brow Tail',
    group: 'brows',
    description: 'Outer tail of viewer-right eyebrow.',
  },
  {
    key: 'noseAlarLeft',
    label: 'Left Nasal Ala',
    group: 'noseMouth',
    description: 'Widest point of viewer-left nostril wing.',
  },
  {
    key: 'noseAlarRight',
    label: 'Right Nasal Ala',
    group: 'noseMouth',
    description: 'Widest point of viewer-right nostril wing.',
  },
  {
    key: 'mouthLeft',
    label: 'Left Mouth Corner',
    group: 'noseMouth',
    description: 'Viewer-left cheilion (oral commissure).',
  },
  {
    key: 'mouthRight',
    label: 'Right Mouth Corner',
    group: 'noseMouth',
    description: 'Viewer-right cheilion (oral commissure).',
  },
];

function mid(a: Point2D, b: Point2D): Point2D {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: a.z !== undefined && b.z !== undefined ? (a.z + b.z) / 2 : undefined,
  };
}

function clamp01(v: number): number {
  return Math.max(0.01, Math.min(0.99, v));
}

export function extractPinsFromLandmarks(landmarks: Point2D[]): AnatomicalPins {
  const get = (idx: number): Point2D => landmarks[idx] ?? { x: 0.5, y: 0.5, z: 0 };

  const p10 = get(10);
  const p9 = get(9);
  // Extrapolate trichion slightly above MediaPipe forehead top (10) along the p9 -> p10 vector
  const trichion: Point2D = {
    x: clamp01(p10.x + (p10.x - p9.x) * 0.16),
    y: clamp01(p10.y + (p10.y - p9.y) * 0.16),
    z: p10.z,
  };

  const hasIrises = landmarks.length >= 474;
  const pupilLeft = hasIrises ? get(468) : mid(get(33), get(133));
  const pupilRight = hasIrises ? get(473) : mid(get(362), get(263));

  return {
    trichion,
    glabella: get(9),
    nasion: get(168),
    noseTip: get(4),
    subnasale: get(2),
    upperLipTop: get(0),
    stomion: mid(get(13), get(14)),
    lowerLipBottom: get(17),
    menton: get(152),
    foreheadLeft: get(54),
    foreheadRight: get(284),
    zygionLeft: get(234),
    zygionRight: get(454),
    gonionLeft: get(172),
    gonionRight: get(397),
    pupilLeft,
    pupilRight,
    eyeLeftOuter: get(33),
    eyeLeftInner: get(133),
    eyeLeftTop: get(159),
    eyeLeftBottom: get(145),
    eyeRightInner: get(362),
    eyeRightOuter: get(263),
    eyeRightTop: get(386),
    eyeRightBottom: get(374),
    browLeftInner: get(107),
    browLeftPeak: get(105),
    browLeftOuter: get(46),
    browRightInner: get(336),
    browRightPeak: get(334),
    browRightOuter: get(276),
    noseAlarLeft: get(102),
    noseAlarRight: get(331),
    mouthLeft: get(61),
    mouthRight: get(291),
  };
}

export function createSyntheticDemoPins(): AnatomicalPins {
  // Harmonically proportioned frontal portrait in normalized coordinates (3:4 aspect)
  return {
    trichion: { x: 0.5, y: 0.225 },
    glabella: { x: 0.5, y: 0.405 },
    nasion: { x: 0.5, y: 0.435 },
    noseTip: { x: 0.5, y: 0.545 },
    subnasale: { x: 0.5, y: 0.585 },
    upperLipTop: { x: 0.5, y: 0.626 },
    stomion: { x: 0.5, y: 0.648 },
    lowerLipBottom: { x: 0.5, y: 0.678 },
    menton: { x: 0.5, y: 0.775 },
    foreheadLeft: { x: 0.305, y: 0.325 },
    foreheadRight: { x: 0.695, y: 0.325 },
    zygionLeft: { x: 0.265, y: 0.48 },
    zygionRight: { x: 0.735, y: 0.48 },
    gonionLeft: { x: 0.322, y: 0.655 },
    gonionRight: { x: 0.678, y: 0.655 },
    pupilLeft: { x: 0.392, y: 0.442 },
    pupilRight: { x: 0.608, y: 0.442 },
    eyeLeftOuter: { x: 0.338, y: 0.44 },
    eyeLeftInner: { x: 0.444, y: 0.446 },
    eyeLeftTop: { x: 0.392, y: 0.427 },
    eyeLeftBottom: { x: 0.392, y: 0.456 },
    eyeRightInner: { x: 0.556, y: 0.446 },
    eyeRightOuter: { x: 0.662, y: 0.44 },
    eyeRightTop: { x: 0.608, y: 0.427 },
    eyeRightBottom: { x: 0.608, y: 0.456 },
    browLeftInner: { x: 0.448, y: 0.398 },
    browLeftPeak: { x: 0.374, y: 0.382 },
    browLeftOuter: { x: 0.318, y: 0.396 },
    browRightInner: { x: 0.552, y: 0.398 },
    browRightPeak: { x: 0.626, y: 0.382 },
    browRightOuter: { x: 0.682, y: 0.396 },
    noseAlarLeft: { x: 0.444, y: 0.566 },
    noseAlarRight: { x: 0.556, y: 0.566 },
    mouthLeft: { x: 0.415, y: 0.648 },
    mouthRight: { x: 0.585, y: 0.648 },
  };
}

interface Vec2 {
  x: number;
  y: number;
}

function toPx(p: Point2D, w: number, h: number): Vec2 {
  return { x: p.x * w, y: p.y * h };
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function scoreFromRange(
  value: number,
  idealTarget: number,
  idealRange: [number, number]
): { score: number; status: MetricStatus } {
  const [low, high] = idealRange;
  const halfSpan = Math.max((high - low) / 2, 0.001);

  if (value >= low && value <= high) {
    const distFromTarget = Math.abs(value - idealTarget);
    const norm = distFromTarget / halfSpan;
    const score = Math.round(clamp(100 - norm * 14, 85, 100));
    return { score, status: 'harmonic' };
  }

  const outsideDist = value < low ? low - value : value - high;
  const outsideRatio = outsideDist / halfSpan;
  const score = Math.round(clamp(85 - outsideRatio * 24, 25, 84));
  const status: MetricStatus = outsideRatio <= 1.1 ? 'slight-variance' : 'distinct';
  return { score, status };
}

function estimatePose(
  pins: AnatomicalPins,
  imgW: number,
  imgH: number,
  matrix?: number[]
): HeadPose {
  const pL = toPx(pins.pupilLeft, imgW, imgH);
  const pR = toPx(pins.pupilRight, imgW, imgH);
  const rollDeg = (Math.atan2(pR.y - pL.y, pR.x - pL.x) * 180) / Math.PI;

  let yawDeg = 0;
  let pitchDeg = 0;

  if (matrix && matrix.length === 16) {
    // MediaPipe column-major 4x4 transformation matrix
    const r00 = matrix[0];
    const r10 = matrix[1];
    const r20 = matrix[2];
    const r21 = matrix[6];
    const r22 = matrix[10];

    const sy = Math.sqrt(r00 * r00 + r10 * r10);
    if (sy > 1e-6) {
      pitchDeg = (Math.atan2(r21, r22) * 180) / Math.PI;
      yawDeg = (Math.atan2(-r20, sy) * 180) / Math.PI;
    }
  } else {
    // Geometric yaw/pitch approximation from 2D pins
    const zyL = toPx(pins.zygionLeft, imgW, imgH);
    const zyR = toPx(pins.zygionRight, imgW, imgH);
    const nose = toPx(pins.noseTip, imgW, imgH);
    const leftSpan = Math.abs(nose.x - zyL.x);
    const rightSpan = Math.abs(zyR.x - nose.x);
    const total = Math.max(leftSpan + rightSpan, 1);
    yawDeg = ((leftSpan - rightSpan) / total) * 45;
  }

  const warnings: string[] = [];
  if (Math.abs(yawDeg) > 9) {
    warnings.push(
      `Head is turned ~${Math.abs(yawDeg).toFixed(0)}° horizontally (yaw). Bilateral symmetry and width ratios are most accurate in straight-on photos.`
    );
  }
  if (Math.abs(pitchDeg) > 11) {
    warnings.push(
      `Camera angle shows ~${Math.abs(pitchDeg).toFixed(0)}° vertical tilt (pitch). Vertical thirds and midface ratios can shift with high/low camera angles.`
    );
  }
  if (Math.abs(rollDeg) > 10) {
    warnings.push(
      `Head tilt (roll) of ${Math.abs(rollDeg).toFixed(1)}° detected — measurements are automatically roll-corrected along your interpupillary axis.`
    );
  }

  return {
    rollDeg,
    yawDeg,
    pitchDeg,
    isFrontalReliable: Math.abs(yawDeg) <= 9 && Math.abs(pitchDeg) <= 11,
    warnings,
  };
}

export function analyzeFacialGeometry(
  pins: AnatomicalPins,
  imgW: number,
  imgH: number,
  transformationMatrix?: number[]
): FacialAnalysisResult {
  const pose = estimatePose(pins, imgW, imgH, transformationMatrix);

  // Build head-aligned orthonormal frame from pupilLeft -> pupilRight
  const pupilL = toPx(pins.pupilLeft, imgW, imgH);
  const pupilR = toPx(pins.pupilRight, imgW, imgH);
  const origin = { x: (pupilL.x + pupilR.x) / 2, y: (pupilL.y + pupilR.y) / 2 };

  const dx = pupilR.x - pupilL.x;
  const dy = pupilR.y - pupilL.y;
  const ipd = Math.max(Math.hypot(dx, dy), 1);

  const ux = { x: dx / ipd, y: dy / ipd }; // points viewer-left -> viewer-right
  const uy = { x: -ux.y, y: ux.x }; // points downward along face vertical axis

  const project = (key: PinKey): Vec2 => {
    const p = toPx(pins[key], imgW, imgH);
    const vx = p.x - origin.x;
    const vy = p.y - origin.y;
    return {
      x: vx * ux.x + vy * ux.y,
      y: vx * uy.x + vy * uy.y,
    };
  };

  const P = {
    trichion: project('trichion'),
    glabella: project('glabella'),
    nasion: project('nasion'),
    noseTip: project('noseTip'),
    subnasale: project('subnasale'),
    upperLipTop: project('upperLipTop'),
    stomion: project('stomion'),
    lowerLipBottom: project('lowerLipBottom'),
    menton: project('menton'),
    foreheadLeft: project('foreheadLeft'),
    foreheadRight: project('foreheadRight'),
    zygionLeft: project('zygionLeft'),
    zygionRight: project('zygionRight'),
    gonionLeft: project('gonionLeft'),
    gonionRight: project('gonionRight'),
    pupilLeft: project('pupilLeft'),
    pupilRight: project('pupilRight'),
    eyeLeftOuter: project('eyeLeftOuter'),
    eyeLeftInner: project('eyeLeftInner'),
    eyeLeftTop: project('eyeLeftTop'),
    eyeLeftBottom: project('eyeLeftBottom'),
    eyeRightInner: project('eyeRightInner'),
    eyeRightOuter: project('eyeRightOuter'),
    eyeRightTop: project('eyeRightTop'),
    eyeRightBottom: project('eyeRightBottom'),
    browLeftInner: project('browLeftInner'),
    browLeftPeak: project('browLeftPeak'),
    browLeftOuter: project('browLeftOuter'),
    browRightInner: project('browRightInner'),
    browRightPeak: project('browRightPeak'),
    browRightOuter: project('browRightOuter'),
    noseAlarLeft: project('noseAlarLeft'),
    noseAlarRight: project('noseAlarRight'),
    mouthLeft: project('mouthLeft'),
    mouthRight: project('mouthRight'),
  };

  // --- Core Dimensional Measurements (roll-normalized) ---
  const upperThirdPx = Math.max(P.glabella.y - P.trichion.y, 1);
  const middleThirdPx = Math.max(P.subnasale.y - P.glabella.y, 1);
  const lowerThirdPx = Math.max(P.menton.y - P.subnasale.y, 1);
  const totalFaceHeightPx = Math.max(P.menton.y - P.trichion.y, 1);
  const morphFaceHeightPx = Math.max(P.menton.y - P.nasion.y, 1);

  const bizygomaticWidthPx = Math.max(P.zygionRight.x - P.zygionLeft.x, 1);
  const bigonialWidthPx = Math.max(P.gonionRight.x - P.gonionLeft.x, 1);
  const foreheadWidthPx = Math.max(P.foreheadRight.x - P.foreheadLeft.x, 1);

  // Upper face height for fWHR: brow/nasion line to upper lip vermilion border
  const browMidY = (P.browLeftInner.y + P.browRightInner.y) / 2;
  const upperFaceHeightPx = Math.max(P.upperLipTop.y - browMidY, 1);

  // Midface height: pupil line (y=0 in frame) to stomion
  const midfaceHeightPx = Math.max(P.stomion.y - 0, 1);

  // Eyes
  const eyeLeftWidthPx = Math.max(P.eyeLeftInner.x - P.eyeLeftOuter.x, 1);
  const eyeRightWidthPx = Math.max(P.eyeRightOuter.x - P.eyeRightInner.x, 1);
  const avgEyeWidthPx = (eyeLeftWidthPx + eyeRightWidthPx) / 2;

  const eyeLeftHeightPx = Math.max(P.eyeLeftBottom.y - P.eyeLeftTop.y, 1);
  const eyeRightHeightPx = Math.max(P.eyeRightBottom.y - P.eyeRightTop.y, 1);
  const avgEyeHeightPx = (eyeLeftHeightPx + eyeRightHeightPx) / 2;

  const intercanthalPx = Math.max(P.eyeRightInner.x - P.eyeLeftInner.x, 1);
  const outerCanthalSpanPx = Math.max(P.eyeRightOuter.x - P.eyeLeftOuter.x, 1);

  // Nose & Mouth
  const noseWidthPx = Math.max(P.noseAlarRight.x - P.noseAlarLeft.x, 1);
  const noseHeightPx = Math.max(P.subnasale.y - P.nasion.y, 1);
  const mouthWidthPx = Math.max(P.mouthRight.x - P.mouthLeft.x, 1);

  // Lower Third components
  const philtrumPx = Math.max(P.upperLipTop.y - P.subnasale.y, 1);
  const subnasaleToStomionPx = Math.max(P.stomion.y - P.subnasale.y, 1);
  const chinHeightPx = Math.max(P.menton.y - P.stomion.y, 1);
  const upperLipHeightPx = Math.max(P.stomion.y - P.upperLipTop.y, 0.5);
  const lowerLipHeightPx = Math.max(P.lowerLipBottom.y - P.stomion.y, 0.5);

  // --- Facial Thirds ---
  const thirdsSum = upperThirdPx + middleThirdPx + lowerThirdPx;
  const upperPct = (upperThirdPx / thirdsSum) * 100;
  const middlePct = (middleThirdPx / thirdsSum) * 100;
  const lowerPct = (lowerThirdPx / thirdsSum) * 100;
  const thirdsAvgDev =
    (Math.abs(upperPct - 33.33) +
      Math.abs(middlePct - 33.33) +
      Math.abs(lowerPct - 33.33)) /
    3;
  const thirdsBalanceScore = Math.round(clamp(100 - thirdsAvgDev * 5.2, 20, 100));

  const thirds: FacialThirds = {
    upperPct,
    middlePct,
    lowerPct,
    upperPx: upperThirdPx,
    middlePx: middleThirdPx,
    lowerPx: lowerThirdPx,
    balanceScore: thirdsBalanceScore,
  };

  // --- Facial Fifths ---
  const f1 = Math.max(P.eyeLeftOuter.x - P.zygionLeft.x, 1);
  const f2 = eyeLeftWidthPx;
  const f3 = intercanthalPx;
  const f4 = eyeRightWidthPx;
  const f5 = Math.max(P.zygionRight.x - P.eyeRightOuter.x, 1);
  const fifthsSum = f1 + f2 + f3 + f4 + f5;
  const segmentsPct: [number, number, number, number, number] = [
    (f1 / fifthsSum) * 100,
    (f2 / fifthsSum) * 100,
    (f3 / fifthsSum) * 100,
    (f4 / fifthsSum) * 100,
    (f5 / fifthsSum) * 100,
  ];
  const fifthsAvgDev =
    segmentsPct.reduce((acc, pct) => acc + Math.abs(pct - 20), 0) / 5;
  const fifthsBalanceScore = Math.round(clamp(100 - fifthsAvgDev * 6.5, 20, 100));

  const fifths: FacialFifths = {
    segmentsPct,
    labels: ['L. Lateral', 'L. Eye', 'Intercanthal', 'R. Eye', 'R. Lateral'],
    balanceScore: fifthsBalanceScore,
  };

  // --- Canthal Tilt & Jaw Taper Angles ---
  // Positive canthal tilt means outer corner is higher (smaller y in downward-y frame) than inner corner
  const canthalTiltLeftDeg =
    (Math.atan2(P.eyeLeftInner.y - P.eyeLeftOuter.y, Math.max(eyeLeftWidthPx, 1)) * 180) /
    Math.PI;
  const canthalTiltRightDeg =
    (Math.atan2(P.eyeRightInner.y - P.eyeRightOuter.y, Math.max(eyeRightWidthPx, 1)) * 180) /
    Math.PI;
  const avgCanthalTilt = (canthalTiltLeftDeg + canthalTiltRightDeg) / 2;

  const jawTaperLeftDeg =
    (Math.atan2(P.menton.y - P.gonionLeft.y, Math.max(P.menton.x - P.gonionLeft.x, 1)) *
      180) /
    Math.PI;
  const jawTaperRightDeg =
    (Math.atan2(P.menton.y - P.gonionRight.y, Math.max(P.gonionRight.x - P.menton.x, 1)) *
      180) /
    Math.PI;

  // --- Comprehensive Ratio Metrics ---
  const buildMetric = (
    cfg: Omit<RatioMetric, 'status' | 'score' | 'phiAlignment'> & {
      compareToPhi?: boolean;
    }
  ): RatioMetric => {
    const { score, status } = scoreFromRange(cfg.value, cfg.idealTarget, cfg.idealRange);
    const phiAlignment = cfg.compareToPhi
      ? Math.round(clamp((1 - Math.abs(cfg.value - PHI) / PHI) * 100, 0, 100))
      : undefined;
    return {
      ...cfg,
      score,
      status,
      phiAlignment,
    };
  };

  const totalHeightToWidth = totalFaceHeightPx / bizygomaticWidthPx;
  const morphHeightToWidth = morphFaceHeightPx / bizygomaticWidthPx;
  const fwhr = bizygomaticWidthPx / upperFaceHeightPx;
  const midfaceRatio = ipd / midfaceHeightPx;
  const jawToCheekRatio = bigonialWidthPx / bizygomaticWidthPx;
  const foreheadToCheekRatio = foreheadWidthPx / bizygomaticWidthPx;
  const mouthToNoseRatio = mouthWidthPx / noseWidthPx;
  const chinToPhiltrumRatio = chinHeightPx / Math.max(philtrumPx, 1);
  const lowerThirdUpperSplit = (subnasaleToStomionPx / lowerThirdPx) * 100;
  const lowerLipToUpperLip = lowerLipHeightPx / Math.max(upperLipHeightPx, 1);
  const eyeSpacingRatio = intercanthalPx / avgEyeWidthPx;
  const eyeAspectRatio = avgEyeWidthPx / avgEyeHeightPx;
  const nasalIndex = noseWidthPx / noseHeightPx;
  const ipdToFaceWidth = ipd / bizygomaticWidthPx;
  const outerCanthalToCheek = outerCanthalSpanPx / bizygomaticWidthPx;

  const browHeightToEyeHeight =
    (((P.eyeLeftTop.y - P.browLeftPeak.y) + (P.eyeRightTop.y - P.browRightPeak.y)) / 2) /
    avgEyeHeightPx;

  const ratios: RatioMetric[] = [
    buildMetric({
      id: 'facial-golden-index',
      name: 'Face Length vs. Width',
      shortName: 'Length : Width',
      category: 'golden',
      value: totalHeightToWidth,
      unit: ': 1',
      idealRange: [1.46, 1.65],
      idealTarget: 1.56,
      compareToPhi: true,
      formula: 'Hairline-to-Chin ÷ Cheekbone Width',
      interpretation:
        'Compares overall face height to cheekbone width. Values around 1.50–1.62 match classic Golden Ratio (φ) proportions.',
    }),
    buildMetric({
      id: 'mouth-to-nose',
      name: 'Mouth vs. Nose Width',
      shortName: 'Mouth : Nose',
      category: 'golden',
      value: mouthToNoseRatio,
      unit: ': 1',
      idealRange: [1.45, 1.68],
      idealTarget: PHI,
      compareToPhi: true,
      formula: 'Mouth Width ÷ Nose Width',
      interpretation:
        'Your mouth is naturally wider than your nose base—values near 1.6× align closely with the Golden Ratio.',
    }),
    buildMetric({
      id: 'morph-facial-index',
      name: 'Mid-to-Lower Face Shape Index',
      shortName: 'Face Index',
      category: 'golden',
      value: morphHeightToWidth,
      unit: ': 1',
      idealRange: [0.84, 0.96],
      idealTarget: 0.9,
      formula: 'Eye-Bridge-to-Chin ÷ Cheekbone Width',
      interpretation:
        'Measures face height excluding the forehead. Lower values mean a broader face; higher values mean a longer face.',
    }),
    buildMetric({
      id: 'fwhr',
      name: 'Upper Face Breadth (fWHR)',
      shortName: 'Face Breadth',
      category: 'structure',
      value: fwhr,
      unit: ': 1',
      idealRange: [1.75, 2.05],
      idealTarget: 1.9,
      formula: 'Cheekbone Width ÷ Brow-to-Upper-Lip Height',
      interpretation:
        'Shows how wide your cheekbones are compared to your upper midface height.',
    }),
    buildMetric({
      id: 'jaw-to-cheek',
      name: 'Jawline vs. Cheekbones',
      shortName: 'Jaw : Cheek',
      category: 'structure',
      value: jawToCheekRatio,
      unit: ': 1',
      idealRange: [0.74, 0.88],
      idealTarget: 0.8,
      formula: 'Jaw Width ÷ Cheekbone Width',
      interpretation:
        'Shows how much your jawline tapers from your cheekbones: ~0.75–0.80 is tapered, ~0.85+ is wider and squarer.',
    }),
    buildMetric({
      id: 'forehead-to-cheek',
      name: 'Forehead vs. Cheekbones',
      shortName: 'Forehead : Cheek',
      category: 'structure',
      value: foreheadToCheekRatio,
      unit: ': 1',
      idealRange: [0.8, 0.94],
      idealTarget: 0.87,
      formula: 'Forehead Width ÷ Cheekbone Width',
      interpretation:
        'Compares upper temple width to cheekbone width—helps define Oval, Heart, and Diamond face shapes.',
    }),
    buildMetric({
      id: 'midface-ratio',
      name: 'Midface Balance',
      shortName: 'Midface',
      category: 'structure',
      value: midfaceRatio,
      unit: ': 1',
      idealRange: [0.92, 1.08],
      idealTarget: 1.0,
      formula: 'Eye Distance ÷ Eye-to-Mouth Height',
      interpretation:
        'Balances the distance between your eyes against your midface height. Around 1.00 feels compact and balanced.',
    }),
    buildMetric({
      id: 'ipd-face-width',
      name: 'Eye Distance vs. Face Width',
      shortName: 'Eye Span',
      category: 'eyes',
      value: ipdToFaceWidth,
      unit: ': 1',
      idealRange: [0.43, 0.49],
      idealTarget: 0.46,
      formula: 'Pupil Distance ÷ Cheekbone Width',
      interpretation:
        'Shows how wide-set or close-set your eyes sit within your overall face width.',
    }),
    buildMetric({
      id: 'eye-spacing-ratio',
      name: 'Space Between Eyes',
      shortName: 'Eye Gap',
      category: 'eyes',
      value: eyeSpacingRatio,
      unit: ': 1',
      idealRange: [0.9, 1.12],
      idealTarget: 1.0,
      formula: 'Inner Eye Gap ÷ One Eye Width',
      interpretation:
        'Ideally, the space between your inner eye corners is about equal to the width of one eye (~1.00).',
    }),
    buildMetric({
      id: 'canthal-tilt',
      name: 'Eye Tilt (Canthal Tilt)',
      shortName: 'Eye Tilt',
      category: 'eyes',
      value: avgCanthalTilt,
      unit: '°',
      idealRange: [2.0, 8.0],
      idealTarget: 5.0,
      formula: 'Inner-to-Outer Eye Corner Angle',
      interpretation:
        'Positive degrees (+2° to +8°) mean the outer corner sits slightly higher than the inner corner for a lifted look.',
    }),
    buildMetric({
      id: 'eye-aspect-ratio',
      name: 'Eye Shape (Width vs. Height)',
      shortName: 'Eye Shape',
      category: 'eyes',
      value: eyeAspectRatio,
      unit: ': 1',
      idealRange: [2.6, 3.5],
      idealTarget: 3.05,
      formula: 'Eye Width ÷ Eye Height',
      interpretation:
        'Lower numbers (<2.6) reflect rounder eyes; ~2.8–3.4 reflects an almond-shaped eye.',
    }),
    buildMetric({
      id: 'brow-eye-ratio',
      name: 'Eyebrow Height',
      shortName: 'Brow Height',
      category: 'eyes',
      value: browHeightToEyeHeight,
      unit: '× eye',
      idealRange: [0.7, 1.45],
      idealTarget: 1.05,
      formula: 'Eyelid-to-Brow Space ÷ Eye Height',
      interpretation:
        'Shows how high your eyebrows sit above your eyes—lower feels closer/hooded, higher opens the brow area.',
    }),
    buildMetric({
      id: 'outer-canthal-cheek',
      name: 'Outer Eye Span vs. Cheekbones',
      shortName: 'Outer Eye Span',
      category: 'eyes',
      value: outerCanthalToCheek,
      unit: ': 1',
      idealRange: [0.65, 0.75],
      idealTarget: 0.7,
      formula: 'Outer Eye Corners ÷ Cheekbone Width',
      interpretation:
        'Measures how much temple space frames the outer corners of your eyes.',
    }),
    buildMetric({
      id: 'chin-to-philtrum',
      name: 'Chin vs. Upper Lip Space',
      shortName: 'Chin : Lip Gap',
      category: 'lowerFace',
      value: chinToPhiltrumRatio,
      unit: ': 1',
      idealRange: [1.9, 2.6],
      idealTarget: 2.25,
      formula: 'Chin Height ÷ Nose-to-Lip Gap',
      interpretation:
        'Compares lower chin height against the space between your nose and upper lip (~2.0–2.5 : 1 is typical).',
    }),
    buildMetric({
      id: 'lower-third-split',
      name: 'Upper Lip Share of Lower Face',
      shortName: 'Upper Lip Share',
      category: 'lowerFace',
      value: lowerThirdUpperSplit,
      unit: '%',
      idealRange: [30, 36.5],
      idealTarget: 33.3,
      formula: 'Nose-to-Mouth ÷ Nose-to-Chin',
      interpretation:
        'In balanced proportions, the upper lip area takes ~1/3 (33%) of the lower face and the chin takes ~2/3 (67%).',
    }),
    buildMetric({
      id: 'lip-balance',
      name: 'Lower vs. Upper Lip Fullness',
      shortName: 'Lip Balance',
      category: 'lowerFace',
      value: lowerLipToUpperLip,
      unit: ': 1',
      idealRange: [1.25, 1.85],
      idealTarget: PHI,
      compareToPhi: true,
      formula: 'Lower Lip Height ÷ Upper Lip Height',
      interpretation:
        'Compares lower lip fullness to upper lip fullness; ~1.4–1.6× means a naturally fuller lower lip.',
    }),
    buildMetric({
      id: 'nasal-index',
      name: 'Nose Width vs. Length',
      shortName: 'Nose Shape',
      category: 'lowerFace',
      value: nasalIndex,
      unit: ': 1',
      idealRange: [0.62, 0.82],
      idealTarget: 0.7,
      formula: 'Nose Width ÷ Nose Length',
      interpretation:
        'Compares nostril width against vertical nose length.',
    }),
  ];

  // --- Bilateral Symmetry Audit ---
  const symPairs: Array<{ region: string; left: Vec2; right: Vec2; note: string }> = [
    {
      region: 'Eyes & Pupils',
      left: P.pupilLeft,
      right: P.pupilRight,
      note: 'Horizontal & vertical alignment of iris centers and eye corners.',
    },
    {
      region: 'Eyebrows',
      left: P.browLeftPeak,
      right: P.browRightPeak,
      note: 'Arch height & lateral spacing parity.',
    },
    {
      region: 'Cheekbones (Zygion)',
      left: P.zygionLeft,
      right: P.zygionRight,
      note: 'Lateral zygomatic projection & vertical contour parity.',
    },
    {
      region: 'Nose Base (Alae)',
      left: P.noseAlarLeft,
      right: P.noseAlarRight,
      note: 'Nostril wing symmetry around nasal midline.',
    },
    {
      region: 'Mouth Corners',
      left: P.mouthLeft,
      right: P.mouthRight,
      note: 'Oral commissure lateral distance & level alignment.',
    },
    {
      region: 'Jaw Angles (Gonion)',
      left: P.gonionLeft,
      right: P.gonionRight,
      note: 'Mandibular angle width & vertical symmetry.',
    },
  ];

  // Midline x-center from midline structures (nasion, subnasale, menton)
  const midlineX = (P.nasion.x + P.subnasale.x + P.menton.x) / 3;
  const midlineTiltDeg =
    (Math.atan2(P.menton.x - P.glabella.x, Math.max(P.menton.y - P.glabella.y, 1)) *
      180) /
    Math.PI;

  const symRegions: SymmetryRegion[] = symPairs.map((pair) => {
    const leftDist = Math.abs(midlineX - pair.left.x);
    const rightDist = Math.abs(pair.right.x - midlineX);
    const xDiff = Math.abs(leftDist - rightDist);
    const yDiff = Math.abs(pair.left.y - pair.right.y);
    const combinedDev = Math.hypot(xDiff, yDiff) / Math.max(bizygomaticWidthPx / 2, 1);
    const leftDevPct = Number((combinedDev * 100).toFixed(1));
    const score = Math.round(clamp(100 - leftDevPct * 6.5, 45, 100));
    return {
      region: pair.region,
      leftDevPct,
      score,
      note: pair.note,
    };
  });

  const overallSymmetryScore = Math.round(
    symRegions.reduce((acc, r) => acc + r.score, 0) / symRegions.length
  );

  const symmetry: SymmetryAudit = {
    overallScore: overallSymmetryScore,
    midlineTiltDeg,
    regions: symRegions,
  };

  // --- Face Shape Classification ---
  const faceShape = classifyFaceShape({
    totalHeightToWidth,
    foreheadToCheekRatio,
    jawToCheekRatio,
    avgJawTaperDeg: (jawTaperLeftDeg + jawTaperRightDeg) / 2,
  });

  // --- Golden Ratio Index & Overall Harmony ---
  const phiMetrics = ratios.filter((r) => r.phiAlignment !== undefined);
  const goldenRatioIndex = Math.round(
    phiMetrics.reduce((sum, m) => sum + (m.phiAlignment ?? m.score), 0) /
      Math.max(phiMetrics.length, 1)
  );

  const meanRatioScore =
    ratios.reduce((sum, r) => sum + r.score, 0) / Math.max(ratios.length, 1);

  const overallHarmonyScore = Math.round(
    meanRatioScore * 0.55 +
      thirdsBalanceScore * 0.15 +
      fifthsBalanceScore * 0.12 +
      overallSymmetryScore * 0.18
  );

  return {
    overallHarmonyScore,
    goldenRatioIndex,
    pose,
    thirds,
    fifths,
    ratios,
    symmetry,
    faceShape,
    canthalTiltLeftDeg,
    canthalTiltRightDeg,
    jawTaperLeftDeg,
    jawTaperRightDeg,
    interpupillaryPx: dist(pupilL, pupilR),
  };
}

function classifyFaceShape(params: {
  totalHeightToWidth: number;
  foreheadToCheekRatio: number;
  jawToCheekRatio: number;
  avgJawTaperDeg: number;
}): FaceShapeAnalysis {
  const { totalHeightToWidth, foreheadToCheekRatio, jawToCheekRatio, avgJawTaperDeg } =
    params;

  let shape: FaceShapeType = 'Oval';
  let confidence = 82;
  let summary = '';
  const traits: string[] = [];

  if (totalHeightToWidth >= 1.62 && jawToCheekRatio >= 0.78) {
    shape = 'Oblong';
    confidence = 86;
    summary =
      'Noticeably elongated vertical proportion with balanced width across forehead, cheekbones, and jawline.';
    traits.push('Elongated vertical length-to-width ratio');
    traits.push('Consistent lateral width across facial zones');
  } else if (totalHeightToWidth <= 1.32 && jawToCheekRatio >= 0.84) {
    shape = avgJawTaperDeg < 34 ? 'Square' : 'Round';
    confidence = 84;
    summary =
      shape === 'Square'
        ? 'Compact length-to-width proportion paired with strong, angular gonial jaw width.'
        : 'Compact length-to-width proportion with soft curves and full cheekbones.';
    traits.push('Compact vertical-to-horizontal ratio');
    traits.push(
      shape === 'Square'
        ? 'Strong bigonial jaw definition'
        : 'Softly curved mandibular taper'
    );
  } else if (foreheadToCheekRatio < 0.84 && jawToCheekRatio < 0.78) {
    shape = 'Diamond';
    confidence = 87;
    summary =
      'Cheekbones form the widest point of the face while both forehead and jawline taper inward.';
    traits.push('Prominent, widest bizygomatic cheekbones');
    traits.push('Tapered temples and narrow, defined chin');
  } else if (foreheadToCheekRatio >= 0.88 && jawToCheekRatio < 0.76) {
    shape = 'Heart';
    confidence = 85;
    summary =
      'Broader upper forehead and cheekbones tapering cleanly toward a narrower, pointed chin.';
    traits.push('Wide upper-face and temple framing');
    traits.push('Pronounced V-taper to the chin');
  } else if (jawToCheekRatio > foreheadToCheekRatio + 0.04 && jawToCheekRatio >= 0.85) {
    shape = 'Triangle';
    confidence = 81;
    summary =
      'Wider lower jaw relative to the forehead, creating a grounded lower-third silhouette.';
    traits.push('Broad bigonial jaw width');
    traits.push('Narrower temple width');
  } else if (jawToCheekRatio >= 0.86 && totalHeightToWidth < 1.52) {
    shape = 'Square';
    confidence = 84;
    summary =
      'Strong horizontal jaw alignment nearly matching cheekbone breadth with balanced vertical height.';
    traits.push('Well-defined gonial angles');
    traits.push('Balanced forehead-to-jaw breadth');
  } else if (totalHeightToWidth < 1.36) {
    shape = 'Round';
    confidence = 82;
    summary =
      'Soft facial contours with comparable facial length and cheekbone width.';
    traits.push('Balanced length and width');
    traits.push('Gentle mandibular curve');
  } else {
    shape = 'Oval';
    confidence = 88;
    summary =
      'Gently tapered proportions where length is ~1.45–1.6× width and cheekbones slightly lead forehead and jaw.';
    traits.push('Harmonic length-to-width balance');
    traits.push('Smooth, gradual taper from cheekbones to chin');
  }

  return {
    shape,
    confidence,
    summary,
    foreheadToZygion: foreheadToCheekRatio,
    jawToZygion: jawToCheekRatio,
    lengthToWidth: totalHeightToWidth,
    traits,
  };
}
