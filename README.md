# PhiFace

Private, on-device facial ratio, symmetry, textured facial replica, and daily progress tracking web application built with React, TypeScript, Tailwind CSS, and MediaPipe Face Landmarker.

## Features

- **100% Local & Private:** All face landmark detection and ratio calculations run in your browser—no photos are uploaded to any server.
- **Comprehensive Facial Ratios:** Measures 17 roll-normalized proportions including Golden Ratio ($\phi$) alignment, Vertical Thirds, Horizontal Fifths, `fWHR`, Jaw-to-Cheekbone, Midface Balance, Canthal Tilt, Eye Spacing, Lip Balance, and Face Shape classification.
- **Human-Textured Replica & Interactive Split View:** Replicates your facial proportions with sampled skin, lip, brow, and iris tones and lets you compare `Photo | Replica | Split` with a draggable slider.
- **Interactive Calibration:** Toggle **Adjust Points** to drag anatomical pins (including hairline *Trichion*, *Zygion*, *Gonion*, eyes, nose, and lips) with live recalculation.
- **Daily Log, Baseline Pinning & Side-by-Side Compare:** Save daily check-ins locally, track streaks and metric trend charts, export CSV/JSON/PNG/PDF reports, and compare any two dates side-by-side.
- **Personalized Action Plan & Checklist:** Tailored posture, de-bloating, grooming/framing, and photo preparation tips based on your scan and personal goals.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
