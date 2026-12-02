import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  Link,
  Download,
  FileVideo,
  FileAudio,
  Check,
  ArrowRight,
  X,
  RotateCcw,
} from 'lucide-react';

export type DownloaderStep = 'input' | 'processing' | 'result';

interface DownloadFormat {
  id: string;
  title: string;
  subtitle: string;
  size: string;
  extension: string;
  type: 'video' | 'audio';
}

interface MediaDownloaderProps {
  previewStep?: DownloaderStep;
  onStepChange?: (step: DownloaderStep) => void;
  className?: string;
}

const SAMPLE_LINKS = [
  {
    label: 'Showreel 4K',
    url: 'https://vimeo.com/studio/cinematic-showreel-2026',
  },
  {
    label: 'Design Keynote',
    url: 'https://youtube.com/watch?v=spatial-glass-ui-keynote',
  },
  {
    label: 'Podcast Audio',
    url: 'https://soundcloud.com/sessions/midnight-synth-mix',
  },
];

const DOWNLOAD_FORMATS: DownloadFormat[] = [
  {
    id: '1080p',
    title: '1080p Video',
    subtitle: 'MP4 · 60fps · Full HD',
    size: 'Variable',
    extension: 'mp4',
    type: 'video',
  },
  {
    id: '720p',
    title: '720p Video',
    subtitle: 'MP4 · 30fps · Standard HD',
    size: 'Variable',
    extension: 'mp4',
    type: 'video',
  },
  {
    id: 'audio',
    title: 'Audio Only',
    subtitle: 'MP3 · 320 kbps · Stereo',
    size: 'Variable',
    extension: 'mp3',
    type: 'audio',
  },
];

const STEP_INDEX: Record<DownloaderStep, number> = {
  input: 0,
  processing: 1,
  result: 2,
};

const CARD_TRANSITION = {
  duration: 0.28,
  ease: [0.16, 1, 0.3, 1] as const,
};

