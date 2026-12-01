import React, { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, type Variants } from 'framer-motion';
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTrades } from '../hooks/useTrades';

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
  pair: string;
  tradeRR: number;
  cumulativeRR: number;
  isWin: boolean;
  prevRR?: number;
}

const TIMEFRAMES: Timeframe[] = ['1D', '7D', '30D', '1Y', 'All'];
const TITLE_WORDS = ['Verified', 'Trade', 'Record'];
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const pageContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, when: 'beforeChildren', staggerChildren: 0.08 },
  },
};

const headerWrapperVariants: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT_EXPO },
  },
};

const titleContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const titleWordVariants: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.5, ease: EASE_OUT_EXPO },
  },
};

const subtitleVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: 0.25, ease: EASE_OUT_EXPO },
  },
};

const statsGridVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, staggerChildren: 0.08, ease: EASE_OUT_EXPO },
  },
};

const statCardVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.42, ease: EASE_OUT_EXPO },
  },
};

const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT_EXPO },
  },
};

const TIMEFRAME_DAYS: Record<Exclude<Timeframe, 'All'>, number> = {
  '1D': 1,
  '7D': 7,
  '30D': 30,
  '1Y': 365,
};

function parseTradeDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`);
}

function formatFullDate(dateStr: string): string {
  const parsed = parseTradeDate(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function formatRR(value: number): string {
  const formatted = Math.abs(value).toFixed(1);
  if (value > 0) return `+${formatted}RR`;
  if (value < 0) return `-${formatted}RR`;
  return '0.0RR';
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parsed = parseTradeDate(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    .toUpperCase();
}

const EndPill: React.FC<{ x: number; y: number; text: string; muted?: boolean }> = ({
  x,
  y,
  text,
  muted,
}) => (
  <g transform={`translate(${x + 14}, ${y})`} opacity={0}>
    <animate attributeName="opacity" from="0" to="1" begin="0.6s" dur="0.4s" fill="freeze" />
    <rect
      x={0}
      y={-11}
      width={56}
      height={22}
      rx={11}
      fill={muted ? 'rgba(255,255,255,0.03)' : 'rgba(34,197,94,0.14)'}
      stroke={muted ? '#6b6b6b' : '#22c55e'}
      strokeWidth={1.5}
      strokeDasharray={muted ? '3 3' : undefined}
    />
    <text
      x={28}
      y={3.5}
      textAnchor="middle"
      fontSize={10}
      fontWeight={600}
      letterSpacing="0.08em"
      fill="#ffffff"
    >
      {text}
    </text>
  </g>
);

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;
  const isPositiveTrade = point.tradeRR >= 0;
  const isPositiveCumulative = point.cumulativeRR >= 0;

  return (
    <div className="bg-[#0a0a0a]/95 border border-green-500/30 rounded-xl px-4 py-3 shadow-[0_12px_40px_-12px_rgba(34,197,94,0.35)]">
      <div className="flex items-center justify-between gap-4 text-xs text-gray-400 mb-1.5">
        <span className="font-mono tabular-nums">{point.formattedDate}</span>
        <span className="font-medium text-white">{point.pair}</span>
      </div>
      <div className="flex items-baseline justify-between gap-6">
        <span className="text-xs text-gray-400">Cumulative RR</span>
        <span
          className={`text-sm font-semibold font-mono tabular-nums ${
            isPositiveCumulative ? 'text-green-500' : 'text-red-500'
          }`}
        >
          {formatRR(point.cumulativeRR)}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-6 mt-0.5">
        <span className="text-xs text-gray-400">Trade Result</span>
        <span
          className={`text-xs font-medium font-mono tabular-nums ${
            isPositiveTrade ? 'text-green-500' : 'text-red-500'
          }`}
        >
          {formatRR(point.tradeRR)}
        </span>
      </div>
    </div>
  );
};

const TradingBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-[#0a0a0a] pointer-events-none select-none"
    >
      {/* Slowly panning trading chart grid (seamless 48px tile shift) */}
      <motion.div
        animate={{ x: [0, -48], y: [0, -48] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        className="absolute -inset-[96px] bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      {/* Subtle emerald ambient horizon glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_0%,rgba(34,197,94,0.075),transparent_70%)]" />

      {/* Abstract primary moving-average / price-action curve */}
      <motion.svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        animate={{ x: [0, 80, 0], y: [0, -22, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-y-0 -left-[15%] w-[130%] h-full opacity-90"
      >
        <defs>
          <linearGradient id="tradeLineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
          </linearGradient>
          <filter id="tradeLineGlow" x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          d="M 0 650 C 180 610, 290 670, 440 540 C 590 410, 710 490, 880 390 C 1050 290, 1180 360, 1340 245 C 1445 170, 1525 195, 1600 140 L 1600 900 L 0 900 Z"
          fill="url(#tradeLineFill)"
        />
        <path
          d="M 0 650 C 180 610, 290 670, 440 540 C 590 410, 710 490, 880 390 C 1050 290, 1180 360, 1340 245 C 1445 170, 1525 195, 1600 140"
          fill="none"
          stroke="#22c55e"
          strokeWidth="2"
          strokeOpacity="0.10"
          filter="url(#tradeLineGlow)"
        />
      </motion.svg>

      {/* Secondary slower moving-average curve */}
      <motion.svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        animate={{ x: [0, -70, 0], y: [0, 20, 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-y-0 -left-[15%] w-[130%] h-full opacity-80"
      >
        <path
          d="M 0 740 C 220 710, 360 620, 560 640 C 760 660, 910 520, 1100 500 C 1290 480, 1420 385, 1600 330"
          fill="none"
          stroke="#22c55e"
          strokeWidth="1.5"
          strokeOpacity="0.07"
          strokeDasharray="6 10"
        />
      </motion.svg>

      {/* Soft dark vignette so edges dissolve naturally into #0a0a0a */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_25%,#0a0a0a_95%)]" />
    </div>
  );
};

const TradeRecord: React.FC = () => {
  const { trades, stats, loading, error } = useTrades();
  const [timeframe, setTimeframe] = useState<Timeframe>('All');
  const [resultFilter, setResultFilter] = useState<ResultFilter>('All');

  const { chartData, prevTotal, prevCount } = useMemo(() => {
    const sortedTrades = [...trades].sort(
      (a, b) => parseTradeDate(a.date).getTime() - parseTradeDate(b.date).getTime()
    );

    if (sortedTrades.length === 0) {
      return { chartData: [] as ChartPoint[], prevTotal: null as number | null, prevCount: 0 };
    }

    // Timeframe window latest trade date থেকে পিছনে গোনা হয়।
    const latestTradeTime = parseTradeDate(
      sortedTrades[sortedTrades.length - 1].date
    ).getTime();

    const msPerDay = 24 * 60 * 60 * 1000;
    const timeframeTrades =
      timeframe === 'All'
        ? sortedTrades
        : sortedTrades.filter((trade) => {
            const tradeTime = parseTradeDate(trade.date).getTime();
            const cutoffTime = latestTradeTime - TIMEFRAME_DAYS[timeframe] * msPerDay;
            return tradeTime >= cutoffTime;
          });

    // আগের সমান সময়ের (previous period) ট্রেড — ডটেড লাইনের জন্য ('All'-এ নেই)
    let prevCumulative: number[] = [];
    if (timeframe !== 'All') {
      const windowMs = TIMEFRAME_DAYS[timeframe] * msPerDay;
      let run = 0;
      prevCumulative = sortedTrades
        .filter((trade) => {
          const t = parseTradeDate(trade.date).getTime();
          return t >= latestTradeTime - 2 * windowMs && t < latestTradeTime - windowMs;
        })
        .map((trade) => {
          run = Number((run + trade.rr).toFixed(2));
          return run;
        });
    }

    let runningTotal = 0;
    const points: ChartPoint[] = timeframeTrades.map((trade, i) => {
      runningTotal = Number((runningTotal + trade.rr).toFixed(2));
      return {
        idx: i,
        rawDate: trade.date,
        formattedDate: formatFullDate(trade.date),
        pair: trade.pair,
        tradeRR: trade.rr,
        cumulativeRR: runningTotal,
        isWin: trade.result === 'Win',
        prevRR: prevCumulative[i],
      };
    });

    return {
      chartData: points,
      prevTotal: prevCumulative.length > 0 ? prevCumulative[prevCumulative.length - 1] : null,
      prevCount: prevCumulative.length,
    };
  }, [timeframe, trades]);

  const periodNetRR =
    chartData.length > 0 ? chartData[chartData.length - 1].cumulativeRR : 0;
  const periodWinRate =
    chartData.length > 0
      ? Math.round((chartData.filter((p) => p.isWin).length / chartData.length) * 100)
      : 0;
  const deltaVsPrev = prevTotal !== null ? periodNetRR - prevTotal : null;

  // X-axis-এ ~6টা সমান দূরত্বের তারিখ লেবেল
  const xTicks = useMemo(() => {
    const n = chartData.length;
    if (n <= 1) return [0];
    const count = Math.min(6, n);
    return Array.from(
      new Set(Array.from({ length: count }, (_, i) => Math.round((i * (n - 1)) / (count - 1))))
    );
  }, [chartData]);

  // কিছু পয়েন্টে ফাঁপা ডট, শেষ পয়েন্টে ভরাট ডট (রেফারেন্স ডিজাইনের মতো)
  const dotStep = Math.max(1, Math.floor(chartData.length / 6));
  const lastIdx = chartData.length - 1;
  const pillLabel =
    (targetIdx: number, text: string, muted = false) =>
    (p: { x?: number | string; y?: number | string; index?: number }) => {
      const x = Number(p.x);
      const y = Number(p.y);
      if (p.index !== targetIdx || Number.isNaN(x) || Number.isNaN(y)) {
        return <g key={`pill-empty-${p.index}`} />;
      }
      return <EndPill key={`pill-${text}`} x={x} y={y} text={text} muted={muted} />;
    };
  const renderDot = (props: { cx?: number; cy?: number; index?: number }) => {
    const { cx, cy, index = 0 } = props;
    if (cx === undefined || cy === undefined) return <g key={`dot-${index}`} />;
    if (index === lastIdx) {
      return (
        <g key={`dot-${index}`}>
          <circle cx={cx} cy={cy} r={11} fill="#22c55e" opacity={0.18} />
          <circle cx={cx} cy={cy} r={6.5} fill="#22c55e" />
        </g>
      );
    }
    const show = index % dotStep === 0 && lastIdx - index >= Math.ceil(dotStep / 2);
    if (!show) return <g key={`dot-${index}`} />;
    return (
      <circle
        key={`dot-${index}`}
        cx={cx}
        cy={cy}
        r={4.5}
        fill="#141414"
        stroke="#22c55e"
        strokeWidth={2.5}
      />
    );
  };

  const filteredTableTrades = useMemo(() => {
    const ordered = [...trades].reverse();
    if (resultFilter === 'All') return ordered;
    return ordered.filter((trade) => trade.result === resultFilter);
  }, [resultFilter, trades]);

  const statCards = [
    {
      label: 'Total Trades',
      value: stats.totalTrades.toString(),
      accentClass: 'text-white',
    },
    {
      label: 'Win Rate',
      value: stats.winRate,
      accentClass: 'text-white',
    },
    {
      label: 'Total RR Gained',
      value: stats.totalRRGained,
      accentClass: 'text-green-500',
    },
  ];

  const filterOptions: ResultFilter[] = ['All', 'Win', 'Loss'];

  if (loading || error) {
    return (
      <section className="relative flex items-center justify-center min-h-screen px-4 text-white isolate">
        <TradingBackground />
        <p className="font-mono text-sm text-neutral-400">
          {error ? `Trade data load করা যায়নি: ${error}` : 'Loading trades...'}
        </p>
      </section>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative min-h-screen px-4 text-white isolate py-14 sm:px-6 lg:px-8">
        <TradingBackground />

        <motion.div
          variants={pageContainerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 max-w-5xl mx-auto space-y-8 sm:space-y-10"
        >
          {/* Header */}
          <motion.header
            variants={headerWrapperVariants}
            className="max-w-2xl mx-auto space-y-3 text-center"
          >
            <motion.h1
              aria-label="Verified Trade Record"
              animate={{
                textShadow: [
                  '0 0 14px rgba(255, 255, 255, 0.16), 0 0 28px rgba(34, 197, 94, 0.12)',
                  '0 0 24px rgba(255, 255, 255, 0.30), 0 0 44px rgba(34, 197, 94, 0.26)',
                  '0 0 14px rgba(255, 255, 255, 0.16), 0 0 28px rgba(34, 197, 94, 0.12)',
                ],
              }}
              transition={{
                duration: 3.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white text-balance [text-shadow:0_0_18px_rgba(255,255,255,0.2),0_0_34px_rgba(34,197,94,0.16)]"
            >
              <motion.span
                variants={titleContainerVariants}
                initial="hidden"
                animate="visible"
                aria-hidden="true"
                className="inline-flex flex-wrap justify-center gap-x-[0.28em]"
              >
                {TITLE_WORDS.map((word) => (
                  <motion.span
                    key={word}
                    variants={titleWordVariants}
                    className="inline-block"
                  >
                    {word}
                  </motion.span>
                ))}
              </motion.span>
            </motion.h1>

            <motion.p
              variants={subtitleVariants}
              initial="hidden"
              animate="visible"
              className="text-sm leading-relaxed text-gray-400 sm:text-base text-balance"
            >
              Transparency is our core value. View every trade we take, verified and tracked.
            </motion.p>
          </motion.header>

          {/* Stats Section */}
          <motion.div
            variants={statsGridVariants}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5"
          >
            {statCards.map((stat) => (
              <motion.div
                key={stat.label}
                variants={statCardVariants}
                whileHover={{ y: -3, scale: 1.015 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="bg-[#141414] border border-[#2a2a2a] rounded-xl p-6 transition-colors duration-200 hover:border-green-500/40 hover:shadow-[0_0_24px_-8px_rgba(34,197,94,0.22)]"
              >
                <p className="text-sm font-medium text-gray-400">{stat.label}</p>
                <p
                  className={`mt-2.5 text-3xl sm:text-4xl font-semibold tracking-tight font-mono tabular-nums ${stat.accentClass}`}
                >
                  {stat.value}
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* Chart Section */}
          <motion.div
            variants={sectionVariants}
            className="relative overflow-hidden rounded-[28px] border border-[#2a2a2a] bg-gradient-to-b from-[#181818] to-[#101010] p-5 sm:p-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
          >
            <div
              aria-hidden="true"
              className="absolute -translate-x-1/2 rounded-full pointer-events-none -top-24 left-1/2 h-48 w-[70%] bg-green-500/10 blur-3xl"
            />

            <div className="relative">
              <AnimatePresence mode="wait">
                {chartData.length > 0 && (
                  <motion.p
                    key={`meta-${timeframe}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="mb-5 font-mono text-[11px] uppercase tracking-[0.18em] text-gray-500"
                  >
                    Cumulative RR &middot; {chartData[0].formattedDate} &ndash;{' '}
                    {chartData[chartData.length - 1].formattedDate}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-6 mb-6 lg:flex-row lg:items-start lg:justify-between">
                <motion.div
                  key={`stats-${timeframe}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                  className="flex flex-wrap items-end gap-x-10 gap-y-4"
                >
                  <div>
                    <p className="text-4xl font-bold leading-none tracking-tight text-white sm:text-5xl tabular-nums">
                      {chartData.length}
                    </p>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-gray-500">
                      Trades
                    </p>
                  </div>
                  <div>
                    <p
                      className={`text-4xl sm:text-5xl font-bold leading-none tracking-tight tabular-nums ${
                        periodNetRR >= 0 ? 'text-green-400' : 'text-red-500'
                      }`}
                    >
                      {formatRR(periodNetRR)}
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gray-500">
                      <span>Net RR</span>
                      {deltaVsPrev !== null ? (
                        <span className="inline-flex items-center gap-1 text-white">
                          <span className={deltaVsPrev >= 0 ? 'text-green-500' : 'text-red-500'}>
                            {deltaVsPrev >= 0 ? '↑' : '↓'}
                          </span>
                          {Math.abs(deltaVsPrev).toFixed(1)}RR vs prev
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-white">
                          <span className="text-green-500">↑</span>
                          {periodWinRate}% win rate
                        </span>
                      )}
                    </p>
                  </div>
                </motion.div>

                <div
                  role="group"
                  aria-label="Chart timeframe filter"
                  className="flex flex-wrap self-start gap-2 lg:self-auto"
                >
                  {TIMEFRAMES.map((tf) => {
                    const isActive = timeframe === tf;
                    return (
                      <button
                        key={tf}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setTimeframe(tf)}
                        className={`relative px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] rounded-full border-2 transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60 ${
                          isActive
                            ? 'border-transparent text-white'
                            : 'border-[#3a3a3a] text-gray-300 hover:border-gray-500 hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeTimeframePill"
                            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                            className="absolute inset-0 rounded-full border-2 border-green-500 bg-green-500/15 shadow-[0_0_22px_-4px_rgba(34,197,94,0.6)]"
                          />
                        )}
                        <span className="relative z-10">{tf}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={timeframe}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="w-full h-[300px] sm:h-[360px] [&_.recharts-area-curve]:[filter:drop-shadow(0_0_7px_rgba(34,197,94,0.45))]"
                >
                  {chartData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <p className="text-sm text-gray-400">
                        No trades recorded in this timeframe.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTimeframe('All')}
                        className="mt-3 px-4 py-2 text-xs font-medium text-green-500 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg hover:border-green-500/40 transition-colors cursor-pointer"
                      >
                        View All Time
                      </button>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={chartData}
                        margin={{ top: 16, right: 84, left: 8, bottom: 4 }}
                      >
                        <defs>
                          <linearGradient id="rrAreaFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#22c55e" stopOpacity={0.38} />
                            <stop offset="100%" stopColor="#22c55e" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="idx"
                          type="number"
                          domain={[0, Math.max(chartData.length - 1, 1)]}
                          ticks={xTicks}
                          interval={0}
                          tickFormatter={(v: number) => formatShortDate(chartData[v]?.rawDate)}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#8a8a8a', fontSize: 12, fontWeight: 600 }}
                          padding={{ left: 8, right: 8 }}
                          dy={12}
                        />
                        <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                        <ReferenceLine y={0} stroke="#333333" strokeDasharray="3 6" />
                        <Tooltip
                          content={<ChartTooltip />}
                          cursor={{
                            stroke: 'rgba(34,197,94,0.4)',
                            strokeWidth: 1,
                            strokeDasharray: '4 4',
                          }}
                        />
                        {prevCount > 0 && (
                          <Line
                            dataKey="prevRR"
                            type="monotone"
                            stroke="#5c5c5c"
                            strokeWidth={2.5}
                            strokeDasharray="1 7"
                            strokeLinecap="round"
                            dot={false}
                            activeDot={false}
                            isAnimationActive={false}
                            label={pillLabel(Math.min(prevCount, chartData.length) - 1, 'PREV', true)}
                          />
                        )}
                        <Area
                          dataKey="cumulativeRR"
                          type="monotone"
                          baseValue="dataMin"
                          stroke="#22c55e"
                          strokeWidth={3.5}
                          fill="url(#rrAreaFill)"
                          isAnimationActive={true}
                          animationDuration={700}
                          animationEasing="ease-out"
                          dot={renderDot}
                          activeDot={{
                            r: 7,
                            fill: '#22c55e',
                            stroke: '#141414',
                            strokeWidth: 3,
                          }}
                        />
                        {/* NOW লেবেল: Area-এর অ্যানিমেশনের উপর নির্ভর না করে আলাদা অদৃশ্য লাইনে */}
                        <Line
                          dataKey="cumulativeRR"
                          type="monotone"
                          stroke="none"
                          dot={false}
                          activeDot={false}
                          isAnimationActive={false}
                          legendType="none"
                          tooltipType="none"
                          label={pillLabel(lastIdx, 'NOW')}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Table Section */}
          <motion.div
            variants={sectionVariants}
            className="bg-[#141414] border border-[#2a2a2a] rounded-xl overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#2a2a2a]">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                  Trade Log
                </h2>
                <span className="font-mono text-xs text-gray-400 tabular-nums">
                  {filteredTableTrades.length}{' '}
                  {filteredTableTrades.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div
                role="group"
                aria-label="Filter trades by result"
                className="inline-flex items-center gap-1 p-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg self-start sm:self-auto"
              >
                {filterOptions.map((option) => {
                  const isActive = resultFilter === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setResultFilter(option)}
                      className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60 ${
                        isActive
                          ? 'text-white'
                          : 'text-gray-400 hover:text-white hover:bg-[#1a1a1a]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="activeResultFilterPill"
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="absolute inset-0 bg-[#141414] border border-[#2a2a2a] rounded-md"
                        />
                      )}
                      <span className="relative z-10">
                        {option === 'All' ? 'All Trades' : `${option}s`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#2a2a2a] text-xs font-medium text-gray-400">
                    <th scope="col" className="py-3.5 pl-6 pr-4 font-medium w-14">
                      #
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-medium">
                      Date
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-medium">
                      Pair
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-medium">
                      Direction
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-medium">
                      Result
                    </th>
                    <th
                      scope="col"
                      className="py-3.5 pl-4 pr-6 font-medium text-right"
                    >
                      RR
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a2a2a]/70 text-sm">
                  {filteredTableTrades.map((trade) => {
                    const directionColor =
                      trade.direction === 'Buy'
                        ? 'text-green-500'
                        : 'text-red-500';
                    const resultColor =
                      trade.result === 'Win'
                        ? 'text-green-500'
                        : 'text-red-500';
                    const rrColor =
                      trade.rr >= 0 ? 'text-green-500' : 'text-red-500';

                    return (
                      <tr
                        key={trade.id}
                        className="transition-colors duration-150 hover:bg-[#1a1a1a]"
                      >
                        <td className="py-4 pl-6 pr-4 font-mono text-gray-400 tabular-nums">
                          {trade.id}
                        </td>
                        <td className="px-4 py-4 font-mono text-gray-400 tabular-nums whitespace-nowrap">
                          {formatFullDate(trade.date)}
                        </td>
                        <td className="px-4 py-4 font-medium text-white whitespace-nowrap">
                          {trade.pair}
                        </td>
                        <td
                          className={`py-4 px-4 font-medium whitespace-nowrap ${directionColor}`}
                        >
                          {trade.direction}
                        </td>
                        <td
                          className={`py-4 px-4 font-medium whitespace-nowrap ${resultColor}`}
                        >
                          {trade.result}
                        </td>
                        <td
                          className={`py-4 pl-4 pr-6 font-semibold font-mono tabular-nums text-right whitespace-nowrap ${rrColor}`}
                        >
                          {formatRR(trade.rr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        </motion.div>
      </section>
    </MotionConfig>
  );
};

export default TradeRecord;