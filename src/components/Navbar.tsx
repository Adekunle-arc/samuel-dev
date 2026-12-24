import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Download, Menu, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { trackAnalyticsEvent } from '../services/portfolioService';

const NAV_ITEMS = [
  { num: '01', to: '/', label: 'Home' },
  { num: '02', to: '/about', label: 'About' },
  { num: '03', to: '/skills', label: 'Skills' },
  { num: '04', to: '/works', label: 'Works' },
  { num: '05', to: '/contact', label: 'Contact' },
];

export function Navbar() {
  const { profile, cv } = usePortfolio();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#071426]/85 backdrop-blur-md border-b border-[#38BDF8]/12 text-[#F0F6FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean AS monogram + Single-line brand wordmark */}
          <Link
            to="/"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus:outline-none"
          >
            <span className="w-9 h-9 rounded-lg bg-[#0F2544] border border-[#38BDF8]/30 flex items-center justify-center font-mono-tabular text-xs font-semibold text-[#7DD3FC] group-hover:border-[#38BDF8] group-hover:bg-[#143056] transition-colors">
              AS
            </span>
            <span className="font-display text-sm sm:text-base font-bold tracking-wide text-[#F0F6FC] uppercase group-hover:text-[#7DD3FC] transition-colors">
              {profile.displayName || 'Adeniran Samuel'}
            </span>
          </Link>

          {/* Zone 2: Clean single-line typography navigation links (Desktop) */}
          <nav className="hidden md:flex items-center gap-8" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#7DD3FC] border-[#38BDF8]'
                      : 'text-[#94A3B8] border-transparent hover:text-[#F0F6FC] hover:border-[#38BDF8]/40'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Desktop) + Clean Menu Trigger (Mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-[#38BDF8] text-[#071426] rounded-lg hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
            >
              Contact Me
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl bg-[#0F2544]/90 border border-[#38BDF8]/25 text-[#F0F6FC] hover:border-[#38BDF8]/60 transition-colors"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Minimal Navigation Drawer (Mobile) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden fixed inset-0 top-16 z-50 bg-[#071426]/98 backdrop-blur-lg blueprint-grid px-6 py-10 flex flex-col justify-between overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Menu"
          >
            <nav className="divide-y divide-[#38BDF8]/12 border-y border-[#38BDF8]/12">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="py-5 flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono-tabular text-xs text-[#38BDF8]">{item.num}</span>
                      <span
                        className={`font-display text-2xl font-bold transition-colors ${
                          active ? 'text-[#38BDF8]' : 'text-[#F0F6FC] group-hover:text-[#7DD3FC]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#94A3B8] group-hover:text-[#38BDF8]" />
                  </Link>
                );
              })}
            </nav>

            <div className="pt-8 space-y-4">
              {cv && cv.allowDownload && cv.fileUrl && (
                <a
                  href={cv.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={cv.fileName}
                  onClick={() => void trackAnalyticsEvent('cv_download', '/mobile-menu-cv')}
                  className="inline-flex items-center justify-center gap-2 w-full py-3.5 text-sm font-semibold bg-[#0F2544] border border-[#38BDF8]/30 text-[#F0F6FC] rounded-xl"
                >
                  <Download className="w-4 h-4 text-[#38BDF8]" />
                  View / Download CV
                </a>
              )}
              <p className="text-xs font-mono-tabular text-[#94A3B8] text-center">
                {profile.email} · {profile.location}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
