import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import mahaveerCard from '../assets/brand/mahaveer-card.jpg';
import { SHOWROOM_INFO } from '../config/showroom.js';

const HIGHLIGHTS = [
  '200-Point Certified Mechanical & Body Inspection',
  'Instant Re-Finance & Easy EMI Facility up to 85%',
  '100% Genuine RC Transfer & Insurance Support',
  'In-House Car Spa, Ceramic Polish & Service Bay',
];

const COUNTERS = [
  { value: '12+', label: 'Years Trust', colorClass: 'text-[#E63918]' },
  { value: '1,850+', label: 'Cars Sold', colorClass: 'text-[#0B2559]' },
  { value: '200-Pt', label: 'Inspection', colorClass: 'text-emerald-600' },
];

export function ShowroomTrustSection() {
  return (
    <section className="py-12 sm:py-14 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Narrative, Checkmarks & Counters */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <span className="self-start px-3 py-1 rounded-full bg-[#0B2559] text-white text-xs font-bold">
            Proprietor: {SHOWROOM_INFO.proprietor}
          </span>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B2559] leading-tight">
            Trusted Pre-Owned Car Hub at Pandara, Bhubaneswar
          </h2>

          <p className="font-merriweather text-sm text-slate-600 leading-relaxed">
            Led by Proprietor {SHOWROOM_INFO.proprietor}, M/S Mahaveer Motors is Bhubaneswar&apos;s
            premier one-stop destination for certified old car sale &amp; purchase, rapid re-finance
            approvals, and precision Car Spa detailing. Every car in our showroom goes through a strict
            200-point inspection, verified odometer check, and transparent RC transfer guarantee.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-slate-700 pt-1">
            {HIGHLIGHTS.map((item) => (
              <div key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-200/80">
            {COUNTERS.map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <span className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${stat.colorClass}`}>
                  {stat.value}
                </span>
                <span className="text-xs font-medium text-slate-500 mt-0.5">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Official Showroom Visiting Card + CTA */}
        <div className="lg:col-span-6 flex flex-col items-center gap-4">
          <div className="w-full rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xl">
            <img
              src={mahaveerCard}
              alt="M/S Mahaveer Motors Official Showroom Card - Jilu Prusty Proprietor"
              loading="lazy"
              className="w-full h-auto block"
            />
          </div>

          <Link
            to="/about"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0B2559] hover:bg-[#12367E] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <span>More About Us &amp; Showroom Services</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
