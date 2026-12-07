import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';

interface WebcamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

export const WebcamModal: React.FC<WebcamModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    setError(null);
    setReady(false);

    navigator.mediaDevices
      ?.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            setReady(true);
          };
        }
      })
      .catch(() => {
        setError(
          'Could not access webcam. Please check browser camera permissions or upload a photo instead.'
        );
      });

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL('image/jpeg', 0.94));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#181c22]">
            <Camera className="h-4 w-4 text-[#5f747d]" />
            Capture Front-Facing Portrait
          </div>
          <button
            onClick={onClose}
            aria-label="Close camera"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 text-[#68737d] transition hover:bg-slate-100 hover:text-[#181c22] sm:min-h-0 sm:min-w-0 sm:rounded sm:p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full bg-slate-900">
          {error ? (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-rose-200">
              {error}
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[72%] w-[45%] rounded-[50%] border-2 border-dashed border-white/75 shadow-[0_0_0_9999px_rgba(0,0,0,0.38)]" />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-white drop-shadow">
                Center your face inside the oval · Look straight ahead · Neutral expression
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-4 py-3 sm:gap-2">
          <button
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-medium text-[#68737d] transition hover:bg-slate-50 sm:min-h-0 sm:rounded sm:px-4 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            disabled={!ready || Boolean(error)}
            onClick={handleCapture}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#181c22] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-40 sm:min-h-0 sm:rounded sm:px-4 sm:py-1.5"
          >
            <Camera className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            Capture &amp; Analyze
          </button>
        </div>
      </div>
    </div>
  );
};
