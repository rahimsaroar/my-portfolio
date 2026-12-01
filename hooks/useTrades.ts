import { useEffect, useMemo, useState } from 'react';

// TradeRecord.tsx-এর টাইপগুলোই ব্যবহার হচ্ছে (ফাইল pages/ এ থাকলে path ঠিক করে নিও)
import type { Trade, TradeStats } from '../pages/TradeRecord';

interface TradesFile {
  updatedAt: string;
  trades: Trade[];
}

export function useTrades() {
  const [data, setData] = useState<TradesFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // no-store + timestamp: service worker/browser পুরনো ফাইল cache করে রাখলেও নতুন ডেটা আসবে
    fetch(`/data/trades.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(`trades.json পাওয়া যায়নি (${r.status})`);
        return r.json();
      })
      .then((json: TradesFile) => !cancelled && setData(json))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const trades = data?.trades ?? [];

  // format MOCK_STATS-এর মতোই: '58%', '+90.5RR'
  const stats: TradeStats = useMemo(() => {
    const wins = trades.filter((t) => t.result === 'Win').length;
    const totalRR = trades.reduce((sum, t) => sum + t.rr, 0);
    return {
      totalTrades: trades.length,
      winRate: trades.length ? `${Math.round((wins / trades.length) * 100)}%` : '0%',
      totalRRGained: `${totalRR > 0 ? '+' : totalRR < 0 ? '-' : ''}${Math.abs(totalRR).toFixed(1)}RR`,
    };
  }, [trades]);

  return { trades, stats, updatedAt: data?.updatedAt, loading, error };
}
