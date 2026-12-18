import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SHOWROOM_INFO } from '../config/showroom.js';
import { BrandLogo } from './BrandLogo.jsx';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#06183D] text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="flex flex-col gap-3">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <p className="font-display text-base font-extrabold text-white leading-tight">
                {SHOWROOM_INFO.brandName}
              </p>
              <p className="text-[11px] font-semibold text-[#FACC15]">
                {SHOWROOM_INFO.tagline}
              </p>
            </div>
          </Link>
          <p className="text-xs text-slate-300/85 leading-relaxed">
            Bhubaneswar&apos;s trusted hub for certified pre-owned car sale &amp; purchase, transparent
            specs, re-finance assistance, and Car Spa detailing.
          </p>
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
              <Link to="/#advisor" className="hover:text-white transition-colors">
                Smart Car Advisor
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-white mb-3">Showroom Contact</h3>
          <ul className="flex flex-col gap-2.5 text-xs text-slate-300/90">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{SHOWROOM_INFO.address}</span>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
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
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
              <a href={`mailto:${SHOWROOM_INFO.email}`} className="hover:text-white transition-colors">
                {SHOWROOM_INFO.email}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-white mb-3">Trust &amp; Governance</h3>
          <ul className="flex flex-col gap-2 text-xs mb-3">
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About M/S Mahaveer Motors
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy &amp; Security Notice
              </Link>
            </li>
          </ul>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 text-[11px] font-semibold text-white">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
            200-Point Verified Showroom
          </span>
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
