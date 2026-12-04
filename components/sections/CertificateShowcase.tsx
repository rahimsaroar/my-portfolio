import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Maximize2, X } from 'lucide-react';
import ThreeDCertificate from '../ui/ThreeDCertificate';
import SectionBackground from '../ui/SectionBackground';
import useMobileDetect from '../../hooks/useMobileDetect';

// ─────────────────────────────────────────────────────────────
// ✅ এখানে তোমার সার্টিফিকেটগুলো বসাও।
//    ছবিগুলো  public/certificates/  ফোল্ডারে রাখো, তারপর পাথ দাও।
//    ছবি আড়াআড়ি (landscape) বা লম্বালম্বি (portrait) — যেকোনোটা হলে চলবে,
//    শিটটা ছবির মাপ অনুযায়ী নিজেই ঠিক হয়ে যাবে।
// ─────────────────────────────────────────────────────────────
interface Certificate {
  id: number;
  title: string;          // ছবির নিচে যে নাম দেখাবে
  issuer?: string;        // কে দিয়েছে (ঐচ্ছিক)
  year?: string;          // সাল (ঐচ্ছিক)
  image: string;
}

const certificates: Certificate[] = [
  { id: 1, title: 'Phase 1 Complete', issuer: 'Funding Pips', year: '2026', image: '/certificates/certificate-1.png' },
  { id: 2, title: 'Achievement', issuer: 'Alpha Future', year: '2026', image: '/certificates/certificate-2.jpg' },
  { id: 3, title: 'Educational Certificate', issuer: 'Google', year: '2025', image: '/certificates/certificate-3.jpg' },
  
];

// এক লাইনে কয়টা সার্টিফিকেট (বড় স্ক্রিনে): 3 = বড় করে, 4 = আরেকটু ছোট করে
const PER_ROW: 3 | 4 = 3;

// মোবাইলেও 3D (WebGL) চালাতে চাইলে true করো। এখন মোবাইলে হালকা ভার্সন চলে।
const USE_3D_ON_MOBILE = true;

// ── ফন্ট ─────────────────────────────────────────────────────
const FONT_HEAD = '"Syne", "Space Grotesk", system-ui, sans-serif';
const FONT_BODY = '"Space Grotesk", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap';

const CARD_W: Record<3 | 4, string> = {
  3: 'w-full md:w-[calc(50%-0.75rem)] xl:w-[calc(33.333%-1rem)]',
  4: 'w-full md:w-[calc(50%-0.75rem)] xl:w-[calc(25%-1.125rem)]',
};

// ── ব্যাকগ্রাউন্ড গ্রিড ──────────────────────────────────────
const GRID_SIZE = 56;
const gridImage = (rgba: string) =>
  `linear-gradient(to right, ${rgba} 1px, transparent 1px), linear-gradient(to bottom, ${rgba} 1px, transparent 1px)`;

// গ্রিড লাইন ধরে চলা আলোর রেখা (row/col = গ্রিডের কততম লাইন)
const STREAKS: { axis: 'x' | 'y'; line: number; dur: number; delay: number; color: string }[] = [
  { axis: 'x', line: 3,  dur: 9,  delay: 0,   color: '34,211,238' },
  { axis: 'x', line: 8,  dur: 12, delay: 4,   color: '96,165,250' },
  { axis: 'x', line: 13, dur: 10, delay: 7,   color: '167,139,250' },
  { axis: 'y', line: 4,  dur: 11, delay: 2,   color: '34,211,238' },
  { axis: 'y', line: 12, dur: 13, delay: 6,   color: '96,165,250' },
  { axis: 'y', line: 19, dur: 10, delay: 9,   color: '167,139,250' },
];

