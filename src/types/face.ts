export interface Point2D {
  x: number; // normalized [0..1] relative to image width
  y: number; // normalized [0..1] relative to image height
  z?: number;
}

export type PinKey =
  | 'trichion'
  | 'glabella'
  | 'nasion'
  | 'noseTip'
  | 'subnasale'
  | 'upperLipTop'
  | 'stomion'
  | 'lowerLipBottom'
  | 'menton'
  | 'foreheadLeft'
  | 'foreheadRight'
  | 'zygionLeft'
  | 'zygionRight'
  | 'gonionLeft'
  | 'gonionRight'
  | 'pupilLeft'
  | 'pupilRight'
  | 'eyeLeftOuter'
  | 'eyeLeftInner'
  | 'eyeLeftTop'
  | 'eyeLeftBottom'
  | 'eyeRightInner'
  | 'eyeRightOuter'
  | 'eyeRightTop'
  | 'eyeRightBottom'
  | 'browLeftInner'
  | 'browLeftPeak'
  | 'browLeftOuter'
  | 'browRightInner'
  | 'browRightPeak'
  | 'browRightOuter'
  | 'noseAlarLeft'
  | 'noseAlarRight'
  | 'mouthLeft'
  | 'mouthRight';

export type AnatomicalPins = Record<PinKey, Point2D>;

export interface PinMetadata {
  key: PinKey;
  label: string;
  group: 'midline' | 'contour' | 'eyes' | 'brows' | 'noseMouth';
  description: string;
}

export interface HeadPose {
  rollDeg: number;
  yawDeg: number;
  pitchDeg: number;
  isFrontalReliable: boolean;
  warnings: string[];
}

export interface FacialThirds {
  upperPct: number;
  middlePct: number;
  lowerPct: number;
  upperPx: number;
  middlePx: number;
  lowerPx: number;
  balanceScore: number; // 0-100
}

export interface FacialFifths {
  segmentsPct: [number, number, number, number, number];
  labels: [string, string, string, string, string];
  balanceScore: number; // 0-100
}

export type MetricStatus = 'harmonic' | 'slight-variance' | 'distinct';

export interface RatioMetric {
  id: string;
  name: string;
  shortName: string;
  category: 'golden' | 'structure' | 'eyes' | 'lowerFace';
  value: number;
  unit: string;
  idealRange: [number, number];
  idealTarget: number;
  phiAlignment?: number; // closeness to phi (1.618) or target if applicable
  status: MetricStatus;
  score: number; // 0-100
  formula: string;
  interpretation: string;
}

export interface SymmetryRegion {
  region: string;
  leftDevPct: number;
  score: number; // 0-100
  note: string;
}

export interface SymmetryAudit {
  overallScore: number;
  midlineTiltDeg: number;
  regions: SymmetryRegion[];
}

export type FaceShapeType =
  | 'Oval'
  | 'Diamond'
  | 'Square'
  | 'Heart'
  | 'Round'
  | 'Oblong'
  | 'Triangle';

export interface FaceShapeAnalysis {
  shape: FaceShapeType;
  confidence: number;
  summary: string;
  foreheadToZygion: number;
  jawToZygion: number;
  lengthToWidth: number;
  traits: string[];
}

export interface FacialAnalysisResult {
  overallHarmonyScore: number;
  goldenRatioIndex: number; // how closely key ratios match phi=1.618
  pose: HeadPose;
  thirds: FacialThirds;
  fifths: FacialFifths;
  ratios: RatioMetric[];
  symmetry: SymmetryAudit;
  faceShape: FaceShapeAnalysis;
  canthalTiltLeftDeg: number;
  canthalTiltRightDeg: number;
  jawTaperLeftDeg: number;
  jawTaperRightDeg: number;
  interpupillaryPx: number;
}

export interface OverlayOptions {
  thirds: boolean;
  fifths: boolean;
  goldenRatio: boolean;
  symmetry: boolean;
  eyeAndJawVectors: boolean;
  pins: boolean;
  mesh: boolean;
  labels: boolean;
}

export interface SavedFacialReport {
  id: string;
  dateKey: string; // YYYY-MM-DD in local time for everyday tracking
  createdAt: string; // ISO timestamp
  title: string;
  notes: string;
  tags: string[];
  isDemo: boolean;
  thumbnailDataUrl?: string; // Compact downscaled JPEG preview for fast localStorage
  imageSize: { width: number; height: number };
  pins: AnatomicalPins;
  analysis: FacialAnalysisResult;
}

export type FocusGoal =
  | 'balance'
  | 'jawline'
  | 'symmetry'
  | 'consistency';

export type StylePreference = 'natural' | 'structured' | 'soft';

export interface UserProfile {
  name: string;
  focusGoal: FocusGoal;
  stylePreference: StylePreference;
  baselineReportId: string | null;
}