function deriveMediaName(rawUrl: string): { fileName: string; host: string } {
  const cleaned = rawUrl.trim();
  if (!cleaned) {
    return { fileName: 'video.mp4', host: 'unknown.com' };
  }
  try {
    const normalized = /^https?:\/\//i.test(cleaned)
      ? cleaned
      : `https://${cleaned}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./, '');
    const slug =
      parsed.searchParams.get('v') ||
      parsed.pathname
        .split('/')
        .filter(Boolean)
        .pop() ||
      'media-export';
    const safeSlug = slug
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 28);
    const fileName = safeSlug.includes('.') ? safeSlug : `${safeSlug}.mp4`;
    return { fileName, host };
  } catch {
    return { fileName: 'media-stream-export.mp4', host: 'direct link' };
  }
}

function MediaEmblem({ mode }: { mode: 'input' | 'result' }) {
  return (
    <div
      className="relative flex items-center justify-center w-16 h-16 mx-auto mb-5"
      aria-hidden="true"
    >
      <div className="absolute inset-0 rounded-2xl bg-indigo-500/20 blur-xl" />
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-16 w-16 drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <linearGradient id="md-folder-back" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#272D45" />
            <stop offset="1" stopColor="#12141F" />
          </linearGradient>
          <linearGradient id="md-sheet" x1="18" y1="10" x2="46" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id="md-folder-front" x1="8" y1="24" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3B425E" stopOpacity="0.95" />
            <stop offset="0.4" stopColor="#1B1F30" stopOpacity="0.98" />
            <stop offset="1" stopColor="#0E101A" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="md-rim" x1="10" y1="24" x2="54" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#93C5FD" stopOpacity="0.15" />
            <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="1" stopColor="#818CF8" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        <rect
          x="10"
          y="14"
          width="44"
          height="42"
          rx="11"
          fill="url(#md-folder-back)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />

        <rect
          x="16"
          y="9"
          width="32"
          height="28"
          rx="6"
          fill="url(#md-sheet)"
        />
        {mode === 'input' ? (
          <path
            d="M27.5 18.5L38 24.5L27.5 30.5V18.5Z"
            fill="#1E293B"
            opacity="0.82"
          />
        ) : (
          <path
            d="M25.5 22.5L30 27L38.5 18.5"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        <path
          d="M10 29C10 25.6863 12.6863 23 16 23H22.8C24.5 23 25.9 24.1 26.5 25.7C27.1 27.3 28.5 28.4 30.2 28.4H33.8C35.5 28.4 36.9 27.3 37.5 25.7C38.1 24.1 39.5 23 41.2 23H48C51.3137 23 54 25.6863 54 29V45C54 51.0751 49.0751 56 43 56H21C14.9249 56 10 51.0751 10 45V29Z"
          fill="url(#md-folder-front)"
          stroke="url(#md-rim)"
          strokeWidth="1"
        />

        <rect
          x="18"
          y="46"
          width="28"
          height="2.5"
          rx="1.25"
          fill="rgba(255,255,255,0.14)"
        />
      </svg>
    </div>
  );
}

function ProcessingFileGlyph() {
  return (
    <div className="relative flex items-center justify-center h-16 w-14 shrink-0" aria-hidden="true">
      <div className="absolute w-12 h-12 rounded-full -left-1 top-1 bg-indigo-500/35 blur-lg" />
      <svg
        viewBox="0 0 56 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-16 w-14"
      >
        <defs>
          <linearGradient id="pf-body" x1="4" y1="4" x2="52" y2="60" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3B4A8B" stopOpacity="0.65" />
            <stop offset="0.45" stopColor="#16192C" stopOpacity="0.92" />
            <stop offset="1" stopColor="#0D1021" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="pf-fold" x1="34" y1="4" x2="50" y2="20" gradientUnits="userSpaceOnUse">
            <stop stopColor="#94A3B8" stopOpacity="0.5" />
            <stop offset="1" stopColor="#334155" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path
          d="M12 4H35L50 19V52C50 56.4183 46.4183 60 42 60H12C7.58172 60 4 56.4183 4 52V12C4 7.58172 7.58172 4 12 4Z"
          fill="url(#pf-body)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.2"
        />
        <path
          d="M35 4V14C35 16.7614 37.2386 19 40 19H50L35 4Z"
          fill="url(#pf-fold)"
        />
        <rect
          x="13"
          y="33"
          width="24"
          height="3"
          rx="1.5"
          fill="rgba(255,255,255,0.22)"
        />
        <rect
          x="13"
          y="41"
          width="16"
          height="3"
          rx="1.5"
          fill="rgba(147,197,253,0.35)"
        />
      </svg>
    </div>
  );
}

export default function MediaDownloader({
  previewStep,
  onStepChange,
  className = '',
}: MediaDownloaderProps) {
  const [step, setStep] = useState<DownloaderStep>(previewStep ?? 'input');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});

  const timersRef = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const updateStep = (next: DownloaderStep) => {
    setStep(next);
    onStepChange?.(next);
  };

  const handleProcessUrl = async (targetUrl: string, quality: string = "1080", isAudio: boolean = false) => {
    clearAllTimers();
    setError(null);
    setProgress(10);
    setCompletedIds({});
    setDownloadingId(null);
    
    if (!targetUrl.trim()) {
      setError('Please enter a valid URL.');
      return;
    }
    
    updateStep('processing');
    setProgress(40);
  
    try {
      const response = await fetch("https://api.cobalt.tools/api/json", {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          url: targetUrl,
          vQuality: quality,
          isAudioOnly: isAudio,
          filenamePattern: "classic",
        })
      });
  
      setProgress(70);
      const data = await response.json();
      
      if (data.status === "error") {
         setError("Error: " + data.text);
         updateStep('input');
         setProgress(0);
      } else {
         setProgress(100);
         updateStep('result');
         (window as any).currentDownloadUrl = data.url; 
      }
    } catch (err) {
      console.error("Cobalt API Error:", err);
      setError("Failed to fetch data. Please try again.");
      updateStep('input');
      setProgress(0);
    }
  };

  useEffect(() => {
    if (!previewStep || previewStep === step) return;
    clearAllTimers();

    if (previewStep === 'input') {
      setProgress(0);
      setError(null);
      setStep('input');
    } else if (previewStep === 'processing') {
      if (!url.trim()) {
        setUrl(SAMPLE_LINKS[0].url);
      }
      handleProcessUrl(url || SAMPLE_LINKS[0].url); // ডামি ফাংশনের বদলে আসল কল
    } else if (previewStep === 'result') {
      if (!url.trim()) {
        setUrl(SAMPLE_LINKS[0].url);
      }
      setProgress(100);
      setStep('result');
    }
  }, [previewStep]);

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Paste a video or audio URL to continue.');
      inputRef.current?.focus();
      return;
    }
    handleProcessUrl(trimmed);
  };

  const handleCancelProcessing = () => {
    clearAllTimers();
    setProgress(0);
    updateStep('input');
  };

  const handleReset = () => {
    clearAllTimers();
    setProgress(0);
    setError(null);
    setDownloadingId(null);
    setCompletedIds({});
    updateStep('input');
    window.setTimeout(() => inputRef.current?.focus(), 180);
  };

  const handleDownloadOption = (format: DownloadFormat) => {
    if (downloadingId === format.id) return;
    setDownloadingId(format.id);

    // ইউজার যে কোয়ালিটি সিলেক্ট করবে সেটার উপর ভিত্তি করে আবার কল করা হচ্ছে
    if(format.id === '1080p') {
      handleProcessUrl(url, "1080", false);
    } else if (format.id === '720p') {
      handleProcessUrl(url, "720", false);
    } else if (format.id === 'audio') {
      handleProcessUrl(url, "1080", true);
    }

    const tid = window.setTimeout(() => {
      setDownloadingId((current) => (current === format.id ? null : current));
      setCompletedIds((prev) => ({ ...prev, [format.id]: true }));

      if ((window as any).currentDownloadUrl) {
        window.open((window as any).currentDownloadUrl, '_blank');
      }
    }, 1500); 
    timersRef.current.push(tid);
  };

  const { fileName, host } = deriveMediaName(url);
  const currentStepIndex = STEP_INDEX[step];

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative mx-auto flex w-full max-w-[468px] flex-col items-center justify-center py-8 ${className}`}
      >
        <div
          className="absolute overflow-visible pointer-events-none -inset-16 -z-10"
          aria-hidden="true"
        >
          <motion.div
            animate={{
              opacity: step === 'processing' ? 0.52 : 0.82,
              scale: step === 'result' ? 1.04 : 1,
            }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -left-24 -top-20 h-[320px] w-[420px] -rotate-[28deg] rounded-full bg-gradient-to-br from-sky-400/45 via-blue-600/35 to-indigo-700/0 blur-[68px]"
          />

          <motion.div
            animate={{
              opacity: step === 'processing' ? 0.85 : 0.55,
              y: step === 'processing' ? 16 : 0,
            }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -right-12 -top-12 h-[300px] w-[300px] rounded-full bg-indigo-600/35 blur-[82px]"
          />

          <motion.div
            animate={{
              opacity: step === 'processing' ? 0.95 : 0.32,
              scale: step === 'processing' ? 1 : 0.92,
            }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -bottom-20 left-1/2 h-[260px] w-[260px] -translate-x-1/2 rounded-full border-[22px] border-indigo-500/75 shadow-[0_0_80px_18px_rgba(79,70,229,0.55)] blur-[18px]"
          />
        </div>

        <motion.section
          layout
          transition={{ layout: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
          aria-label="Media Downloader"
          className="relative w-full overflow-hidden rounded-[28px] border border-white/[0.12] bg-gradient-to-b from-[#171d36]/80 via-[#0c0e19]/88 to-[#090a10]/94 p-6 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_0_rgba(255,255,255,0.16)] backdrop-blur-2xl sm:p-7"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 h-px pointer-events-none inset-x-10 bg-gradient-to-r from-transparent via-sky-200/45 to-transparent"
          />

          <div
            className="flex items-center justify-center gap-2 mb-7"
            role="list"
            aria-label="Downloader progress"
          >
            {(['Input URL', 'Processing', 'Select format'] as const).map(
              (label, idx) => {
                const isActive = idx === currentStepIndex;
                const isComplete = idx < currentStepIndex;
                return (
                  <div
                    key={label}
                    role="listitem"
                    aria-current={isActive ? 'step' : undefined}
                    title={label}
                    className="relative h-[3.5px] w-10 overflow-hidden rounded-full bg-white/[0.14]"
                  >
                    <motion.div
                      initial={false}
                      animate={{
                        scaleX: isActive || isComplete ? 1 : 0,
                        opacity: isActive ? 1 : isComplete ? 0.55 : 0,
                      }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full w-full origin-left rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
                    />
                  </div>
                );
              }
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {step === 'input' && (
              <motion.div
                key="input-step"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={CARD_TRANSITION}
                className="flex flex-col"
              >
                <MediaEmblem mode="input" />

                <div className="mb-6 text-center">
                  <h2 className="text-balance text-[22px] font-semibold tracking-tight text-white">
                    Download media
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-zinc-400">
                    Paste a video or audio URL to fetch available formats.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-3">
                  <div
                    className={`group flex items-center gap-2.5 rounded-2xl border bg-black/45 p-1.5 pl-4 transition-all duration-200 ${
                      error
                        ? 'border-rose-400/50 ring-2 ring-rose-500/20'
                        : 'border-white/[0.11] focus-within:border-sky-400/45 focus-within:ring-2 focus-within:ring-indigo-500/25 hover:border-white/[0.18]'
                    }`}
                  >
                    <Link
                      className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                        url.trim()
                          ? 'text-sky-400'
                          : 'text-zinc-500 group-focus-within:text-sky-400'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      ref={inputRef}
                      type="url"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Paste URL here..."
                      aria-label="Media URL"
                      aria-invalid={Boolean(error)}
                      className="h-10 w-full min-w-0 bg-transparent text-[14px] text-white placeholder:text-zinc-500 focus:outline-none"
                    />
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      aria-label="Process link"
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-gradient-to-b from-indigo-500 to-blue-600 text-white shadow-[0_6px_20px_-4px_rgba(79,70,229,0.75)] transition-colors hover:from-indigo-400 hover:to-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </div>

                  <AnimatePresence initial={false}>
                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        role="alert"
                        className="px-1 text-[12.5px] text-rose-300"
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </form>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 border-t border-white/[0.07] pt-5 text-[12.5px] text-zinc-500">
                  <span>Try sample:</span>
                  {SAMPLE_LINKS.map((sample, index) => (
                    <React.Fragment key={sample.label}>
                      {index > 0 && (
                        <span aria-hidden="true" className="text-zinc-700">
                          ·
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUrl(sample.url);
                          setError(null);
                          handleProcessUrl(sample.url); // ডামি ফাংশনের বদলে আসল কল
                        }}
                        className="transition-colors cursor-pointer whitespace-nowrap text-zinc-300 hover:text-sky-300 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                      >
                        {sample.label}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'processing' && (
              <motion.div
                key="processing-step"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={CARD_TRANSITION}
                className="relative flex flex-col"
              >
                <button
                  type="button"
                  onClick={handleCancelProcessing}
                  aria-label="Cancel processing"
                  className="absolute -right-1 -top-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-4 mb-6 pr-11">
                  <ProcessingFileGlyph />
                  <div className="flex-1 min-w-0">
                    <h2 className="truncate text-[17px] font-semibold tracking-tight text-white">
                      {fileName}
                    </h2>
                    <p className="mt-1 truncate text-[13px] text-zinc-400">
                      {host} · Detecting video & audio streams
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.09] bg-[#070914]/85 p-4 shadow-[inset_0_2px_12px_rgba(0,0,0,0.55)]">
                  <div className="mb-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <motion.svg
                        viewBox="0 0 20 20"
                        className="w-4 h-4 text-white shrink-0"
                        animate={{ rotate: 360 }}
                        transition={{
                          repeat: Infinity,
                          duration: 1.05,
                          ease: 'linear',
                        }}
                        aria-hidden="true"
                      >
                        <circle
                          cx="10"
                          cy="10"
                          r="7.5"
                          fill="none"
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth="2.2"
                        />
                        <path
                          d="M10 2.5A7.5 7.5 0 0 1 17.5 10"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </motion.svg>
                      <span className="text-[14px] font-medium text-zinc-100">
                        Processing Link...
                      </span>
                    </div>

                    <span
                      className="font-mono text-[13.5px] font-medium tabular-nums text-white"
                      aria-live="polite"
                    >
                      {progress}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Link processing progress"
                    className="relative h-1.5 w-full overflow-visible rounded-full bg-white/[0.10]"
                  >
                    <motion.div
                      initial={{ scaleX: 0.06 }}
                      animate={{ scaleX: Math.max(0.06, progress / 100) }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full w-full origin-left rounded-full bg-white shadow-[0_0_14px_2px_rgba(255,255,255,0.88),0_0_28px_6px_rgba(99,102,241,0.65)]"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 'result' && (
              <motion.div
                key="result-step"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={CARD_TRANSITION}
                className="flex flex-col"
              >
                <MediaEmblem mode="result" />

                <div className="mb-6 text-center">
                  <h2 className="text-balance text-[22px] font-semibold tracking-tight text-white">
                    Choose download quality
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-[320px] truncate text-[13.5px] text-zinc-400">
                    {fileName} · {host}
                  </p>
                </div>

                <div className="space-y-1.5" role="list" aria-label="Download formats">
                  {DOWNLOAD_FORMATS.map((format, index) => {
                    const isDownloading = downloadingId === format.id;
                    const isDone = Boolean(completedIds[format.id]);
                    const FormatIcon =
                      format.type === 'video' ? FileVideo : FileAudio;

                    return (
                      <motion.button
                        key={format.id}
                        type="button"
                        role="listitem"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: index * 0.055,
                          duration: 0.24,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        onClick={() => handleDownloadOption(format)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-3.5 rounded-2xl border border-transparent px-3 py-3 text-left transition-all duration-200 hover:border-white/[0.08] hover:bg-white/[0.045] focus-visible:border-sky-400/50 focus-visible:bg-white/[0.06] focus-visible:outline-none"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 ${
                              isDone
                                ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                                : 'border-sky-400/[0.14] bg-[#142038]/90 text-sky-400 group-hover:border-sky-400/30 group-hover:bg-[#192948]'
                            }`}
                          >
                            <FormatIcon className="h-[19px] w-[19px]" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-white">
                              {format.title}
                            </p>
                            <p className="mt-0.5 truncate text-[12.5px] tabular-nums text-zinc-400">
                              {isDownloading
                                ? 'Preparing download...'
                                : isDone
                                  ? `Saved ${format.extension.toUpperCase()}`
                                  : `${format.subtitle}`}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
                            isDone
                              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/[0.10] bg-white/[0.035] text-zinc-300 group-hover:border-white/25 group-hover:bg-white/[0.10] group-hover:text-white'
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {isDownloading ? (
                              <motion.span
                                key="loading"
                                initial={{ opacity: 0, scale: 0.7 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.7 }}
                                transition={{ duration: 0.14 }}
                                className="w-4 h-4 border-2 rounded-full animate-spin border-white/25 border-t-white"
                              />
                            ) : isDone ? (
                              <motion.span
                                key="done"
                                initial={{ opacity: 0, scale: 0.6 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.6 }}
                                transition={{ duration: 0.18 }}
                              >
                                <Check className="w-4 h-4" />
                              </motion.span>
                            ) : (
                              <motion.span
                                key="download"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.14 }}
                                className="transition-transform duration-200 group-hover:translate-y-0.5"
                              >
                                <Download className="w-4 h-4" />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.10] bg-white/[0.03] px-4 text-[13px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
                    New link
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProcessUrl(url)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.10] bg-white/[0.03] px-4 text-[13px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    Re-process
                    <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>
    </MotionConfig>
  );
}