const CertificateBackground: React.FC<{ rich: boolean }> = ({ rich }) => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    {/* ভাসমান রঙিন আলো (blur filter ছাড়া, তাই হালকা) */}
    <div className="absolute rounded-full cert-blob-a w-[44rem] h-[44rem] -top-60 -left-60" style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.28), transparent 65%)' }} />
    <div className="absolute rounded-full cert-blob-b w-[42rem] h-[42rem] top-1/4 -right-64" style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.20), transparent 65%)' }} />
    <div className="absolute rounded-full cert-blob-c w-[40rem] h-[40rem] -bottom-60 left-1/4" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.20), transparent 65%)' }} />

    {/* হালকা গ্রিড, কিনারায় মিলিয়ে যায় */}
    <div
      className="absolute inset-0"
      style={{
        backgroundImage: gridImage('rgba(255,255,255,0.055)'),
        backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
        WebkitMaskImage: 'radial-gradient(ellipse 85% 70% at 50% 45%, #000 25%, transparent 80%)',
        maskImage: 'radial-gradient(ellipse 85% 70% at 50% 45%, #000 25%, transparent 80%)',
      }}
    />

    {rich && (
      <>
        {/* মাউসের চারপাশে জ্বলে ওঠা গ্রিড */}
        <div
          className="absolute inset-0 cert-spot"
          style={{
            backgroundImage: gridImage('rgba(56,189,248,0.55)'),
            backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
            WebkitMaskImage: 'radial-gradient(240px circle at var(--mx, 50%) var(--my, 25%), #000, transparent 70%)',
            maskImage: 'radial-gradient(240px circle at var(--mx, 50%) var(--my, 25%), #000, transparent 70%)',
          }}
        />

        {/* গ্রিড লাইন ধরে ছুটে চলা আলো */}
        {STREAKS.map((s, i) => (
          <span
            key={i}
            className={`absolute motion-reduce:hidden ${s.axis === 'x' ? 'cert-streak-x' : 'cert-streak-y'}`}
            style={{
              [s.axis === 'x' ? 'top' : 'left']: s.line * GRID_SIZE,
              [s.axis === 'x' ? 'width' : 'height']: 180,
              [s.axis === 'x' ? 'height' : 'width']: 1,
              background: `linear-gradient(${s.axis === 'x' ? '90deg' : '180deg'}, transparent, rgba(${s.color},0.95), transparent)`,
              boxShadow: `0 0 10px 1px rgba(${s.color},0.55)`,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </>
    )}

    {/* উপর-নিচের কিনারা মসৃণ করা */}
    <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#08080a] to-transparent" />
    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08080a] to-transparent" />
  </div>
);

// ── বড় করে দেখার লাইটবক্স ───────────────────────────────────
const Lightbox: React.FC<{ cert: Certificate; onClose: () => void }> = ({ cert, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={cert.title}
    >
      <button
        onClick={onClose}
        className="absolute p-2 text-white transition-colors rounded-full top-4 right-4 bg-white/10 hover:bg-white/20"
        aria-label="Close"
      >
        <X size={22} />
      </button>
      <figure className="flex flex-col items-center max-w-full" onClick={(e) => e.stopPropagation()}>
        <img src={cert.image} alt={cert.title} className="max-h-[82vh] max-w-full rounded-lg shadow-2xl" />
        <figcaption className="mt-4 text-base text-center text-white/80" style={{ fontFamily: FONT_BODY }}>
          {cert.title}
          {cert.issuer && <span className="text-white/40"> · {cert.issuer}</span>}
        </figcaption>
      </figure>
    </div>,
    document.body
  );
};

// ── মোবাইল/হালকা ভার্সন: WebGL ছাড়া, শুধু ভাসমান ছবি ─────────
const LiteCard: React.FC<{ cert: Certificate; delay: number; onOpen: () => void }> = ({ cert, delay, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="flex items-center justify-center w-full h-full p-6"
    aria-label={`${cert.title} — view larger`}
  >
    <img
      src={cert.image}
      alt={cert.title}
      loading="lazy"
      className="max-w-full max-h-full rounded-lg shadow-2xl shadow-black/60 ring-1 ring-white/20 motion-reduce:animate-none"
      style={{ animation: `certFloat 6s ease-in-out ${delay}s infinite` }}
    />
  </button>
);

const Corner: React.FC<{ pos: string }> = ({ pos }) => (
  <span
    className={`absolute w-4 h-4 transition-colors duration-300 pointer-events-none border-white/20 group-hover:border-cyan-400/80 ${pos}`}
  />
);

// ── একটা সার্টিফিকেট কার্ড ───────────────────────────────────
const CertCard: React.FC<{
  cert: Certificate; index: number; total: number; use3D: boolean; onOpen: () => void;
}> = ({ cert, index, total, use3D, onOpen }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setShown(true); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const num = String(index + 1).padStart(2, '0');

  return (
    <div
      ref={ref}
      className={`group flex flex-col ${CARD_W[PER_ROW]} transition-all duration-700 ease-out motion-reduce:transition-none ${
        shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
      }`}
      style={{ transitionDelay: `${(index % PER_ROW) * 120}ms` }}
    >
      {/* ফ্রেম */}
      <div className="relative aspect-[5/4] rounded-2xl bg-white/[0.02] ring-1 ring-white/10 transition-all duration-500 group-hover:ring-cyan-400/40 group-hover:bg-white/[0.04] group-hover:shadow-[0_0_60px_-12px_rgba(34,211,238,0.35)]">
        {/* মেঝের আলো — ভাসমান ভাবটা বাড়ায় */}
        <div
          className="absolute bottom-4 left-1/2 w-3/5 h-5 -translate-x-1/2 rounded-[50%] bg-cyan-400/25 blur-xl cert-floor"
          style={{ animationDelay: `${index * 0.5}s` }}
        />

        {use3D ? (
          <ThreeDCertificate
            src={cert.image}
            title={cert.title}
            className="w-full h-full rounded-2xl"
            onOpen={onOpen}
          />
        ) : (
          <LiteCard cert={cert} delay={index * 0.4} onOpen={onOpen} />
        )}

        {/* কোণার ব্র্যাকেট */}
        <Corner pos="top-3 left-3 border-t border-l rounded-tl-md" />
        <Corner pos="top-3 right-3 border-t border-r rounded-tr-md" />
        <Corner pos="bottom-3 left-3 border-b border-l rounded-bl-md" />
        <Corner pos="bottom-3 right-3 border-b border-r rounded-br-md" />

        {/* ক্রমিক নম্বর + বড় করার আইকন */}
        <span
          className="absolute text-[11px] tracking-[0.2em] pointer-events-none top-5 left-8 text-white/35"
          style={{ fontFamily: FONT_MONO }}
        >
          {num} / {String(total).padStart(2, '0')}
        </span>
        <span className="absolute p-1.5 transition-opacity duration-300 rounded-full opacity-0 pointer-events-none top-4 right-8 bg-white/10 text-white/80 group-hover:opacity-100">
          <Maximize2 size={14} />
        </span>
      </div>

      {/* নিচে নাম */}
      <div className="mt-5 text-center">
        <h3
          className="text-xl font-semibold leading-snug tracking-tight transition-colors duration-300 group-hover:text-cyan-300"
          style={{ fontFamily: FONT_BODY }}
        >
          {cert.title}
        </h3>
        {(cert.issuer || cert.year) && (
          <p
            className="mt-2 text-[11px] uppercase tracking-[0.2em] text-slate-400"
            style={{ fontFamily: FONT_MONO }}
          >
            {cert.issuer}
            {cert.issuer && cert.year && <span className="mx-2 text-cyan-400/60">•</span>}
            {cert.year}
          </p>
        )}
      </div>
    </div>
  );
};

const CertificateShowcase: React.FC = () => {
  const isMobileLite = useMobileDetect();
  const [active, setActive] = useState<Certificate | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const use3D = !isMobileLite || USE_3D_ON_MOBILE;
  const rich = !isMobileLite; // গ্রিডের মোশন/মাউস-ইফেক্ট শুধু ডেস্কটপে

  // ফন্ট একবার লোড
  useEffect(() => {
    if (document.getElementById('cert-fonts')) return;
    const l = document.createElement('link');
    l.id = 'cert-fonts';
    l.rel = 'stylesheet';
    l.href = FONT_URL;
    document.head.appendChild(l);
  }, []);

  // মাউসের পজিশন → গ্রিড স্পটলাইট
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !rich) return;
    const spot = el.querySelector<HTMLElement>('.cert-spot');
    if (!spot) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    return () => { el.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf); };
  }, [rich]);

  return (
    <section
      id="certificates"
      ref={sectionRef}
      className="relative py-24 overflow-hidden border-t bg-[#08080a] text-white border-zinc-900"
    >
      <style>{`
        @keyframes certFloat {
          0%, 100% { transform: translateY(0) rotate(-1deg); }
          50%      { transform: translateY(-10px) rotate(1deg); }
        }
        @keyframes certFloor {
          0%, 100% { transform: translateX(-50%) scale(1);    opacity: .55; }
          50%      { transform: translateX(-50%) scale(.72);  opacity: .3; }
        }
        @keyframes certBlobA { 0%,100% { transform: translate(0,0) scale(1); }   50% { transform: translate(90px,60px) scale(1.15); } }
        @keyframes certBlobB { 0%,100% { transform: translate(0,0) scale(1); }   50% { transform: translate(-80px,70px) scale(1.2); } }
        @keyframes certBlobC { 0%,100% { transform: translate(0,0) scale(1); }   50% { transform: translate(70px,-60px) scale(1.1); } }
        @keyframes certStreakX { from { transform: translateX(-220px); } to { transform: translateX(105vw); } }
        @keyframes certStreakY { from { transform: translateY(-220px); } to { transform: translateY(2200px); } }
        @keyframes certShimmer { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        @keyframes certDot { 0%,100% { opacity: 1; } 50% { opacity: .3; } }
        .cert-floor    { animation: certFloor 6s ease-in-out infinite; }
        .cert-blob-a   { animation: certBlobA 18s ease-in-out infinite; }
        .cert-blob-b   { animation: certBlobB 22s ease-in-out infinite; }
        .cert-blob-c   { animation: certBlobC 20s ease-in-out infinite; }
        .cert-streak-x { left: 0; animation: certStreakX linear infinite; will-change: transform; }
        .cert-streak-y { top: 0;  animation: certStreakY linear infinite; will-change: transform; }
        .cert-shimmer  { background-size: 200% auto; animation: certShimmer 5s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .cert-floor, .cert-blob-a, .cert-blob-b, .cert-blob-c, .cert-shimmer { animation: none; }
        }
      `}</style>

      <SectionBackground />
      <CertificateBackground rich={rich} />

      <div className="container relative z-10 px-6 mx-auto max-w-[1400px]">
        {/* Header */}
        <div className="flex flex-col items-center mb-16 text-center">
          <span
            className="inline-flex items-center gap-2 px-4 py-1.5 mb-6 text-[11px] uppercase tracking-[0.28em] border rounded-full border-cyan-400/20 bg-cyan-400/5 text-cyan-300"
            style={{ fontFamily: FONT_MONO }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" style={{ animation: 'certDot 2s ease-in-out infinite' }} />
            <Award size={13} />
            {String(certificates.length).padStart(2, '0')} Achievements
          </span>

          <h2
            className="mb-4 text-5xl font-extrabold leading-[1.05] tracking-tight md:text-7xl"
            style={{ fontFamily: FONT_HEAD }}
          >
            My{' '}
            <span className="text-transparent bg-clip-text cert-shimmer bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400">
              Certificates
            </span>
          </h2>

          <p className="max-w-md text-base text-slate-400" style={{ fontFamily: FONT_BODY }}>
            {use3D ? 'Drag to turn · hover to light · click to view' : 'Tap a certificate to view it'}
          </p>
        </div>

        {/* সার্টিফিকেটের সারি — শেষ সারিতে কম থাকলে মাঝখানে বসে */}
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-16">
          {certificates.map((cert, i) => (
            <CertCard
              key={cert.id}
              cert={cert}
              index={i}
              total={certificates.length}
              use3D={use3D}
              onOpen={() => setActive(cert)}
            />
          ))}
        </div>
      </div>

      {active && <Lightbox cert={active} onClose={() => setActive(null)} />}
    </section>
  );
};

export default CertificateShowcase;
