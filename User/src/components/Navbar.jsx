import { Menu, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { getCommonWhatsappHref, SHOWROOM_INFO } from '../config/showroom.js';
import { BrandLogo } from './BrandLogo.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/cars', label: 'Buy Cars' },
  { to: '/cars?featured=true', label: 'Featured' },
  { to: '/about', label: 'About Us' },
  { to: '/privacy', label: 'Trust & Privacy' },
];

export function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isFeaturedQuery = new URLSearchParams(location.search).get('featured') === 'true';

  function isNavItemActive(to) {
    if (to === '/') return location.pathname === '/';
    if (to === '/cars?featured=true') return location.pathname === '/cars' && isFeaturedQuery;
    if (to === '/cars') return location.pathname.startsWith('/cars') && !isFeaturedQuery;
    return location.pathname === to;
  }

  const commonWhatsappHref = getCommonWhatsappHref();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Top Utility Strip */}
      <div className="hidden md:block bg-[#0B2559] text-white text-xs">
        <div className="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center text-slate-200">
            <span className="font-medium">{SHOWROOM_INFO.address}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-200 font-medium tabular-nums">
            {/* <Phone className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> */}
            <a href={`tel:${SHOWROOM_INFO.phones[0].tel}`} className="hover:text-white">
              {SHOWROOM_INFO.phones[0].display}
            </a>
            <span className="text-white/40">/</span>
            <a href={`tel:${SHOWROOM_INFO.phones[1].tel}`} className="hover:text-white">
              {SHOWROOM_INFO.phones[1].display}
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[68px] flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 lg:flex-initial">
          <BrandLogo size="md" />
          <div className="flex flex-col leading-tight min-w-0">
            <span className="font-display text-sm sm:text-lg font-extrabold tracking-tight text-[#0B2559] truncate">
              M/S MAHAVEER MOTORS
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 -mt-0.5 truncate">
              Old Car Sale &amp; Purchase • Pandara, Bhubaneswar
            </span>
          </div>
        </Link>

        {/* Center Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active = isNavItemActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'text-[#E63918] bg-red-50/80'
                    : 'text-slate-700 hover:text-[#0B2559] hover:bg-slate-100/80'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {commonWhatsappHref ? (
            <a
              href={commonWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Us</span>
            </a>
          ) : (
            <Link
              to="/cars"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Browse &amp; Enquire</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open mobile menu"
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-[#0B2559] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-Over Drawer (portaled outside sticky/backdrop-blur header) */}
      {mobileOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileOpen(false);
            }}
            className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/50 backdrop-blur-[1px] animate-modal-backdrop"
          >
            <div className="w-80 max-w-full h-full overflow-y-auto bg-white flex flex-col justify-between shadow-2xl animate-modal-panel">
              <div>
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <BrandLogo size="sm" />
                    <span className="font-display text-sm font-extrabold text-[#0B2559]">
                      M/S MAHAVEER MOTORS
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close mobile menu"
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="p-4 flex flex-col gap-1">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                        isNavItemActive(item.to)
                          ? 'bg-red-50 text-[#E63918]'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B2559]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
              <div className="p-4 border-t border-slate-200 flex flex-col gap-2">
                <a
                  href={`tel:${SHOWROOM_INFO.phones[0].tel}`}
                  className="w-full min-h-[42px] py-2.5 rounded-full bg-[#0B2559] hover:bg-[#12367E] text-white text-sm font-semibold text-center inline-flex items-center justify-center transition-colors"
                >
                  Call {SHOWROOM_INFO.phones[0].display}
                </a>
                {commonWhatsappHref && (
                  <a
                    href={commonWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="w-full min-h-[42px] py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Chat on WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
