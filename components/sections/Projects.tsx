import React, { useState, useRef, useEffect, MouseEvent } from 'react';
import { PROJECTS } from '../../constants';
import { ChevronRight, X, Copy, Check, Terminal, Play, Eye, ExternalLink } from 'lucide-react';
import Tilt3D from '../ui/Tilt3D';

// ---------------------------------------------------------
// ♟️ Chess section helpers (YouTube IFrame API + royal styles)
// ---------------------------------------------------------
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

let ytApiPromise: Promise<any> | null = null;

const loadYouTubeApi = (): Promise<any> => {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
};

const CHESS_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&display=swap');

.chess-royal { font-family: 'Cinzel', 'Playfair Display', Georgia, 'Times New Roman', serif; }
.chess-glyph {
  font-family: 'Segoe UI Symbol', 'Noto Sans Symbols 2', 'Noto Sans Symbols', 'Apple Symbols', 'DejaVu Sans', serif;
  font-variant-emoji: text;
}
.chess-gold-text {
  background-image: linear-gradient(180deg, #fde68a 0%, #f59e0b 55%, #92400e 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}
.chess-silver-text {
  background-image: linear-gradient(180deg, #f8fafc 0%, #a7f3d0 55%, #3f6b2a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}
@keyframes chessFloat {
  0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); }
  50%      { transform: translateY(-14px) rotate(calc(var(--r, 0deg) + 2deg)); }
}
@keyframes chessPulse {
  0%, 100% { opacity: .45; transform: scale(1); }
  50%      { opacity: .9;  transform: scale(1.06); }
}
@keyframes chessDrift {
  0%   { transform: translateY(0);      opacity: 0; }
  20%  { opacity: .28; }
  80%  { opacity: .28; }
  100% { transform: translateY(-130px); opacity: 0; }
}
.chess-float      { animation: chessFloat 7s ease-in-out infinite; }
.chess-float-slow { animation: chessFloat 10s ease-in-out infinite; }
.chess-pulse      { animation: chessPulse 2.4s ease-in-out infinite; }
.chess-drift      { animation: chessDrift 9s ease-in infinite; }
@media (prefers-reduced-motion: reduce) {
  .chess-float, .chess-float-slow, .chess-pulse, .chess-drift { animation: none; }
}
`;

// ---------------------------------------------------------
// 🎬 Clean looping video: no YouTube play button, no controls,
// no flicker. A cover hides the player until it is really playing.
// ---------------------------------------------------------
const ChessVideo: React.FC<{ videoId: string }> = ({ videoId }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let player: any = null;
    let loopTimer: number | undefined;
    let revealTimer: number | undefined;
    let mount: HTMLDivElement | null = null;
    let cancelled = false;

    // API লোড না হলেও ৮ সেকেন্ড পর কভার সরে যাবে
    const fallbackTimer = window.setTimeout(() => setReady(true), 8000);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;

        mount = document.createElement('div');
        hostRef.current.appendChild(mount);

        player = new YT.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            cc_load_policy: 0,
            playsinline: 1,
            loop: 1,
            playlist: videoId,
            origin: window.location.origin,
          },
          events: {
            onReady: (e: any) => {
              e.target.mute();
              e.target.playVideo();
            },
            onStateChange: (e: any) => {
              if (e.data === YT.PlayerState.PLAYING) {
                // প্লে শুরু হওয়ার একটু পরে কভার সরবে
                window.clearTimeout(revealTimer);
                revealTimer = window.setTimeout(() => setReady(true), 350);
              }
              if (e.data === YT.PlayerState.ENDED) {
                e.target.seekTo(0, true);
                e.target.playVideo();
              }
              // কখনো থেমে গেলে নিজে থেকেই আবার চলবে (পজ বাটন দেখা যাবে না)
              if (e.data === YT.PlayerState.PAUSED) {
                e.target.playVideo();
              }
            },
          },
        });

        // ভিডিও শেষ হওয়ার একটু আগেই শুরুতে ফিরে যাবে, তাই end-screen কখনো আসে না
        loopTimer = window.setInterval(() => {
          try {
            const duration = player?.getDuration?.();
            const current = player?.getCurrentTime?.();
            if (duration && current && duration - current < 0.5) {
              player.seekTo(0, true);
            }
          } catch {
            /* ignore */
          }
        }, 250);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(revealTimer);
      window.clearInterval(loopTimer);
      try {
        player?.destroy?.();
      } catch {
        /* ignore */
      }
      if (mount && mount.parentNode) mount.parentNode.removeChild(mount);
    };
  }, [videoId]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      {/* Player — একটু zoom করা, যাতে উপরের টাইটেল ও নিচের বার ক্রপ হয়ে যায় */}
      <div
        ref={hostRef}
        className="absolute inset-0 pointer-events-none"
        style={{ transform: 'scale(1.4)', transformOrigin: 'center' }}
      />

      {/* Click blocker: ভিডিওর উপর কোনো ইন্টারঅ্যাকশনই হবে না */}
      <div className="absolute inset-0 z-10" />

      {/* Cover: ভিডিও চালু হওয়ার আগে পর্যন্ত চেস-থিমড পোস্টার */}
      <div
        className="absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-700 pointer-events-none"
        style={{
          opacity: ready ? 0 : 1,
          background:
            'radial-gradient(circle at 50% 40%, #2b2a27 0%, #12110f 70%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'repeating-conic-gradient(rgba(255,255,255,0.05) 0% 25%, transparent 0% 50%) 0 0 / 40px 40px',
          }}
        />
        <span className="relative text-7xl chess-glyph chess-gold-text chess-pulse">♚</span>
      </div>

      {/* Soft vignette */}
      <div className="absolute inset-0 z-30 pointer-events-none bg-gradient-to-t from-black/35 via-transparent to-black/10" />
    </div>
  );
};

// ---------------------------------------------------------
// 📍 GPS Tracker card: compact looping video (মোবাইলে 4:5, md+ এ 1:1) + HUD effects
// ---------------------------------------------------------
// ভিডিওটা public ফোল্ডারে রাখো, যেমন: public/gps-tracker.mp4
const GPS_VIDEO_SRC = '/gps-tracker.mp4'; // তোমার ট্রেডিং ভিডিওর ফাইলের নাম দাও
const FUNDING_PIPS_CODE = 'YOUR_REFERRAL_CODE'; // এখানে তোমার রেফারেল কোড
const FUNDING_PIPS_URL = 'https://fundingpips.com'; // রেফারেল লিংক থাকলে সেটাই দাও

// ২য়, ৩য়, ৪র্থ কার্ডের ভিডিও (প্রজেক্টের ক্রমানুযায়ী)। ভিডিও public ফোল্ডারে রাখো।
// badge = ভিডিওর উপরে বাঁ দিকের লেখা, tag = নিচে ডান দিকের ছোট লেখা
// src ফাঁকা ('') রাখলে ওই কার্ডে আগের ছবিটাই থাকবে
const OTHER_CARD_VIDEOS = [
  { src: '/brand.mp4', badge: 'Live Demo', tag: 'AI' },
  { src: '/3.mp4', badge: 'Live Demo', tag: 'AI' },
  { src: '/project-4.mp4', badge: 'Live Demo', tag: 'FB' },
];

const isGpsProject = (project: any) =>
  project.title.includes('GPS') ||
  project.title.includes('Tracker') ||
  project.title.includes('Funding');

const GPS_STYLES = `
@keyframes gpsScan {
  0%   { transform: translateY(-100%); }
  100% { transform: translateY(300%); }
}
@keyframes gpsBlink {
  0%, 100% { opacity: 1; }
  50%      { opacity: .3; }
}
@keyframes gpsPing {
  0%   { transform: scale(1);   opacity: .75; }
  100% { transform: scale(2.8); opacity: 0; }
}
.gps-scan  { animation: gpsScan 4.5s linear infinite; }
.gps-blink { animation: gpsBlink 1.2s ease-in-out infinite; }
.gps-ping  { animation: gpsPing 1.6s ease-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .gps-scan, .gps-blink, .gps-ping { animation: none; }
}
`;

// ছোট্ট লাইভ কো-অর্ডিনেট টিকার (শুধু সিমুলেশন, আসল লোকেশন না)
const GpsTicker: React.FC = () => {
  const [pos, setPos] = useState({ lat: 40.7128, lng: -74.006 });

  useEffect(() => {
    const id = window.setInterval(() => {
      setPos((p) => ({
        lat: p.lat + (Math.random() - 0.5) * 0.0006,
        lng: p.lng + (Math.random() - 0.5) * 0.0006,
      }));
    }, 1200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className="tabular-nums">
      LAT {pos.lat.toFixed(4)} · LNG {pos.lng.toFixed(4)}
    </span>
  );
};

const GpsVideo: React.FC<{
  src: string;
  poster?: string;
  title: string;
  badge?: string;
  tag?: string;
  showTicker?: boolean;
}> = ({ src, poster, title, badge = 'Live Demo', tag, showTicker = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // React-এর muted attribute অনেক সময় কাজ করে না, তাই নিজে সেট করা হলো
    video.muted = true;
    video.defaultMuted = true;
    const tryPlay = () => {
      video.play().catch(() => {});
    };

    if (typeof IntersectionObserver === 'undefined') {
      tryPlay();
      return;
    }

    // স্ক্রিনে দেখা গেলে চলবে, বাইরে গেলে পজ হবে। ৪টা ভিডিও একসাথে লোড হয় না, ব্যাটারিও বাঁচে
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) tryPlay();
        else video.pause();
      },
      { threshold: 0.2 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [src]);

  return (
    <div className="relative w-full aspect-[4/5] md:aspect-square overflow-hidden bg-black">
      {/* Video: sound নেই, controls নেই, অনন্তকাল লুপ হবে। লোড হওয়ার আগে পর্যন্ত আগের ছবিটাই poster হিসেবে থাকবে */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        loop
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate nofullscreen"
        aria-label={title}
        className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 pointer-events-none group-hover:scale-105"
      />

      {/* Top + bottom shade, যাতে লেখা পরিষ্কার দেখা যায় */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/55 via-transparent to-black/80" />

      {/* Hover করলে নীল গ্রিড ফুটে উঠবে */}
      <div
        className="absolute inset-0 transition-opacity duration-500 opacity-0 pointer-events-none group-hover:opacity-100"
        style={{
          backgroundImage:
            'linear-gradient(rgba(59,130,246,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.10) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Scanline যা ওপর থেকে নিচে নামতে থাকে */}
      <div className="absolute inset-x-0 top-0 pointer-events-none h-1/3 gps-scan bg-gradient-to-b from-transparent via-blue-400/15 to-transparent" />

      {/* LIVE badge */}
      <div className="absolute flex items-center gap-2 px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-blue-300 uppercase border rounded-full pointer-events-none top-5 left-5 bg-black/60 border-blue-400/30 backdrop-blur-md">
        <span className="relative flex w-2 h-2">
          <span className="absolute inline-flex w-full h-full bg-blue-400 rounded-full gps-ping" />
          <span className="relative inline-flex w-2 h-2 bg-blue-400 rounded-full" />
        </span>
        {badge}
      </div>

      {/* Bottom info bar: coordinates (শুধু GPS কার্ডে) + ছোট ট্যাগ */}
      {(showTicker || tag) && (
        <div className="absolute flex items-center justify-between gap-2 font-mono text-[10px] text-blue-300/90 pointer-events-none bottom-5 left-5 right-5">
          {showTicker && (
            <span className="px-2 py-1 border rounded-md bg-black/60 border-blue-400/20 backdrop-blur-md">
              <GpsTicker />
            </span>
          )}
          {tag && (
            <span className="px-2 py-1 ml-auto border rounded-md gps-blink bg-black/60 border-blue-400/20 backdrop-blur-md">
              {tag}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

const Projects: React.FC = () => {
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [activeCode, setActiveCode] = useState(""); 
  const [activeFilename, setActiveFilename] = useState(""); 
  const [copied, setCopied] = useState(false);
  const [gpsCopied, setGpsCopied] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);

  const [showVideoModal, setShowVideoModal] = useState(false);
  const facebookPageLink = "https://www.facebook.com/rhythm2OfPeace";

  // ---------------------------------------------------------
  // 💡 Spotlight & Subtle Tilt Effect Logic for Flagship Card
  // ---------------------------------------------------------
  const flagshipRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!flagshipRef.current) return;
    const rect = flagshipRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setPosition({ x, y });

    // অত্যন্ত স্মুথ এবং সামান্য টিল্ট ক্যালকুলেশন (Max 1.5 degrees)
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const tiltX = -((y - centerY) / centerY) * 1.5;
    const tiltY = ((x - centerX) / centerX) * 1.5;
    setTilt({ x: tiltX, y: tiltY });
  };

  const handleMouseLeave = () => {
    setIsFocused(false);
    setTilt({ x: 0, y: 0 }); // মাউস সরালে স্মুথলি আগের জায়গায় ফিরে আসবে
  };

  // ---------------------------------------------------------
  // 💻 কোড ১: হ্যাকার স্টাইল GPS ট্র্যাকার
  // ---------------------------------------------------------
  const gpsCode = `# ----- ADVANCED GPS TRACKING PROTOCOL v3.1.4 -----
# Author: CYBER_GHOST
# Clearance Level: TOP SECRET
# ---------------------------------------------------

import sys
import time
import random
import geocoder 
import folium   
from datetime import datetime
import socket

# Configuration
TARGET_IP = "192.168.1.45"  # Simulation target
ENCRYPTION_LEVEL = "AES-256"

class GeoTracer_Elite:
    def __init__(self, target_ip):
        self.target = target_ip
        self.hostname = socket.gethostname()
        print(f"[*] Initializing GeoTracer Elite on {self.hostname}...")
        print(f"[*] Target IP Acquired: {self.target}")
        print(f"[*] Encryption: {ENCRYPTION_LEVEL} Enabled.")
        time.sleep(0.8)

    def establish_secure_uplink(self):
        """Simulates connecting to a satellite uplink."""
        print("\\n[!] Attempting secure satellite uplink...")
        toolbar_width = 40
        for i in range(toolbar_width + 1):
            time.sleep(random.uniform(0.02, 0.1))
            bar = '█' * i + '-' * (toolbar_width - i)
            sys.stdout.write(f"\\r[+] Uplink: [{bar}] {int(i/toolbar_width*100)}%")
            sys.stdout.flush()
        print("\\n[✓] Uplink Established. Secure Tunnel Active.")

    def locate_target_coordinates(self):
        print(f"\\n[*] Triangulating position based on IP signature...")
        try:
            g = geocoder.ip('me') 
            
            if g.ok:
                timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                print(f"\\n[✓] >>> LOCATION CONFIRMED <<< at {timestamp}")
                print(f"==========================================")
                print(f" [+] Status:    LOCKED")
                print(f" [+] City:      {g.city.upper()}")
                print(f" [+] Country:   {g.country.upper()}")
                print(f" [+] Lat/Lng:   {g.latlng}")
                print(f" [+] ISP Node:  {g.org}")
                print(f"==========================================")
                
                self.generate_tactical_map(g.latlng)
            else:
                print("[-] Geolocation failed. Signal too weak.")
        except Exception as e:
            print(f"[!] Critical Module Error: {e}")

    def generate_tactical_map(self, coords):
        print("[*] Generating tactical map view...")
        my_map = folium.Map(location=coords, zoom_start=15)
        filename = f"target_{int(time.time())}.html"
        my_map.save(filename)
        print(f"[✓] Tactical map saved locally as '{filename}'")

if __name__ == "__main__":
    tracer = GeoTracer_Elite(TARGET_IP)
    tracer.establish_secure_uplink()
    tracer.locate_target_coordinates()
    sys.exit(0)`;

  // ---------------------------------------------------------
  // 💻 কোড ২: হ্যান্ড ট্র্যাকিং সিস্টেম
  // ---------------------------------------------------------
  const handCode = `# ----- NEURAL HAND TRACKING CORE v2.0 -----
# System: CV_MATRIX_LENS
# library: OpenCV, MediaPipe
# ------------------------------------------

import cv2
import mediapipe as mp
import time
import math
import numpy as np

class HandDetector:
    def __init__(self, mode=False, maxHands=2, complexity=1, detectionCon=0.5, trackCon=0.5):
        self.mode = mode
        self.maxHands = maxHands
        self.complexity = complexity
        self.detectionCon = detectionCon
        self.trackCon = trackCon

        self.mpHands = mp.solutions.hands
        self.hands = self.mpHands.Hands(self.mode, self.maxHands, 
                                        self.complexity, self.detectionCon, 
                                        self.trackCon)
        self.mpDraw = mp.solutions.drawing_utils
        self.tipIds = [4, 8, 12, 16, 20]
        
        print("[SYSTEM] Loading Neural Tensors...")
        time.sleep(0.5)
        print("[SYSTEM] Calibrating Optical Sensors...")

    def find_hands(self, img, draw=True):
        imgRGB = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        self.results = self.hands.process(imgRGB)

        if self.results.multi_hand_landmarks:
            for handLms in self.results.multi_hand_landmarks:
                if draw:
                    self.mpDraw.draw_landmarks(img, handLms, self.mpHands.HAND_CONNECTIONS)
        return img

    def find_position(self, img, handNo=0, draw=True):
        lmList = []
        if self.results.multi_hand_landmarks:
            myHand = self.results.multi_hand_landmarks[handNo]
            for id, lm in enumerate(myHand.landmark):
                h, w, c = img.shape
                cx, cy = int(lm.x * w), int(lm.y * h)
                lmList.append([id, cx, cy])
                if draw:
                    cv2.circle(img, (cx, cy), 5, (0, 255, 0), cv2.FILLED)
        return lmList

    def fingers_up(self, lmList):
        fingers = []
        if lmList[self.tipIds[0]][1] > lmList[self.tipIds[0] - 1][1]:
            fingers.append(1)
        else:
            fingers.append(0)
        for id in range(1, 5):
            if lmList[self.tipIds[id]][2] < lmList[self.tipIds[id] - 2][2]:
                fingers.append(1)
            else:
                fingers.append(0)
        return fingers

def run_system_diagnostic():
    print("[DIAGNOSTIC] Camera Stream: ACTIVE")
    print("[DIAGNOSTIC] Frame Rate: 60 FPS")
    print("[DIAGNOSTIC] Tracking Confidence: 98.4%")

if __name__ == "__main__":
    detector = HandDetector()
    run_system_diagnostic()
    cap = cv2.VideoCapture(0)
    pTime = 0
    print("[*] STARTING VISUAL INTERFACE...")
    
    while True:
        success, img = cap.read()
        img = detector.find_hands(img)
        lmList = detector.find_position(img)
        
        if len(lmList) != 0:
            fingers = detector.fingers_up(lmList)
            print(f"Active Fingers: {fingers.count(1)}")
        
        cTime = time.time()
        fps = 1 / (cTime - pTime)
        pTime = cTime
        
        cv2.putText(img, str(int(fps)), (10, 70), cv2.FONT_HERSHEY_PLAIN, 3, (0, 255, 0), 3)
        cv2.imshow("Neural Hand Track", img)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break`;

  const handleAction = (project: any) => {
    if (project.title.includes("GPS") || project.title.includes("Tracker")) {
      setActiveCode(gpsCode);
      setActiveFilename("gps_tracker_v4.py");
      setShowCodeModal(true);
    } 
    else if (project.title.includes("Hand") || project.title.includes("Tracking")) {
      setActiveCode(handCode);
      setActiveFilename("gesture_core_ai.py");
      setShowCodeModal(true);
    }
    else if (project.title.includes("AI") || project.title.includes("Assistant")) {
      setShowVideoModal(true);
    } 
    else if (project.title.includes("Rhythm") || project.title.includes("Peace")) {
        window.open(facebookPageLink, "_blank");
    }
    else {
      alert("Demo link coming soon!"); 
    }
  };

  // GPS কার্ডের "Copy Code" বাটন: মডাল না খুলেই সরাসরি কোড কপি করে
  const copyGpsCode = async () => {
    try {
            await navigator.clipboard.writeText(FUNDING_PIPS_CODE);
    } catch {
      const ta = document.createElement('textarea');
            ta.value = FUNDING_PIPS_CODE;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setGpsCopied(true);
    setTimeout(() => setGpsCopied(false), 2000);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
      if (showCodeModal && codeRef.current) {
          codeRef.current.scrollTop = 0;
      }
  }, [showCodeModal]);

  return (
    <section id="projects" className="relative py-12 transition-colors duration-300 md:py-24 bg-slate-50 dark:bg-black">
      <div className="container px-4 mx-auto md:px-8">
        
        <div className="mb-10 text-center md:mb-16">
          <h2 className="mb-4 text-2xl font-extrabold md:text-4xl text-slate-900 dark:text-white">Featured Projects</h2>
          <p className="max-w-2xl mx-auto text-base md:text-lg text-slate-600 dark:text-slate-400">
             A showcase of my technical journey through AI, IoT, and Content Creation.
          </p>
        </div>

       {/* 🌟 PREMIUM FLAGSHIP PROJECT: CHESS CHALLENGE (ROYAL EDITION) 🌟 */}
        <style>{CHESS_STYLES}</style>
        <div className="mb-12 md:mb-16" style={{ perspective: '2000px' }}>
          <div 
            ref={flagshipRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsFocused(true)}
            onMouseLeave={handleMouseLeave}
            onClick={() => window.open('https://www.chess.com/member/gm_rahim_saroar', '_blank')}
            className="relative flex flex-col md:flex-row items-center overflow-hidden cursor-pointer rounded-3xl bg-[#12110f] border border-amber-200/10 shadow-[0_20px_60px_-15px_rgba(129,182,76,0.25)] group hover:shadow-[0_20px_80px_-15px_rgba(251,191,36,0.35)] hover:border-amber-400/30"
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transition: isFocused 
                ? 'transform 0.1s ease-out, box-shadow 0.5s ease, border-color 0.5s ease' 
                : 'transform 0.5s ease-out, box-shadow 0.5s ease, border-color 0.5s ease',
            }}
          >
            {/* ✨ Spotlight Mouse Glow Effect (gold) */}
            <div
              className="absolute inset-0 z-0 transition-opacity duration-500 pointer-events-none"
              style={{
                opacity: isFocused ? 1 : 0,
                background: `radial-gradient(800px circle at ${position.x}px ${position.y}px, rgba(251,191,36,0.10), transparent 40%)`,
              }}
            />

            {/* Background ambient glows: gold (top-left) + chess.com green (bottom-right) */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(251,191,36,0.14)_0%,_transparent_50%)] pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_rgba(129,182,76,0.16)_0%,_transparent_55%)] pointer-events-none" />
            <div className="absolute inset-0 transition-opacity duration-700 opacity-0 pointer-events-none bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />

            {/* ♟ Floating tiny pieces drifting up in the background */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none chess-glyph text-amber-200/40" aria-hidden="true">
              <span className="absolute text-2xl chess-drift left-[6%] bottom-[8%]" style={{ animationDelay: '0s' }}>♞</span>
              <span className="absolute text-xl chess-drift left-[34%] bottom-[4%]" style={{ animationDelay: '3s' }}>♜</span>
              <span className="absolute text-2xl chess-drift left-[52%] bottom-[10%]" style={{ animationDelay: '6s' }}>♝</span>
              <span className="absolute text-xl chess-drift left-[90%] bottom-[6%]" style={{ animationDelay: '1.5s' }}>♙</span>
            </div>

            {/* Text Content (Left Side) */}
            <div className="relative z-10 flex flex-col justify-center w-full p-8 md:w-1/2 md:p-12">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 text-xs font-bold tracking-[0.2em] text-amber-300 uppercase border w-max rounded-full bg-amber-400/10 border-amber-400/25 shadow-[0_0_15px_rgba(251,191,36,0.25)]">
                <span className="text-base leading-none chess-glyph">♔</span>
                Let's Play
              </div>
              
              <h3 className="mb-3 text-4xl font-extrabold tracking-wide text-white chess-royal md:text-5xl">
                Checkmate <span className="chess-gold-text">Challenge</span>
              </h3>

              {/* Royal divider */}
              <div className="flex items-center gap-3 mb-5 text-amber-400/70" aria-hidden="true">
                <span className="w-10 h-px bg-gradient-to-r from-transparent to-amber-400/60" />
                <span className="text-lg tracking-widest chess-glyph">♔ ♕</span>
                <span className="w-10 h-px bg-gradient-to-l from-transparent to-amber-400/60" />
              </div>
              
              <p className="mb-8 text-base leading-relaxed text-stone-300/70 md:text-lg">
                Are you ready for a strategic battle? Challenge me to a game of chess and let's see who rules the board. Connect on Chess.com to play a match!
              </p>
              
              <div className="flex items-center gap-4">
                {/* Chess.com-style 3D green button */}
                <button className="flex items-center gap-2.5 px-8 py-3.5 text-base font-extrabold text-white transition-all rounded-xl bg-[#81b64c] border-b-[5px] border-[#4e7837] shadow-[0_8px_24px_-6px_rgba(129,182,76,0.55)] hover:bg-[#8fc357] hover:-translate-y-0.5 active:translate-y-[3px] active:border-b-2">
                  <span className="text-2xl leading-none chess-glyph">♞</span>
                  Play with me
                </button>
              </div>
            </div>

            {/* Visual Presentation (Right Side - Chess Video) */}
            <div className="relative flex flex-col items-center justify-center w-full p-6 md:w-1/2 min-h-[320px]">

              {/* ♟ Chessboard pattern behind the video (fades out at the edges) */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'repeating-conic-gradient(rgba(255,255,255,0.07) 0% 25%, transparent 0% 50%) 0 0 / 56px 56px',
                  WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 15%, transparent 68%)',
                  maskImage: 'radial-gradient(circle at 50% 50%, #000 15%, transparent 68%)',
                }}
              />

              {/* Golden glow behind the video */}
              <div className="absolute w-[320px] h-[320px] rounded-full pointer-events-none bg-amber-400/20 blur-[90px]" />

              {/* ♚ King — top right, behind the video */}
              <span
                className="absolute z-0 leading-none pointer-events-none select-none chess-glyph chess-gold-text chess-float -top-2 right-0 md:-top-6 md:right-2 text-[9rem] md:text-[13rem] opacity-30"
                style={{ ['--r' as any]: '8deg', filter: 'drop-shadow(0 0 30px rgba(251,191,36,0.45))' }}
                aria-hidden="true"
              >
                ♚
              </span>

              {/* ♛ Queen — bottom left, behind the video */}
              <span
                className="absolute z-0 leading-none pointer-events-none select-none chess-glyph chess-silver-text chess-float-slow bottom-4 left-0 md:bottom-2 md:left-2 text-[8rem] md:text-[12rem] opacity-30"
                style={{ ['--r' as any]: '-8deg', filter: 'drop-shadow(0 0 30px rgba(129,182,76,0.45))' }}
                aria-hidden="true"
              >
                ♛
              </span>

              {/* Video frame */}
              <div className="relative z-10 w-full max-w-[450px] aspect-[16/10] bg-black rounded-[24px] overflow-hidden border-[6px] border-[#1f1d1a] ring-1 ring-amber-300/30 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)] group-hover:shadow-[0_20px_60px_-10px_rgba(251,191,36,0.3)] transition-shadow">
                <div className="relative w-full h-full overflow-hidden bg-black rounded-[18px]">
                  <ChessVideo videoId="hTV1vk3ggY4" />
                </div>
              </div>

              {/* Board coordinates, just for the look */}
              <div className="relative z-10 mt-3 text-[10px] font-semibold tracking-[0.95em] pl-[0.95em] text-amber-200/30 uppercase select-none" aria-hidden="true">
                abcdefgh
              </div>
            </div>

          </div>
        </div>
        {/* 🌟 END OF FLAGSHIP PROJECT 🌟 */}

        <style>{GPS_STYLES}</style>
        <div className="grid items-start grid-cols-1 gap-6 md:gap-8 md:grid-cols-2 lg:grid-cols-4">
          {PROJECTS.map((project, index) => {
            const isGps = isGpsProject(project);
            // GPS কার্ড প্রথমে থাকে, তাই বাকিগুলোর ভিডিও index - 1 দিয়ে নেওয়া হয়
            const other = !isGps ? OTHER_CARD_VIDEOS[index - 1] : undefined;
            const videoSrc = isGps ? GPS_VIDEO_SRC : other?.src;

            return (
              <Tilt3D key={project.id} className="h-full">
                <div
                  className={`relative flex flex-col h-full overflow-hidden transition-all duration-300 bg-white shadow-sm dark:bg-zinc-950 rounded-2xl group hover:shadow-xl dark:border-zinc-800 ${
                    videoSrc
                      ? 'border border-blue-500/20 hover:border-blue-400/50 hover:shadow-[0_0_45px_-10px_rgba(59,130,246,0.5)]'
                      : ''
                  }`}
                >
                  <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />

                  {videoSrc ? (
                    <GpsVideo
                      src={videoSrc}
                      poster={project.image}
                      title={project.title}
                      badge={isGps ? 'Funded Trader' : other?.badge}
                      tag={isGps ? 'FP' : other?.tag}
                      showTicker={isGps}
                    />
                  ) : (
                    <div className="relative h-40 overflow-hidden md:h-48 bg-slate-200 dark:bg-zinc-900">
                      <img
                        src={project.image}
                        alt={project.title}
                        className="object-cover w-full h-full transition-transform duration-700 transform group-hover:scale-110"
                      />
                      <div className="absolute inset-0 transition-colors bg-black/10 group-hover:bg-transparent" />
                    </div>
                  )}

                  <div className="relative z-20 flex flex-col flex-grow p-5 md:p-6">
                    <h3 className="mb-2 text-lg font-bold transition-colors text-slate-900 dark:text-white group-hover:text-primary line-clamp-1">
                      {project.title}
                    </h3>
                    <p className="mb-6 text-sm font-medium text-slate-500 dark:text-slate-400 line-clamp-2">
                      {project.meta}
                    </p>

                    <div className="pt-4 mt-auto border-t border-slate-100 dark:border-zinc-800">
                      {isGps ? (
                        <div className="flex items-center gap-3">
                          {/* Copy Code */}
                          <button
                            onClick={copyGpsCode}
                                                      className="flex items-center justify-center flex-1 gap-2 px-3 py-2.5 text-sm font-bold text-blue-600 transition-all border rounded-xl border-blue-500/30 bg-blue-500/5 dark:text-blue-400 hover:bg-blue-500/15 hover:-translate-y-0.5 active:translate-y-0"
                          >
                            {gpsCopied ? <Check size={16} /> : <Copy size={16} />}
                            {gpsCopied ? 'Copied!' : 'Copy Code'}
                          </button>
                          {/* Open */}
                          <button
                                                        onClick={() => window.open(FUNDING_PIPS_URL, '_blank', 'noopener,noreferrer')}
                                                      className="flex items-center justify-center flex-1 gap-2 px-3 py-2.5 text-sm font-bold text-white transition-all bg-blue-500 rounded-xl shadow-[0_8px_20px_-8px_rgba(59,130,246,0.7)] hover:bg-blue-400 hover:-translate-y-0.5 active:translate-y-0"
                          >
                             <ExternalLink size={16} />
                            Open
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAction(project)}
                          className="flex items-center justify-between w-full text-sm font-bold transition-colors text-primary hover:text-blue-700 dark:hover:text-blue-400"
                        >
                          {project.action}
                          <span className="bg-blue-50 dark:bg-zinc-800 p-1.5 rounded-full group-hover:bg-primary group-hover:text-white transition-all">
                            {project.title.includes("AI") ? <Play size={16} fill="currentColor" /> :
                             project.title.includes("Hand") ? <Eye size={16} /> :
                             project.title.includes("GPS") ? <Terminal size={16} /> :
                             project.title.includes("Rhythm") ? <ExternalLink size={16} /> :
                             <ChevronRight size={16} />}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Tilt3D>
            );
          })}
        </div>
      </div>

      {/* 🟢 HACKER CODE MODAL */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 duration-300 bg-black/90 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#0a0a0a] rounded-lg shadow-2xl w-full max-w-3xl border border-green-500/30 overflow-hidden font-mono relative">
            <div className="flex items-center justify-between px-4 py-3 bg-[#111111] border-b border-green-500/30 relative z-10">
              <div className="flex items-center gap-3">
                <Terminal size={18} className="text-green-500 animate-pulse" />
                <span className="text-sm font-bold tracking-wider text-green-400">ROOT@CYBERDECK:~# cat {activeFilename}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={copyToClipboard} className="p-1.5 hover:bg-green-500/20 rounded text-green-500/70">
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
                <button onClick={() => setShowCodeModal(false)} className="p-1.5 hover:bg-red-900/30 text-green-500/70 rounded">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div ref={codeRef} className="relative z-10 p-6 overflow-auto bg-[#0a0a0a] max-h-[70vh] custom-scrollbar">
              <pre className="text-sm leading-relaxed text-green-400 whitespace-pre">
                <code>{activeCode}</code>
              </pre>
            </div>

            <div className="px-4 py-2 bg-[#111111] border-t border-green-500/30 text-green-600/70 text-xs font-medium flex justify-between relative z-10">
              <span>STATUS: ACTIVE RUNTIME</span>
              <span>ENCRYPTION: ON</span>
            </div>
          </div>
        </div>
      )}

      {/* 🔴 VIDEO POPUP MODAL */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 duration-300 bg-black/90 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-4xl overflow-hidden border shadow-2xl bg-slate-900 rounded-2xl border-slate-700">
            <button 
              onClick={() => setShowVideoModal(false)}
              className="absolute z-10 p-2 text-white transition-all rounded-full top-4 right-4 bg-black/50 hover:bg-red-500 backdrop-blur-md"
            >
              <X size={24} />
            </button>
            <div className="relative bg-black aspect-video">
              <iframe 
                className="w-full h-full"
                src="https://www.youtube.com/embed/E4fGvJ2nGkY?autoplay=1"
                title="Project Demo"
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      )}

    </section>
  );
};

export default Projects;