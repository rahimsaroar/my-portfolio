import React, { useState, useEffect } from 'react';
import { Menu, X, Camera, Wrench, Sparkles, Home, Briefcase, User, Mail, Lock, ArrowRight } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import { RainbowButton } from '../ui/rainbow-button'; 
import { GitHubStarButton } from '../ui/github-star'; 
import { useNavigate } from 'react-router-dom';

// ✅ onOpenTools / onOpenGallery prop দুটো সরানো হয়েছে
interface NavbarProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const AppNavbar: React.FC<NavbarProps> = ({ isDarkMode, toggleTheme }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Home',      href: '#home',      icon: <Home size={18} />,      isSpecial: false },
    { label: 'Projects',  href: '#projects',  icon: <Briefcase size={18} />, isSpecial: false },
    { label: 'Results', href: '/trades', icon: <Sparkles size={18} />,  isSpecial: true },
    { label: 'About',     href: '#about',     icon: <User size={18} />,      isSpecial: false },
    { label: 'Contact',   href: '#contact',   icon: <Mail size={18} />,      isSpecial: false },
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ✅ FIXED: Body overflow with proper cleanup on unmount
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    
    // ✅ Cleanup: reset overflow when component unmounts or menu closes
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsOpen(false);
    
    if (window.location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const targetId = href.replace('#', '');
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    const targetId = href.replace('#', '');
    const element = document.getElementById(targetId);
    if (element) {
      setTimeout(() => {
        const offset = 100;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;
        window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
      }, 300);
    }
  };

  // ✅ এখন সরাসরি /tools পেজে যাবে
  const goToTools = () => {
    navigate('/tools');
    setIsOpen(false);
  };

  // ✅ এখন সরাসরি /gallery পেজে যাবে
  const goToGallery = () => {
    navigate('/gallery');
    setIsOpen(false);
  };

  // ✅ এখন সরাসরি /vault পেজে যাবে
  const goToVault = () => {
    navigate('/vault');
    setIsOpen(false);
  };

  return (
    <>
      {/* ✨ PREMIUM NAVBAR WITH ENHANCED GLASS MORPHISM */}
      <nav 
        className={`fixed left-1/2 -translate-x-1/2 z-[50] transition-all duration-700 ease-in-out
        ${scrolled
          ? 'top-3 w-[96%] md:w-[86%] lg:w-[76%]' 
          : 'top-6 w-[98%] md:w-[90%] lg:w-[85%]'
          }`}
      >
        {/* 🌟 Gradient Border Wrapper */}
        <div className={`relative rounded-[32px] p-[1.5px] bg-gradient-to-r from-blue-500/30 via-purple-500/30 to-pink-500/30 dark:from-blue-400/20 dark:via-purple-400/20 dark:to-pink-400/20 shadow-2xl transition-all duration-700
          ${scrolled ? 'shadow-purple-500/10 dark:shadow-purple-400/5' : 'shadow-blue-500/5'}`}
        >
          {/* 💎 Glass Morphism Container */}
          <div className={`relative rounded-[30px] backdrop-blur-2xl transition-all duration-700
            ${scrolled 
              ? 'bg-white/85 dark:bg-black/85 shadow-[0_8px_32px_0_rgba(139,92,246,0.15)] dark:shadow-[0_8px_32px_0_rgba(139,92,246,0.08)]' 
              : 'bg-white/60 dark:bg-black/50 shadow-[0_4px_24px_0_rgba(99,102,241,0.08)]'
            }`}
          >
            {/* 🎨 Animated Gradient Overlay */}
            <div className="absolute inset-0 rounded-[30px] opacity-30 dark:opacity-20 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 animate-gradient-x"></div>
            
            {/* 🔷 Main Content */}
            <div className={`relative flex items-center justify-between transition-all duration-500
              ${scrolled ? 'py-2.5 px-5 md:px-7' : 'py-3.5 px-5 md:px-7'}`}
            >
              {/* ✨ PREMIUM LOGO */}
              <a 
                href="#home" 
                onClick={(e) => handleLinkClick(e, '#home')} 
                className="relative flex items-center gap-2.5 group shrink-0 z-10"
              >
                <div className="absolute transition-opacity duration-500 rounded-full opacity-0 -inset-2 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-xl group-hover:opacity-100 animate-pulse"></div>
                
                <div className="relative p-1.5 rounded-full bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-sm">
                  <Sparkles className="text-purple-500 transition-all duration-700 dark:text-purple-400 group-hover:rotate-180 group-hover:scale-110" size={22} />
                </div>
                
                <span className="relative pb-1 text-sm font-bold md:text-xl font-signature whitespace-nowrap">
                  <span className="relative z-10 text-transparent bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text animate-gradient-x bg-[length:200%_auto]">
                    Rahim Saroar <span className="hidden sm:inline">Mishu</span>
                  </span>
                  <span className="absolute inset-0 text-transparent opacity-50 blur-sm bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text"></span>
                </span>
              </a>

              {/* 💎 PREMIUM DESKTOP MENU */}
              <div className="items-center hidden gap-2 lg:flex">
                {/* 📸 Gallery Button — ✅ navigate('/gallery') */}
                <button 
                  onClick={goToGallery}
                  className="group relative p-2.5 text-purple-600 dark:text-purple-400 transition-all duration-300 rounded-2xl hover:bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 active:scale-95 hover:shadow-lg hover:shadow-purple-500/20" 
                  title="Gallery"
                >
                  <Camera size={18} className="relative z-10 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
                  <div className="absolute inset-0 transition-all duration-300 rounded-2xl bg-gradient-to-br from-purple-500/0 to-pink-500/0 group-hover:from-purple-500/10 group-hover:to-pink-500/10"></div>
                </button>

                {/* ✨ Elegant Divider */}
                <div className="w-px h-5 mx-2 bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-700"></div>

                {/* 🔗 Navigation Links */}
                {navLinks.map((link) => {
                  if (link.isSpecial) {
                    return (
                      <a 
                        key={link.label} 
                        href={link.href} 
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(link.href);
                          setIsOpen(false);
                        }}
                        className="mx-1"
                      >
                        <div className="relative flex items-center justify-center p-0 group">
                          <div className="absolute inset-0 transition-opacity duration-500 rounded-full opacity-0 bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 group-hover:opacity-20 blur-xl"></div>
                          <RainbowButton className="relative px-5 text-xs font-bold transition-all duration-300 shadow-lg h-9 group hover:shadow-xl hover:shadow-purple-500/30">
                            {link.label}
                            <ArrowRight className="w-4 h-4 ml-2 transition-all duration-300 group-hover:translate-x-1 group-hover:scale-110" />
                          </RainbowButton>
                        </div>
                      </a>
                    );
                  }

                  return (
                    <a 
                      key={link.label} 
                      href={link.href} 
                      onClick={(e) => handleLinkClick(e, link.href)}
                      className="relative flex items-center gap-2 px-4 py-2 text-sm font-semibold transition-all duration-300 group text-slate-600 dark:text-slate-300 rounded-2xl whitespace-nowrap hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gradient-to-br from-purple-50/80 to-pink-50/80 dark:from-purple-900/30 dark:to-pink-900/30 active:scale-95 hover:shadow-lg hover:shadow-purple-500/10"
                    >
                      <span className="transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">{link.icon}</span>
                      {link.label}
                      <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 group-hover:w-3/4 group-hover:left-[12.5%] transition-all duration-300"></span>
                    </a>
                  );
                })}

                {/* ✨ Premium Divider */}
                <div className="w-px h-5 mx-2 bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-700"></div>

                {/* 🔧 Tools Button — ✅ navigate('/tools') */}
                <button 
                  onClick={goToTools}
                  className="group relative p-2.5 text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-300 rounded-2xl hover:bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 active:scale-95 hover:shadow-lg hover:shadow-purple-500/20" 
                  title="Tools"
                >
                  <Wrench size={18} className="relative z-10 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
                  <div className="absolute inset-0 transition-all duration-300 rounded-2xl bg-gradient-to-br from-purple-500/0 to-pink-500/0 group-hover:from-purple-500/10 group-hover:to-pink-500/10"></div>
                </button>
              </div>

              {/* ✅ এই div টি মোবাইলেও দেখা যাবে */}
              <div className="flex items-center gap-2">
                {/* 🎨 Theme Toggle */}
                <div className="relative ml-1 group">
                  <div className="absolute transition-all duration-500 -inset-1 bg-gradient-to-r from-blue-500/0 via-purple-500/0 to-pink-500/0 group-hover:from-blue-500/20 group-hover:via-purple-500/20 group-hover:to-pink-500/20 rounded-2xl blur-lg"></div>
                  <div className="relative">
                    <ThemeToggle isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
                  </div>
                </div>
                
                {/* 🌟 GitHub Button */}
                <div className="relative hidden ml-2 group md:block">
                  <div className="absolute transition-all duration-500 -inset-1 bg-gradient-to-r from-purple-500/0 to-pink-500/0 group-hover:from-purple-500/20 group-hover:to-pink-500/20 rounded-2xl blur-lg"></div>
                  <GitHubStarButton 
                    owner="rahimmishu" 
                    repo="rahim-saroar" 
                    stars={1870} 
                    className="relative px-4 text-xs transition-all duration-300 shadow-lg h-9 hover:shadow-xl"
                  />
                </div>

                {/* 🍔 Mobile Menu Toggle */}
                <button 
                  onClick={() => setIsOpen(!isOpen)} 
                  className="group relative p-2.5 transition-all duration-300 lg:hidden text-slate-800 dark:text-white active:scale-90 rounded-2xl hover:bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/30 dark:to-pink-900/30 ml-2"
                >
                  <div className="absolute inset-0 transition-all duration-300 rounded-2xl bg-gradient-to-br from-purple-500/0 to-pink-500/0 group-hover:from-purple-500/10 group-hover:to-pink-500/10"></div>
                  {isOpen ? 
                    <X size={20} className="relative z-10 transition-all duration-300 rotate-0 group-hover:rotate-90" /> : 
                    <Menu size={20} className="relative z-10 transition-all duration-300" />
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 🌟 PREMIUM MOBILE OVERLAY */}
      <div 
        className={`fixed inset-0 z-[40] transition-all duration-700 lg:hidden flex flex-col px-6 overflow-y-auto no-scrollbar pb-24
        ${isOpen ? 'opacity-100 visible backdrop-blur-3xl' : 'opacity-0 invisible backdrop-blur-none'}`}
        style={{ paddingTop: '110px' }}
      >
        <div className={`absolute inset-0 bg-gradient-to-br from-white via-purple-50/30 to-pink-50/30 dark:from-black dark:via-purple-950/30 dark:to-pink-950/30 transition-opacity duration-700 ${isOpen ? 'opacity-100' : 'opacity-0'}`}></div>
        
        <div className={`absolute top-20 right-10 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl animate-pulse transition-opacity duration-1000 ${isOpen ? 'opacity-100' : 'opacity-0'}`}></div>
        <div className={`absolute bottom-20 left-10 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse transition-opacity duration-1000 delay-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}></div>

        <div className="relative z-10">
          {/* 🔗 Navigation Links */}
          <div className="relative z-10 flex flex-col w-full max-w-md gap-3 mx-auto mb-6">
            {navLinks.map((link, idx) => (
              <a 
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  if (link.isSpecial) {
                    e.preventDefault();
                    navigate(link.href);
                    setIsOpen(false);
                  } else {
                    handleLinkClick(e, link.href);
                  }
                }}
                className={`group relative overflow-hidden flex items-center gap-4 text-lg font-bold p-4 rounded-3xl border transition-all duration-500 shadow-lg hover:shadow-2xl active:scale-95
                  ${link.isSpecial 
                    ? 'bg-gradient-to-br from-blue-50/90 to-purple-50/90 dark:from-blue-900/30 dark:to-purple-900/30 border-blue-200/50 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 hover:shadow-blue-500/20' 
                    : 'bg-white/90 dark:bg-zinc-900/90 border-white/20 dark:border-zinc-800/50 text-slate-700 dark:text-slate-300 hover:shadow-purple-500/10 backdrop-blur-xl'}
                  ${isOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}
                `}
                style={{ transitionDelay: `${idx * 60}ms` }}
              >
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${link.isSpecial ? 'bg-gradient-to-r from-blue-500/10 to-purple-500/10' : 'bg-gradient-to-r from-purple-500/5 to-pink-500/5'}`}></div>
                <span className={`relative p-3 rounded-2xl shadow-md group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 ${link.isSpecial ? 'bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900' : 'bg-white dark:bg-slate-900'}`}>
                  {link.icon}
                </span>
                <span className="relative">{link.label}</span>
                <ArrowRight className="relative ml-auto transition-all duration-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-1" size={18} />
              </a>
            ))}
          </div>

          {/* 🎨 Action Cards Grid */}
          <div className={`grid grid-cols-2 gap-4 w-full max-w-md mx-auto relative z-10 transition-all duration-700 delay-300 ${isOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            
            {/* 📸 Gallery Card — ✅ navigate('/gallery') */}
            <button 
              onClick={goToGallery}
              className="relative flex flex-col items-center justify-center p-5 overflow-hidden transition-all duration-300 border group bg-gradient-to-br from-purple-50/90 to-pink-50/90 dark:from-zinc-900/90 dark:to-purple-900/30 border-purple-200/50 dark:border-zinc-800/50 rounded-3xl active:scale-95 hover:shadow-2xl hover:shadow-purple-500/20 backdrop-blur-xl"
            >
              <div className="absolute inset-0 transition-opacity duration-500 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-purple-500/10 to-pink-500/10"></div>
              <div className="relative p-4 mb-3 text-purple-600 transition-all duration-300 bg-white shadow-lg dark:bg-slate-900 rounded-2xl group-hover:scale-110 group-hover:rotate-6">
                <Camera size={22} />
              </div>
              <span className="relative text-sm font-bold text-slate-700 dark:text-slate-200">Gallery</span>
            </button>

            {/* 🔧 Tools Card — ✅ navigate('/tools') */}
            <button 
              onClick={goToTools}
              className="relative flex flex-col items-center justify-center p-5 overflow-hidden transition-all duration-300 border group bg-gradient-to-br from-blue-50/90 to-cyan-50/90 dark:from-zinc-900/90 dark:to-blue-900/30 border-blue-200/50 dark:border-zinc-800/50 rounded-3xl active:scale-95 hover:shadow-2xl hover:shadow-blue-500/20 backdrop-blur-xl"
            >
              <div className="absolute inset-0 transition-opacity duration-500 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-blue-500/10 to-cyan-500/10"></div>
              <div className="relative p-4 mb-3 text-blue-600 transition-all duration-300 bg-white shadow-lg dark:bg-slate-900 rounded-2xl group-hover:scale-110 group-hover:rotate-6">
                <Wrench size={22} />
              </div>
              <span className="relative text-sm font-bold text-slate-700 dark:text-slate-200">Tools</span>
            </button>

            {/* 🔒 Secret Vault — ✅ navigate('/vault') */}
            <button 
              onClick={goToVault}
              className="relative flex items-center justify-between col-span-2 p-5 overflow-hidden transition-all duration-300 border group bg-gradient-to-br from-slate-900/95 to-black/95 dark:from-black/95 dark:to-slate-950/95 border-slate-700/50 rounded-3xl active:scale-95 hover:shadow-2xl hover:shadow-pink-500/30 backdrop-blur-xl"
            >
              <div className="absolute inset-0 opacity-20 group-hover:opacity-30 bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-blue-500/20 animate-gradient-x bg-[length:200%_auto] transition-opacity"></div>
              
              <div className="relative flex items-center gap-4">
                <div className="p-3 text-pink-500 transition-all duration-300 shadow-lg rounded-2xl bg-slate-800 group-hover:text-white group-hover:bg-gradient-to-br from-pink-500 to-purple-500 group-hover:scale-110 group-hover:rotate-6">
                  <Lock size={20} />
                </div>
                <div className="text-left">
                  <div className="text-base font-bold text-white">Secret Vault</div>
                  <div className="text-[11px] text-slate-400">Tap to unlock mysteries</div>
                </div>
              </div>
              
              <div className="relative flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50"></div>
                <ArrowRight className="text-white transition-all duration-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-1" size={18} />
              </div>
            </button>

            {/* 🌟 GitHub Button */}
            <div className="flex justify-center col-span-2 py-4">
              <div className="relative w-full group">
                <div className="absolute transition-all duration-700 -inset-1 bg-gradient-to-r from-purple-500/0 via-pink-500/0 to-purple-500/0 group-hover:from-purple-500/20 group-hover:via-pink-500/20 group-hover:to-purple-500/20 rounded-3xl blur-xl"></div>
                <GitHubStarButton 
                  owner="rahimmishu" 
                  repo="rahim-saroar" 
                  stars={1870} 
                  className="relative justify-center w-full py-4 text-sm font-bold transition-all duration-300 shadow-xl hover:shadow-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AppNavbar;