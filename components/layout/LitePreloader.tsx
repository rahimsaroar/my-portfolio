// 📱 LitePreloader.tsx — শুধু মোবাইলের জন্য (isMobileLite)
// নতুন LiteHero-র layout হুবহু mirror করে skeleton দেখায়।
// ✅ PC-র Preloader.tsx / Preloader.css অপরিবর্তিত — PC-তে সেটাই চলবে।

import React, { useEffect, useState } from 'react';
import './lite-theme.css';

interface LitePreloaderProps {
  onFinish?: () => void;
}

type Theme = 'dark' | 'light';

/* html.dark → localStorage → OS preference (App.tsx-এর নিয়মের সাথে মিল রেখে) */
function getTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  if (document.documentElement.classList.contains('dark')) return 'dark';
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* ignore */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const LitePreloader: React.FC<LitePreloaderProps> = ({ onFinish }) => {
  const [isFading, setIsFading] = useState(false);
  const [theme, setTheme] = useState<Theme>(getTheme);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(getTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const t1 = setTimeout(() => setIsFading(true), 2500);
    const t2 = setTimeout(() => { onFinish?.(); }, 3300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onFinish]);

  return (
    <div
      className={`lm-preloader ${isFading ? 'is-hidden' : ''}`}
      data-theme={theme}
      role="status"
      aria-label="Loading"
    >
      {/* ── Header skeleton (logo + grid button) ── */}
      <div className="fixed left-1/2 -translate-x-1/2 top-3 w-[calc(100%-1.5rem)] max-w-[480px] z-10 flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="lm-skel w-10 h-10 rounded-[14px]" />
          <div className="h-4 rounded-full lm-skel w-14" />
        </div>
        <div className="lm-skel w-11 h-11 rounded-[14px]" />
      </div>

      {/* ── Hero card skeleton (LiteHero-র সমান মাপ) ── */}
      <div className="px-3 pt-3 mx-auto w-full max-w-[480px]">
        <div className="relative overflow-hidden rounded-[32px] lm-card">

          {/* peach top */}
          <div className="relative lm-peach h-[372px] overflow-hidden">
            {/* blob placeholder */}
            <div
              className="absolute -left-[8%] top-[84px] w-[92%] aspect-[300/270] rounded-full"
              style={{ background: 'var(--lm-orange-2)', opacity: 0.22 }}
            />
            {/* arch */}
            <div className="absolute bottom-0 left-[6%] h-[250px] w-[56%] overflow-hidden rounded-t-[999px] lm-skel" />
            {/* stats */}
            <div className="absolute right-3 bottom-7 w-[43%] min-w-[138px] rounded-[20px] p-3.5 space-y-3 lm-glass">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="lm-skel h-[15px] w-9 rounded-md" />
                  <div className="lm-skel h-2.5 w-20 rounded-full" />
                </div>
              ))}
            </div>
            {/* email chip */}
            <div className="absolute left-3 bottom-3 lm-skel h-8 w-[150px] rounded-xl" />
          </div>

          {/* bottom */}
          <div className="px-6 pt-6 pb-7">
            <div className="lm-skel h-[18px] w-32 rounded-full" />
            <div className="w-56 h-8 mt-2 lm-skel rounded-xl" />
            <div className="mt-3 space-y-2">
              <div className="w-full h-3 rounded-full lm-skel" />
              <div className="lm-skel h-3 w-[88%] rounded-full" />
              <div className="lm-skel h-3 w-[62%] rounded-full" />
            </div>
            <div className="flex items-center gap-5 mt-6">
              <div className="lm-skel h-[46px] w-[160px] rounded-full" />
              <div className="flex items-center gap-2">
                <div className="lm-skel h-[44px] w-[44px] rounded-full" />
                <div className="space-y-1.5">
                  <div className="lm-skel h-2.5 w-12 rounded-full" />
                  <div className="lm-skel h-2.5 w-14 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LitePreloader;