import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  FileText,
  Lock,
  ScanFace,
  User,
} from 'lucide-react';
import { AnalyticsPanel, type AnalyticsTabId } from './components/AnalyticsPanel';
import { CanvasStage } from './components/CanvasStage';
import { ProfileModal } from './components/ProfileModal';
import { ReportCardModal } from './components/ReportCardModal';
import { SaveReportModal } from './components/SaveReportModal';
import { WebcamModal } from './components/WebcamModal';
import type {
  AnatomicalPins,
  OverlayOptions,
  PinKey,
  Point2D,
  SavedFacialReport,
  UserProfile,
} from './types/face';
import {
  analyzeFacialGeometry,
  createSyntheticDemoPins,
  extractPinsFromLandmarks,
} from './utils/faceGeometry';
import { detectFaceInImage } from './utils/faceLandmarker';
import {
  buildReportEntry,
  createSample7DayReports,
  createThumbnailDataUrl,
  getLocalDateKey,
  loadSavedReports,
  loadUserProfile,
  persistReports,
  saveUserProfile,
} from './utils/reportStorage';

const DEFAULT_OVERLAYS: OverlayOptions = {
  thirds: true,
  fifths: false,
  goldenRatio: true,
  symmetry: true,
  eyeAndJawVectors: true,
  pins: false,
  mesh: false,
  labels: true,
};

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [imageSize, setImageSize] = useState({ width: 900, height: 1200 });
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  const [rawLandmarks, setRawLandmarks] = useState<Point2D[]>([]);
  const [transformationMatrix, setTransformationMatrix] = useState<
    number[] | undefined
  >(undefined);
  const [initialPins, setInitialPins] = useState<AnatomicalPins | null>(null);
  const [pins, setPins] = useState<AnatomicalPins | null>(null);
  const [overlays, setOverlays] = useState<OverlayOptions>(DEFAULT_OVERLAYS);
  const [webcamOpen, setWebcamOpen] = useState(false);

  // Personalization, Tracking, Reports & Comparison state
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadUserProfile()
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>('summary');
  const [reports, setReports] = useState<SavedFacialReport[]>(() =>
    loadSavedReports()
  );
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
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const processImageSource = useCallback(async (src: string, isObjectUrl = false) => {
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
        return;
      }

      const extracted = extractPinsFromLandmarks(detection.landmarks);
      setRawLandmarks(detection.landmarks);
      setTransformationMatrix(detection.transformationMatrix);
      setInitialPins(extracted);
      setPins(extracted);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected error while analyzing the photo.';
      setDetectionError(msg);
      setPins(null);
      setInitialPins(null);
    } finally {
      setIsDetecting(false);
    }
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      void processImageSource(url, true);
    },
    [processImageSource]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    e.target.value = '';
  };

  const handleLoadDemo = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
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
  };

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
        setActiveTab('summary');
      };
      img.src = report.thumbnailDataUrl;
    } else {
      setImageElement(null);
      setImageSize(report.imageSize);
      setIsDemoMode(true);
      setInitialPins(report.pins);
      setPins(report.pins);
      setActiveTab('summary');
    }
  };

  const handleCompareReport = (reportId: string) => {
    setCompareAId(reportId);
    setCompareBId(analysis ? '__current__' : reports[0]?.id ?? '');
    setActiveTab('compare');
  };

  const handleDeleteReport = (reportId: string) => {
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    if (userProfile.baselineReportId === reportId) {
      setUserProfile((prev) => ({ ...prev, baselineReportId: null }));
    }
  };

  const handleImportReports = (imported: SavedFacialReport[]) => {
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
  };

  const handleSeedSampleWeek = () => {
    const sample = createSample7DayReports();
    setReports(sample);
    if (sample.length >= 2) {
      setCompareAId(sample[sample.length - 1].id);
      setCompareBId(sample[0].id);
    }
    setToastMessage('Loaded 7-day sample log.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#07090e] text-slate-100 lg:h-screen lg:overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Clean Minimal Header */}
      <header className="shrink-0 border-b border-white/[0.06] bg-[#0b0e16]/95 px-4 py-2.5 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/35">
              <ScanFace className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold tracking-tight text-white">
                PhiFace
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <Lock className="h-2.5 w-2.5" />
                Private · Local
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <User className="h-3.5 w-3.5 text-amber-300" />
              {userProfile.name ? userProfile.name : 'Personalize'}
            </button>

            {analysis && (
              <>
                <button
                  onClick={() => setSaveModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Save Check-In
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-300" />
                  Export Report
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {storageNotice && (
        <div className="shrink-0 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-200 print:hidden">
          {storageNotice}
        </div>
      )}

      {/* Main Split Studio */}
      <main className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12 print:hidden">
        <section className="min-h-[460px] lg:col-span-6 lg:h-full lg:min-h-0 xl:col-span-7">
          <CanvasStage
            imageElement={imageElement}
            imageSize={imageSize}
            isDemoMode={isDemoMode}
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
            onLoadDemo={handleLoadDemo}
          />
        </section>

        <section className="min-h-[460px] lg:col-span-6 lg:h-full lg:min-h-0 xl:col-span-5">
          <AnalyticsPanel
            analysis={analysis}
            pins={pins}
            profile={userProfile}
            onOpenProfile={() => setProfileModalOpen(true)}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            reports={reports}
            currentThumbnail={currentThumbnail}
            compareAId={compareAId}
            compareBId={compareBId}
            onCompareAChange={setCompareAId}
            onCompareBChange={setCompareBId}
            onToggleBaseline={handleToggleBaseline}
            onSaveCurrentClick={() => setSaveModalOpen(true)}
            onLoadReportOnCanvas={handleLoadReportOnCanvas}
            onOpenSavedReport={(rep) =>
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
        </section>
      </main>

      {/* Non-intrusive Save Toast */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-[#0d1520]/95 px-4 py-2.5 text-xs text-emerald-200 shadow-2xl backdrop-blur-md print:hidden">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            onClick={() => {
              setActiveTab('tracker');
              setToastMessage(null);
            }}
            className="ml-1 font-semibold text-amber-300 hover:text-amber-200"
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
        onCapture={(dataUrl) => void processImageSource(dataUrl, false)}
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
