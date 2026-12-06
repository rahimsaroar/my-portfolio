// pages/TradeRecord.tsx — Glass / Navy redesign (রেফারেন্স স্ক্রিনশটের মতো)
// • রিচার্টস সরিয়ে নিজস্ব SVG গ্রাফ: মসৃণ নীল লাইন, ড্যাশড গ্রিড, সাদা-রিং ডট, glass tooltip
// • কার্ডের নিচে নীল আলোর halo (arc), glass segmented control, বড় সংখ্যা + muted unit
// • ডেটা/লজিক (useTrades, timeframe, filter, stats, table) আগের মতোই — শুধু ডিজাইন বদলেছে
// ⚠️ সব CSS এই ফাইলের ভেতরের <style>-এ (`trx-` prefix) — অন্য পেজে প্রভাব ফেলবে না, Tailwind-এর উপরও নির্ভর করে না।

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, type Variants } from 'framer-motion';
import { useTrades } from '../hooks/useTrades';
import Footer from '../components/layout/Footer';   // মূল ওয়েবসাইটের ফুটার (default export না হলে: import { Footer } from ...)

export type TradeDirection = 'Buy' | 'Sell';
export type TradeResult = 'Win' | 'Loss';
export type Timeframe = '1D' | '7D' | '30D' | '1Y' | 'All';
type ResultFilter = 'All' | TradeResult;

export interface TradeStats {
  totalTrades: number;
  winRate: string;
  totalRRGained: string;
}

export interface Trade {
  id: number;
  date: string;
  pair: string;
  direction: TradeDirection;
  result: TradeResult;
  rr: number;
}

interface ChartPoint {
  idx: number;
  rawDate: string;
  formattedDate: string;
  shortDate: string;
  pair: string;
  tradeRR: number;
  cumulativeRR: number;
  isWin: boolean;
}

/* রেফারেন্সের লেবেলের মতো: 24h / Week / Month … */
const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: '1D',  label: '24h' },
  { value: '7D',  label: 'Week' },
  { value: '30D', label: 'Month' },
  { value: '1Y',  label: 'Year' },
  { value: 'All', label: 'All' },
];
const TIMEFRAME_DAYS: Record<Exclude<Timeframe, 'All'>, number> = { '1D': 1, '7D': 7, '30D': 30, '1Y': 365 };
const EASE = [0.16, 1, 0.3, 1] as const;

/* Trade Log: প্রথমে সর্বশেষ ২০টা, "More" চাপলে প্রতিবার আরও ১০টা */
const INITIAL_VISIBLE = 20;
const LOAD_STEP = 10;

/* ⚠️ নিজের আসল লিংক এখানে বসাও */
const EXNESS_URL = 'https://one.exnessonelink.com/a/lf1vnth4dm';
const TELEGRAM_URL = 'https://t.me/+ptA2fnvy6NI1ZmQ9';

const rise: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};
const page: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3, when: 'beforeChildren', staggerChildren: 0.09 } },
};

/* ───────────────────────── helpers ───────────────────────── */
const parseTradeDate = (d: string) => new Date(`${d}T00:00:00`);

function formatFullDate(d: string): string {
  const p = parseTradeDate(d);
  return Number.isNaN(p.getTime()) ? d : p.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}
function formatShortDate(d?: string): string {
  if (!d) return '';
  const p = parseTradeDate(d);
  return Number.isNaN(p.getTime()) ? d : p.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
const fmtNum = (v: number) => Math.abs(v).toFixed(1);
const fmtRR = (v: number) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${fmtNum(v)}RR`;

/* Monotone cubic (Fritsch–Carlson) — overshoot ছাড়া মসৃণ বাঁকা লাইন */
function smoothPath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;
  if (n === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`;
  const dx: number[] = [], m: number[] = [], t: number[] = new Array(n);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x || 1e-6;
    m[i] = (pts[i + 1].y - pts[i].y) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i].x + h},${pts[i].y + t[i] * h} ${pts[i + 1].x - h},${pts[i + 1].y - t[i + 1] * h} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ───────────────────────── Glass chart ───────────────────────── */
const PAD = { top: 26, right: 6, bottom: 34, left: 6 };
const GRID_COLS = 7;
const GRID_ROWS = 3;

