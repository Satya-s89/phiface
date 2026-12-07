import type {
  AnatomicalPins,
  FacialAnalysisResult,
  SavedFacialReport,
  UserProfile,
} from '../types/face';
import {
  analyzeFacialGeometry,
  createSyntheticDemoPins,
} from './faceGeometry';

const STORAGE_KEY = 'phiface.savedReports.v1';
const PROFILE_STORAGE_KEY = 'phiface.userProfile.v1';
const ACTIVITY_DAYS_KEY = 'phiface.activityDays.v1';
const BEST_STREAK_KEY = 'phiface.bestStreak.v1';

export function loadActivityDays(): string[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((d): d is string => typeof d === 'string')))
      : [];
  } catch {
    return [];
  }
}

export function saveActivityDays(days: string[]): void {
  try {
    const unique = Array.from(new Set(days)).sort();
    localStorage.setItem(ACTIVITY_DAYS_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBestStreak(): number {
  try {
    const raw = localStorage.getItem(BEST_STREAK_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function saveBestStreak(best: number): void {
  try {
    localStorage.setItem(BEST_STREAK_KEY, String(Math.max(0, Math.round(best))));
  } catch {
    // Ignore storage quota errors
  }
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  focusGoal: 'balance',
  stylePreference: 'natural',
  baselineReportId: null,
};

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      focusGoal: parsed.focusGoal ?? 'balance',
      stylePreference: parsed.stylePreference ?? 'natural',
      baselineReportId:
        typeof parsed.baselineReportId === 'string'
          ? parsed.baselineReportId
          : null,
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSavedReports(): SavedFacialReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function persistReports(reports: SavedFacialReport[]): {
  ok: boolean;
  error?: string;
} {
  const sorted = [...reports].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    return { ok: true };
  } catch {
    // Attempt fallback without thumbnails on oldest entries if quota is tight
    try {
      const trimmed = sorted.map((r, idx) =>
        idx > 12 ? { ...r, thumbnailDataUrl: undefined } : r
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          'Browser storage quota reached. Export a JSON backup and remove older entries.',
      };
    }
  }
}

export function createThumbnailDataUrl(
  img: HTMLImageElement | null,
  maxDim = 240
): string | undefined {
  if (!img || !img.naturalWidth || !img.naturalHeight) return undefined;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.76);
}

export function buildReportEntry(params: {
  title: string;
  dateKey: string;
  notes: string;
  tags: string[];
  isDemo: boolean;
  imageElement: HTMLImageElement | null;
  imageSize: { width: number; height: number };
  pins: AnatomicalPins;
  analysis: FacialAnalysisResult;
}): SavedFacialReport {
  const now = new Date();
  const [y, m, d] = params.dateKey.split('-').map(Number);
  const stampDate = new Date(
    y || now.getFullYear(),
    (m || now.getMonth() + 1) - 1,
    d || now.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds()
  );

  return {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dateKey: params.dateKey,
    createdAt: stampDate.toISOString(),
    title: params.title.trim() || `Check-in ${params.dateKey}`,
    notes: params.notes.trim(),
    tags: params.tags,
    isDemo: params.isDemo,
    thumbnailDataUrl: createThumbnailDataUrl(params.imageElement),
    imageSize: params.imageSize,
    pins: params.pins,
    analysis: params.analysis,
  };
}

export function computeTrackingStats(
  reports: SavedFacialReport[],
  activityDays: string[] = [],
  savedBestStreak = 0
): {
  totalReports: number;
  uniqueDays: number;
  currentStreak: number;
  bestStreak: number;
  checkedInToday: boolean;
  activeDaySet: Set<string>;
  latestHarmony: number | null;
  harmonyDeltaFromFirst: number | null;
  symmetryDeltaFromFirst: number | null;
} {
  const activeDaySet = new Set<string>([
    ...reports.map((r) => r.dateKey),
    ...activityDays,
  ]);
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const checkedInToday = activeDaySet.has(todayKey);

  // Current streak: consecutive days ending today (or yesterday if today hasn't been logged yet)
  let streak = 0;
  for (let offset = 0; offset < 365; offset++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - offset);
    const key = getLocalDateKey(checkDate);
    if (activeDaySet.has(key)) {
      streak++;
    } else if (offset === 0) {
      continue;
    } else {
      break;
    }
  }

  // Scan all active days to find longest historical run as well
  const sortedKeys = Array.from(activeDaySet).sort();
  let maxHistoricalRun = streak;
  let running = 0;
  let prevTime: number | null = null;
  for (const key of sortedKeys) {
    const [y, m, d] = key.split('-').map(Number);
    if (!y || !m || !d) continue;
    const t = new Date(y, m - 1, d).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running++;
    } else {
      running = 1;
    }
    if (running > maxHistoricalRun) maxHistoricalRun = running;
    prevTime = t;
  }

  const bestStreak = Math.max(savedBestStreak, streak, maxHistoricalRun);

  if (reports.length === 0) {
    return {
      totalReports: 0,
      uniqueDays: activeDaySet.size,
      currentStreak: streak,
      bestStreak,
      checkedInToday,
      activeDaySet,
      latestHarmony: null,
      harmonyDeltaFromFirst: null,
      symmetryDeltaFromFirst: null,
    };
  }

  const asc = [...reports].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const first = asc[0];
  const latest = asc[asc.length - 1];

  return {
    totalReports: reports.length,
    uniqueDays: activeDaySet.size,
    currentStreak: streak,
    bestStreak,
    checkedInToday,
    activeDaySet,
    latestHarmony: latest.analysis.overallHarmonyScore,
    harmonyDeltaFromFirst:
      reports.length >= 2
        ? latest.analysis.overallHarmonyScore - first.analysis.overallHarmonyScore
        : null,
    symmetryDeltaFromFirst:
      reports.length >= 2
        ? latest.analysis.symmetry.overallScore - first.analysis.symmetry.overallScore
        : null,
  };
}

export function getRatioValue(
  analysis: FacialAnalysisResult,
  ratioId: string
): number | null {
  const found = analysis.ratios.find((r) => r.id === ratioId);
  return found ? found.value : null;
}

export function exportReportsAsCsv(reports: SavedFacialReport[]): string {
  const headers = [
    'Date',
    'Title',
    'HarmonyScore',
    'GoldenRatioMatchPct',
    'SymmetryScorePct',
    'FaceShape',
    'UpperThirdPct',
    'MiddleThirdPct',
    'LowerThirdPct',
    'FaceLengthToWidth',
    'fWHR',
    'JawToCheek',
    'MidfaceRatio',
    'MouthToNose',
    'ChinToPhiltrum',
    'AvgCanthalTiltDeg',
    'YawDeg',
    'PitchDeg',
    'RollDeg',
    'Tags',
    'Notes',
  ];

  const asc = [...reports].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const rows = asc.map((r) => {
    const a = r.analysis;
    const avgTilt = (a.canthalTiltLeftDeg + a.canthalTiltRightDeg) / 2;
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    return [
      r.dateKey,
      escapeCsv(r.title),
      a.overallHarmonyScore,
      a.goldenRatioIndex,
      a.symmetry.overallScore,
      a.faceShape.shape,
      a.thirds.upperPct.toFixed(1),
      a.thirds.middlePct.toFixed(1),
      a.thirds.lowerPct.toFixed(1),
      (getRatioValue(a, 'facial-golden-index') ?? 0).toFixed(3),
      (getRatioValue(a, 'fwhr') ?? 0).toFixed(3),
      (getRatioValue(a, 'jaw-to-cheek') ?? 0).toFixed(3),
      (getRatioValue(a, 'midface-ratio') ?? 0).toFixed(3),
      (getRatioValue(a, 'mouth-to-nose') ?? 0).toFixed(3),
      (getRatioValue(a, 'chin-to-philtrum') ?? 0).toFixed(3),
      avgTilt.toFixed(2),
      a.pose.yawDeg.toFixed(1),
      a.pose.pitchDeg.toFixed(1),
      a.pose.rollDeg.toFixed(1),
      escapeCsv(r.tags.join('; ')),
      escapeCsv(r.notes),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function createSample7DayReports(): SavedFacialReport[] {
  const basePins = createSyntheticDemoPins();
  const notesPool = [
    'Baseline day 1 — neutral morning window light',
    'Day 2 — camera at eye level, relaxed jaw',
    'Day 3 — evening check-in after neck posture stretch',
    'Day 4 — trimmed facial hair, clean jawline',
    'Day 5 — straight-on 2x zoom photo (less lens distortion)',
    'Day 6 — rested morning check-in',
    'Day 7 — weekly comparison check-in',
  ];

  const entries: SavedFacialReport[] = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dayIdx = 6 - i;
    const dateKey = getLocalDateKey(d);

    // Subtle realistic day-to-day variance in pins (e.g. slight head/expression/calibration variance)
    const jitter = (seed: number, amp: number) =>
      Math.sin(dayIdx * 1.9 + seed) * amp;

    const variedPins: AnatomicalPins = {
      ...basePins,
      trichion: {
        x: basePins.trichion.x + jitter(1, 0.002),
        y: basePins.trichion.y + jitter(2, 0.004) - dayIdx * 0.0005,
      },
      gonionLeft: {
        x: basePins.gonionLeft.x + jitter(3, 0.004),
        y: basePins.gonionLeft.y + jitter(4, 0.003),
      },
      gonionRight: {
        x: basePins.gonionRight.x - jitter(3, 0.003),
        y: basePins.gonionRight.y + jitter(5, 0.003),
      },
      eyeLeftOuter: {
        x: basePins.eyeLeftOuter.x,
        y: basePins.eyeLeftOuter.y - dayIdx * 0.0004 + jitter(6, 0.0015),
      },
      eyeRightOuter: {
        x: basePins.eyeRightOuter.x,
        y: basePins.eyeRightOuter.y - dayIdx * 0.0004 + jitter(7, 0.0015),
      },
      mouthLeft: {
        x: basePins.mouthLeft.x + jitter(8, 0.003),
        y: basePins.mouthLeft.y + jitter(9, 0.002),
      },
      mouthRight: {
        x: basePins.mouthRight.x - jitter(8, 0.003),
        y: basePins.mouthRight.y + jitter(10, 0.002),
      },
    };

    const analysis = analyzeFacialGeometry(variedPins, 900, 1200);
    entries.push({
      id: `sample_${dateKey}_${dayIdx}`,
      dateKey,
      createdAt: d.toISOString(),
      title: `Day ${dayIdx + 1} Check-in`,
      notes: notesPool[dayIdx],
      tags: dayIdx % 2 === 0 ? ['Morning', 'Eye-level'] : ['2x Zoom', 'Posture'],
      isDemo: true,
      imageSize: { width: 900, height: 1200 },
      pins: variedPins,
      analysis,
    });
  }

  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
