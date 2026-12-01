// 📱 LiteHero.tsx — Mobile Lite Version (স্ক্রিনশটের বাম ফোনের ডিজাইন)
// Peach card → orange blob + ছবি + glass stats + email chip, নিচে সাদা অংশে নাম/role/বাটন।
// Heavy effect নেই: blur নেই, শুধু একটা entrance + typing cursor।
// ✅ PC-তে Hero.tsx ব্যবহার হয় — এই ফাইল শুধু isMobileLite হলে লোড হয়।

import React, { useState, useEffect } from 'react';
import { ArrowRight, Coffee, Mail } from 'lucide-react';
import '../layout/lite-theme.css';

/* ── ⚙️ সহজে বদলানোর জন্য একজায়গায় ── */
const HERO_IMG = '/paharpur_rahim_saroar (1).jpg';
// ছবির background transparent (cut-out PNG) হলে true করো —
// তখন arch frame ছাড়াই মানুষটা সরাসরি orange blob-এর উপর বসবে (স্ক্রিনশটের মতো)।
const HERO_IS_CUTOUT = false;
const CONTACT_EMAIL = 'rahimsaroarmishu@gmail.com'; // ⚠️ আসল email দাও (আগের কোডেও এটাই ছিল)

const ROLES = ['Web Developer', 'AI Enthusiast', 'Content Creator', 'Forex Trader'];

const STATS = [
  { value: '15+', label: 'Projects',     emoji: '🚀' },
  { value: '3+',  label: 'Years Coding', emoji: '💡' },
  { value: '5+',  label: 'Tech Domains', emoji: '😍' },
];

/* Orange blob + সাদা curved রেখা (স্ক্রিনশটের citrus-style shape) */
const Blob: React.FC = () => (
  <svg viewBox="0 0 300 270" className="w-full h-auto" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="lmBlob" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FF9A45" />
        <stop offset="1" stopColor="#EE6410" />
      </linearGradient>
    </defs>
    <path
      d="M34 128C22 66 84 14 156 20c64 6 126 30 134 100 8 72-52 128-124 132C94 256 46 198 34 128Z"
      fill="url(#lmBlob)"
    />
    <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.92">
      <path d="M60 78C112 92 150 150 150 250" />
      <path d="M118 30C146 80 196 112 286 122" />
      <path d="M40 150C96 150 142 176 196 252" />
      <path d="M204 22C206 84 232 130 270 190" />
    </g>
  </svg>
);

const LiteHero: React.FC = () => {
  const [text, setText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(150);

  useEffect(() => {
    const handleTyping = () => {
      const i = loopNum % ROLES.length;
      const fullText = ROLES[i];
      setText(isDeleting ? fullText.substring(0, text.length - 1) : fullText.substring(0, text.length + 1));
      setTypingSpeed(isDeleting ? 30 : 100);
      if (!isDeleting && text === fullText) {
        setTimeout(() => setIsDeleting(true), 2000);
      } else if (isDeleting && text === '') {
        setIsDeleting(false);
        setLoopNum(loopNum + 1);
      }
    };
    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [text, isDeleting, loopNum, typingSpeed]);

  return (
    <section
      id="home"
      className="relative px-3 pt-3 pb-8 transition-colors duration-300 lm-scope lm-bg"
    >
      <div className="relative mx-auto w-full max-w-[480px] overflow-hidden rounded-[32px] lm-card lm-rise">

        {/* ═══ উপরের peach অংশ ═══ (fixed header এর নিচে 72px জায়গা ছাড়া আছে) */}
        <div className="relative lm-peach h-[372px] overflow-hidden">

          {/* orange blob */}
          <div className="absolute -left-[8%] top-[84px] w-[92%] pointer-events-none">
            <Blob />
          </div>

          {/* ছবি */}
          {HERO_IS_CUTOUT ? (
            <img
              src={HERO_IMG}
              alt="Rahim Saroar Mishu"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="absolute bottom-0 left-[2%] h-[300px] w-auto max-w-none object-contain"
            />
          ) : (
            <div className="absolute bottom-0 left-[6%] h-[250px] w-[56%] overflow-hidden rounded-t-[999px]">
              <img
                src={HERO_IMG}
                alt="Rahim Saroar Mishu"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="object-cover object-top w-full h-full"
              />
            </div>
          )}

          {/* glass stats card */}
          <div className="absolute right-3 bottom-7 w-[43%] min-w-[138px] space-y-3 rounded-[20px] p-3.5 lm-glass">
            {STATS.map((s) => (
              <div key={s.label}>
                <p className="text-[17px] font-bold leading-none lm-ink">{s.value}</p>
                <p className="mt-1 text-[11px] leading-none lm-muted">
                  {s.label} <span aria-hidden="true">{s.emoji}</span>
                </p>
              </div>
            ))}
          </div>

          {/* email chip */}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="absolute left-3 bottom-3 flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-medium lm-glass lm-ink lm-press"
          >
            <span className="grid w-5 h-5 text-white rounded-md place-items-center" style={{ background: '#E5484D' }}>
              <Mail size={11} />
            </span>
            {CONTACT_EMAIL}
          </a>
        </div>

        {/* ═══ নিচের সাদা অংশ ═══ */}
        <div className="px-6 pt-6 pb-7">
          <p className="text-[18px] font-semibold lm-accent">Rahim Saroar</p>

          <h1 className="mt-0.5 text-[28px] font-bold leading-tight lm-ink min-h-[40px]">
            <span className="sr-only">Web Developer, AI Enthusiast and Content Creator</span>
            <span aria-hidden="true">{text}</span>
            <span aria-hidden="true" className="lm-cursor lm-accent">|</span>
          </h1>

          <p className="mt-2 text-[13px] leading-relaxed lm-muted">
            A passionate developer from Bangladesh, building creative digital experiences with{' '}
            <span className="font-semibold lm-accent">Python</span>,{' '}
            <span className="font-semibold lm-accent">React</span> and AI.
          </p>

          <div className="flex flex-wrap items-center mt-6 gap-x-5 gap-y-3">
            <a
              href="#projects"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex h-[46px] items-center rounded-full pl-5 pr-1.5 text-[14px] font-semibold lm-btn lm-press"
            >
              <span>View Projects</span>
              <span className="ml-3 grid h-[34px] w-[34px] place-items-center rounded-full bg-white/20">
                <ArrowRight size={16} />
              </span>
            </a>

            <a
              href="https://www.buymeacoffee.com/rahimsaroar"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-[13px] font-medium leading-tight lm-accent lm-press"
            >
              <span className="grid h-[44px] w-[44px] place-items-center rounded-full lm-btn">
                <Coffee size={18} />
              </span>
              <span>Buy Me<br />a Coffee</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiteHero;