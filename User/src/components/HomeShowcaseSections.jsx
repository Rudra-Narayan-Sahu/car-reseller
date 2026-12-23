import { useState } from 'react';
import { Link } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { getCommonWhatsappHref, SHOWROOM_INFO } from '../config/showroom.js';

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Quality-Verified Vehicles',
    desc: '200+ point mechanical, electrical, and chassis inspection conducted by experienced showroom specialists.',
  },
  {
    title: 'Transparent Pricing',
    desc: 'Clear, market-benchmarked INR pricing with negotiable clarity and zero hidden dealership charges.',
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
    title: 'Instant Re-Finance Support',
    desc: 'Tailored Odisha loan processing guidance and clear paperwork so you buy with complete confidence.',
  },
  {
    title: 'Side-by-Side Comparison',
    desc: 'Compare verified specs, kilometers driven, fuel type, and pricing side by side before your test drive.',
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
    desc: 'Schedule a Pandara showroom test drive, chat directly on WhatsApp, and review full vehicle details.',
  },
  {
    step: 3,
    title: 'Complete Your Purchase',
    desc: 'Finalize transparent payment or re-finance while M/S Mahaveer Motors handles your RTO RC transfer.',
  },
];

const DRIVER_STORIES = [
  {
    initials: 'AK',
    name: 'Ananya Kulkarni',
    meta: 'Bought 2022 Hyundai Creta · Odisha',
    quote:
      '"The inspection checklist matched every single detail when I test-drove the Creta. RC transfer finished smoothly without a single hassle."',
  },
  {
    initials: 'RM',
    name: 'Rohan Malhotra',
    meta: 'Sold 2021 Honda City · Bhubaneswar',
    quote:
      '"Shared my Honda City details for valuation on Sunday morning and received a fair, transparent offer after inspection."',
  },
  {
    initials: 'VS',
    name: 'Vikramaditya Singh',
    meta: 'Bought 2023 Mahindra XUV700 · Cuttack',
    quote:
      '"Zero pressure, clean upfront pricing, and genuine records. Comparing vehicles side by side saved us days of showroom visits."',
  },
];

const SERVICE_OPTIONS = [
  { value: 'Buy / Test Drive a Car', label: 'Buy / Test Drive a Car' },
  { value: 'Car Re-Finance / Loan', label: 'Car Re-Finance / Loan' },
  { value: 'Car Spa, Polish & Service', label: 'Car Spa, Polish & Service' },
  { value: 'Sell / Exchange My Car', label: 'Sell / Exchange My Car' },
];

