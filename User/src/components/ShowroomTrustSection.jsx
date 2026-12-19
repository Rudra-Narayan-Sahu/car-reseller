import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import mahaveerCard from '../assets/brand/mahaveer-card.jpg';
import { SHOWROOM_INFO } from '../config/showroom.js';

export function ShowroomTrustSection() {
  return (
    <section className="py-10 sm:py-12 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Proprietor & Narrative */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <span className="self-start px-3 py-1 rounded-full bg-[#0B2559] text-white text-xs font-semibold">
            Proprietor: {SHOWROOM_INFO.proprietor}
          </span>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B2559] leading-tight tracking-tight">
            Trusted Pre-Owned Car Hub at Pandara, Bhubaneswar
          </h2>

          <p className="font-merriweather text-sm text-slate-600 leading-relaxed">
            Led by Proprietor {SHOWROOM_INFO.proprietor}, M/S Mahaveer Motors is Bhubaneswar&apos;s
            premier one-stop destination for certified old car sale &amp; purchase, rapid re-finance
            approvals, and precision Car Spa detailing. Every car in our showroom goes through a strict
            200-point inspection, verified odometer check, and transparent RC transfer guarantee.
          </p>
        </div>

        {/* Right: Official Showroom Visiting Card + CTA */}
        <div className="lg:col-span-6 flex flex-col items-center gap-4">
          <div className="w-full rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-lg">
            <img
              src={mahaveerCard}
              alt="M/S Mahaveer Motors Official Showroom Card - Jilu Prusty Proprietor"
              loading="lazy"
              className="w-full h-auto block"
            />
          </div>

          <Link
            to="/about"
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0B2559] hover:bg-[#12367E] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all"
          >
            <span>More About Us &amp; Showroom Services</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
