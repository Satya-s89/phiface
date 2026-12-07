import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FilePlus2,
  FileText,
  Flame,
  GitCompareArrows,
  LayoutGrid,
  ListChecks,
  Lock,
  Ruler,
  ScanFace,
  Sparkles,
  User,
} from 'lucide-react';
import { ActionPlanTab } from './components/ActionPlanTab';
import { BentoDashboard } from './components/BentoDashboard';
import { CanvasStage } from './components/CanvasStage';
import { CompareTab } from './components/CompareTab';
import { ProfileModal } from './components/ProfileModal';
import { RatioCard } from './components/RatioCard';
import { ReportCardModal } from './components/ReportCardModal';
import { SaveReportModal } from './components/SaveReportModal';
import { SideProfileCanvasStage } from './components/SideProfileCanvasStage';
import { SideProfileDashboard } from './components/SideProfileDashboard';
import { SkinHealthTab } from './components/SkinHealthTab';
import { TrackerTab } from './components/TrackerTab';
import { WebcamModal } from './components/WebcamModal';
import type {
  AnalysisMode,
  AnatomicalPins,
  OverlayOptions,
  PinKey,
  Point2D,
  RatioMetric,
  SavedFacialReport,
  SideOverlayOptions,
  SidePinKey,
  SideProfilePins,
  SideRatioMetric,
  UserProfile,
} from './types/face';
import {
  analyzeFacialGeometry,
  createSyntheticDemoPins,
  extractPinsFromLandmarks,
} from './utils/faceGeometry';
import { detectFaceInImage } from './utils/faceLandmarker';
import { computeImageDiagnostics } from './utils/imageDiagnostics';
import {
  loadAllDailyHabits,
  saveAllDailyHabits,
} from './utils/improvementCoach';
import {
  getStorageBackendLabel,
  hydrateAllAppData,
  persistAllAppData,
} from './utils/persistentDb';
import {
  buildReportEntry,
  computeTrackingStats,
  createSample7DayReports,
  createThumbnailDataUrl,
  getLocalDateKey,
  loadActivityDays,
  loadBestStreak,
  loadSavedReports,
  loadUserProfile,
  persistReports,
  saveActivityDays,
  saveBestStreak,
  saveUserProfile,
} from './utils/reportStorage';
import {
  analyzeSideProfile,
  createDefaultSideProfilePins,
  extractSidePinsFromLandmarks,
  mirrorSideProfilePins,
} from './utils/sideProfileGeometry';

type WorkspaceView = 'dashboard' | 'skin' | 'ratios' | 'plan' | 'tracker' | 'compare';
type RatioCategoryFilter = 'all' | RatioMetric['category'];
type SideRatioCategoryFilter = 'all' | SideRatioMetric['category'];

const DEFAULT_OVERLAYS: OverlayOptions = {
  thirds: false,
  fifths: false,
  goldenRatio: true,
  symmetry: false,
  eyeAndJawVectors: false,
  pins: false,
  mesh: false,
  labels: true,
};

