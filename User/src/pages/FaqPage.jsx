import { ChevronRight, MapPin, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { getCommonWhatsappHref, SHOWROOM_INFO } from '../config/showroom.js';
import { buildAbsoluteUrl, buildBreadcrumbSchema, useSeo } from '../utils/seo.js';

const FAQ_ITEMS = [
  {
    id: 'inspection',
    question: 'How are pre-owned vehicles inspected at M/S Mahaveer Motors?',
    summary: 'Learn how our 200-point mechanical, odometer, and document verification protects every buyer.',
    answer:
      'Every second-hand and certified pre-owned car listed at M/S Mahaveer Motors in Pandara (Pandra), Bhubaneswar goes through a 200-point physical, mechanical, electrical, and chassis check along with odometer verification and RC/service history review before going live.',
  },
  {
    id: 'refinance',
    question: 'Does M/S Mahaveer Motors offer car re-finance or EMI options?',
    summary: 'Explore easy used-car re-finance facilities, EMI calculations, and lender support at our showroom.',
    answer:
      'Yes. We provide re-finance assistance on budget-friendly second-hand and certified pre-owned cars across Bhubaneswar and Odisha (with financing support up to 85% depending on borrower eligibility and model year). Connect on WhatsApp for exact terms.',
  },
  {
    id: 'sell-exchange',
    question: 'Can I sell or exchange my existing car at M/S Mahaveer Motors?',
    summary: 'Understand our complete old car sale, purchase, and fair valuation process in Bhubaneswar.',
    answer:
      'Yes. As a trusted used car dealer in Pandara (Pandra), Bhubaneswar, Odisha, we help customers buy, sell, or exchange second-hand cars with transparent physical inspection, fair valuation, or upgrade exchange toward another certified vehicle in our showroom.',
  },
  {
    id: 'rc-paperwork',
    question: 'How are RC transfer, NOC, and insurance paperwork handled?',
    summary: 'See how end-to-end RTO ownership transfer and insurance support keep your purchase stress-free.',
    answer:
      'Our team guides you through complete RTO ownership transfer, RC documentation, NOC clearances where applicable, and insurance transfer or renewal so your vehicle handover is clean and legally transparent.',
  },
  {
    id: 'test-drive',
    question: 'Can I test-drive or enquire about a car without creating an account?',
    summary: 'No forced buyer login — inspect real photos online and connect directly with our showroom on WhatsApp.',
    answer:
      'Yes. No registration is needed. Browse available cars with verified specifications, compare shortlisted vehicles side by side, and click WhatsApp on any listing to reach Proprietor Jilu Prusty’s team directly to schedule a test drive at our Pandara hub.',
  },
  {
    id: 'car-spa',
    question: 'What Car Spa, polish, and service facilities are available?',
    summary: 'Discover our in-house Car Spa detailing, body polish, and post-purchase vehicle care.',
    answer:
      'Alongside pre-owned car sales, M/S Mahaveer Motors offers specialized Car Spa cleaning, exterior rubbing and polish, interior sanitization, and routine vehicle servicing at New Cuttack Puri Bypass, Pandara, Bhubaneswar.',
  },
];

export function FaqPage() {
  const [openId, setOpenId] = useState(null);
  const whatsappHref = getCommonWhatsappHref(
    'Namaste M/S Mahaveer Motors! I have a question about your pre-owned cars and showroom services.'
  );

  useSeo({
    title: 'FAQ — Buy, Sell & Exchange Used Cars in Bhubaneswar | M/S Mahaveer Motors',
    description:
      'Common answers on buying, selling, and exchanging certified pre-owned and budget-friendly second-hand cars, re-finance, RTO RC transfer, and Car Spa at M/S Mahaveer Motors in Pandara (Pandra), Bhubaneswar, Odisha.',
    canonicalPath: '/faq',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbSchema([
          { name: 'Home', url: buildAbsoluteUrl('/') },
          { name: 'FAQ', url: buildAbsoluteUrl('/faq') },
        ]),
        {
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    },
  });

  function toggleItem(id) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <section className="bg-gradient-to-r from-[#06183D] to-[#0B2559] text-white py-10 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col gap-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            FAQ
          </h1>
          <p className="font-display text-xl sm:text-3xl font-semibold text-slate-300/90 tracking-tight leading-tight">
            Common answers
          </p>
          <p className="font-merriweather text-xs sm:text-sm text-slate-200/90 max-w-2xl mt-2 leading-relaxed">
            Clear answers about buying, selling, financing, RC transfer, and Car Spa services at{' '}
            {SHOWROOM_INFO.brandName}.
          </p>
        </div>
      </section>

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 flex-1 flex flex-col gap-7">
        {/* Bordered Divided List Container */}
        <section
          aria-label="Frequently asked questions"
          className="bg-white border border-slate-200/90 rounded-2xl shadow-xs divide-y divide-slate-200 overflow-hidden"
        >
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div key={item.id} className={`transition-colors ${isOpen ? 'bg-slate-50/70' : 'bg-white'}`}>
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="group w-full text-left px-5 sm:px-6 py-5 flex items-center justify-between gap-4 hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B2559] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <h2
                      className={`font-display text-sm sm:text-base font-bold transition-colors ${
                        isOpen ? 'text-[#E63918]' : 'text-[#0B2559] group-hover:text-[#E63918]'
                      }`}
                    >
                      {item.question}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen
                        ? 'rotate-90 text-[#E63918]'
                        : 'text-slate-400 group-hover:text-[#0B2559] group-hover:translate-x-0.5'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    className="px-5 sm:px-6 pb-5 pt-0.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                  >
                    <div className="border-t border-slate-200/80 pt-3.5 font-merriweather text-[13px] sm:text-sm leading-relaxed text-slate-700">
                      {item.answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Concierge Footer Callout */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2559]">Still have a question?</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Speak directly with our Pandara, Bhubaneswar showroom team or check our map location.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/about"
              className="min-h-[40px] px-4 py-2 rounded-full border border-[#0B2559] text-[#0B2559] hover:bg-[#0B2559] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Showroom &amp; Map</span>
            </Link>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ask on WhatsApp</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
