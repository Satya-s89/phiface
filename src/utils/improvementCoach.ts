import type {
  FaceShapeType,
  FacialAnalysisResult,
  ImageDiagnostics,
  UserProfile,
} from '../types/face';
import { getLocalDateKey, getRatioValue } from './reportStorage';

export type RecommendationCategory =
  | 'posture'
  | 'lifestyle'
  | 'grooming'
  | 'photoPrep';

export interface ImprovementRecommendation {
  id: string;
  category: RecommendationCategory;
  priority: 'high' | 'medium' | 'maintain';
  title: string;
  whyItMatters: string;
  whatToDo: string[];
  metricContext: string;
}

export interface DailyHabitItem {
  id: string;
  label: string;
  hint: string;
  category: 'posture' | 'lifestyle' | 'prep';
}

export const DAILY_PREP_HABITS: DailyHabitItem[] = [
  {
    id: 'habit-posture',
    label: 'Neutral neck & chin-tuck posture',
    hint: 'Keep ears stacked over shoulders and avoid forward-head screen slouching.',
    category: 'posture',
  },
  {
    id: 'habit-breathing',
    label: 'Nasal breathing & relaxed jaw',
    hint: 'Rest tongue gently on the roof of the mouth with teeth slightly apart—no clenching.',
    category: 'posture',
  },
  {
    id: 'habit-sleep',
    label: 'Back-sleeping & morning de-puff',
    hint: 'Sleep on your back when possible and rinse with cool water in the morning.',
    category: 'lifestyle',
  },
  {
    id: 'habit-hydration',
    label: 'Steady hydration & balanced sodium',
    hint: 'Drink water consistently and avoid heavy salty late-night meals that cause puffiness.',
    category: 'lifestyle',
  },
  {
    id: 'habit-chew',
    label: 'Balanced chewing & grooming check',
    hint: 'Chew evenly on both sides and keep brows/facial hair cleanly shaped.',
    category: 'lifestyle',
  },
  {
    id: 'habit-photo',
    label: 'Consistent 2× eye-level check-in photo',
    hint: 'Same front window light, neutral face, 1.5–2m distance before saving to Daily Log.',
    category: 'prep',
  },
];

const HABIT_STORAGE_KEY = 'phiface.dailyHabits.v1';