const GlassChart: React.FC<{ data: ChartPoint[]; height: number; intro?: boolean }> = ({ data, height, intro = false }) => {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    const innerW = Math.max(width - PAD.left - PAD.right, 10);
    const innerH = height - PAD.top - PAD.bottom;
    const vals = data.map((d) => d.cumulativeRR);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const span = hi - lo;
    lo -= span * 0.12; hi += span * 0.12;
    const n = data.length;
    const pts = data.map((d, i) => ({
      x: PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW),
      y: PAD.top + (1 - (d.cumulativeRR - lo) / (hi - lo)) * innerH,
    }));
    const ticks = Array.from(new Set(
      Array.from({ length: Math.min(4, n) }, (_, i) => Math.round((i * (n - 1)) / Math.max(Math.min(4, n) - 1, 1)))
    ));
    return { innerW, innerH, pts, ticks, path: smoothPath(pts) };
  }, [data, width, height]);

  const active = hover ?? data.length - 1;          // hover নেই → সর্বশেষ পয়েন্ট (রেফারেন্সের মতো সবসময় একটা tooltip দেখা যায়)
  const ap = geo.pts[active];
  const ad = data[active];

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let best = 0, bd = Infinity;
    geo.pts.forEach((p, i) => { const dd = Math.abs(p.x - x); if (dd < bd) { bd = dd; best = i; } });
    setHover(best);
  };

  // tooltip: পয়েন্টের নিচে (caret উপরে); পয়েন্ট নিচের দিকে থাকলে উপরে
  const TW = 150, TH = 84, GAP = 16;
  const below = ap ? ap.y < PAD.top + geo.innerH * 0.55 : true;
  const tx = ap ? Math.min(Math.max(ap.x - TW / 2, 4), Math.max(width - TW - 4, 4)) : 0;
  const ty = ap ? (below ? ap.y + GAP : ap.y - GAP - TH) : 0;
  const caretX = ap ? Math.min(Math.max(ap.x - tx, 20), TW - 20) : TW / 2;
  const up = ad && ad.tradeRR >= 0;

  return (
    <div
      ref={wrapRef}
      className="trx-chart"
      style={{ height }}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setHover(null)}
    >
      {width > 0 && ap && ad && (
        <>
          <svg width={width} height={height} role="img" aria-label="Cumulative RR chart" className="trx-svg">
            <defs>
              <linearGradient id="trxLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2c6df0" />
                <stop offset="1" stopColor="#4a90ff" />
              </linearGradient>
            </defs>

            {/* ড্যাশড গ্রিড */}
            {Array.from({ length: GRID_COLS }, (_, i) => {
              const x = PAD.left + ((i + 0.5) / GRID_COLS) * geo.innerW;
              return <line key={`v${i}`} x1={x} x2={x} y1={PAD.top - 8} y2={PAD.top + geo.innerH} className="trx-grid" />;
            })}
            {Array.from({ length: GRID_ROWS }, (_, i) => {
              const y = PAD.top + ((i + 0.5) / GRID_ROWS) * geo.innerH;
              return <line key={`h${i}`} x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} className="trx-grid" />;
            })}

            {/* baseline */}
            <line x1={PAD.left} x2={width - PAD.right} y1={PAD.top + geo.innerH + 1} y2={PAD.top + geo.innerH + 1} className="trx-baseline" />

            {/* লাইন + marker: পেজ ওপেনে নিচ থেকে উপরে উঠবে */}
            <g className={intro ? 'trx-intro-g' : undefined} style={{ transformOrigin: `0px ${PAD.top + geo.innerH}px` }}>
            {/* glow: SVG filter-এর বদলে নরম মোটা স্ট্রোক (মোবাইল GPU glitch এড়াতে) */}
            <path d={geo.path} fill="none" stroke="#4a90ff" strokeOpacity={0.10} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <path d={geo.path} fill="none" stroke="#4a90ff" strokeOpacity={0.16} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" />
            <path d={geo.path} fill="none" stroke="url(#trxLine)" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" className="trx-line" />

            {/* active marker: সাদা রিং + নীল কেন্দ্র */}
            <circle cx={ap.x} cy={ap.y} r={14} fill="rgba(74,144,255,0.22)" />
            <circle cx={ap.x} cy={ap.y} r={8.5} fill="#fff" />
            <circle cx={ap.x} cy={ap.y} r={4} fill="#2c6df0" />
            </g>

            {/* x-axis labels */}
            {geo.ticks.map((ti, k) => {
              const x = geo.pts[ti].x;
              const anchor = k === 0 ? 'start' : k === geo.ticks.length - 1 && geo.ticks.length > 1 ? 'end' : 'middle';
              return (
                <text key={ti} x={anchor === 'start' ? PAD.left : anchor === 'end' ? width - PAD.right : x}
                  y={height - 6} textAnchor={anchor} className={intro ? 'trx-xlabel trx-fade-late' : 'trx-xlabel'}>
                  {data[ti].shortDate}
                </text>
              );
            })}
          </svg>

          {/* glass tooltip (HTML overlay — লাইনটা ঢেকে দেয়, ঠিক রেফারেন্সের মতো) */}
          <div className={intro ? 'trx-tip trx-fade-late' : 'trx-tip'} style={{ width: TW, left: tx, top: ty }} data-below={below}>
            <i className="trx-tip-caret" style={{ left: caretX, [below ? 'top' : 'bottom']: -6 } as React.CSSProperties} />
            <p className="trx-tip-date">{ad.formattedDate}</p>
            <p className="trx-tip-val"><span>RR</span> {fmtNum(ad.cumulativeRR)}</p>
            <p className="trx-tip-delta" data-neg={!up}>
              {up ? '+' : '−'} {fmtNum(ad.tradeRR)} <span>RR · {ad.pair}</span>
            </p>
          </div>
        </>
      )}
    </div>
  );
};

/* ───────────────────────── Page ───────────────────────── */
/* Back বাটন: পেজ রিলোড ছাড়া সরাসরি হোমে যায় (SPA navigation)।
   - history.pushState + popstate → react-router / অন্য SPA router সঙ্গে সঙ্গে হোম রেন্ডার করে
   - Ctrl/⌘/Shift/মিডল-ক্লিক হলে ব্রাউজারের স্বাভাবিক আচরণ (নতুন ট্যাব) থাকে
   - কোনো কারণে router সাড়া না দিলে (পেজ unmount না হলে) নিরাপদ fallback হিসেবে সাধারণ নেভিগেশন */
