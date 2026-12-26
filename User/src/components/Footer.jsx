import { Link } from 'react-router-dom';
import { SHOWROOM_INFO } from '../config/showroom.js';
import { BrandLogo } from './BrandLogo.jsx';
import { SocialLinks } from './SocialLinks.jsx';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#06183D] text-slate-300 border-t border-slate-800 mt-auto">
      <h2 className="sr-only">Showroom Footer Navigation</h2>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="flex flex-col gap-3">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <p className="font-display text-base font-bold text-white leading-tight">
                {SHOWROOM_INFO.brandName}
              </p>
              <p className="text-[11px] font-medium text-[#FACC15] mt-0.5">
                {SHOWROOM_INFO.tagline}
              </p>
            </div>
          </Link>
          <p className="text-xs text-slate-300/85 leading-relaxed">
            Bhubaneswar&apos;s trusted hub for certified pre-owned car sale &amp; purchase, transparent
            specs, re-finance assistance, and Car Spa detailing.
          </p>
          <SocialLinks variant="footer" className="pt-1" />
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-white mb-3">Marketplace</h3>
          <ul className="flex flex-col gap-2 text-xs">
            <li>
              <Link to="/cars" className="hover:text-white transition-colors">
                Buy Certified Used Cars
              </Link>
            </li>
            <li>
              <Link to="/cars?featured=true" className="hover:text-white transition-colors">
                Featured Showroom Inventory
              </Link>
            </li>
            <li>
              <Link to="/cars?saved=true" className="hover:text-white transition-colors">
                Saved Shortlist
              </Link>
            </li>
            <li>
              <Link to="/#quick-search" className="hover:text-white transition-colors">
                Quick Car Search
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-white mb-3">Showroom Contact</h3>
          <ul className="flex flex-col gap-2.5 text-xs text-slate-300/90">
            <li>
              <span>{SHOWROOM_INFO.address}</span>
            </li>
            <li>
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                {SHOWROOM_INFO.phones.map((p, idx) => (
                  <span key={p.tel}>
                    <a href={`tel:${p.tel}`} className="hover:text-white font-semibold tabular-nums">
                      {p.display}
                    </a>
                    {idx === 0 && <span className="text-slate-500 ml-1">/</span>}
                  </span>
                ))}
              </div>
            </li>
            <li>
              <a href={`mailto:${SHOWROOM_INFO.email}`} className="hover:text-white transition-colors">
                {SHOWROOM_INFO.email}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-white mb-3">Trust &amp; Governance</h3>
          <ul className="flex flex-col gap-2 text-xs">
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About M/S Mahaveer Motors
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-white transition-colors">
                FAQ &amp; Common Answers
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy &amp; Security Notice
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>&copy; {year} {SHOWROOM_INFO.brandName}. All rights reserved.</p>
          <p>Pandara, Bhubaneswar · Live API Inventory</p>
        </div>
      </div>
    </footer>
  );
}
