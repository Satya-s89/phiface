import type {
  AnatomicalPins,
  FacialAnalysisResult,
  ImageDiagnostics,
  Point2D,
  SeasonalPaletteName,
  SkinIssueFinding,
  SkinZoneMetrics,
  SkinZoneName,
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

function avg(nums: number[]): number {
  return nums.length === 0 ? 0 : nums.reduce((s, n) => s + n, 0) / nums.length;
}

interface SkinPatchStats {
  r: number;
  g: number;
  b: number;
  luma: number;
  std: number;
  microTexture: number; // 3x3 high-pass grain/pore metric
  redExcess: number; // r - 0.5*(g + b)
  redSpikeRatio: number; // fraction of pixels with localized red spikes above zone mean
  spotAnomalyRatio: number; // isolated dark/high-contrast spot dots
  highlightRatio: number; // specular shine fraction
}

function buildDefaultZones(
  skinSmoothness: number,
  underEyeFreshness: number
): SkinZoneMetrics[] {
  const makeZone = (
    zone: SkinZoneName,
    smooth: number,
    even: number,
    red: number,
    oil: number,
    clarity: number,
    note: string
  ): SkinZoneMetrics => {
    const score = (smooth + even + red + clarity) / 4;
    return {
      zone,
      smoothness: Math.round(smooth),
      evenness: Math.round(even),
      rednessCalmness: Math.round(red),
      oilControl: Math.round(oil),
      clarity: Math.round(clarity),
      status: score >= 78 ? 'Optimal' : score >= 64 ? 'Mild Focus' : 'Needs Care',
      note,
    };
  };

  return [
    makeZone('Forehead', skinSmoothness, 82, 85, 76, 80, 'Balanced surface texture across upper third.'),
    makeZone('T-Zone & Nose', skinSmoothness - 3, 79, 80, 72, 76, 'Mild natural shine along nasal bridge.'),
    makeZone('Left Cheek', skinSmoothness + 2, 83, 82, 84, 83, 'Uniform tone and calm pore structure.'),
    makeZone('Right Cheek', skinSmoothness + 1, 82, 81, 84, 82, 'Consistent cheek texture and tone match.'),
    makeZone('Under-Eye', underEyeFreshness, underEyeFreshness, 84, 86, 82, 'Slight natural periorbital shadow depth.'),
    makeZone('Chin & Jaw', skinSmoothness - 2, 78, 79, 78, 77, 'Clear lower contour with balanced finish.'),
  ];
}

export function computeImageDiagnostics(
  analysis: FacialAnalysisResult,
  pins: AnatomicalPins,
  img: HTMLImageElement | null
): ImageDiagnostics {
  let skinLuma = 186;
  let warmth = 18;
  let hairLuma = 48;
  let scleraFreshness = 84;
  let skinSmoothness = 78;
  let hairDensity = 80;
  let toneEvenness = 81;
  let rednessCalmness = 82;
  let poreClarity = 80;
  let tZoneOilControl = 76;
  let underEyeFreshness = 79;
  let lipHydration = 82;
  let zoneScores: SkinZoneMetrics[] = buildDefaultZones(skinSmoothness, underEyeFreshness);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const w = 320;
    const h = 320;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      try {
        ctx.drawImage(img, 0, 0, w, h);

        const samplePatch = (pt: Point2D, rad = 6): SkinPatchStats => {
          const cx = clamp(Math.round(pt.x * w), rad + 1, w - rad - 2);
          const cy = clamp(Math.round(pt.y * h), rad + 1, h - rad - 2);
          const side = rad * 2 + 1;
          // Grab 1px extra border for clean 3x3 high-pass filtering
          const data = ctx.getImageData(cx - rad - 1, cy - rad - 1, side + 2, side + 2).data;
          const stride = side + 2;

          let rSum = 0;
          let gSum = 0;
          let bSum = 0;
          let lumaSum = 0;
          let lumaSq = 0;
          let redExSum = 0;
          const lumas: number[] = [];
          const reds: number[] = [];

          const pxIndex = (gx: number, gy: number) => (gy * stride + gx) * 4;
          const pxLuma = (idx: number) =>
            0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

          let microSum = 0;
          let count = 0;
          let brightCount = 0;

          for (let gy = 1; gy <= side; gy++) {
            for (let gx = 1; gx <= side; gx++) {
              const i = pxIndex(gx, gy);
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const l = pxLuma(i);
              const redEx = r - 0.5 * (g + b);

              rSum += r;
              gSum += g;
              bSum += b;
              lumaSum += l;
              lumaSq += l * l;
              redExSum += redEx;
              lumas.push(l);
              reds.push(redEx);

              if (l >= 228) brightCount++;

              // 4-neighbor high-pass Laplacian isolates pores/texture vs lighting gradient
              const nAvg =
                (pxLuma(pxIndex(gx - 1, gy)) +
                  pxLuma(pxIndex(gx + 1, gy)) +
                  pxLuma(pxIndex(gx, gy - 1)) +
                  pxLuma(pxIndex(gx, gy + 1))) /
                4;
              microSum += Math.abs(l - nAvg);
              count++;
            }
          }

          const n = Math.max(count, 1);
          const avgLuma = lumaSum / n;
          const avgRedEx = redExSum / n;
          const variance = Math.max(0, lumaSq / n - avgLuma * avgLuma);

          let redSpikes = 0;
          let spotAnomalies = 0;
          for (let k = 0; k < lumas.length; k++) {
            if (reds[k] - avgRedEx > 9) redSpikes++;
            if (Math.abs(lumas[k] - avgLuma) > 16 || avgLuma - lumas[k] > 14) {
              spotAnomalies++;
            }
          }

          return {
            r: rSum / n,
            g: gSum / n,
            b: bSum / n,
            luma: avgLuma,
            std: Math.sqrt(variance),
            microTexture: microSum / n,
            redExcess: avgRedEx,
            redSpikeRatio: redSpikes / n,
            spotAnomalyRatio: spotAnomalies / n,
            highlightRatio: brightCount / n,
          };
        };

        const mid = (a: Point2D, b: Point2D, t = 0.5): Point2D => ({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        });

        const cheekL = samplePatch(mid(pins.zygionLeft, pins.noseAlarLeft, 0.45), 7);
        const cheekR = samplePatch(mid(pins.zygionRight, pins.noseAlarRight, 0.45), 7);
        const forehead = samplePatch(mid(pins.trichion, pins.glabella, 0.52), 8);
        const tZone = samplePatch(mid(pins.glabella, pins.noseTip, 0.62), 5);
        const chin = samplePatch(mid(pins.stomion, pins.menton, 0.55), 6);

        const underEyeL = samplePatch(
          {
            x: pins.pupilLeft.x,
            y: clamp(pins.pupilLeft.y + (pins.noseTip.y - pins.pupilLeft.y) * 0.34, 0.05, 0.95),
          },
          5
        );
        const underEyeR = samplePatch(
          {
            x: pins.pupilRight.x,
            y: clamp(pins.pupilRight.y + (pins.noseTip.y - pins.pupilRight.y) * 0.34, 0.05, 0.95),
          },
          5
        );

        const lipCenter = samplePatch(mid(pins.stomion, pins.lowerLipBottom, 0.52), 4);

        skinLuma = (cheekL.luma + cheekR.luma + forehead.luma) / 3;
        const avgR = (cheekL.r + cheekR.r + forehead.r) / 3;
        const avgB = (cheekL.b + cheekR.b + forehead.b) / 3;
        warmth = avgR - avgB;

        const baselineRedEx = avg([cheekL.redExcess, cheekR.redExcess, forehead.redExcess]);

        const zoneStatsToMetric = (
          zone: SkinZoneName,
          p: SkinPatchStats,
          isOilProneZone = false
        ): SkinZoneMetrics => {
          const smooth = clamp(96 - p.microTexture * 6.8 - p.std * 0.45, 42, 96);
          const even = clamp(95 - p.std * 1.15 - p.spotAnomalyRatio * 52, 44, 96);
          // Penalize localized capillary spikes or redness noticeably higher than forehead/cheek baseline
          const relRedDelta = Math.max(0, p.redExcess - baselineRedEx * 0.92);
          const red = clamp(95 - relRedDelta * 1.4 - p.redSpikeRatio * 58, 45, 96);
          const shinePenalty = isOilProneZone
            ? p.highlightRatio * 70 + Math.max(0, p.luma - skinLuma - 12) * 0.75
            : p.highlightRatio * 55;
          const oil = clamp(92 - shinePenalty, 45, 96);
          const clarity = clamp(96 - p.spotAnomalyRatio * 68 - p.microTexture * 4.2, 42, 96);
          const composite = (smooth + even + red + clarity) / 4;

          let note = 'Smooth micro-texture with even tonal balance.';
          if (composite < 66) {
            if (red < smooth && red < clarity) {
              note = 'Localized warmth/redness flare detected compared to nearby baseline.';
            } else if (clarity < smooth) {
              note = 'Visible pore/spot contrast variation in this zone.';
            } else {
              note = 'Elevated surface micro-texture or lighting contrast.';
            }
          } else if (isOilProneZone && oil < 72) {
            note = 'Noticeable specular shine — typical T-zone oil concentration.';
          } else if (composite < 79) {
            note = 'Mild texture or tonal shift; gentle evening exfoliation helps.';
          }

          return {
            zone,
            smoothness: Math.round(smooth),
            evenness: Math.round(even),
            rednessCalmness: Math.round(red),
            oilControl: Math.round(oil),
            clarity: Math.round(clarity),
            status: composite >= 78 ? 'Optimal' : composite >= 64 ? 'Mild Focus' : 'Needs Care',
            note,
          };
        };

        const underEyeAvgLuma = (underEyeL.luma + underEyeR.luma) / 2;
        const cheekAvgLuma = (cheekL.luma + cheekR.luma) / 2;
        const underEyeDrop = Math.max(0, cheekAvgLuma - underEyeAvgLuma);
        const underEyeBlueTint = Math.max(
          0,
          avg([underEyeL.b - underEyeL.r * 0.65, underEyeR.b - underEyeR.r * 0.65]) -
            (cheekL.b - cheekL.r * 0.65)
        );
        underEyeFreshness = Math.round(
          clamp(93 - underEyeDrop * 0.9 - underEyeBlueTint * 0.45, 45, 96)
        );

        const underEyeZone: SkinZoneMetrics = {
          zone: 'Under-Eye',
          smoothness: Math.round(
            clamp(94 - avg([underEyeL.microTexture, underEyeR.microTexture]) * 5.8, 45, 96)
          ),
          evenness: underEyeFreshness,
          rednessCalmness: Math.round(
            clamp(92 - avg([underEyeL.redSpikeRatio, underEyeR.redSpikeRatio]) * 45, 50, 96)
          ),
          oilControl: 86,
          clarity: underEyeFreshness,
          status:
            underEyeFreshness >= 78
              ? 'Optimal'
              : underEyeFreshness >= 64
                ? 'Mild Focus'
                : 'Needs Care',
          note:
            underEyeDrop > 16
              ? 'Darker shadow depth beneath eyes relative to mid-cheeks.'
              : underEyeDrop > 8
                ? 'Mild periorbital shadow contrast; hydration & sleep brighten well.'
                : 'Bright under-eye transition blending smoothly into cheeks.',
        };

        const zForehead = zoneStatsToMetric('Forehead', forehead, true);
        const zTZone = zoneStatsToMetric('T-Zone & Nose', tZone, true);
        const zCheekL = zoneStatsToMetric('Left Cheek', cheekL, false);
        const zCheekR = zoneStatsToMetric('Right Cheek', cheekR, false);
        const zChin = zoneStatsToMetric('Chin & Jaw', chin, false);

        zoneScores = [zForehead, zTZone, zCheekL, zCheekR, underEyeZone, zChin];

        // Global skin metrics
        const macroColorVariance =
          Math.abs(cheekL.luma - cheekR.luma) * 0.4 +
          Math.abs(forehead.luma - cheekAvgLuma) * 0.35 +
          Math.abs(chin.luma - cheekAvgLuma) * 0.25;

        skinSmoothness = Math.round(
          avg([zForehead.smoothness, zCheekL.smoothness, zCheekR.smoothness, zChin.smoothness])
        );
        toneEvenness = Math.round(
          clamp(
            avg([zForehead.evenness, zCheekL.evenness, zCheekR.evenness, zChin.evenness]) -
              macroColorVariance * 0.25,
            44,
            96
          )
        );
        rednessCalmness = Math.round(
          avg([zCheekL.rednessCalmness, zCheekR.rednessCalmness, zTZone.rednessCalmness, zChin.rednessCalmness])
        );
        poreClarity = Math.round(
          avg([zForehead.clarity, zTZone.clarity, zCheekL.clarity, zCheekR.clarity, zChin.clarity])
        );
        tZoneOilControl = Math.round(avg([zForehead.oilControl, zTZone.oilControl]));

        // Lip hydration from smooth gradient + warm rosy vermilion saturation
        const lipSat = Math.max(0, lipCenter.r - (lipCenter.g + lipCenter.b) / 2);
        lipHydration = Math.round(
          clamp(64 + lipSat * 0.45 - lipCenter.microTexture * 3.8, 48, 96)
        );

        const browL = samplePatch(pins.browLeftPeak, 3);
        const browR = samplePatch(pins.browRightPeak, 3);
        hairLuma = (browL.luma + browR.luma) / 2;

        const crownPt: Point2D = {
          x: pins.trichion.x,
          y: clamp(pins.trichion.y - 0.055, 0.02, 0.95),
        };
        const crown = samplePatch(crownPt, 7);
        const darknessCoverage = clamp((220 - crown.luma) / 145, 0.35, 1);
        const textureRichness = clamp(crown.std / 24, 0.4, 1);
        hairDensity = Math.round(
          clamp(50 + darknessCoverage * 26 + textureRichness * 18, 52, 96)
        );

        const scL = samplePatch(mid(pins.eyeLeftOuter, pins.pupilLeft, 0.42), 2);
        const scR = samplePatch(mid(pins.eyeRightOuter, pins.pupilRight, 0.42), 2);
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

  // Undertone & skin type estimation
  const skinUndertone: ImageDiagnostics['skinUndertone'] =
    warmth >= 22 ? 'Warm' : warmth <= 10 ? 'Cool' : 'Neutral';

  let skinTypeEstimate: ImageDiagnostics['skinTypeEstimate'] = 'Balanced';
  if (tZoneOilControl < 70 && skinSmoothness >= 72) {
    skinTypeEstimate = 'Combination (T-Zone Shine)';
  } else if (tZoneOilControl < 66 && rednessCalmness < 74) {
    skinTypeEstimate = 'Oily-Prone';
  } else if (skinSmoothness < 70 && tZoneOilControl >= 78) {
    skinTypeEstimate = 'Dry / Textured';
  }

  const skinOverallScore = Math.round(
    (skinSmoothness +
      toneEvenness +
      rednessCalmness +
      poreClarity +
      tZoneOilControl +
      underEyeFreshness) /
      6
  );

  // Build prioritized issue findings
  const candidates: SkinIssueFinding[] = [
    {
      id: 'texture-pores',
      title: 'Surface Texture & Pore Grain',
      zone:
        zoneScores
          .slice()
          .sort((a, b) => a.clarity - b.clarity)[0]?.zone ?? 'Left Cheek',
      severity: poreClarity >= 79 ? 'optimal' : poreClarity >= 66 ? 'mild' : 'moderate',
      score: Math.round((skinSmoothness + poreClarity) / 2),
      summary:
        poreClarity >= 79
          ? 'Fine, even surface micro-texture with minimal visible pore contrast.'
          : 'Elevated high-frequency texture variance detected around central pores/cheeks.',
      careTip:
        poreClarity >= 79
          ? 'Maintain gentle daily cleansing and broad-spectrum SPF 30+ to protect collagen.'
          : 'Use a gentle 2% BHA (salicylic acid) or 5% niacinamide serum 2–3 nights weekly.',
    },
    {
      id: 'tzone-shine',
      title: 'T-Zone Shine & Sebum Balance',
      zone: 'T-Zone & Nose',
      severity:
        tZoneOilControl >= 78 ? 'optimal' : tZoneOilControl >= 65 ? 'mild' : 'moderate',
      score: tZoneOilControl,
      summary:
        tZoneOilControl >= 78
          ? 'Controlled surface reflectivity across forehead and nasal bridge.'
          : 'Bright specular highlights concentrated along forehead and nose vs matte cheeks.',
      careTip:
        tZoneOilControl >= 78
          ? 'Keep a lightweight gel-cream moisturizer to preserve balanced barrier hydration.'
          : 'Switch to oil-free gel hydration, blot midday with rice paper, and avoid harsh foaming washes.',
    },
    {
      id: 'redness-calm',
      title: 'Redness & Barrier Sensitivity',
      zone:
        zoneScores
          .slice()
          .sort((a, b) => a.rednessCalmness - b.rednessCalmness)[0]?.zone ?? 'Left Cheek',
      severity:
        rednessCalmness >= 79 ? 'optimal' : rednessCalmness >= 67 ? 'mild' : 'moderate',
      score: rednessCalmness,
      summary:
        rednessCalmness >= 79
          ? 'Calm vascular tone with steady color transition across cheeks and chin.'
          : 'Localized red-channel spikes spotted near cheeks or nasal folds.',
      careTip:
        rednessCalmness >= 79
          ? 'Barrier appears steady — avoid stacking multiple strong exfoliating acids together.'
          : 'Focus on fragrance-free centella/ceramide moisturizers and lukewarm (never hot) water.',
    },
    {
      id: 'tone-evenness',
      title: 'Pigment & Tone Uniformity',
      zone: 'Overall',
      severity: toneEvenness >= 79 ? 'optimal' : toneEvenness >= 67 ? 'mild' : 'moderate',
      score: toneEvenness,
      summary:
        toneEvenness >= 79
          ? 'Consistent skin brightness across forehead, cheeks, and jawline.'
          : 'Subtle regional luminance/spot variation between forehead, cheeks, and chin.',
      careTip:
        toneEvenness >= 79
          ? 'Daily mineral or hybrid SPF 50 prevents future UV dark spots and uneven tone.'
          : 'Add morning Vitamin C (10–15%) under SPF 50 sunscreen to gradually brighten uneven patches.',
    },
    {
      id: 'under-eye',
      title: 'Under-Eye Freshness & Shadow Depth',
      zone: 'Under-Eye',
      severity:
        underEyeFreshness >= 78
          ? 'optimal'
          : underEyeFreshness >= 66
            ? 'mild'
            : 'moderate',
      score: underEyeFreshness,
      summary:
        underEyeFreshness >= 78
          ? 'Bright periorbital area with low shadow drop against mid-cheek tone.'
          : 'Noticeable under-eye darkening/shadow contrast relative to upper cheek.',
      careTip:
        underEyeFreshness >= 78
          ? 'Consistent 7–8h sleep and gentle eye-area SPF keep under-eye tissue firm.'
          : 'Check overhead lighting angle; try cool compresses + caffeine/peptide eye serum in the morning.',
    },
    {
      id: 'lip-sclera',
      title: 'Lip Hydration & Eye Sclera Clarity',
      zone: 'Overall',
      severity:
        (lipHydration + scleraFreshness) / 2 >= 79
          ? 'optimal'
          : (lipHydration + scleraFreshness) / 2 >= 67
            ? 'mild'
            : 'moderate',
      score: Math.round((lipHydration + scleraFreshness) / 2),
      summary:
        lipHydration >= 78
          ? 'Smooth lip vermilion tone paired with rested, clear sclera brightness.'
          : 'Dryness lines on lips or mild tired-eye tint lowered overall freshness.',
      careTip:
        'Increase plain water + electrolytes, apply occlusive lanolin/shea lip balm at night, and follow the 20-20-20 screen rule.',
    },
  ];

  // Sort lowest-scoring (highest priority issues) first
  const skinIssues = candidates.sort((a, b) => a.score - b.score);

  // Contrast score from luminance difference between skin & brow/hair features
  const lumaDiff = Math.abs(skinLuma - hairLuma);
  const contrastScore = Math.round(clamp((lumaDiff / 165) * 100, 15, 95));
  const contrastLabel =
    contrastScore >= 66
      ? 'HIGH CONTRAST'
      : contrastScore >= 38
        ? 'MEDIUM CONTRAST'
        : 'LOW CONTRAST';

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

  const gridCol = clamp(Math.round(((structureAxis + 1) / 2) * 11), 0, 11);
  const gridRow = clamp(Math.round(((100 - contrastScore) / 100) * 11), 0, 11);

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

  const lipMetricScore =
    analysis.ratios.find((r) => r.id === 'lip-balance')?.score ?? 82;
  const lipFullnessPct = Math.round(clamp(lipMetricScore * 0.88, 45, 96));

  const eyeMetrics = analysis.ratios.filter((r) => r.category === 'eyes');
  const eyeHarmony = Math.round(
    eyeMetrics.reduce((s, r) => s + r.score, 0) / Math.max(eyeMetrics.length, 1)
  );
  const skinHealth = Math.round((skinOverallScore * 0.72 + scleraFreshness * 0.28));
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
    skinUndertone,
    skinTypeEstimate,
    toneEvenness,
    rednessCalmness,
    poreClarity,
    tZoneOilControl,
    underEyeFreshness,
    lipHydration,
    skinOverallScore,
    zoneScores,
    skinIssues,
  };
}