const BackLink: React.FC = () => {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const goHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }
    window.scrollTo(0, 0);
    window.setTimeout(() => { if (alive.current) window.location.assign('/'); }, 900);
  };

  return (
    <a href="/" onClick={goHome} className="trx-back" aria-label="Back to home">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span>Back</span>
    </a>
  );
};

/* বাটনের ভেতরে কার্সর/টাচ যেখানে, সেখানে glass-glow আলো ফলো করার জন্য */
const trackGlow = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

const BTN_SPRING = { type: 'spring', stiffness: 380, damping: 22 } as const;

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    <section className="trx-root">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="trx-bg" aria-hidden="true" />
      <BackLink />
      {children}
    </section>
    {/* পেজের সবার শেষে মূল সাইটের ফুটার */}
    <Footer />
  </>
);

const TradeRecord: React.FC = () => {
  const { trades, stats, loading, error } = useTrades();
  const [timeframe, setTimeframe] = useState<Timeframe>('All');
  const [resultFilter, setResultFilter] = useState<ResultFilter>('All');
  const [introDone, setIntroDone] = useState(false);   // শুধু প্রথমবার ওপেনে গ্রাফ animation; পরে timeframe বদলালে আর না
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);   // Trade Log-এ এখন কয়টা দেখাচ্ছে

  useEffect(() => {
    if (loading || error) return;
    const t = window.setTimeout(() => setIntroDone(true), 2200);
    return () => window.clearTimeout(t);
  }, [loading, error]);

  const { chartData, prevTotal } = useMemo(() => {
    const sorted = [...trades].sort((a, b) => parseTradeDate(a.date).getTime() - parseTradeDate(b.date).getTime());
    if (sorted.length === 0) return { chartData: [] as ChartPoint[], prevTotal: null as number | null };

    const latest = parseTradeDate(sorted[sorted.length - 1].date).getTime();
    const day = 24 * 60 * 60 * 1000;
    const inWindow =
      timeframe === 'All'
        ? sorted
        : sorted.filter((t) => parseTradeDate(t.date).getTime() >= latest - TIMEFRAME_DAYS[timeframe] * day);

    let prev: number | null = null;
    if (timeframe !== 'All') {
      const w = TIMEFRAME_DAYS[timeframe] * day;
      const prevTrades = sorted.filter((t) => {
        const ts = parseTradeDate(t.date).getTime();
        return ts >= latest - 2 * w && ts < latest - w;
      });
      if (prevTrades.length) prev = Number(prevTrades.reduce((s, t) => s + t.rr, 0).toFixed(2));
    }

    let run = 0;
    const points: ChartPoint[] = inWindow.map((t, i) => {
      run = Number((run + t.rr).toFixed(2));
      return {
        idx: i, rawDate: t.date, formattedDate: formatFullDate(t.date), shortDate: formatShortDate(t.date),
        pair: t.pair, tradeRR: t.rr, cumulativeRR: run, isWin: t.result === 'Win',
      };
    });
    return { chartData: points, prevTotal: prev };
  }, [timeframe, trades]);

  const periodNetRR = chartData.length ? chartData[chartData.length - 1].cumulativeRR : 0;
  const periodWinRate = chartData.length ? Math.round((chartData.filter((p) => p.isWin).length / chartData.length) * 100) : 0;
  const deltaVsPrev = prevTotal !== null ? periodNetRR - prevTotal : null;

  const tableTrades = useMemo(() => {
    const ordered = [...trades].reverse();
    return resultFilter === 'All' ? ordered : ordered.filter((t) => t.result === resultFilter);
  }, [resultFilter, trades]);

  // tableTrades নতুন (সর্বশেষ) ট্রেড আগে সাজানো — তাই শুরু থেকে কেটে নিলেই "লাস্ট N টা" পাওয়া যায়
  const visibleTrades = useMemo(() => tableTrades.slice(0, visibleCount), [tableTrades, visibleCount]);
  const remaining = Math.max(tableTrades.length - visibleTrades.length, 0);

  const bestTrade = useMemo(() => (trades.length ? Math.max(...trades.map((t) => t.rr)) : 0), [trades]);
  const filterOptions: ResultFilter[] = ['All', 'Win', 'Loss'];

  if (loading || error) {
    return (
      <Shell>
        <div className="trx-center">
          <p className="trx-muted">{error ? `Trade data load করা যায়নি: ${error}` : 'Loading trades...'}</p>
        </div>
      </Shell>
    );
  }

  const deltaPositive = deltaVsPrev === null ? true : deltaVsPrev >= 0;

  return (
    <MotionConfig reducedMotion="user">
      <Shell>
        <motion.div variants={page} initial="hidden" animate="visible" className="trx-wrap">

          {/* Header */}
          <motion.header variants={rise} className="trx-header">
            <h1>Verified Trade Record</h1>
            <p>Transparency is our core value. View every trade we take, verified and tracked.</p>
          </motion.header>

          {/* CTA বাটন — hover/touch-এ liquid-glass animation */}
          <motion.div variants={rise} className="trx-cta">
            <motion.a
              href={EXNESS_URL} target="_blank" rel="noopener noreferrer" className="trx-btn trx-btn-primary"
              onPointerMove={trackGlow} onPointerDown={trackGlow}
              whileHover={{ y: -4, scale: 1.04 }} whileTap={{ y: 0, scale: 0.94 }} transition={BTN_SPRING}
            >
              <span className="trx-btn-in">Trade in Exness</span>
            </motion.a>
            <motion.a
              href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="trx-btn trx-btn-ghost"
              onPointerMove={trackGlow} onPointerDown={trackGlow}
              whileHover={{ y: -4, scale: 1.04 }} whileTap={{ y: 0, scale: 0.94 }} transition={BTN_SPRING}
            >
              <span className="trx-btn-in">
                <svg className="trx-plane" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
                Join My Telegram Channel
              </span>
            </motion.a>
          </motion.div>

          {/* ───── Hero glass card (রেফারেন্স) ───── */}
          <motion.div variants={rise} className="trx-hero">
            <div className="trx-halo" aria-hidden="true"><span /></div>

            <div className="trx-card">
              <div className="trx-card-top">
                <motion.div key={`big-${timeframe}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }} className="trx-big">
                  <span className="trx-big-num" data-neg={periodNetRR < 0}>
                    {periodNetRR < 0 ? '−' : ''}{fmtNum(periodNetRR)}
                  </span>
                  <span className="trx-big-unit">RR</span>
                </motion.div>

                <div className="trx-compare">
                  <p>{deltaVsPrev !== null ? 'Compared to previous period' : 'Win rate this period'}</p>
                  <p className="trx-compare-val">
                    {deltaVsPrev !== null ? (
                      <>
                        <b data-neg={!deltaPositive}>{deltaPositive ? '+' : '-'}</b>
                        <em>{fmtNum(deltaVsPrev)}</em>
                        <span>RR</span>
                      </>
                    ) : (
                      <>
                        <b>+</b>
                        <em>{periodWinRate}</em>
                        <span>%</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* glass segmented control */}
              <div role="group" aria-label="Chart timeframe filter" className="trx-seg" style={{ gridTemplateColumns: `repeat(${TIMEFRAMES.length}, 1fr)` }}>
                {TIMEFRAMES.map(({ value, label }) => {
                  const on = timeframe === value;
                  return (
                    <button key={value} type="button" aria-pressed={on} onClick={() => setTimeframe(value)} className="trx-seg-btn" data-on={on}>
                      {on && <motion.span layoutId="trxSegPill" transition={{ duration: 0.25, ease: EASE }} className="trx-seg-pill" />}
                      <span className="trx-seg-lbl">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* chart */}
              <AnimatePresence mode="wait">
                <motion.div key={timeframe} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  {chartData.length === 0 ? (
                    <div className="trx-empty">
                      <p className="trx-muted">No trades recorded in this timeframe.</p>
                      <button type="button" onClick={() => setTimeframe('All')} className="trx-ghost">View All Time</button>
                    </div>
                  ) : (
                    <GlassChart data={chartData} height={300} intro={!introDone} />
                  )}
                </motion.div>
              </AnimatePresence>

              {/* footer row */}
              <div className="trx-card-foot">
                <div>
                  <p className="trx-muted-sm">Total RR gained</p>
                  <p className="trx-foot-val">
                    <span>RR</span> {stats.totalRRGained.replace(/RR/i, '').trim()}
                    <i aria-hidden="true">↗</i>
                  </p>
                </div>
                <div className="trx-foot-right">
                  <span className="trx-q" aria-hidden="true">✓</span>
                  <span>Verified record</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ───── Stat tiles ───── */}
          <motion.div variants={rise} className="trx-stats">
            {[
              { label: 'Total Trades', value: stats.totalTrades.toString() },
              { label: 'Win Rate', value: stats.winRate },
              { label: 'Best Trade', value: fmtRR(bestTrade) },
            ].map((s) => (
              <div key={s.label} className="trx-tile">
                <p className="trx-muted-sm">{s.label}</p>
                <p className="trx-tile-val">{s.value}</p>
              </div>
            ))}
          </motion.div>

          {/* ───── Trade log ───── */}
          <motion.div variants={rise} className="trx-log">
            <div className="trx-log-head">
              <div className="trx-log-title">
                <h2>Trade Log</h2>
                <span>{tableTrades.length} {tableTrades.length === 1 ? 'entry' : 'entries'}</span>
              </div>
              <div role="group" aria-label="Filter trades by result" className="trx-seg trx-seg-sm" style={{ gridTemplateColumns: 'repeat(3, auto)' }}>
                {filterOptions.map((o) => {
                  const on = resultFilter === o;
                  return (
                    <button key={o} type="button" aria-pressed={on} onClick={() => { setResultFilter(o); setVisibleCount(INITIAL_VISIBLE); }} className="trx-seg-btn" data-on={on}>
                      {on && <motion.span layoutId="trxFilterPill" transition={{ duration: 0.22, ease: EASE }} className="trx-seg-pill" />}
                      <span className="trx-seg-lbl">{o === 'All' ? 'All Trades' : `${o}s`}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="trx-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="trx-w-id">#</th><th>Date</th><th>Pair</th><th>Direction</th><th>Result</th><th className="trx-r">RR</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTrades.map((t) => (
                    <tr key={t.id}>
                      <td className="trx-mono trx-muted">{t.id}</td>
                      <td className="trx-mono trx-muted nowrap">{formatFullDate(t.date)}</td>
                      <td className="nowrap trx-strong">{t.pair}</td>
                      <td className="nowrap" data-tone={t.direction === 'Buy' ? 'up' : 'down'}>{t.direction}</td>
                      <td className="nowrap" data-tone={t.result === 'Win' ? 'up' : 'down'}>{t.result}</td>
                      <td className="trx-mono trx-r nowrap trx-strong" data-tone={t.rr >= 0 ? 'up' : 'down'}>{fmtRR(t.rr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* More: না চাপলে শুধু সর্বশেষ ২০টা; চাপলে আরও ১০টা — সব শেষ হলে বাটন চলে যায় */}
            {tableTrades.length > INITIAL_VISIBLE && (
              <div className="trx-more-wrap">
                <span className="trx-more-count">Showing {visibleTrades.length} of {tableTrades.length}</span>
                {remaining > 0 && (
                  <button type="button" className="trx-more" onClick={() => setVisibleCount((c) => c + LOAD_STEP)}>
                    More
                    <span className="trx-more-n">+{Math.min(LOAD_STEP, remaining)}</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      </Shell>
    </MotionConfig>
  );
};

export default TradeRecord;

/* ───────────────────────── Styles ───────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');

.trx-root{
  --bg:#020a1b; --ink:#eaf1ff; --mute:#7f93b8; --mute2:#5d7298;
  --blue:#2f7bff; --blue-hi:#5ea0ff; --cyan:#7ad7ff;
  --up:#4ade9d; --down:#ff6b5e;
  --line:rgba(120,160,235,.16);
  position:relative; isolation:isolate; min-height:100vh; overflow-x:clip;
  padding:56px 16px 80px; color:var(--ink);
  font-family:'Outfit','Poppins',system-ui,sans-serif;
}
.trx-root *{box-sizing:border-box}
.trx-bg{
  position:fixed; inset:0; z-index:-1; pointer-events:none;
  background:
    radial-gradient(1000px 520px at 50% -8%, rgba(36,86,190,.28), transparent 65%),
    linear-gradient(180deg,#030d22 0%, #020a1b 55%, #020816 100%);
}
/* ব্যাকগ্রাউন্ড গ্রিড লাইন */
.trx-bg::before{
  content:''; position:absolute; inset:0;
  background-image:
    linear-gradient(rgba(120,160,235,.09) 1px, transparent 1px),
    linear-gradient(90deg, rgba(120,160,235,.09) 1px, transparent 1px);
  background-size:56px 56px;
  -webkit-mask-image:radial-gradient(ellipse 85% 75% at 50% 35%, #000 25%, transparent 100%);
  mask-image:radial-gradient(ellipse 85% 75% at 50% 35%, #000 25%, transparent 100%);
}
.trx-wrap{max-width:880px; margin:0 auto; display:flex; flex-direction:column; gap:28px; position:relative; z-index:1}
.trx-muted{color:var(--mute)} .trx-muted-sm{color:var(--mute); font-size:14px; margin:0}
.trx-center{min-height:70vh; display:grid; place-items:center}

/* header */
.trx-header{text-align:center}
.trx-header h1{margin:0 auto; width:fit-content; max-width:100%; font-size:clamp(32px,6.4vw,58px); font-weight:800;
  letter-spacing:-.035em; line-height:1.1;
  background:linear-gradient(90deg,#ffffff 0%,#d6eaff 22%,#82bfff 50%,#4a95ff 76%,#2f6df0 100%);
  -webkit-background-clip:text; background-clip:text; color:transparent; -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 6px 26px rgba(60,130,255,.38))}
.trx-header p{margin:10px auto 0; max-width:520px; color:var(--mute); font-size:15px; line-height:1.6}

/* back button */
.trx-back{position:absolute; top:18px; left:16px; z-index:5; display:inline-flex; align-items:center; gap:6px;
  padding:9px 16px 9px 11px; border-radius:999px; color:#dbe7ff; text-decoration:none;
  font:500 15px/1 'Outfit','Poppins',sans-serif;
  background:rgba(8,24,56,.55); border:1px solid rgba(120,165,240,.25);
  -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);
  animation:trxFade .6s ease both}
.trx-back:focus-visible,.trx-btn:focus-visible{outline:2px solid var(--blue-hi); outline-offset:2px}

/* CTA buttons — liquid glass hover / touch effects */
.trx-cta{display:flex; justify-content:center; gap:14px; flex-wrap:wrap}
.trx-btn{--mx:50%; --my:50%; position:relative; isolation:isolate; overflow:hidden; display:inline-flex; align-items:center; justify-content:center;
  padding:14px 26px; border-radius:16px; text-decoration:none; cursor:pointer; color:#fff;
  font:600 16px/1 'Outfit','Poppins',sans-serif; -webkit-tap-highlight-color:transparent; will-change:transform;
  transition:box-shadow .35s ease, border-color .35s ease, background .35s ease, color .3s ease}
.trx-btn-in{position:relative; z-index:2; display:inline-flex; align-items:center; justify-content:center; gap:10px}
.trx-btn-primary{background:linear-gradient(180deg,#2f7bff,#1f5fdc); border:1px solid rgba(150,195,255,.45)}
.trx-btn-ghost{background:rgba(8,24,56,.55); border:1px solid rgba(120,165,240,.30); color:#dbe7ff;
  -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px)}

/* কার্সর/টাচ ফলো করা আলো */
.trx-btn::after{content:''; position:absolute; inset:0; z-index:1; border-radius:inherit; pointer-events:none; opacity:0;
  background:radial-gradient(140px circle at var(--mx) var(--my), rgba(255,255,255,.34), rgba(140,190,255,.14) 45%, transparent 70%);
  transition:opacity .3s ease}
/* আলোর রেখা ঝিলিক দিয়ে পার হয়ে যায় */
.trx-btn::before{content:''; position:absolute; top:-25%; bottom:-25%; left:0; width:45%; z-index:1; pointer-events:none; opacity:0;
  background:linear-gradient(100deg, transparent, rgba(255,255,255,.55), transparent);
  transform:translateX(-160%) skewX(-18deg)}
@keyframes trxShine{
  0%{transform:translateX(-160%) skewX(-18deg); opacity:0}
  20%{opacity:1}
  100%{transform:translateX(320%) skewX(-18deg); opacity:0}
}
.trx-plane{transition:transform .4s cubic-bezier(.16,1,.3,1)}

/* টাচ + মাউস প্রেস */
.trx-btn:active::after{opacity:1}
.trx-btn:active::before{animation:trxShine .8s ease}
.trx-btn-ghost:active .trx-plane{transform:translate(3px,-3px) rotate(8deg)}

/* শুধু মাউস/ট্র্যাকপ্যাড ডিভাইসে hover (টাচে sticky hover এড়াতে) */
@media (hover:hover){
  .trx-btn:hover::after{opacity:1}
  .trx-btn:hover::before{animation:trxShine .9s ease}
  .trx-btn-primary:hover{border-color:rgba(190,220,255,.75);
    box-shadow:0 16px 36px -10px rgba(47,123,255,.9), 0 0 0 1px rgba(170,210,255,.30), inset 0 1px 0 rgba(255,255,255,.38)}
  .trx-btn-ghost:hover{color:#fff; background:rgba(20,52,112,.68); border-color:rgba(150,195,255,.60);
    box-shadow:0 16px 36px -12px rgba(50,110,240,.65), inset 0 1px 0 rgba(255,255,255,.20)}
  .trx-btn-ghost:hover .trx-plane{transform:translate(3px,-3px) rotate(8deg)}
}
.trx-btn-primary:active{box-shadow:0 8px 20px -8px rgba(47,123,255,.9), inset 0 1px 0 rgba(255,255,255,.30)}
.trx-btn-ghost:active{background:rgba(20,52,112,.68); border-color:rgba(150,195,255,.60)}

/* page-open animations */
@keyframes trxFade{from{opacity:0}to{opacity:1}}
@keyframes trxRise{from{transform:scaleY(0); opacity:0}to{transform:scaleY(1); opacity:1}}
.trx-intro-g{transform-box:view-box; animation:trxRise 1.2s cubic-bezier(.16,1,.3,1) .35s both}
.trx-fade-late{animation:trxFade .6s ease 1.1s both}

/* hero + halo */
.trx-hero{position:relative; z-index:1; padding-bottom:6px}
/* গোল halo-র কালো ডিস্ক কার্ডের নিচে নেমে আসে — Stat tiles আর Trade Log যেন সবসময় তার উপরে থাকে */
.trx-stats,.trx-log{position:relative; z-index:2}
.trx-halo{position:absolute; left:-45%; right:-45%; top:40%; bottom:-340px; overflow:hidden; z-index:0; pointer-events:none;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 14%,#000 78%,transparent 100%);
  mask-image:linear-gradient(to bottom,transparent 0,#000 14%,#000 78%,transparent 100%)}
.trx-halo span{position:absolute; left:50%; top:22%; width:84%; aspect-ratio:1; transform:translateX(-50%); border-radius:50%;
  background:radial-gradient(closest-side, #020a1b 80%, rgba(30,70,170,.6) 93%, transparent 100%);
  box-shadow:
    0 -2px 4px rgba(255,255,255,1),
    0 -10px 22px rgba(205,225,255,.95),
    0 -30px 60px rgba(110,160,255,.85),
    0 -80px 150px rgba(50,100,255,.6),
    inset 0 28px 70px rgba(90,140,255,.45)}

.trx-card{
  position:relative; z-index:1; overflow:hidden; border-radius:36px; padding:28px 24px 24px;
  background:
    radial-gradient(120% 70% at 50% 108%, rgba(70,120,235,.55), rgba(40,80,190,.18) 45%, transparent 70%),
    linear-gradient(180deg, rgba(18,44,92,.66), rgba(8,22,52,.62));
  border:1px solid rgba(130,175,255,.20);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 40px rgba(60,110,230,.10), 0 40px 90px -30px rgba(0,0,0,.8);
  -webkit-backdrop-filter:blur(22px) saturate(140%); backdrop-filter:blur(22px) saturate(140%);
}
.trx-card-top{display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap}
.trx-big{display:flex; align-items:baseline; gap:10px}
.trx-big-num{font-size:clamp(44px,9vw,66px); font-weight:400; letter-spacing:-.045em; line-height:1; color:#f4f8ff}
.trx-big-num[data-neg="true"]{color:#ffb4ab}
.trx-big-unit{font-size:clamp(24px,5vw,38px); font-weight:400; color:#6f84ad}
.trx-compare{text-align:right; margin-left:auto}
.trx-compare p{margin:0; color:var(--mute); font-size:15px}
.trx-compare-val{margin-top:8px!important; display:flex; justify-content:flex-end; align-items:baseline; gap:6px; font-size:19px}
.trx-compare-val b{color:var(--blue-hi); font-weight:500}
.trx-compare-val b[data-neg="true"]{color:var(--down)}
.trx-compare-val em{font-style:normal; color:#fff; font-weight:500}
.trx-compare-val span{color:#6f84ad}

/* glass segmented control */
.trx-seg{display:grid; position:relative; margin-top:26px; padding:5px; gap:2px; border-radius:20px;
  background:rgba(6,20,48,.45); border:1px solid rgba(110,155,235,.22);
  box-shadow: inset 0 2px 8px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.02)}
.trx-seg-btn{position:relative; border:0; background:transparent; cursor:pointer; padding:13px 8px; border-radius:15px;
  color:#7f93b8; font:500 17px/1 'Outfit','Poppins',sans-serif; transition:color .15s}
.trx-seg-btn:hover{color:#c6d6f5}
.trx-seg-btn[data-on="true"]{color:#fff; font-weight:600}
.trx-seg-btn:focus-visible{outline:2px solid var(--blue-hi); outline-offset:2px}
.trx-seg-lbl{position:relative; z-index:1}
.trx-seg-btn .trx-seg-pill{position:absolute; inset:0; z-index:0; border-radius:15px;
  background:linear-gradient(180deg,#17427f,#102f61); border:1px solid rgba(120,170,255,.32);
  box-shadow:0 8px 20px -8px rgba(30,90,220,.7), inset 0 1px 0 rgba(255,255,255,.14)}
.trx-seg-sm{margin-top:0; padding:4px; border-radius:14px}
.trx-seg-sm .trx-seg-btn{padding:8px 14px; font-size:13px; border-radius:10px}
.trx-seg-sm .trx-seg-btn .trx-seg-pill{border-radius:10px}

/* chart */
.trx-chart{position:relative; margin-top:22px; touch-action:pan-y; user-select:none; -webkit-user-select:none}
.trx-svg{display:block; overflow:visible}
.trx-grid{stroke:rgba(130,170,240,.16); stroke-width:1; stroke-dasharray:3 7}
.trx-baseline{stroke:rgba(130,170,240,.22); stroke-width:1}
.trx-xlabel{fill:#7488ad; font:500 14px 'Outfit','Poppins',sans-serif}

/* glass tooltip */
.trx-tip{position:absolute; border-radius:20px; padding:13px 15px 12px; pointer-events:none; z-index:3;
  background:linear-gradient(160deg,#21509a 0%, #153a78 55%, #0f2b5c 100%);
  border:1px solid rgba(140,185,255,.30);
  box-shadow:0 18px 36px -12px rgba(10,40,120,.9), inset 0 1px 0 rgba(255,255,255,.18);
  transition:left .12s ease-out, top .12s ease-out}
.trx-tip-caret{position:absolute; width:12px; height:12px; transform:translateX(-50%) rotate(45deg);
  background:#21509a; border-left:1px solid rgba(140,185,255,.30); border-top:1px solid rgba(140,185,255,.30)}
.trx-tip[data-below="false"] .trx-tip-caret{background:#0f2b5c; border:0; border-right:1px solid rgba(140,185,255,.30); border-bottom:1px solid rgba(140,185,255,.30)}
.trx-tip p{margin:0}
.trx-tip-date{color:var(--cyan); font-size:15px; font-weight:500}
.trx-tip-val{margin-top:10px!important; font-size:23px; letter-spacing:-.03em; color:#fff; line-height:1}
.trx-tip-val span{color:#8fa6d4; font-size:17px; margin-right:2px}
.trx-tip-delta{margin-top:8px!important; font-size:14px; color:#6fb0ff}
.trx-tip-delta[data-neg="true"]{color:#ff8f84}
.trx-tip-delta span{color:#8fa6d4; font-size:12px}

.trx-empty{height:300px; display:grid; place-content:center; justify-items:center; gap:12px}
.trx-ghost{cursor:pointer; padding:8px 16px; border-radius:12px; color:var(--blue-hi); background:rgba(8,24,56,.6); border:1px solid var(--line); font:500 13px 'Outfit',sans-serif}

/* card footer */
.trx-card-foot{display:flex; justify-content:space-between; align-items:flex-end; gap:16px; margin-top:18px; padding-top:6px}
.trx-foot-val{margin:4px 0 0; font-size:27px; letter-spacing:-.04em; color:#f1f6ff; display:flex; align-items:baseline; gap:6px}
.trx-foot-val span{color:#7f93b8}
.trx-foot-val i{font-style:normal; color:var(--blue); font-size:18px; margin-left:4px}
.trx-foot-right{display:flex; align-items:center; gap:10px; color:#f1f6ff; font-size:15px; font-weight:600; padding-bottom:4px}
.trx-q{display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:rgba(160,185,230,.35); color:#0b1d42; font-weight:700; font-size:16px}

/* stat tiles */
.trx-stats{display:grid; grid-template-columns:repeat(3,1fr); gap:14px}
.trx-tile{border-radius:24px; padding:18px 18px 20px;
  background:linear-gradient(180deg, rgba(16,40,86,.55), rgba(8,22,52,.5));
  border:1px solid rgba(120,165,240,.16); box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.trx-tile-val{margin:8px 0 0; font-size:clamp(22px,4.4vw,32px); letter-spacing:-.03em; font-weight:500; color:#f2f7ff}

/* trade log */
.trx-log{border-radius:28px; overflow:hidden;
  background:linear-gradient(180deg, rgba(14,36,78,.55), rgba(7,20,48,.55));
  border:1px solid rgba(120,165,240,.16); box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.trx-log-head{display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:16px 20px; border-bottom:1px solid var(--line)}
.trx-log-title{display:flex; align-items:baseline; gap:10px}
.trx-log-title h2{margin:0; font-size:18px; font-weight:600}
.trx-log-title span{color:var(--mute); font-size:13px}
.trx-table-wrap{overflow-x:auto}
.trx-log table{width:100%; min-width:620px; border-collapse:collapse; text-align:left; font-size:14px}
.trx-log th{padding:13px 16px; color:var(--mute); font-weight:500; font-size:13px; border-bottom:1px solid var(--line)}
.trx-log td{padding:15px 16px; border-bottom:1px solid rgba(120,165,240,.08)}
.trx-log th:first-child,.trx-log td:first-child{padding-left:22px} .trx-log th:last-child,.trx-log td:last-child{padding-right:22px}
.trx-log tbody tr{transition:background .15s} .trx-log tbody tr:hover{background:rgba(70,120,230,.08)}
/* More বাটন + নতুন row-এর fade-in */
.trx-log tbody tr{animation:trxFade .35s ease both}
.trx-more-wrap{display:flex; flex-direction:column; align-items:center; gap:12px; padding:18px 16px 20px; border-top:1px solid var(--line)}
.trx-more-count{color:var(--mute); font-size:13px}
.trx-more{display:inline-flex; align-items:center; gap:10px; cursor:pointer; padding:12px 28px; border-radius:14px; color:#dbe7ff;
  font:600 15px/1 'Outfit','Poppins',sans-serif; background:rgba(8,24,56,.6); border:1px solid rgba(120,165,240,.30);
  -webkit-tap-highlight-color:transparent; transition:background .25s ease, border-color .25s ease, box-shadow .25s ease, transform .2s ease}
.trx-more-n{padding:3px 8px; border-radius:999px; font-size:12px; font-weight:600; color:var(--blue-hi); background:rgba(47,123,255,.16)}
.trx-more:focus-visible{outline:2px solid var(--blue-hi); outline-offset:2px}
.trx-more:active{transform:scale(.96); background:rgba(20,52,112,.68); border-color:rgba(150,195,255,.60)}
@media (hover:hover){
  .trx-more:hover{color:#fff; background:rgba(20,52,112,.68); border-color:rgba(150,195,255,.60); box-shadow:0 12px 28px -12px rgba(50,110,240,.65)}
}
.trx-w-id{width:56px} .trx-r{text-align:right} .nowrap{white-space:nowrap}
.trx-mono{font-variant-numeric:tabular-nums; font-feature-settings:'tnum'}
.trx-strong{color:#f1f6ff; font-weight:500}
[data-tone="up"]{color:var(--up)} [data-tone="down"]{color:var(--down)}

@media (max-width:640px){
  .trx-root{padding:36px 12px 64px}
  .trx-card{border-radius:30px; padding:22px 16px 18px}
  .trx-compare{margin-left:0; text-align:left}
  .trx-compare-val{justify-content:flex-start}
  .trx-seg-btn{font-size:14px; padding:11px 2px}
  .trx-stats{grid-template-columns:1fr}
  .trx-back{top:12px; left:12px}
  .trx-cta{flex-direction:column}
  .trx-btn{width:100%}
  .trx-halo{left:-70%; right:-70%; top:46%}
  .trx-halo span{width:92%}
}
/* টাচ ডিভাইস (ফোন/ট্যাবলেট): backdrop-filter + অ্যানিমেটেড parent মিলে Chrome-এ গ্রাফের বাম পাশে glitch box তৈরি করত।
   তাই এখানে blur বাদ, বদলে ব্যাকগ্রাউন্ড একটু ঘন — দেখতে প্রায় একই থাকে। */
@media (hover:none) and (pointer:coarse){
  .trx-card{
    -webkit-backdrop-filter:none; backdrop-filter:none;
    background:
      radial-gradient(120% 70% at 50% 108%, rgba(70,120,235,.55), rgba(40,80,190,.18) 45%, transparent 70%),
      linear-gradient(180deg, rgba(16,40,84,.88), rgba(7,20,48,.86));
    transform:translateZ(0);
  }
  .trx-chart{transform:translateZ(0)}
}
@media (prefers-reduced-motion:reduce){ .trx-tip{transition:none} .trx-intro-g,.trx-fade-late,.trx-back{animation:none} .trx-btn::before,.trx-btn:hover::before,.trx-btn:active::before{animation:none!important} .trx-plane{transition:none} .trx-log tbody tr{animation:none} .trx-more{transition:none} }
`;