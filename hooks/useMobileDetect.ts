// 📱 useMobileDetect.ts
// মোবাইল ব্রাউজার detect করে — Chrome desktop mode বাদে সব মোবাইল ব্রাউজার
// Chrome desktop mode এ window.innerWidth >= 1024 এবং userAgent এ "Mobile" থাকে না
//
// ✅ FIX: আগে useState(false) ছিল → প্রথম render-এ সবসময় "PC" ধরা হতো, পরে useEffect-এ true হতো।
//    ফলে মোবাইলে প্রথমে PC Preloader, তারপর LitePreloader দেখাতো।
//    এখন detect() প্রথম render-এই সঠিক মান দেয় (lazy initial state) — logic আগের মতোই।

import { useState, useEffect } from 'react';

function detectMobile(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const ua = navigator.userAgent;

  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = window.innerWidth < 1024;

  const hasMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Samsung|Mobile/i.test(ua);

  // Chrome "Request Desktop Site" mode — lite version দেওয়ার দরকার নেই
  const isDesktopChromeMode = /Chrome/.test(ua) && !hasMobileUA && isTouchDevice;
  if (isDesktopChromeMode) return false;

  // সত্যিকারের মোবাইল: touch device + (small screen বা mobile UA)
  return isTouchDevice && (isSmallScreen || hasMobileUA);
}

/**
 * মোবাইল ব্রাউজার কিনা detect করে।
 * - Chrome "Request Desktop Site" = false (desktop mode, হাত দেওয়া নেই)
 * - Samsung, Firefox, Opera, Brave Mobile = true (lite version দেখাবে)
 */
export function useMobileDetect(): boolean {
  // ✅ lazy initializer — প্রথম render-এই সঠিক মান
  const [isMobile, setIsMobile] = useState<boolean>(detectMobile);

  useEffect(() => {
    const onResize = () => setIsMobile(detectMobile());
    onResize(); // mount-এ আরেকবার sync (একই মান হলে React re-render করে না)
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isMobile;
}

export default useMobileDetect;