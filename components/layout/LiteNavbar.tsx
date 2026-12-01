// 📱 LiteNavbar.tsx — Mobile Lite Version (Orange / Peach redesign)
// Header: লোগো + নাম (বামে), glass grid-button (ডানে) → চাপলে bottom-sheet menu
// backdrop-blur নেই (mobile GPU). সব আগের logic (auth, navigate, scroll) অক্ষত।
// ✅ PC-তে AppNavbar ব্যবহার হয় — এই ফাইল শুধু isMobileLite হলে লোড হয়।

import React, { useState, useEffect } from 'react';
import {
  X, LayoutGrid, Camera, Wrench, Home, Briefcase,
  BookOpen, User, Mail, Lock, LogOut, LogIn, ArrowRight,
  UserCircle, Settings,
} from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import AuthModal from '../modals/AuthModal';
import { useNavigate } from 'react-router-dom';
import './lite-theme.css';

interface NavbarProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const LiteNavbar: React.FC<NavbarProps> = ({ isDarkMode, toggleTheme }) => {
  const [isOpen, setIsOpen]               = useState(false);
  const [scrolled, setScrolled]           = useState(false);
  const { user, logout }                  = useAuth();
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const navigate                          = useNavigate();

  const navLinks = [
    { label: 'Home',     href: '#home',      icon: <Home size={18} /> },
    { label: 'Projects', href: '#projects',  icon: <Briefcase size={18} /> },
    { label: 'Results',  href: '#resources', isSpecial: true, icon: <BookOpen size={18} /> },
    { label: 'About',    href: '#about',     icon: <User size={18} /> },
    { label: 'Contact',  href: '#contact',   icon: <Mail size={18} /> },
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Esc চাপলে menu বন্ধ
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsOpen(false);
    if (window.location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(href.replace('#', ''))?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }
    const el = document.getElementById(href.replace('#', ''));
    if (el) {
      setTimeout(() => {
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.pageYOffset - 80,
          behavior: 'smooth',
        });
      }, 300);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setIsOpen(false);
      navigate('/');
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  const go = (path: string) => { setIsOpen(false); navigate(path); };

  /* ─── User info ─── */
  const userMetadata = user?.user_metadata;
  const userDisplayName =
    (typeof userMetadata?.displayName === 'string' && userMetadata.displayName) ||
    (typeof userMetadata?.full_name === 'string' && userMetadata.full_name) ||
    (typeof userMetadata?.name === 'string' && userMetadata.name) ||
    null;
  const userAvatar =
    (typeof userMetadata?.photoURL === 'string' && userMetadata.photoURL) ||
    (typeof userMetadata?.avatar_url === 'string' && userMetadata.avatar_url) ||
    (typeof userMetadata?.picture === 'string' && userMetadata.picture) ||
    null;
  const userInitial = userDisplayName
    ? userDisplayName.charAt(0).toUpperCase()
    : user?.email?.charAt(0)?.toUpperCase() || 'U';