const DEFAULT_SIDE_OVERLAYS: SideOverlayOptions = {
  eLine: true,
  jawAndNeck: true,
  angles: true,
  frankfortAndThirds: false,
  pins: false,
  labels: true,
};

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const sideObjectUrlRef = useRef<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('front');

  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [imageSize, setImageSize] = useState({ width: 900, height: 1200 });
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoModelGender, setDemoModelGender] = useState<'female' | 'male'>('female');
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  const [sideImageElement, setSideImageElement] = useState<HTMLImageElement | null>(null);
  const [sideImageSize, setSideImageSize] = useState({ width: 900, height: 1200 });
  const [isSideDemoMode, setIsSideDemoMode] = useState(false);
  const [isSideDetecting, setIsSideDetecting] = useState(false);
  const [sideInitialPins, setSideInitialPins] = useState<SideProfilePins>(() =>
    createDefaultSideProfilePins('right')
  );
  const [sidePins, setSidePins] = useState<SideProfilePins>(() =>
    createDefaultSideProfilePins('right')
  );
  const [sideOverlays, setSideOverlays] = useState<SideOverlayOptions>(DEFAULT_SIDE_OVERLAYS);
  const [sideRatioFilter, setSideRatioFilter] = useState<SideRatioCategoryFilter>('all');

  const [rawLandmarks, setRawLandmarks] = useState<Point2D[]>([]);
  const [transformationMatrix, setTransformationMatrix] = useState<
    number[] | undefined
  >(undefined);
  const [initialPins, setInitialPins] = useState<AnatomicalPins | null>(null);
  const [pins, setPins] = useState<AnatomicalPins | null>(null);
  const [overlays, setOverlays] = useState<OverlayOptions>(DEFAULT_OVERLAYS);
  const [webcamOpen, setWebcamOpen] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadUserProfile()
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');
  const [ratioFilter, setRatioFilter] = useState<RatioCategoryFilter>('all');

  const [reports, setReports] = useState<SavedFacialReport[]>(() =>
    loadSavedReports()
  );
  const [activityDays, setActivityDays] = useState<string[]>(() =>
    loadActivityDays()
  );
  const [bestStreak, setBestStreak] = useState<number>(() => loadBestStreak());
  const [hydrated, setHydrated] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [reportModalTarget, setReportModalTarget] = useState<{
    title: string;
    dateKey: string;
    notes?: string;
    thumbnailUrl?: string;
    analysis: NonNullable<ReturnType<typeof analyzeFacialGeometry>> | null;
  } | null>(null);

  const [compareAId, setCompareAId] = useState<string>('');
  const [compareBId, setCompareBId] = useState<string>('__current__');

  const streakStats = useMemo(
    () => computeTrackingStats(reports, activityDays, bestStreak),
    [reports, activityDays, bestStreak]
  );

  // Hydrate persistent Android AppStorage / IndexedDB data on startup
  useEffect(() => {
    let active = true;
    hydrateAllAppData()
      .then((snap) => {
        if (!active || !snap) return;
        if (Array.isArray(snap.reports) && snap.reports.length > 0) {
          setReports((prev) => {
            if (prev.length >= snap.reports.length) return prev;
            persistReports(snap.reports);
            return snap.reports;
          });
        }
        if (snap.profile) {
          setUserProfile((prev) => {
            const merged = prev.name || prev.baselineReportId ? prev : snap.profile;
            saveUserProfile(merged);
            return merged;
          });
        }
        if (snap.dailyHabits && Object.keys(snap.dailyHabits).length > 0) {
          const existing = loadAllDailyHabits();
          const mergedHabits = { ...snap.dailyHabits, ...existing };
          saveAllDailyHabits(mergedHabits);
        }
        if (Array.isArray(snap.activityDays) && snap.activityDays.length > 0) {
          setActivityDays((prev) => {
            const merged = Array.from(new Set([...snap.activityDays, ...prev])).sort();
            saveActivityDays(merged);
            return merged;
          });
        }
        if (typeof snap.bestStreak === 'number') {
          setBestStreak((prev) => {
            const nextBest = Math.max(prev, snap.bestStreak);
            saveBestStreak(nextBest);
            return nextBest;
          });
        }
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const markTodayActive = useCallback(() => {
    const todayKey = getLocalDateKey();
    setActivityDays((prev) => {
      if (prev.includes(todayKey)) return prev;
      const next = [...prev, todayKey];
      saveActivityDays(next);
      return next;
    });
  }, []);

  useEffect(() => {
    saveUserProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    const res = persistReports(reports);
    if (!res.ok && res.error) {
      setStorageNotice(res.error);
    } else {
      setStorageNotice(null);
    }
  }, [reports]);

  useEffect(() => {
    saveActivityDays(activityDays);
  }, [activityDays]);

  useEffect(() => {
    if (streakStats.bestStreak > bestStreak) {
      setBestStreak(streakStats.bestStreak);
      saveBestStreak(streakStats.bestStreak);
    }
  }, [streakStats.bestStreak, bestStreak]);

  // Mirror state to durable IndexedDB + native Android filesystem
  useEffect(() => {
    if (!hydrated) return;
    void persistAllAppData({
      reports,
      profile: userProfile,
      dailyHabits: loadAllDailyHabits(),
      activityDays,
      bestStreak: Math.max(bestStreak, streakStats.bestStreak),
    });
  }, [hydrated, reports, userProfile, activityDays, bestStreak, streakStats.bestStreak]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const processImageSource = useCallback(async (src: string, isObjectUrl = false): Promise<boolean> => {
    setIsDetecting(true);
    setDetectionError(null);
    setIsDemoMode(false);

    if (activeObjectUrlRef.current && activeObjectUrlRef.current !== src) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    if (isObjectUrl) {
      activeObjectUrlRef.current = src;
    }

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to decode image file.'));
        img.src = src;
      });

      setImageElement(img);
      setImageSize({
        width: img.naturalWidth || 900,
        height: img.naturalHeight || 1200,
      });

      const detection = await detectFaceInImage(img);
      if (!detection) {
        setRawLandmarks([]);
        setInitialPins(null);
        setPins(null);
        setDetectionError(
          'No face was detected in this photo. Please try a clearer, well-lit, front-facing portrait.'
        );
        return false;
      }

      const extracted = extractPinsFromLandmarks(detection.landmarks);
      setRawLandmarks(detection.landmarks);
      setTransformationMatrix(detection.transformationMatrix);
      setInitialPins(extracted);
      setPins(extracted);
      setActiveView('dashboard');
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected error while analyzing the photo.';
      setDetectionError(msg);
      setPins(null);
      setInitialPins(null);
      return false;
    } finally {
      setIsDetecting(false);
    }
  }, []);

  const processSideImageSource = useCallback(
    async (src: string, isObjectUrl = false, isSample = false): Promise<boolean> => {
      setIsSideDetecting(true);
      setIsSideDemoMode(isSample);

      if (sideObjectUrlRef.current && sideObjectUrlRef.current !== src) {
        URL.revokeObjectURL(sideObjectUrlRef.current);
        sideObjectUrlRef.current = null;
      }
      if (isObjectUrl) {
        sideObjectUrlRef.current = src;
      }

      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to decode side-profile image.'));
          img.src = src;
        });

        setSideImageElement(img);
        setSideImageSize({
          width: img.naturalWidth || 900,
          height: img.naturalHeight || 1200,
        });

        if (isSample) {
          const calibrated = createDefaultSideProfilePins('right');
          setSideInitialPins(calibrated);
          setSidePins(calibrated);
          setSideOverlays(DEFAULT_SIDE_OVERLAYS);
          return true;
        }

        const detection = await detectFaceInImage(img).catch(() => null);
        const extracted = detection
          ? extractSidePinsFromLandmarks(detection.landmarks)
          : null;
        const nextPins = extracted ?? createDefaultSideProfilePins('right');
        setSideInitialPins(nextPins);
        setSidePins(nextPins);
        setSideOverlays((prev) => ({ ...prev, pins: true }));
        setToastMessage(
          extracted
            ? 'Side landmarks mapped — fine-tune ear, jaw corner, or throat if needed.'
            : 'Pure 90° profile loaded — drag the 14 pins onto ear, jaw, chin, nose & neck.'
        );
        return true;
      } catch {
        setToastMessage('Could not load side-profile image.');
        return false;
      } finally {
        setIsSideDetecting(false);
      }
    },
    []
  );

  const loadSideDemoModel = useCallback(async () => {
    await processSideImageSource('/sample-profile.jpg', false, true);
  }, [processSideImageSource]);

  const handleFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      markTodayActive();
      if (analysisMode === 'side') {
        void processSideImageSource(url, true, false);
      } else {
        void processImageSource(url, true);
      }
    },
    [analysisMode, markTodayActive, processImageSource, processSideImageSource]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    e.target.value = '';
  };

  const loadDemoModel = useCallback(
    async (gender: 'female' | 'male') => {
      setDemoModelGender(gender);
      const src = gender === 'male' ? '/sample-face-male.jpg' : '/sample-face.jpg';
      const ok = await processImageSource(src, false);
      if (ok) {
        setIsDemoMode(true);
        return;
      }
      const demoPins = createSyntheticDemoPins();
      setImageElement(null);
      setImageSize({ width: 900, height: 1200 });
      setRawLandmarks([]);
      setTransformationMatrix(undefined);
      setDetectionError(null);
      setIsDemoMode(true);
      setInitialPins(demoPins);
      setPins(demoPins);
      setActiveView('dashboard');
    },
    [processImageSource]
  );

  useEffect(() => {
    void loadDemoModel('female');
  }, [loadDemoModel]);

  const handleModeSwitch = useCallback(
    (nextMode: AnalysisMode) => {
      setAnalysisMode(nextMode);
      if (nextMode === 'side' && !sideImageElement && !isSideDemoMode) {
        void loadSideDemoModel();
      }
    },
    [sideImageElement, isSideDemoMode, loadSideDemoModel]
  );

  const handleSidePinMove = useCallback((key: SidePinKey, next: Point2D) => {
    setSidePins((prev) => ({ ...prev, [key]: next }));
  }, []);

  const handleSideFlip = useCallback(() => {
    setSidePins((prev) => mirrorSideProfilePins(prev));
  }, []);

  const handleSideResetPins = useCallback(() => {
    setSidePins(sideInitialPins);
  }, [sideInitialPins]);

  const handlePinMove = useCallback((key: PinKey, next: Point2D) => {
    setPins((prev) => (prev ? { ...prev, [key]: next } : prev));
  }, []);

  const handleResetPins = useCallback(() => {
    if (initialPins) {
      setPins(initialPins);
    }
  }, [initialPins]);

  const canResetPins = useMemo(() => {
    if (!pins || !initialPins) return false;
    return (Object.keys(pins) as PinKey[]).some(
      (k) =>
        Math.abs(pins[k].x - initialPins[k].x) > 0.0005 ||
        Math.abs(pins[k].y - initialPins[k].y) > 0.0005
    );
  }, [pins, initialPins]);

  const analysis = useMemo(() => {
    if (!pins) return null;
    return analyzeFacialGeometry(
      pins,
      imageSize.width,
      imageSize.height,
      transformationMatrix
    );
  }, [pins, imageSize.width, imageSize.height, transformationMatrix]);

  const sideAnalysis = useMemo(
    () => analyzeSideProfile(sidePins, sideImageSize.width, sideImageSize.height),
    [sidePins, sideImageSize.width, sideImageSize.height]
  );

  const diagnostics = useMemo(() => {
    if (!analysis || !pins) return null;
    return computeImageDiagnostics(analysis, pins, imageElement);
  }, [analysis, pins, imageElement]);

  const currentThumbnail = useMemo(
    () => createThumbnailDataUrl(imageElement),
    [imageElement]
  );

  const handleSaveReport = (payload: {
    title: string;
    dateKey: string;
    notes: string;
    tags: string[];
  }) => {
    if (!pins || !analysis) return;
    const entry = buildReportEntry({
      ...payload,
      isDemo: isDemoMode,
      imageElement,
      imageSize,
      pins,
      analysis,
    });
    setReports((prev) => [entry, ...prev]);
    setActivityDays((prev) =>
      prev.includes(entry.dateKey) ? prev : [...prev, entry.dateKey]
    );
    setCompareAId(entry.id);
    setToastMessage(`Saved "${entry.title}" to Daily Log.`);
  };

  const handleToggleBaseline = (reportId: string) => {
    setUserProfile((prev) => {
      const nextId = prev.baselineReportId === reportId ? null : reportId;
      setToastMessage(
        nextId ? 'Pinned as your comparison baseline.' : 'Baseline pin cleared.'
      );
      return { ...prev, baselineReportId: nextId };
    });
  };

  const handleLoadReportOnCanvas = (report: SavedFacialReport) => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setRawLandmarks([]);
    setTransformationMatrix(undefined);
    setDetectionError(null);

    if (report.thumbnailDataUrl) {
      const img = new Image();
      img.onload = () => {
        setImageElement(img);
        setImageSize(report.imageSize);
        setIsDemoMode(false);
        setInitialPins(report.pins);
        setPins(report.pins);
        setActiveView('dashboard');
      };
      img.src = report.thumbnailDataUrl;
    } else {
      setImageElement(null);
      setImageSize(report.imageSize);
      setIsDemoMode(true);
      setInitialPins(report.pins);
      setPins(report.pins);
      setActiveView('dashboard');
    }
  };

  const handleCompareReport = (reportId: string) => {
    setCompareAId(reportId);
    setCompareBId(analysis ? '__current__' : reports[0]?.id ?? '');
    setActiveView('compare');
  };

  const handleDeleteReport = (reportId: string) => {
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    if (userProfile.baselineReportId === reportId) {
      setUserProfile((prev) => ({ ...prev, baselineReportId: null }));
    }
  };

  const handleImportReports = (
    imported: SavedFacialReport[],
    importedActivityDays?: string[]
  ) => {
    setReports((prev) => {
      const existingIds = new Set(prev.map((r) => r.id));
      const merged = [...prev];
      for (const item of imported) {
        if (!existingIds.has(item.id)) {
          merged.push(item);
        }
      }
      return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
    if (importedActivityDays && importedActivityDays.length > 0) {
      setActivityDays((prev) =>
        Array.from(new Set([...prev, ...importedActivityDays])).sort()
      );
    }
  };

  const handleSeedSampleWeek = () => {
    const sample = createSample7DayReports();
    setReports(sample);
    setActivityDays((prev) =>
      Array.from(new Set([...prev, ...sample.map((s) => s.dateKey)])).sort()
    );
    if (sample.length >= 2) {
      setCompareAId(sample[sample.length - 1].id);
      setCompareBId(sample[0].id);
    }
    setToastMessage('Loaded 7-day sample log & updated streak.');
  };

  const navTabs: Array<{
    id: WorkspaceView;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Scan', icon: <LayoutGrid className="h-5 w-5 md:h-3.5 md:w-3.5" /> },
    { id: 'skin', label: 'Skin & Texture', mobileLabel: 'Skin', icon: <Sparkles className="h-5 w-5 md:h-3.5 md:w-3.5" /> },
    { id: 'ratios', label: 'All Ratios', mobileLabel: 'Ratios', icon: <Ruler className="h-5 w-5 md:h-3.5 md:w-3.5" /> },
    { id: 'plan', label: 'Action Plan', mobileLabel: 'Plan', icon: <ListChecks className="h-5 w-5 md:h-3.5 md:w-3.5" /> },
    {
      id: 'tracker',
      label: 'Daily Log',
      mobileLabel: 'Log',
      icon: <CalendarDays className="h-5 w-5 md:h-3.5 md:w-3.5" />,
      badge: reports.length > 0 ? reports.length : undefined,
    },
    { id: 'compare', label: 'Compare', mobileLabel: 'Compare', icon: <GitCompareArrows className="h-5 w-5 md:h-3.5 md:w-3.5" /> },
  ];

  const canvasElement = (
    <CanvasStage
      imageElement={imageElement}
      imageSize={imageSize}
      isDemoMode={isDemoMode}
      demoModelGender={demoModelGender}
      onSelectDemoModel={(gender) => void loadDemoModel(gender)}
      isDetecting={isDetecting}
      detectionError={detectionError}
      pins={pins}
      rawLandmarks={rawLandmarks}
      analysis={analysis}
      overlays={overlays}
      onSetOverlays={setOverlays}
      onPinMove={handlePinMove}
      onResetPins={handleResetPins}
      canResetPins={canResetPins}
      onUploadClick={() => fileInputRef.current?.click()}
      onFileDrop={handleFile}
      onWebcamClick={() => setWebcamOpen(true)}
    />
  );

  const sideCanvasElement = (
    <SideProfileCanvasStage
      imageElement={sideImageElement}
      imageSize={sideImageSize}
      isDemoMode={isSideDemoMode}
      isDetecting={isSideDetecting}
      pins={sidePins}
      analysis={sideAnalysis}
      overlays={sideOverlays}
      onSetOverlays={setSideOverlays}
      onPinMove={handleSidePinMove}
      onFlipDirection={handleSideFlip}
      onResetPins={handleSideResetPins}
      onLoadSampleProfile={() => void loadSideDemoModel()}
      onUploadClick={() => fileInputRef.current?.click()}
      onFileDrop={handleFile}
      onWebcamClick={() => setWebcamOpen(true)}
    />
  );

  const filteredRatios =
    analysis && ratioFilter === 'all'
      ? analysis.ratios
      : analysis?.ratios.filter((r) => r.category === ratioFilter) ?? [];

  const filteredSideRatios =
    sideRatioFilter === 'all'
      ? sideAnalysis.ratios
      : sideAnalysis.ratios.filter((r) => r.category === sideRatioFilter);

  return (
    <div className="flex min-h-screen flex-col bg-[#d6d7d9] text-[#181c22]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Clean Light Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-slate-300/80 bg-white/95 px-3 py-2 backdrop-blur-md sm:px-4 sm:py-2.5 print:hidden">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 sm:gap-3">
          {/* Left Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#181c22] text-white sm:h-8 sm:w-8">
              <ScanFace className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-xs font-bold uppercase tracking-[0.12em] text-[#181c22] sm:text-sm">
                  PHIFACE
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    if (!streakStats.checkedInToday) {
                      markTodayActive();
                      setToastMessage('Today checked in — streak updated.');
                    } else {
                      setActiveView('tracker');
                    }
                  }}
                  title="Daily Streak"
                  className={`inline-flex min-h-[30px] items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                    streakStats.checkedInToday
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-slate-100 text-[#5f747d]'
                  }`}
                >
                  <Flame className="h-3 w-3 text-amber-500" />
                  <span className="font-mono tabular-nums">{streakStats.currentStreak}d</span>
                </button>
                <span className="hidden items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#5f747d] sm:inline-flex">
                  <Lock className="h-2.5 w-2.5" />
                  Private · Local
                </span>
              </div>
            </div>
          </div>

          {/* Center Navigation (Desktop & Tablet) */}
          <nav className="hidden items-center gap-1 overflow-x-auto no-scrollbar rounded border border-slate-200 bg-[#f4f5f6] p-1 md:order-2 md:flex">
            {navTabs.map((tab) => {
              const active = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-white text-[#181c22] shadow-xs'
                      : 'text-[#68737d] hover:text-[#181c22]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#181c22]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="order-2 flex items-center gap-2 md:order-3 sm:gap-1.5">
            <button
              onClick={() => setProfileModalOpen(true)}
              aria-label="Personalize Profile"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:min-w-0 sm:rounded sm:px-2.5 sm:py-1.5"
            >
              <User className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">
                {userProfile.name ? userProfile.name : 'Personalize'}
              </span>
            </button>

            {analysis && (
              <>
                <button
                  onClick={() => setSaveModalOpen(true)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#181c22] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:min-h-0 sm:rounded sm:px-3 sm:py-1.5"
                >
                  <FilePlus2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Save Check-In</span>
                  <span className="sm:hidden">Save</span>
                </button>
                <button
                  onClick={() =>
                    setReportModalTarget({
                      title: isDemoMode
                        ? 'Sample Face Report'
                        : userProfile.name
                          ? `${userProfile.name}'s Facial Analysis`
                          : 'Current Facial Analysis',
                      dateKey: getLocalDateKey(),
                      thumbnailUrl: currentThumbnail,
                      analysis,
                    })
                  }
                  aria-label="Open Report"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#181c22] transition hover:bg-slate-50 sm:min-h-0 sm:min-w-0 sm:rounded sm:px-2.5 sm:py-1.5"
                >
                  <FileText className="h-4 w-4 text-[#5f747d] sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Report</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {storageNotice && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 print:hidden">
          {storageNotice}
        </div>
      )}

      {/* Main Content Area (extra bottom pad on mobile for bottom dock) */}
      <main className="flex-1 p-2.5 pb-24 sm:p-5 md:pb-6 print:hidden">
        {(activeView === 'dashboard' || activeView === 'ratios') && (
          <div className="mx-auto mb-3 flex w-full max-w-[1600px] items-center justify-between gap-2">
            <div className="grid w-full grid-cols-2 rounded-xl border border-slate-300/80 bg-white p-1 shadow-2xs sm:inline-flex sm:w-auto sm:rounded-md sm:p-0.5">
              {(
                [
                  { id: 'front', label: 'Front View' },
                  { id: 'side', label: 'Side Profile' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  className={`min-h-[42px] rounded-lg px-4 py-2 text-xs font-semibold transition sm:min-h-0 sm:rounded sm:px-3.5 sm:py-1.5 ${
                    analysisMode === m.id
                      ? 'bg-[#181c22] text-white shadow-xs'
                      : 'text-[#68737d] hover:text-[#181c22]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="hidden text-[11px] text-[#68737d] sm:inline">
              {analysisMode === 'front'
                ? '17 Frontal Ratios · Symmetry · Golden φ · Skin Map'
                : 'Gonial Jaw Angle · Ricketts E-Line · Nasolabial · Neck Posture'}
            </span>
          </div>
        )}

        {activeView === 'dashboard' &&
          (analysisMode === 'side' ? (
            <SideProfileDashboard
              analysis={sideAnalysis}
              canvasSlot={sideCanvasElement}
            />
          ) : analysis && diagnostics ? (
            <BentoDashboard
              analysis={analysis}
              diagnostics={diagnostics}
              profile={userProfile}
              canvasSlot={canvasElement}
              onOpenSkinTab={() => setActiveView('skin')}
              onOpenRatiosTab={() => setActiveView('ratios')}
            />
          ) : (
            <div className="mx-auto h-[460px] max-w-2xl overflow-hidden rounded-xl border border-slate-300/80 bg-white p-2 shadow-sm sm:h-[600px] sm:rounded-md">
              {canvasElement}
            </div>
          ))}

        {activeView === 'skin' && (
          <SkinHealthTab
            diagnostics={diagnostics}
            onGoToDashboard={() => setActiveView('dashboard')}
          />
        )}

        {activeView === 'ratios' && (
          <div className="mx-auto max-w-[1600px] space-y-3.5">
            {analysisMode === 'side' ? (
              <>
                <div className="bento-card flex flex-wrap items-center justify-between gap-2 rounded-xl p-3.5 sm:rounded-md">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${sideAnalysis.ratios.length})` },
                        { id: 'jaw', label: 'Jawline' },
                        { id: 'projection', label: 'E-Line & Chin' },
                        { id: 'noseLips', label: 'Nose & Lips' },
                        { id: 'posture', label: 'Neck & Posture' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setSideRatioFilter(f.id)}
                        className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition sm:min-h-0 sm:rounded sm:px-3 sm:py-1 ${
                          sideRatioFilter === f.id
                            ? 'bg-[#181c22] text-white'
                            : 'bg-slate-100 text-[#68737d] hover:text-[#181c22]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-xs text-[#68737d]">
                    {sideAnalysis.profileClass} · Gonial {sideAnalysis.gonialAngleDeg}°
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredSideRatios.map((metric) => (
                    <RatioCard key={metric.id} metric={metric} />
                  ))}
                </div>
              </>
            ) : !analysis ? (
              <div className="bento-card mx-auto max-w-xl rounded-md p-8 text-center">
                <Ruler className="mx-auto h-7 w-7 text-[#5f747d]" />
                <h3 className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
                  Upload a Photo to View All 17 Ratios
                </h3>
                <p className="mt-1 text-xs text-[#68737d]">
                  Return to Dashboard to choose a photo or try the Sample Face.
                </p>
                <button
                  onClick={() => setActiveView('dashboard')}
                  className="mt-4 rounded bg-[#181c22] px-4 py-2 text-xs font-medium text-white"
                >
                  Go to Dashboard
                </button>
              </div>
            ) : (
              <>
                <div className="bento-card flex flex-wrap items-center justify-between gap-2 rounded-md p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${analysis.ratios.length})` },
                        { id: 'golden', label: 'Golden Ratio' },
                        { id: 'structure', label: 'Face Frame' },
                        { id: 'eyes', label: 'Eyes & Brows' },
                        { id: 'lowerFace', label: 'Nose & Lips' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setRatioFilter(f.id)}
                        className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition sm:min-h-0 sm:rounded sm:px-3 sm:py-1 ${
                          ratioFilter === f.id
                            ? 'bg-[#181c22] text-white'
                            : 'bg-slate-100 text-[#68737d] hover:text-[#181c22]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-xs text-[#68737d]">
                    {analysis.faceShape.shape} · Symmetry {analysis.symmetry.overallScore}%
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredRatios.map((metric) => (
                    <RatioCard key={metric.id} metric={metric} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeView === 'plan' && (
          <ActionPlanTab
            analysis={analysis}
            diagnostics={diagnostics}
            profile={userProfile}
            onActivityLogged={markTodayActive}
          />
        )}

        {activeView === 'tracker' && (
          <TrackerTab
            reports={reports}
            activityDays={activityDays}
            bestStreak={bestStreak}
            storageLocationLabel={getStorageBackendLabel()}
            hasActiveAnalysis={Boolean(analysis)}
            baselineReportId={userProfile.baselineReportId}
            onDailyQuickCheckIn={() => {
              markTodayActive();
              setToastMessage('Today marked active — streak updated.');
            }}
            onToggleBaseline={handleToggleBaseline}
            onSaveCurrentClick={() => setSaveModalOpen(true)}
            onLoadReportOnCanvas={handleLoadReportOnCanvas}
            onOpenFullReport={(rep) =>
              setReportModalTarget({
                title: rep.title,
                dateKey: rep.dateKey,
                notes: rep.notes,
                thumbnailUrl: rep.thumbnailDataUrl,
                analysis: rep.analysis,
              })
            }
            onCompareReport={handleCompareReport}
            onDeleteReport={handleDeleteReport}
            onImportReports={handleImportReports}
            onSeedSampleWeek={handleSeedSampleWeek}
          />
        )}

        {activeView === 'compare' && (
          <CompareTab
            reports={reports}
            currentAnalysis={analysis}
            currentThumbnail={currentThumbnail}
            selectedAId={compareAId}
            selectedBId={compareBId}
            onSelectA={setCompareAId}
            onSelectB={setCompareBId}
          />
        )}
      </main>

      {/* Mobile Bottom App Dock */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-300/90 bg-white/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden print:hidden"
      >
        {navTabs.map((tab) => {
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium transition ${
                active
                  ? 'bg-[#181c22]/8 font-semibold text-[#181c22]'
                  : 'text-[#68737d] active:bg-slate-100'
              }`}
            >
              <span className={active ? 'text-[#3b5bdb]' : 'text-[#5f747d]'}>
                {tab.icon}
              </span>
              <span className="leading-tight">{tab.mobileLabel}</span>
              {tab.badge !== undefined && (
                <span className="absolute right-2 top-1.5 rounded-full bg-[#3b5bdb] px-1.5 font-mono text-[9px] leading-tight text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {toastMessage && (
        <div className="fixed bottom-20 left-3 right-3 z-50 flex items-center justify-between gap-2.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#181c22] shadow-lg sm:right-4 md:bottom-4 md:left-auto print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5f747d]" />
            <span className="truncate">{toastMessage}</span>
          </div>
          <button
            onClick={() => {
              setActiveView('tracker');
              setToastMessage(null);
            }}
            className="shrink-0 font-semibold text-[#3b5bdb] hover:underline"
          >
            View Log →
          </button>
        </div>
      )}

      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={userProfile}
        reports={reports}
        onSave={(next) => {
          setUserProfile(next);
          setToastMessage('Saved your personal preferences.');
        }}
      />

      <WebcamModal
        isOpen={webcamOpen}
        onClose={() => setWebcamOpen(false)}
        onCapture={(dataUrl) => {
          markTodayActive();
          if (analysisMode === 'side') {
            void processSideImageSource(dataUrl, false, false);
          } else {
            void processImageSource(dataUrl, false);
          }
        }}
      />

      <SaveReportModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        analysis={analysis}
        isDemoMode={isDemoMode}
        onSave={handleSaveReport}
      />

      <ReportCardModal
        isOpen={Boolean(reportModalTarget)}
        onClose={() => setReportModalTarget(null)}
        title={reportModalTarget?.title ?? ''}
        dateKey={reportModalTarget?.dateKey ?? ''}
        notes={reportModalTarget?.notes}
        profileName={userProfile.name || undefined}
        thumbnailUrl={reportModalTarget?.thumbnailUrl}
        analysis={reportModalTarget?.analysis ?? null}
      />
    </div>
  );
}

export default App;
