import { Link } from 'react-router-dom';
import { getCommonWhatsappHref } from '../config/showroom.js';

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Quality-Verified Vehicles',
    desc: '200+ point mechanical, electrical, and chassis inspection conducted by certified automotive specialists.',
  },
  {
    title: 'Transparent Pricing',
    desc: 'Clear, market-benchmarked INR pricing with negotiable clarity and zero hidden dealership markups.',
  },
  {
    title: 'Direct Showroom Trust',
    desc: 'Personally verified vehicles with genuine odometer checks and complete service history disclosures.',
  },
  {
    title: 'Easy Documentation',
    desc: 'End-to-end RC transfer, RTO paperwork, NOC handling, and instant insurance renewal support.',
  },
  {
    title: 'Secure Buying Experience',
    desc: 'Instant re-finance options up to 85% and verified documentation so you buy with complete confidence.',
  },
  {
    title: 'Side-by-Side Comparison',
    desc: 'Compare vehicle specs, kilometers driven, fuel type, and monthly EMIs side by side before visiting.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Discover Your Car',
    desc: 'Browse verified listings by category, brand, budget, and fuel type, and compare specs side by side.',
  },
  {
    step: 2,
    title: 'Inspect and Connect on WhatsApp',
    desc: 'Schedule a Pandara showroom test drive, chat directly on WhatsApp, and review full service records.',
  },
  {
    step: 3,
    title: 'Complete Your Purchase',
    desc: 'Finalize transparent payment or instant re-finance while M/S Mahaveer Motors handles your RTO RC transfer.',
  },
];

const DRIVER_STORIES = [
  {
    initials: 'AK',
    name: 'Ananya Kulkarni',
    meta: 'Bought 2022 Hyundai Creta · Odisha',
    quote:
      '"The 200-point inspection report matched every single detail when I test-drove the Creta. RC transfer finished smoothly without a single hassle."',
  },
  {
    initials: 'RM',
    name: 'Rohan Malhotra',
    meta: 'Sold 2021 Honda City · Bhubaneswar',
    quote:
      '"Shared my Honda City details for valuation on Sunday morning and received a fair, transparent offer after inspection by Tuesday."',
  },
  {
    initials: 'VS',
    name: 'Vikramaditya Singh',
    meta: 'Bought 2023 Mahindra XUV700 · Cuttack',
    quote:
      '"Zero pressure, clean upfront pricing, and genuine service records. Comparing vehicles side by side saved us days of showroom visits."',
  },
];

export function HomeShowcaseSections() {
  const sellWhatsappHref = getCommonWhatsappHref(
    'Namaste M/S Mahaveer Motors! I would like to sell / exchange my car at your Pandara, Bhubaneswar showroom.'
  );

  return (
    <>
      {/* Why Choose Mahaveer Motors + How It Works */}
      <section className="py-10 sm:py-12 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8 sm:gap-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] tracking-tight">
              Why Choose Mahaveer Motors?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Every vehicle and transaction is built for clarity, fairness, and peace of mind.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {WHY_CHOOSE_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-all flex flex-col gap-2"
                >
                  <h3 className="font-display text-base font-bold text-[#0B2559]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* How It Works */}
          <div className="rounded-3xl bg-slate-50/70 border border-slate-200/90 p-6 sm:p-8 shadow-2xs">
            <h2 className="font-display text-2xl font-bold text-[#0B2559] tracking-tight">
              How It Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              From discovery to driving home in three straightforward steps.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((s) => (
                <div key={s.step} className="flex flex-col items-start gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#E63918] text-white text-xs font-bold inline-flex items-center justify-center tabular-nums shadow-2xs">
                    {s.step}
                  </span>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#0B2559]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trusted by Drivers + Final CTA Banner */}
      <section className="py-10 sm:py-12 bg-slate-50/60 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8 sm:gap-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] tracking-tight">
              Trusted by Drivers Across India
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Real stories from buyers and sellers who switched to transparent car ownership.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {DRIVER_STORIES.map((story) => (
                <article
                  key={story.name}
                  className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-5"
                >
                  <p className="font-merriweather text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {story.quote}
                  </p>

                  <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-red-50 text-[#E63918] text-xs font-bold flex items-center justify-center shrink-0">
                      {story.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#0B2559] truncate">
                        {story.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{story.meta}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Ready to Find Your Next Car? CTA Card */}
          <div className="rounded-3xl bg-slate-100/90 border border-slate-200/90 p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-lg">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] leading-tight tracking-tight">
                Ready to Find Your Next Car?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Explore verified pre-owned cars at M/S Mahaveer Motors or connect with us to sell
                your car with quick valuation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/cars"
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
              >
                Explore Cars
              </Link>
              {sellWhatsappHref ? (
                <a
                  href={sellWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2559] active:scale-[0.99] text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
                >
                  Sell Your Car
                </a>
              ) : (
                <Link
                  to="/about"
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2559] active:scale-[0.99] text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
                >
                  Sell Your Car
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
