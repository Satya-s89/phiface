import type {
  AnatomicalPins,
  FacialAnalysisResult,
  ImageDiagnostics,
  Point2D,
  SeasonalPaletteName,
} from '../types/face';
import { getRatioValue } from './reportStorage';

const SEASONAL_SWATCHES: Record<SeasonalPaletteName, string[]> = {
  'Soft Autumn': [
    '#6B2732', '#9A4854', '#A85F6B', '#544662', '#314455', '#274E4B', '#3E6B5C', '#9E813E', '#57372D', '#4A4338',
    '#8B3A42', '#BA626B', '#C27E85', '#685977', '#405B72', '#336B67', '#518775', '#B99852', '#704B3E', '#5E574A',
    '#AC565C', '#D18086', '#D49BA0', '#817392', '#567892', '#448B84', '#69A18E', '#CEAE6B', '#8E6757', '#756F60',
    '#CC7B7F', '#E2A2A6', '#E4B8BC', '#9D91AE', '#7396AF', '#66A79F', '#86B9A8', '#DFC68B', '#AA8776', '#8E8878',
    '#E8A9AC', '#F2C9CB', '#F2D8DA', '#BDB4CB', '#97B4C7', '#8EC2BB', '#ADD1C5', '#EDE0BA', '#C9AD9E', '#B1AC9C',
  ],
  'Deep Autumn': [
    '#571923', '#7D2832', '#9C423B', '#422B4C', '#1D334A', '#153F3A', '#2B5740', '#8E6920', '#4A261B', '#352E25',
    '#742630', '#9D3B44', '#B75B4F', '#583F63', '#2B4866', '#215852', '#3D7054', '#AB8333', '#64382B', '#4D4337',
    '#923C45', '#B7585E', '#CD796D', '#735B7E', '#416384', '#34746C', '#558B6D', '#C59E4D', '#815242', '#685D4E',
    '#AF5A62', '#CC7B7E', '#DF988E', '#8E7999', '#5E809E', '#509289', '#73A689', '#D8B76E', '#9E7161', '#857A69',
    '#CA8187', '#DFA1A3', '#EBB9B1', '#AEA0B7', '#83A1B8', '#78B0A8', '#98C1A8', '#E9CF94', '#BE9789', '#A69D8E',
  ],
  'Soft Summer': [
    '#5E2B3E', '#854B60', '#9E6A7C', '#4B4868', '#2F4660', '#2D5258', '#486E6B', '#8B7B58', '#5B484B', '#4B4D54',
    '#7A3F54', '#9E6478', '#B68494', '#615E80', '#425E7C', '#3F6A71', '#5E8885', '#A59571', '#745F62', '#61636B',
    '#975B6F', '#B68092', '#CC9FAC', '#7B789A', '#597997', '#56868D', '#77A19E', '#BEB08E', '#8E7A7C', '#7A7C84',
    '#B57C8E', '#CCA0AE', '#DFBBC5', '#9996B5', '#7695B1', '#73A2A8', '#94BAB7', '#D3C7A9', '#AA9799', '#9698A0',
    '#D0A3B1', '#E1C0C9', '#EDD5DB', '#B8B6CE', '#9AB4CA', '#96BEC2', '#B4D2D0', '#E5DCC4', '#C6B7B9', '#B6B8BE',
  ],
  'Cool Summer': [
    '#561B38', '#832B54', '#A84E78', '#3E3668', '#1F3A68', '#184E5E', '#2F696B', '#7B6F5E', '#4F3C46', '#3A3E4A',
    '#73284D', '#A1416C', '#C16890', '#544B82', '#2E5186', '#26687A', '#448385', '#978A78', '#68525E', '#4E5361',
    '#923F68', '#BA5D86', '#D584A8', '#6E669E', '#466DA3', '#3D8496', '#5F9EA0', '#B2A694', '#846D79', '#676C7B',
    '#B15E86', '#D07FA2', '#E4A3BF', '#8B84B8', '#658BBE', '#5AA1B2', '#7DB9BA', '#CAC0B0', '#A18B97', '#848997',
    '#CE87A8', '#E2A6BF', '#F0C3D6', '#ACA7CF', '#8AAAD4', '#80BDCB', '#A1D1D1', '#E0D9CD', '#BFACB6', '#A7ACB7',
  ],
  'Light Spring': [
    '#B2434A', '#D66366', '#E58984', '#6E5F96', '#396794', '#2A7C7A', '#4E946C', '#D1A03E', '#8F644C', '#696259',
    '#C95A60', '#E37C7F', '#EE9F9B', '#8678AD', '#4D7EAC', '#3D9693', '#65AC82', '#DFB456', '#A77C64', '#817A70',
    '#DC767B', '#ED989B', '#F4B8B4', '#A093C4', '#6A9AC4', '#58B0AD', '#80C49B', '#EBC772', '#BE967E', '#9A9389',
    '#EB979B', '#F5B5B7', '#F9CECB', '#BBB0DA', '#8AB5D9', '#7CC9C6', '#9FD8B5', '#F3D992', '#D4B29D', '#B5AEA4',
    '#F5BABD', '#FAD3D4', '#FDE2E0', '#D4CCE9', '#AECFE9', '#A3DEDB', '#BEE8CE', '#F9E8B7', '#E6CDC0', '#CFCAC2',
  ],
  'Warm Spring': [
    '#9E2A2B', '#C94435', '#E0684B', '#68457B', '#285880', '#1E7368', '#418B4B', '#CE921F', '#7F4A2D', '#584E3F',
    '#BA3E3E', '#DC5D4B', '#EB8165', '#805B94', '#3A6F9A', '#2E8D80', '#58A361', '#DEA636', '#996041', '#706553',
    '#D25857', '#EA7866', '#F29B81', '#9975AC', '#5489B2', '#46A79A', '#73BA7B', '#EABC54', '#B37A5B', '#8A7E6A',
    '#E37776', '#F39686', '#F7B5A0', '#B393C4', '#74A5C9', '#67C0B4', '#91CF98', '#F2CE77', '#CA977B', '#A59985',
    '#EF9B9A', '#F9B8AC', '#FBD0C1', '#CCB3D9', '#98C0DC', '#8ED5CB', '#B2E0B7', '#F7DFA1', '#DFB69F', '#C1B7A5',
  ],
  'Deep Winter': [
    '#4A0E1E', '#75152F', '#9E2A48', '#2E1F4F', '#11254A', '#0D3B3E', '#174E38', '#A68826', '#332222', '#1C1E24',
    '#65162B', '#92203E', '#B83E5D', '#43306B', '#1C3869', '#165256', '#23684B', '#C2A23B', '#4A3434', '#2D3038',
    '#82253E', '#AE3453', '#CE5A78', '#5A4687', '#2B4E8A', '#226C71', '#358462', '#D9BC58', '#644B4B', '#434752',
    '#A03C57', '#C75370', '#E07C95', '#7562A3', '#4269A8', '#36888D', '#4EA17D', '#E8D27C', '#816767', '#5E6370',
    '#BD5D76', '#DA7A92', '#ED9FB3', '#9685BE', '#6287C2', '#56A5AA', '#70BC9B', '#F2E3A4', '#A18A8A', '#818794',
  ],
  'Bright Winter': [
    '#6B0D33', '#A6174F', '#D42E6D', '#371C6E', '#0E3375', '#0A555C', '#126E47', '#C9AD22', '#262129', '#14171F',
    '#8A1544', '#C42261', '#E34B85', '#4E2D8E', '#174899', '#117078', '#1C8C5C', '#DFC43B', '#3B3440', '#242936',
    '#AA245A', '#DB3B78', '#EE6CA0', '#6743AD', '#2860B8', '#1C8D96', '#2CA873', '#EDD75B', '#544B5A', '#383F50',
    '#C84277', '#EA6195', '#F591B8', '#8462C7', '#447CD1', '#32AAB3', '#49C28E', '#F5E582', '#726879', '#525A6E',
    '#E06C9A', '#F38AB2', '#F9B6D0', '#A487DC', '#6B9CE4', '#58C4CC', '#72D8AC', '#FAF0AE', '#958C9C', '#747D91',
  ],
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeImageDiagnostics(
  analysis: FacialAnalysisResult,
  pins: AnatomicalPins,
  img: HTMLImageElement | null
): ImageDiagnostics {
  // Default baseline metrics for Sample Face / no-image mode
  let skinLuma = 186;
  let warmth = 18;
  let hairLuma = 48;
  let scleraFreshness = 84;
  let skinSmoothness = 78;
  let hairDensity = 80;

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const w = 160;
    const h = 160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      try {
        ctx.drawImage(img, 0, 0, w, h);

        const samplePatch = (pt: Point2D, rad = 3) => {
          const cx = clamp(Math.round(pt.x * w), rad, w - rad - 1);
          const cy = clamp(Math.round(pt.y * h), rad, h - rad - 1);
          const data = ctx.getImageData(
            cx - rad,
            cy - rad,
            rad * 2 + 1,
            rad * 2 + 1
          ).data;
          let r = 0;
          let g = 0;
          let b = 0;
          let lumaSq = 0;
          const lumas: number[] = [];
          const n = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            lumas.push(l);
            lumaSq += l * l;
          }
          const avgLuma = lumas.reduce((a, c) => a + c, 0) / Math.max(n, 1);
          const variance = Math.max(0, lumaSq / Math.max(n, 1) - avgLuma * avgLuma);
          return {
            r: r / n,
            g: g / n,
            b: b / n,
            luma: avgLuma,
            std: Math.sqrt(variance),
          };
        };

        const mid = (a: Point2D, b: Point2D, t = 0.5): Point2D => ({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        });

        const cheekL = samplePatch(mid(pins.zygionLeft, pins.noseAlarLeft, 0.45), 4);
        const cheekR = samplePatch(mid(pins.zygionRight, pins.noseAlarRight, 0.45), 4);
        const forehead = samplePatch(mid(pins.trichion, pins.glabella, 0.55), 4);

        skinLuma = (cheekL.luma + cheekR.luma + forehead.luma) / 3;
        const avgR = (cheekL.r + cheekR.r + forehead.r) / 3;
        const avgB = (cheekL.b + cheekR.b + forehead.b) / 3;
        warmth = avgR - avgB;

        const avgSkinStd = (cheekL.std + cheekR.std + forehead.std) / 3;
        skinSmoothness = Math.round(clamp(96 - avgSkinStd * 2.1, 48, 95));

        const browL = samplePatch(pins.browLeftPeak, 2);
        const browR = samplePatch(pins.browRightPeak, 2);
        hairLuma = (browL.luma + browR.luma) / 2;

        // Sample crown / hairline density just above trichion
        const crownPt: Point2D = {
          x: pins.trichion.x,
          y: clamp(pins.trichion.y - 0.055, 0.02, 0.95),
        };
        const crown = samplePatch(crownPt, 4);
        const darknessCoverage = clamp((220 - crown.luma) / 145, 0.35, 1);
        const textureRichness = clamp(crown.std / 24, 0.4, 1);
        hairDensity = Math.round(
          clamp(50 + darknessCoverage * 26 + textureRichness * 18, 52, 96)
        );

        // Sclera freshness: whiteness & low redness at outer/inner sclera corners
        const scL = samplePatch(mid(pins.eyeLeftOuter, pins.pupilLeft, 0.42), 1);
        const scR = samplePatch(mid(pins.eyeRightOuter, pins.pupilRight, 0.42), 1);
        const scLuma = (scL.luma + scR.luma) / 2;
        const scRedness = Math.max(
          0,
          (scL.r - (scL.g + scL.b) / 2 + (scR.r - (scR.g + scR.b) / 2)) / 2
        );
        scleraFreshness = Math.round(
          clamp(55 + (scLuma / 255) * 42 - scRedness * 0.55, 58, 96)
        );
      } catch {
        // Fallback silently to defaults
      }
    }
  }

  // Contrast score from luminance difference between skin & brow/hair features
  const lumaDiff = Math.abs(skinLuma - hairLuma);
  const contrastScore = Math.round(clamp((lumaDiff / 165) * 100, 15, 95));
  const contrastLabel =
    contrastScore >= 66
      ? 'HIGH CONTRAST'
      : contrastScore >= 38
        ? 'MEDIUM CONTRAST'
        : 'LOW CONTRAST';

  // Structure Axis (-1 Masculine .. +1 Feminine) from fWHR, jaw-to-cheek, lip ratio, brow clearance
  const fwhr = getRatioValue(analysis, 'fwhr') ?? 1.9;
  const jawCheek = getRatioValue(analysis, 'jaw-to-cheek') ?? 0.8;
  const lipBal = getRatioValue(analysis, 'lip-balance') ?? 1.5;
  const browClear = getRatioValue(analysis, 'brow-eye-ratio') ?? 1.05;

  const femSignal =
    clamp((2.05 - fwhr) / 0.35, -1, 1) * 0.32 +
    clamp((0.86 - jawCheek) / 0.14, -1, 1) * 0.32 +
    clamp((lipBal - 1.3) / 0.45, -1, 1) * 0.2 +
    clamp((browClear - 0.95) / 0.45, -1, 1) * 0.16;
  const structureAxis = clamp(femSignal, -0.95, 0.95);
  const structureLabel =
    structureAxis >= 0.18
      ? 'FEMININE'
      : structureAxis <= -0.18
        ? 'MASCULINE'
        : 'BALANCED';

  // Map to 12x12 quadrant matrix cell (col: 0=Masculine .. 11=Feminine, row: 0=High Contrast .. 11=Low Contrast)
  const gridCol = clamp(Math.round(((structureAxis + 1) / 2) * 11), 0, 11);
  const gridRow = clamp(Math.round(((100 - contrastScore) / 100) * 11), 0, 11);

  // Seasonal Color Palette classification
  const isWarm = warmth >= 16;
  const isLight = skinLuma >= 175;
  const isHighContrast = contrastScore >= 58;

  let seasonName: SeasonalPaletteName = 'Soft Autumn';
  if (isWarm) {
    if (isHighContrast && !isLight) seasonName = 'Deep Autumn';
    else if (isLight && isHighContrast) seasonName = 'Warm Spring';
    else if (isLight) seasonName = 'Light Spring';
    else seasonName = 'Soft Autumn';
  } else {
    if (isHighContrast && !isLight) seasonName = 'Deep Winter';
    else if (isHighContrast) seasonName = 'Bright Winter';
    else if (isLight) seasonName = 'Cool Summer';
    else seasonName = 'Soft Summer';
  }

  // Lip Fullness comparison bars (Ideal ~82, Average ~68, User based on lip-balance + lower-third lip share)
  const lipMetricScore =
    analysis.ratios.find((r) => r.id === 'lip-balance')?.score ?? 82;
  const lipFullnessPct = Math.round(clamp(lipMetricScore * 0.88, 45, 96));

  // 5-Axis Optimization Radar
  const eyeMetrics = analysis.ratios.filter((r) => r.category === 'eyes');
  const eyeHarmony = Math.round(
    eyeMetrics.reduce((s, r) => s + r.score, 0) / Math.max(eyeMetrics.length, 1)
  );
  const skinHealth = Math.round((skinSmoothness + scleraFreshness) / 2);
  const facialBalance = Math.round(
    (analysis.thirds.balanceScore + analysis.fifths.balanceScore) / 2
  );
  const optimizationScore = Math.round(
    (skinHealth +
      eyeHarmony +
      lipMetricScore +
      facialBalance +
      analysis.symmetry.overallScore) /
      5
  );

  return {
    contrastScore,
    contrastLabel,
    structureAxis,
    structureLabel,
    gridCol,
    gridRow,
    scleraFreshness,
    skinSmoothness,
    hairDensity,
    lipFullnessPct,
    lipAveragePct: 68,
    lipIdealPct: 86,
    seasonName,
    seasonSwatches: SEASONAL_SWATCHES[seasonName],
    optimizationScore,
    radarScores: {
      skinHealth,
      eyeHarmony,
      lipBalance: lipMetricScore,
      facialBalance,
      symmetry: analysis.symmetry.overallScore,
    },
  };
}
