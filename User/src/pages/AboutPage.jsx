import { ExternalLink, Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import mahaveerAboutCard from '../assets/brand/mahaveer-about-card.jpg';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { SocialLinks } from '../components/SocialLinks.jsx';
import { getCommonWhatsappHref, SHOWROOM_INFO } from '../config/showroom.js';
import { buildAbsoluteUrl, buildBreadcrumbSchema, buildLocalBusinessSchema, useSeo } from '../utils/seo.js';

export function AboutPage() {
  const [mapLoaded, setMapLoaded] = useState(false);
  const whatsappHref = getCommonWhatsappHref();

  useSeo({
    title: 'M/S Mahaveer Motors Pandara (Pandra), Bhubaneswar | Trusted Used Car Dealer',
    description:
      'M/S Mahaveer Motors in Pandara (Pandra), Bhubaneswar, Odisha, India — a reliable pre-owned car showroom and trusted second-hand car dealer led by Proprietor Jilu Prusty to buy, sell & exchange inspected cars with re-finance and Car Spa.',
    canonicalPath: '/about',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbSchema([
          { name: 'Home', url: buildAbsoluteUrl('/') },
          { name: 'About Us', url: buildAbsoluteUrl('/about') },
        ]),
        {
          '@type': 'AboutPage',
          name: 'About M/S Mahaveer Motors',
          url: buildAbsoluteUrl('/about'),
        },
        buildLocalBusinessSchema(),
      ],
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <section className="bg-gradient-to-r from-[#06183D] to-[#0B2559] text-white py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col gap-3">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#06183D] text-[#FFFFFF] text-xs font-bold uppercase tracking-wide">
            About M/S Mahaveer Motors
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            Built Around Verified Specs, Real Photos &amp; Direct Concierge.
          </h1>
          <p className="font-merriweather text-sm text-slate-200 max-w-2xl leading-relaxed">
            M/S MAHAVEER MOTORS (Pandara / Pandra, Bhubaneswar, Odisha, India) is a reliable
            pre-owned and second-hand car showroom where buyers can buy, sell &amp; exchange
            affordable certified vehicles directly from live verified inventory — with zero stock
            placeholder listings or forced signups.
          </p>
        </div>
      </section>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 flex-1 flex flex-col gap-7">
        {/* Official Showroom Photo & Contact Identity */}
        <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden border border-slate-200/90 shadow-md bg-white">
              <img
                src={mahaveerAboutCard}
                alt="M/S Mahaveer Motors Showroom - Jilu Prusty Proprietor, Pandara Bhubaneswar"
                width="1024"
                height="624"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-auto block"
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <span className="self-start px-3 py-1 rounded-full bg-[#0B2559] text-white text-xs font-semibold">
              Proprietor: {SHOWROOM_INFO.proprietor}
            </span>

            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2559] leading-snug">
                {SHOWROOM_INFO.brandName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                A complete unit for verified old car sale &amp; purchase in Bhubaneswar — with
                re-finance facility and dedicated Car Spa, polish &amp; service care.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col gap-2.5 text-xs text-slate-700">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E63918] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{SHOWROOM_INFO.address}</span>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <Phone className="w-4 h-4 text-[#0B2559] shrink-0" aria-hidden="true" />
                {SHOWROOM_INFO.phones.map((p, idx) => (
                  <span key={p.tel}>
                    <a
                      href={`tel:${p.tel}`}
                      className="font-semibold text-[#0B2559] hover:text-[#E63918] tabular-nums transition-colors"
                    >
                      {p.display}
                    </a>
                    {idx === 0 && <span className="text-slate-400 ml-2">/</span>}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0B2559] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${SHOWROOM_INFO.email}`}
                  className="text-slate-700 hover:text-[#E63918] transition-colors truncate"
                >
                  {SHOWROOM_INFO.email}
                </a>
              </div>
            </div>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            )}

            <div className="pt-1 flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Follow Us on Social Media
              </span>
              <SocialLinks variant="about" />
            </div>
          </div>
        </section>

        {/* Value Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Live API Inventory',
              desc: 'Only published and available cars appear in public browse and recommendations. Sold cars switch immediately to SOLD status.',
            },
            {
              title: 'Smart Car Advisor',
              desc: 'Match your target budget, fuel type, category, and transmission deterministically without opaque black-box guesswork.',
            },
            {
              title: 'Direct WhatsApp Flow',
              desc: 'Reach the seller directly from any car card or detail view with prefilled vehicle details.',
            },
          ].map((card) => (
            <div key={card.title} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow">
              <h2 className="font-display text-base font-bold text-[#0B2559]">{card.title}</h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        {/* Showroom Map Location Section */}
        <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#FEF2F2] border border-red-100 flex items-center justify-center text-[#E63918] shrink-0">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B2559]">
                  Showroom Map Location
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{SHOWROOM_INFO.address}</p>
              </div>
            </div>

            <a
              href={SHOWROOM_INFO.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#0B2559] hover:bg-[#12367E] active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-85" aria-hidden="true" />
            </a>
          </div>

          <div className="relative w-full aspect-[16/10] sm:aspect-[21/9] min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            {!mapLoaded && <div aria-hidden="true" className="absolute inset-0 skeleton-shimmer" />}
            <iframe
              src={SHOWROOM_INFO.mapEmbedUrl}
              title="M/S Mahaveer Motors Showroom Location"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              onLoad={() => setMapLoaded(true)}
              className={`w-full h-full border-0 transition-opacity duration-300 ${
                mapLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2559]">Ready to explore verified cars?</h2>
            <p className="text-xs text-slate-600 mt-0.5">Filter live listings or test our budget advisor on the homepage.</p>
          </div>
          <Link
            to="/cars"
            className="min-h-[40px] px-6 py-2.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center transition-all shrink-0"
          >
            Browse Inventory
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