  const renderAvatar = (size = 36) => (
    <div
      className="flex-shrink-0 overflow-hidden rounded-full"
      style={{ width: size, height: size, border: '2px solid var(--lm-orange-2)' }}
    >
      {userAvatar ? (
        <img
          src={userAvatar}
          alt={userDisplayName || 'User'}
          className="object-cover w-full h-full"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        <div className="flex items-center justify-center w-full h-full text-sm font-bold lm-btn">
          {userInitial}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* ═══════ HEADER ═══════ */}
      <header
        className={`lm-scope fixed left-1/2 -translate-x-1/2 z-[50] w-[calc(100%-1.5rem)] max-w-[480px] transition-[top] duration-300 ${
          scrolled ? 'top-2' : 'top-3'
        }`}
      >
        <div
          className={`flex items-center justify-between rounded-[22px] transition-all duration-300 ${
            scrolled ? 'lm-nav-solid px-3 py-2' : 'px-4 py-4 border border-transparent'
          }`}
        >
          {/* Logo */}
          <a
            href="#home"
            onClick={(e) => handleLinkClick(e, '#home')}
            className="flex items-center gap-2.5 lm-press"
            aria-label="Rahim Saroar — Home"
          >
            <span className="grid text-lg font-bold lm-btn w-10 h-10 rounded-[14px] place-items-center">R</span>
            <span className="text-[17px] font-semibold lm-ink">Rahim</span>
          </a>

          <div className="flex items-center gap-2">
            {user && (
              <button
                onClick={() => go('/profile')}
                className="flex items-center lm-press"
                aria-label="Go to Profile"
              >
                {renderAvatar(36)}
              </button>
            )}

            {/* Grid / close button */}
            <button
              onClick={() => setIsOpen((v) => !v)}
              className="grid w-11 h-11 rounded-[14px] place-items-center lm-glass lm-press lm-accent"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={20} /> : <LayoutGrid size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* ═══════ MENU SHEET ═══════ */}
      <div
        className="lm-scope fixed inset-0 z-[49]"
        style={{
          visibility: isOpen ? 'visible' : 'hidden',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: isOpen
            ? 'opacity 0.25s ease'
            : 'opacity 0.25s ease, visibility 0s linear 0.3s',
        }}
        aria-hidden={!isOpen}
      >
        <div className="absolute inset-0 bg-black/55" onClick={() => setIsOpen(false)} />

        <div
          role="dialog"
          aria-label="Menu"
          className={`absolute bottom-0 left-1/2 w-full max-w-[480px] -translate-x-1/2 rounded-t-[32px] p-5 pb-8 max-h-[88vh] overflow-y-auto transition-transform duration-300 ease-out lm-card ${
            isOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
          style={{ borderBottom: 'none' }}
        >
          <div className="flex justify-center mb-4">
            <div className="w-10 h-1 rounded-full" style={{ background: 'var(--lm-line)' }} />
          </div>

          {/* Theme row */}
          <div className="flex items-center justify-between px-4 py-3 mb-4 rounded-2xl" style={{ background: 'var(--lm-surface-2)' }}>
            <span className="text-sm font-semibold lm-ink">{isDarkMode ? 'Dark mode' : 'Light mode'}</span>
            <ThemeToggle isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
          </div>

          {/* Auth */}
          <div className="mb-4">
            {user ? (
              <div className="overflow-hidden rounded-2xl" style={{ background: 'var(--lm-surface-2)' }}>
                <div className="flex items-center gap-3 p-4">
                  {renderAvatar(44)}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate lm-ink">{userDisplayName || 'User'}</div>
                    <div className="text-xs truncate lm-muted">{user.email}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex-shrink-0 p-2 text-red-500 rounded-xl lm-press"
                    aria-label="Logout"
                  >
                    <LogOut size={17} />
                  </button>
                </div>
                <div className="grid grid-cols-2" style={{ borderTop: '1px solid var(--lm-line)' }}>
                  <button
                    onClick={() => go('/profile')}
                    className="flex items-center justify-center gap-2 py-3 text-sm font-semibold lm-accent lm-press"
                    style={{ borderRight: '1px solid var(--lm-line)' }}
                  >
                    <Settings size={15} /> My Profile
                  </button>
                  <button
                    onClick={() => go('/profile')}
                    className="flex items-center justify-center gap-2 py-3 text-sm font-semibold lm-accent lm-press"
                  >
                    <UserCircle size={15} /> Dashboard
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => { setIsOpen(false); setAuthModalOpen(true); }}
                className="flex items-center justify-center w-full gap-2 py-3.5 font-semibold rounded-2xl lm-btn lm-press"
              >
                <LogIn size={18} /> Sign In / Register
              </button>
            )}
          </div>

          {/* Links */}
          <nav className="flex flex-col gap-2 mb-4" aria-label="Sections">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="flex items-center gap-4 p-3 font-semibold rounded-2xl lm-press lm-ink"
                style={{
                  background: 'var(--lm-surface-2)',
                  border: link.isSpecial ? '1px solid var(--lm-orange-2)' : '1px solid transparent',
                }}
              >
                <span className="grid w-10 h-10 rounded-xl place-items-center lm-chip">{link.icon}</span>
                <span>{link.label}</span>
                <ArrowRight size={16} className="ml-auto opacity-40" />
              </a>
            ))}
          </nav>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => go('/gallery')}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl lm-chip lm-press"
            >
              <Camera size={22} />
              <span className="text-sm font-semibold">Gallery</span>
            </button>
            <button
              onClick={() => go('/tools')}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl lm-chip lm-press"
            >
              <Wrench size={22} />
              <span className="text-sm font-semibold">Tools</span>
            </button>
            <button
              onClick={() => go('/vault')}
              className="flex items-center col-span-2 gap-3 p-4 text-white rounded-2xl lm-press"
              style={{ background: '#1c1410' }}
            >
              <Lock size={18} style={{ color: '#FFA05A' }} />
              <span className="font-semibold">Secret Vault</span>
              <span className="w-2 h-2 ml-auto bg-red-500 rounded-full" />
            </button>
          </div>
        </div>
      </div>

      {isAuthModalOpen && (
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setAuthModalOpen(false)} />
      )}
    </>
  );
};

export default LiteNavbar;