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

export type CanvasViewMode = 'photo' | 'replica' | 'split';

export interface FacePalette {
  skinBase: string;
  skinHighlight: string;
  skinMidShadow: string;
  skinDeepShadow: string;
  lipUpper: string;
  lipLower: string;
  browHair: string;
  irisColor: string;
  scleraTint: string;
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