export function HomeShowcaseSections({ latestCars = [] }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceInterest, setServiceInterest] = useState(SERVICE_OPTIONS[0].value);
  const [selectedCarId, setSelectedCarId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formStatus, setFormStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sellWhatsappHref = getCommonWhatsappHref(
    'Namaste M/S Mahaveer Motors! I would like to sell / exchange my car at your Pandara, Bhubaneswar showroom.'
  );

  const chosenCar = latestCars.find((c) => String(c.id) === String(selectedCarId));
  const chosenCarLabel = chosenCar ? `${chosenCar.manufacturingYear} ${chosenCar.name}` : null;

  const directWhatsappHref = getCommonWhatsappHref(
    [
      `Namaste ${SHOWROOM_INFO.proprietor} ji!`,
      customerName.trim() ? `Name: ${customerName.trim()}` : null,
      customerPhone.trim() ? `Mobile: ${customerPhone.trim()}` : null,
      `Enquiry Type: ${serviceInterest}`,
      chosenCarLabel ? `Selected Car: ${chosenCarLabel}` : null,
      notes.trim() ? `Message: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n')
  );

  async function handleEnquirySubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormStatus('');

    const cleanName = customerName.trim();
    const digits = customerPhone.replace(/[^\d]/g, '');

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (digits.length < 7 || digits.length > 15) {
      setFormError('Please enter a valid mobile or WhatsApp number (7-15 digits).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await userApi.createShowroomQuery({
        customer_name: cleanName,
        customer_phone: digits,
        service_interest: serviceInterest,
        car_id: chosenCar ? Number(chosenCar.id) : null,
        message: notes.trim() || null,
        website: '',
      });

      const savedId = res?.data?.id ? `#${res.data.id} ` : '';
      setFormStatus(
        `Enquiry ${savedId}submitted! M/S Mahaveer Motors will review and respond shortly.`
      );
      setCustomerName('');
      setCustomerPhone('');
      setSelectedCarId('');
      setNotes('');
    } catch (err) {
      setFormError(err?.message || 'Unable to submit enquiry right now. Please try again or use Direct WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Why Choose Mahaveer Motors + How It Works */}
      <section className="py-10 sm:py-12 bg-slate-50/70 border-t border-slate-200/80">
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
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-xs">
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

      {/* Visit Pandara Showroom Enquiry Band + Driver Stories + Final CTA */}
      <section className="py-10 sm:py-12 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-10 sm:gap-12">
          {/* Customer Stories */}
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] tracking-tight">
              Trusted by Drivers Across Odisha
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Real stories from buyers and sellers who switched to transparent car ownership.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {DRIVER_STORIES.map((story) => (
                <article
                  key={story.name}
                  className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-6 shadow-2xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-5"
                >
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {story.quote}
                  </p>

                  <div className="pt-4 border-t border-slate-200/80 flex items-center gap-3">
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

          {/* Visit Pandara Showroom Enquiry Split (Reconstructed from reference bottom band) */}
          <div className="rounded-3xl bg-gradient-to-br from-[#06183D] via-[#0B2559] to-[#12367E] p-6 sm:p-10 text-white shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#FACC15]">
                VISIT PANDARA SHOWROOM
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight tracking-tight">
                Book a Test Drive, Re-Finance or Car Spa
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Speak directly with Proprietor{' '}
                <strong className="text-white font-semibold">{SHOWROOM_INFO.proprietor}</strong> and
                our showroom specialists in Bhubaneswar.
              </p>

              <div className="pt-2 border-t border-white/15 flex flex-col gap-2 text-xs sm:text-sm text-slate-200">
                <p>{SHOWROOM_INFO.address}</p>
                <p className="tabular-nums font-semibold text-white">
                  <a href={`tel:${SHOWROOM_INFO.phones[0].tel}`} className="hover:text-[#FACC15]">
                    {SHOWROOM_INFO.phones[0].display}
                  </a>
                  {' / '}
                  <a href={`tel:${SHOWROOM_INFO.phones[1].tel}`} className="hover:text-[#FACC15]">
                    {SHOWROOM_INFO.phones[1].display}
                  </a>
                </p>
                <p>
                  <a href={`mailto:${SHOWROOM_INFO.email}`} className="hover:text-[#FACC15] break-all">
                    {SHOWROOM_INFO.email}
                  </a>
                </p>
              </div>
            </div>

            <form
              onSubmit={handleEnquirySubmit}
              className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 text-slate-900 shadow-lg flex flex-col gap-3.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                  Your Full Name *
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                  Mobile / WhatsApp Number *
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                  Service Interest
                  <select
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                  Select Vehicle (Optional)
                  <select
                    value={selectedCarId}
                    onChange={(e) => setSelectedCarId(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                  >
                    <option value="">General Showroom Enquiry</option>
                    {latestCars.map((car) => (
                      <option key={car.id} value={car.id}>
                        {car.manufacturingYear ? `${car.manufacturingYear} ` : ''}
                        {car.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                Message
                <textarea
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tell us which car model, budget, or Car Spa service you are looking for..."
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 resize-none"
                />
              </label>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[#E63918]">
                  {formError}
                </p>
              )}
              {formStatus && (
                <p role="status" className="text-xs font-medium text-emerald-700">
                  {formStatus}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E63918] hover:bg-[#C82E11] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
                {directWhatsappHref && (
                  <a
                    href={directWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
                  >
                    Direct WhatsApp
                  </a>
                )}
              </div>
            </form>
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
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
              >
                Explore Cars
              </Link>
              {sellWhatsappHref ? (
                <a
                  href={sellWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2559] active:scale-[0.99] text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
                >
                  Sell Your Car
                </a>
              ) : (
                <Link
                  to="/about"
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2559] active:scale-[0.99] text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all"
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
