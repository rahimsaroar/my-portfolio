import React, { useEffect, useRef, useState } from 'react';
import embedSource from './three-paper/certificate-embed.html?raw';

/**
 * একটা সার্টিফিকেটের ছবিকে ThreeUI-র "3D Paper" গ্লাস-শিটের ওপর বসিয়ে
 * ভাসমান 3D অবস্থায় দেখায়।
 *
 * - শুধু স্ক্রিনে দেখা গেলেই WebGL চালু হয়, স্ক্রল করে সরে গেলে বন্ধ হয়ে যায়
 *   (একসাথে ৩-৪টার বেশি ক্যানভাস চলে না)
 * - ড্র্যাগ করলে ঘোরে, হোভার করলে আলো পড়ে
 * - ক্লিক/ট্যাপ করলে onOpen() ডাকা হয় (বড় করে দেখার জন্য)
 */
interface ThreeDCertificateProps {
  src: string;          // সার্টিফিকেটের ছবির পাথ, যেমন /certificates/1.jpg
  title: string;        // accessibility label
  className?: string;
  onOpen?: () => void;
}

const ThreeDCertificate: React.FC<ThreeDCertificateProps> = ({ src, title, className = '', onOpen }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const blobRef = useRef<Blob | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const [hostVisible, setHostVisible] = useState(false);
  const [docVisible, setDocVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [blobReady, setBlobReady] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const mounted = hostVisible && docVisible && !failed;

  // স্ক্রিনের কাছাকাছি এলে চালু, সরে গেলে বন্ধ
  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === 'undefined') { setHostVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setHostVisible(e?.isIntersecting ?? true), { rootMargin: '160px' });
    io.observe(host);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setDocVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // ছবিটা একবারই নামানো হয়
  useEffect(() => {
    if (!hostVisible || blobRef.current) return;
    let cancelled = false;
    fetch(src)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((b) => { if (!cancelled) { blobRef.current = b; setBlobReady(true); } })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [hostVisible, src]);

  // iframe বন্ধ হলে অবস্থা রিসেট
  useEffect(() => {
    if (!mounted) { setFrameLoaded(false); setReady(false); }
  }, [mounted]);

  // iframe লোড + ছবি দুটোই তৈরি হলে ছবিটা পাঠানো হয়
  useEffect(() => {
    const win = frameRef.current?.contentWindow;
    const blob = blobRef.current;
    if (!mounted || !frameLoaded || !blobReady || !win || !blob) return;
    let cancelled = false;
    createImageBitmap(blob)
      .then((bm) => { if (!cancelled) win.postMessage({ type: 'cert-image', bitmap: bm }, '*', [bm]); })
      .catch(() => setFailed(true));
    return () => { cancelled = true; };
  }, [mounted, frameLoaded, blobReady]);

  // iframe থেকে আসা বার্তা (ready / click)
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!frameRef.current || ev.source !== frameRef.current.contentWindow) return;
      if (ev.data?.type === 'cert-ready') setReady(true);
      if (ev.data?.type === 'cert-click') onOpenRef.current?.();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden ${className}`}
      role="group"
      aria-label={`${title} — interactive 3D certificate`}
    >
      {/* লোড হওয়ার সময়ের হালকা স্কেলেটন */}
      {!ready && !failed && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-24 h-32 rounded-lg border border-white/10 bg-white/5 animate-pulse" />
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center px-4 text-xs text-center text-white/40">
          Certificate image not found
        </div>
      )}

      {mounted && (
        <iframe
          ref={frameRef}
          title={title}
          srcDoc={embedSource}
          sandbox="allow-scripts"
          onLoad={() => setFrameLoaded(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 0,
            background: 'transparent',
            colorScheme: 'normal',
            opacity: ready ? 1 : 0,
            transition: 'opacity 300ms ease-out',
          }}
        />
      )}
    </div>
  );
};

export default ThreeDCertificate;
