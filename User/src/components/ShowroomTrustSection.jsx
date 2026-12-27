import { Link } from 'react-router-dom';
import mahaveerCard from '../assets/brand/mahaveer-card.jpg';
import { SHOWROOM_INFO } from '../config/showroom.js';
import { SkeletonBox } from './Skeletons.jsx';

const SHOWROOM_GUARANTEES = [
  '200-Point Mechanical & Body Inspection',
  'Instant Re-Finance & Loan Assistance',
  '100% Genuine RC Transfer & Insurance',
  'In-House Car Spa, Polish & Service Bay',
];

export function ShowroomTrustSection({ totalAvailable = 0, brandsCount = 0, loading = false }) {
  return (
    <section className="py-10 sm:py-14 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Proprietor, Narrative & Live Showroom Proof */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <span className="self-start px-3 py-1 rounded-full bg-[#0B2559] text-white text-xs font-semibold">
            Proprietor: {SHOWROOM_INFO.proprietor}
          </span>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B2559] leading-tight tracking-tight">
            Reliable Pre-Owned &amp; 2nd Hand Car Showroom in Pandara, Bhubaneswar
          </h2>

          <p className="text-sm text-slate-600 leading-relaxed">
            Led by Proprietor {SHOWROOM_INFO.proprietor}, M/S Mahaveer Motors is a trusted
            second-hand and used car dealer in Bhubaneswar, Odisha (Pandara / Pandra) — helping
            customers buy, sell, and exchange budget-friendly certified cars with rapid re-finance
            approvals, 200-point inspection, verified odometer checks, and RC transfer support.
          </p>

          {/* 2x2 Sticker-Free Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {SHOWROOM_GUARANTEES.map((point) => (
              <div
                key={point}
                className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 border-l-[3px] border-l-[#0B2559]"
              >
                <p className="text-xs font-semibold text-[#0B2559] leading-snug">{point}</p>
              </div>
            ))}
          </div>

          {/* Live Metrics Row */}
          <div className="grid grid-cols-3 gap-3 pt-4 mt-1 border-t border-slate-200/80">
            <div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#E63918] tabular-nums">
                {loading ? (
                  <SkeletonBox as="span" className="inline-block h-7 w-10 rounded" />
                ) : (
                  totalAvailable
                )}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 mt-0.5">
                Live Listed Cars
              </p>
            </div>
            <div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2559] tabular-nums">
                {loading ? (
                  <SkeletonBox as="span" className="inline-block h-7 w-10 rounded" />
                ) : (
                  brandsCount
                )}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 mt-0.5">
                Active Brands
              </p>
            </div>
            <div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums">
                200-Pt
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 mt-0.5">
                Quality Checks
              </p>
            </div>
          </div>
        </div>

        {/* Right: Official Showroom Visiting Card + CTA */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start gap-4">
          <div className="w-full rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-lg">
            <img
              src={mahaveerCard}
              alt="M/S Mahaveer Motors Official Showroom Card - Jilu Prusty Proprietor"
              width="1024"
              height="624"
              loading="lazy"
              decoding="async"
              className="w-full h-auto block"
            />
          </div>

          <Link
            to="/about"
            className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#0B2559] hover:bg-[#12367E] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all"
          >
            More About Us &amp; Showroom Services →
          </Link>
        </div>
      </div>
    </section>
  );
}