export function loadAllDailyHabits(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(HABIT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllDailyHabits(habits: Record<string, string[]>): void {
  try {
    localStorage.setItem(HABIT_STORAGE_KEY, JSON.stringify(habits));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTodayHabits(dateKey: string = getLocalDateKey()): string[] {
  const all = loadAllDailyHabits();
  return Array.isArray(all[dateKey]) ? all[dateKey] : [];
}

export function saveTodayHabits(
  checkedIds: string[],
  dateKey: string = getLocalDateKey()
): void {
  const parsed = loadAllDailyHabits();
  parsed[dateKey] = checkedIds;
  saveAllDailyHabits(parsed);
}

const FACE_SHAPE_STYLING: Record<
  FaceShapeType,
  { hairTip: string; beardOrContourTip: string }
> = {
  Oval: {
    hairTip:
      'Your proportions are naturally balanced—almost any clean, structured haircut works well without hiding your forehead.',
    beardOrContourTip:
      'Light, even stubble or a clean-shaven jawline preserves your natural facial taper.',
  },
  Round: {
    hairTip:
      'Add slight height or texture on top with cleaner, closer-tapered sides to visually lengthen your face.',
    beardOrContourTip:
      'Keep facial hair slightly sharper along the chin and cleaner on the cheeks to emphasize vertical definition.',
  },
  Square: {
    hairTip:
      'Textured medium length or slight side-swept volume softens sharp corners while complementing your strong jawline.',
    beardOrContourTip:
      'Short, neat stubble highlights your gonial jaw angle without adding unnecessary bulk to the sides.',
  },
  Diamond: {
    hairTip:
      'Keep natural volume at the temples and forehead (e.g., textured fringe or side part) to balance prominent cheekbones.',
    beardOrContourTip:
      'A slightly fuller beard or defined chin line adds supportive width to the lower third.',
  },
  Heart: {
    hairTip:
      'Avoid overly high volume at the crown; softer temple layering or light fringe keeps upper-third width balanced.',
    beardOrContourTip:
      'Fuller jawline stubble or a neat short beard balances a narrower chin against wider cheekbones.',
  },
  Oblong: {
    hairTip:
      'Keep hair lower on top with subtle side volume or light forehead texture to balance overall vertical length.',
    beardOrContourTip:
      'Keep chin hair trimmed tighter while maintaining slightly more side-jaw fullness to avoid lengthening the face.',
  },
  Triangle: {
    hairTip:
      'Build gentle volume and width around the temples and crown to balance a broader lower jawline.',
    beardOrContourTip:
      'Cleanly tapered jaw edges or a clean-shaven look keeps the lower third sleek and proportional.',
  },
};

export interface PersonalHighlight {
  label: string;
  detail: string;
  score: number;
}

export function buildPlainEnglishSummary(
  analysis: FacialAnalysisResult,
  profile?: UserProfile
): string {
  const namePrefix = profile?.name ? `${profile.name}, your` : 'Your';
  const shape = analysis.faceShape.shape.toLowerCase();
  const symDesc =
    analysis.symmetry.overallScore >= 92
      ? 'very even left-right symmetry'
      : analysis.symmetry.overallScore >= 85
        ? 'good overall left-right symmetry'
        : 'noticeable soft-tissue asymmetry that often improves with posture and lighting';

  const thirds = analysis.thirds;
  const maxThird = Math.max(thirds.upperPct, thirds.middlePct, thirds.lowerPct);
  const minThird = Math.min(thirds.upperPct, thirds.middlePct, thirds.lowerPct);
  let thirdsNote = 'Your forehead, midface, and lower jaw sit close to equal thirds.';
  if (maxThird - minThird > 5.5) {
    if (thirds.upperPct === maxThird) {
      thirdsNote = 'Your forehead (upper third) is slightly taller than your midface and jaw.';
    } else if (thirds.middlePct === maxThird) {
      thirdsNote = 'Your midface (brow-to-nose section) leads your vertical proportions.';
    } else {
      thirdsNote = 'Your lower jaw and chin take up a slightly larger share of your vertical height.';
    }
  }

  const article = shape === 'oval' || shape === 'oblong' ? 'an' : 'a';
  return `${namePrefix} face reads as ${article} ${shape} shape with ${symDesc} (${analysis.symmetry.overallScore}%). ${thirdsNote}`;
}

export function getPersonalizedHighlights(
  analysis: FacialAnalysisResult
): {
  strengths: PersonalHighlight[];
  opportunities: PersonalHighlight[];
} {
  const sortedRatios = [...analysis.ratios].sort((a, b) => b.score - a.score);
  const sortedSym = [...analysis.symmetry.regions].sort(
    (a, b) => b.score - a.score
  );

  const strengths: PersonalHighlight[] = [
    {
      label: sortedRatios[0]?.name ?? 'Balanced Frame',
      detail: sortedRatios[0]
        ? `${sortedRatios[0].value.toFixed(sortedRatios[0].unit === '%' || sortedRatios[0].unit === '°' ? 1 : 2)}${sortedRatios[0].unit} (${sortedRatios[0].score}/100)`
        : 'Strong overall balance',
      score: sortedRatios[0]?.score ?? 90,
    },
    {
      label: `${sortedSym[0]?.region ?? 'Feature'} Symmetry`,
      detail: `${sortedSym[0]?.score ?? analysis.symmetry.overallScore}% left-right match`,
      score: sortedSym[0]?.score ?? analysis.symmetry.overallScore,
    },
  ];

  const lowestRatio = sortedRatios[sortedRatios.length - 1];
  const lowestSym = sortedSym[sortedSym.length - 1];

  const opportunities: PersonalHighlight[] = [];
  if (lowestRatio) {
    opportunities.push({
      label: lowestRatio.name,
      detail: `${lowestRatio.value.toFixed(lowestRatio.unit === '%' || lowestRatio.unit === '°' ? 1 : 2)}${lowestRatio.unit} · Target ${lowestRatio.idealRange[0]}–${lowestRatio.idealRange[1]}`,
      score: lowestRatio.score,
    });
  }
  if (lowestSym) {
    opportunities.push({
      label: `${lowestSym.region} Symmetry`,
      detail: `${lowestSym.score}% parity — posture & sleep habits can help`,
      score: lowestSym.score,
    });
  }

  return { strengths, opportunities };
}

export function generateImprovementPlan(
  analysis: FacialAnalysisResult,
  profile?: UserProfile,
  diagnostics?: ImageDiagnostics | null
): ImprovementRecommendation[] {
  const recs: ImprovementRecommendation[] = [];
  const goal = profile?.focusGoal ?? 'balance';
  const style = profile?.stylePreference ?? 'natural';

  // 1. Photo & Angle Preparation Check (if pose skewed)
  if (!analysis.pose.isFrontalReliable || Math.abs(analysis.pose.rollDeg) > 6) {
    recs.push({
      id: 'photo-angle-prep',
      category: 'photoPrep',
      priority: 'high',
      title: 'Prep a Straight-On Photo for Fair Tracking',
      metricContext: `Yaw ${analysis.pose.yawDeg.toFixed(1)}° · Pitch ${analysis.pose.pitchDeg.toFixed(1)}° · Roll ${analysis.pose.rollDeg.toFixed(1)}°`,
      whyItMatters:
        'Camera tilt or head turning shifts measured symmetry and midface ratios even when your face has not changed.',
      whatToDo: [
        'Place your phone at eye level 1.5–2 meters away and use 2× zoom if available.',
        'Face a window directly so light hits both cheeks evenly without side shadows.',
        'Look straight into the lens with a relaxed jaw and pull hair off your forehead.',
      ],
    });
  } else {
    recs.push({
      id: 'photo-consistency-prep',
      category: 'photoPrep',
      priority: 'maintain',
      title: 'Your Photo Alignment Looks Great — Keep It Consistent',
      metricContext: `Yaw ${analysis.pose.yawDeg.toFixed(1)}° · Pitch ${analysis.pose.pitchDeg.toFixed(1)}°`,
      whyItMatters:
        'Repeating the same lighting, lens distance, and eye-level angle each day ensures real progress shows up cleanly in your Daily Log.',
      whatToDo: [
        'Save your daily check-in around the same time of day (e.g., morning after washing up).',
        'Tag each check-in (Morning, 2x Zoom, Neutral) so you compare apples to apples.',
      ],
    });
  }

  // 2. Symmetry & Everyday Habits
  const lowestSymRegion = [...analysis.symmetry.regions].sort(
    (a, b) => a.score - b.score
  )[0];
  const symPriority: ImprovementRecommendation['priority'] =
    goal === 'symmetry' || analysis.symmetry.overallScore < 88 ? 'high' : 'medium';

  recs.push({
    id: 'symmetry-habits',
    category: 'lifestyle',
    priority: symPriority,
    title:
      analysis.symmetry.overallScore < 88 || goal === 'symmetry'
        ? `Balance Soft-Tissue Symmetry (${lowestSymRegion?.region ?? 'Overall'})`
        : 'Maintain Even Left-Right Facial Balance',
    metricContext: `Overall Symmetry ${analysis.symmetry.overallScore}% · Lowest: ${lowestSymRegion?.region} (${lowestSymRegion?.score}%)`,
    whyItMatters:
      'Mild day-to-day asymmetry often comes from habitual side-sleeping, one-sided chewing, neck tilt, or morning fluid retention rather than bone structure.',
    whatToDo: [
      'Train yourself to sleep on your back (or alternate sides) to avoid compressing one cheek and eye area overnight.',
      'Chew consciously on both sides equally and avoid resting your chin on one hand at your desk.',
      'Keep your neck aligned over your shoulders—a slight head tilt pulls one brow and jaw corner higher.',
    ],
  });

  // 3. Lower Face, Jawline & De-Bloating Routine
  const jawToCheek = getRatioValue(analysis, 'jaw-to-cheek') ?? 0.8;
  const fwhr = getRatioValue(analysis, 'fwhr') ?? 1.9;
  recs.push({
    id: 'jaw-debloat-posture',
    category: 'posture',
    priority:
      goal === 'jawline' || jawToCheek < 0.76 || fwhr < 1.75 ? 'high' : 'medium',
    title: 'Sharpen Jawline Definition & Neck Posture',
    metricContext: `Jaw : Cheek ${jawToCheek.toFixed(2)} : 1 · Lower Third ${analysis.thirds.lowerPct.toFixed(0)}%`,
    whyItMatters:
      'Forward-head posture and water retention soften the submental area under the chin, hiding your natural mandibular angle.',
    whatToDo: [
      'Practice daily chin-tucks (10–15 slow reps) to stack your head cleanly over your spine and tighten submental posture.',
      'Keep your tongue resting lightly against the roof of your mouth with relaxed lips and zero jaw clenching.',
      'Reduce excess late-night sodium, stay hydrated, and use gentle upward lymphatic strokes along the jawline in the morning.',
    ],
  });

  // 4. Face Shape, Hair & Grooming Framing
  const shape = analysis.faceShape.shape;
  const styling = FACE_SHAPE_STYLING[shape];
  const upperHigh = analysis.thirds.upperPct > 36;
  const upperLow = analysis.thirds.upperPct < 30;

  const framingTips: string[] = [styling.hairTip, styling.beardOrContourTip];
  if (style === 'structured') {
    framingTips.push(
      'For your Structured style preference: crisp hairline/temple edges and clean jawline definition emphasize angular geometry.'
    );
  } else if (style === 'soft') {
    framingTips.push(
      'For your Soft & Balanced preference: natural feathered texture around temples and softer brow arches keep proportions gentle.'
    );
  } else {
    framingTips.push(
      'For your Natural look: minimal grooming around stray brow/cheek lines preserves effortless harmony.'
    );
  }
  if (upperHigh) {
    framingTips.push(
      `Your forehead takes ${analysis.thirds.upperPct.toFixed(0)}% of facial height—subtle textured fringe or angled layers help balance the upper third.`
    );
  } else if (upperLow) {
    framingTips.push(
      `Your forehead takes ${analysis.thirds.upperPct.toFixed(0)}% of facial height—sweeping hair up or back opens up your upper third.`
    );
  }

  recs.push({
    id: 'grooming-framing',
    category: 'grooming',
    priority: goal === 'balance' ? 'high' : 'medium',
    title: `Hair & Grooming for Your ${shape} Shape`,
    metricContext: `${shape} Shape · Style: ${style.charAt(0).toUpperCase() + style.slice(1)}`,
    whyItMatters:
      'Hair volume, facial hair edges, and eyebrow shape are the fastest ways to visually balance your thirds and jawline.',
    whatToDo: framingTips,
  });

  // 5. Eye Area & Brow Presentation
  const avgTilt =
    (analysis.canthalTiltLeftDeg + analysis.canthalTiltRightDeg) / 2;
  const browSym =
    analysis.symmetry.regions.find((r) => r.region === 'Eyebrows')?.score ?? 90;

  recs.push({
    id: 'eye-brow-care',
    category: 'grooming',
    priority: browSym < 88 || avgTilt < 1 ? 'medium' : 'maintain',
    title: 'Eye Area Recovery & Brow Symmetry',
    metricContext: `Eye Tilt ${avgTilt >= 0 ? '+' : ''}${avgTilt.toFixed(1)}° · Brow Symmetry ${browSym}%`,
    whyItMatters:
      'Under-eye puffiness, fatigue, and uneven brow tails directly affect how rested and lifted the eye area looks.',
    whatToDo: [
      'Aim for 7.5–8.5 hours of consistent sleep and elevate your head slightly if you wake up with under-eye puffiness.',
      'Trim stray brow hairs below the outer tail rather than over-plucking the inner head to keep a clean, natural arch.',
      'Avoid squinting in harsh overhead light during check-in photos so your true eye shape and tilt read accurately.',
    ],
  });

  // 6. Skin Texture, Barrier & Surface Care from Image Diagnostics
  if (diagnostics) {
    const activeIssues = diagnostics.skinIssues.filter(
      (i) => i.severity !== 'optimal'
    );
    if (activeIssues.length > 0) {
      const top = activeIssues[0];
      recs.push({
        id: 'skin-surface-care',
        category: 'lifestyle',
        priority: top.severity === 'moderate' ? 'high' : 'medium',
        title: `Skin Routine: ${top.title}`,
        metricContext: `Texture ${diagnostics.skinOverallScore}% · ${diagnostics.skinTypeEstimate} · ${top.zone}`,
        whyItMatters: top.summary,
        whatToDo: activeIssues.slice(0, 3).map((item) => `${item.zone}: ${item.careTip}`),
      });
    } else {
      recs.push({
        id: 'skin-surface-maintain',
        category: 'lifestyle',
        priority: 'maintain',
        title: 'Skin Texture & Clarity Maintenance',
        metricContext: `Skin Score ${diagnostics.skinOverallScore}% · ${diagnostics.skinTypeEstimate}`,
        whyItMatters:
          'Surface smoothness, tone evenness, and barrier calmness are currently reading well across zones.',
        whatToDo: [
          'Keep your morning gentle cleanser + moisturizer + broad-spectrum SPF 50 routine consistent.',
          'Avoid introducing multiple strong actives at once while texture is already balanced.',
        ],
      });
    }
  }

  // Sort high-priority goal matches first
  const priorityOrder = { high: 0, medium: 1, maintain: 2 };
  return recs.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}