export type SeasonalPaletteName =
  | 'Soft Autumn'
  | 'Deep Autumn'
  | 'Soft Summer'
  | 'Cool Summer'
  | 'Light Spring'
  | 'Warm Spring'
  | 'Deep Winter'
  | 'Bright Winter';

export type SkinZoneName =
  | 'Forehead'
  | 'T-Zone & Nose'
  | 'Left Cheek'
  | 'Right Cheek'
  | 'Under-Eye'
  | 'Chin & Jaw';

export type SkinIssueSeverity = 'optimal' | 'mild' | 'moderate';

export interface SkinZoneMetrics {
  zone: SkinZoneName;
  smoothness: number; // 0..100
  evenness: number; // 0..100
  rednessCalmness: number; // 0..100 (100 = calm/low redness)
  oilControl: number; // 0..100 (100 = balanced matte, lower = shiny)
  clarity: number; // 0..100 (few spot/pore anomalies)
  status: 'Optimal' | 'Mild Focus' | 'Needs Care';
  note: string;
}

export interface SkinIssueFinding {
  id: string;
  title: string;
  zone: SkinZoneName | 'Overall';
  severity: SkinIssueSeverity;
  score: number; // 0..100 (higher = healthier / less severe)
  summary: string;
  careTip: string;
}

export type AnalysisMode = 'front' | 'side';

export type SidePinKey =
  | 'trichion'
  | 'glabella'
  | 'nasion'
  | 'noseTip'
  | 'subnasale'
  | 'upperLip'
  | 'lowerLip'
  | 'pogonion'
  | 'menton'
  | 'gonion'
  | 'tragion'
  | 'orbitale'
  | 'cervicale'
  | 'neckBase';

export type SideProfilePins = Record<SidePinKey, Point2D>;

export interface SidePinMetadata {
  key: SidePinKey;
  label: string;
  group: 'profileLine' | 'jawNeck' | 'eyeReference';
  description: string;
}

export interface SideRatioMetric {
  id: string;
  name: string;
  shortName: string;
  category: 'jaw' | 'projection' | 'noseLips' | 'posture';
  value: number;
  unit: string;
  idealRange: [number, number];
  idealTarget: number;
  status: MetricStatus;
  score: number; // 0..100
  formula: string;
  interpretation: string;
}

export interface SideProfileAnalysisResult {
  overallProfileScore: number;
  facing: 'left' | 'right';
  frankfortPitchDeg: number;
  profileClass: 'Straight / Balanced' | 'Convex / Retrognathic' | 'Concave / Prominent';
  gonialAngleDeg: number;
  mandibularPlaneDeg: number;
  nasolabialAngleDeg: number;
  nasofrontalAngleDeg: number;
  facialConvexityDeg: number;
  cervicomentalAngleDeg: number;
  upperLipELineMm: number; // negative = behind E-line (ideal slight retrusion)
  lowerLipELineMm: number;
  neckPostureDeg: number;
  thirds: FacialThirds;
  ratios: SideRatioMetric[];
}

export interface SideOverlayOptions {
  eLine: boolean;
  jawAndNeck: boolean;
  angles: boolean;
  frankfortAndThirds: boolean;
  pins: boolean;
  labels: boolean;
}

export interface ImageDiagnostics {
  contrastScore: number; // 0..100 (low -> high contrast)
  contrastLabel: 'LOW CONTRAST' | 'MEDIUM CONTRAST' | 'HIGH CONTRAST';
  structureAxis: number; // -1 (masculine) .. +1 (feminine)
  structureLabel: 'MASCULINE' | 'BALANCED' | 'FEMININE';
  gridCol: number; // 0..11
  gridRow: number; // 0..11
  scleraFreshness: number; // 0..100
  skinSmoothness: number; // 0..100
  hairDensity: number; // 0..100
  lipFullnessPct: number; // 0..100 (scaled against ideal)
  lipAveragePct: number;
  lipIdealPct: number;
  seasonName: SeasonalPaletteName;
  seasonSwatches: string[]; // 50 hex colors (10 cols x 5 rows)
  optimizationScore: number; // 0..100
  radarScores: {
    skinHealth: number;
    eyeHarmony: number;
    lipBalance: number;
    facialBalance: number;
    symmetry: number;
  };
  skinUndertone: 'Warm' | 'Cool' | 'Neutral';
  skinTypeEstimate:
    | 'Balanced'
    | 'Combination (T-Zone Shine)'
    | 'Oily-Prone'
    | 'Dry / Textured';
  toneEvenness: number; // 0..100
  rednessCalmness: number; // 0..100
  poreClarity: number; // 0..100
  tZoneOilControl: number; // 0..100
  underEyeFreshness: number; // 0..100
  lipHydration: number; // 0..100
  skinOverallScore: number; // 0..100
  zoneScores: SkinZoneMetrics[];
  skinIssues: SkinIssueFinding[];
}




