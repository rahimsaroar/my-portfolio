// 📱 LiteAbout.tsx — Mobile Lite Version (স্ক্রিনশটের ডান ফোনের ডিজাইন)
// Banner (signature লেখা + ছবি) → উপরে ওভারল্যাপ করা ৩টা social card →
// orange heading + বর্ণনা → "More about Me" চাপলে বাকি সব (stats, tech stack, cards) খোলে।
// আগের সব content রাখা হয়েছে, শুধু layout বদলেছে। কোনো blur / heavy animation নেই।
// ✅ PC-তে About.tsx ব্যবহার হয় — এই ফাইল শুধু isMobileLite হলে লোড হয়।
// নোট: আগে এখানে আলাদা id="about" ছিল, কিন্তু App.tsx-এর wrapper-এও id="about" আছে (duplicate id) —
//      তাই এখানে সরিয়ে দিয়েছি; scroll আগের মতোই কাজ করবে।

import React, { useState } from 'react';
import {
  Github, Facebook, Linkedin, Download, ChevronDown, GraduationCap, Cpu,
  MapPin, Rocket,
} from 'lucide-react';
import '../layout/lite-theme.css';

const ABOUT_IMG = '/rahim new.png';
const RESUME_URL = '/resume.pdf';

const techStack = [
  { name: 'Python',     color: '#4B8BBE' },
  { name: 'JavaScript', color: '#F7DF1E' },
  { name: 'C++',        color: '#00599C' },
  { name: 'React',      color: '#61DAFB' },
  { name: 'Arduino',    color: '#00979D' },
  { name: 'ESP32',      color: '#E7352C' },
  { name: 'AI / ML',    color: '#a78bfa' },
];

const stats = [
  { val: '15+', label: 'Projects' },
  { val: '3+',  label: 'Yrs Coding' },
  { val: '5+',  label: 'Tech Domains' },
];

const socials = [
  { name: 'GitHub',   note: 'See My Work', href: 'https://github.com/rahimmishu',               Icon: Github,   color: '#24292f' },
  { name: 'Facebook', note: 'Follow Me',   href: 'https://www.facebook.com/rahimsaroar',        Icon: Facebook, color: '#1877F2' },
  { name: 'LinkedIn', note: 'Connect',     href: 'https://www.linkedin.com/in/rahim-saroar/',   Icon: Linkedin, color: '#0A66C2' },
];

const LiteAbout: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <section className="relative px-3 pt-10 transition-colors duration-300 lm-scope lm-bg pb-14">
      <div className="mx-auto w-full max-w-[480px]">

        {/* ═══ Banner ═══ */}
        <div className="relative overflow-hidden rounded-[28px] lm-peach h-[168px]">
          <p
            className="absolute left-5 top-9 -rotate-6 text-[28px] leading-none lm-accent font-signature"
            aria-hidden="true"
          >
            I'm Rahim Saroar
          </p>
          <img
            src={ABOUT_IMG}
            alt="Rahim Saroar Mishu"
            loading="lazy"
            className="absolute top-0 right-0 object-cover object-top h-full w-[54%]"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 38%)',
              maskImage: 'linear-gradient(to right, transparent 0%, #000 38%)',
            }}
          />
        </div>

        {/* Social cards — banner-এর নিচে ওভারল্যাপ */}
        <div className="relative z-10 grid grid-cols-3 gap-2 px-3 -mt-7">
          {socials.map(({ name, note, href, Icon, color }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-start gap-1.5 rounded-[18px] p-2.5 lm-card lm-press"
              aria-label={`${name} — ${note}`}
            >
              <span className="grid w-6 h-6 text-white rounded-full place-items-center" style={{ background: color }}>
                <Icon size={13} />
              </span>
              <span className="text-[12px] font-semibold leading-none lm-ink">{name}</span>
              <span className="text-[9.5px] leading-none lm-muted">{note}</span>
            </a>
          ))}
        </div>

        {/* ═══ Heading + intro ═══ */}
        <div className="px-1 mt-8">
          <h2 className="text-[17px] font-semibold lm-accent">Developer &amp; Maker</h2>
          <p className="mt-1 text-[15px] font-bold lm-ink">Web, AI and IoT Projects</p>
          <p className="mt-2 text-[13px] leading-relaxed lm-muted">
            Hi, I'm <strong className="lm-ink">Rahim</strong>, a 19-year-old innovator from Bangladesh. My world
            revolves around lines of code and circuits. I don't just learn technology; I live it.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="lite-about-more"
              className="flex h-[44px] items-center gap-2 rounded-full px-5 text-[14px] font-semibold lm-btn lm-press"
            >
              {open ? 'Show less' : 'More about Me'}
              <ChevronDown size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>

            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[44px] items-center gap-2 rounded-full px-5 text-[14px] font-semibold lm-btn-ghost lm-press"
            >
              <Download size={15} className="lm-accent" />
              Resume
            </a>
          </div>
        </div>

        {/* ═══ বাকি content (More about Me চাপলে) ═══ */}
        <div id="lite-about-more" className={open ? 'block' : 'hidden'}>
          <div className="px-1 mt-6 space-y-5">

            <p className="text-[13px] leading-relaxed lm-muted">
              From building <span className="font-bold lm-accent">AI Assistants</span> to crafting{' '}
              <span className="font-bold lm-accent">IoT Gadgets</span>, I transform complex ideas into reality using
              Python, JavaScript, and C++.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="px-2 py-3 text-center rounded-[18px] lm-card">
                  <p className="text-[22px] font-bold leading-none lm-ink">{s.val}</p>
                  <p className="mt-1.5 text-[10px] font-medium lm-muted">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Tech stack */}
            <div>
              <p className="mb-2.5 text-[13px] font-semibold lm-ink">Tech Stack</p>
              <div className="flex flex-wrap gap-2">
                {techStack.map((t) => (
                  <span
                    key={t.name}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium lm-ink lm-card select-none"
                    style={{ boxShadow: 'none' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Info cards */}
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-4 p-4 rounded-[20px] lm-card">
                <span className="grid w-11 h-11 rounded-2xl place-items-center lm-chip"><GraduationCap size={20} /></span>
                <div>
                  <h3 className="text-[14px] font-semibold lm-ink">Education</h3>
                  <p className="mt-0.5 text-[12px] lm-muted">11th Grade · Science</p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 rounded-[20px] lm-card">
                <span className="grid w-11 h-11 rounded-2xl place-items-center lm-chip"><Cpu size={20} /></span>
                <div>
                  <h3 className="text-[14px] font-semibold lm-ink">Hardware &amp; IoT</h3>
                  <p className="mt-0.5 text-[12px] lm-muted">Arduino, ESP32, Robotics</p>
                </div>
              </div>
            </div>

            {/* Location + availability */}
            <div className="flex items-center gap-2.5 text-[12px] lm-muted">
              <MapPin size={13} className="lm-accent shrink-0" />
              <span>Bangladesh 🇧🇩</span>
              <span className="w-px h-3" style={{ background: 'var(--lm-line)' }} />
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Open to Work</span>
            </div>

            <a
              href="#contact"
              className="inline-flex h-[44px] items-center gap-2 rounded-full px-6 text-[14px] font-semibold lm-btn lm-press"
            >
              Let's Collaborate <Rocket size={15} />
            </a>
          </div>
        </div>

      </div>
    </section>
  );
};

export default LiteAbout;