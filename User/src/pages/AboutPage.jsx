import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';

export function AboutPage() {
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
            M/S MAHAVEER MOTORS (Old Car Sale &amp; Purchase • Pandara, Bhubaneswar) is a curated
            pre-owned car marketplace where every vehicle displayed comes directly from live verified
            inventory — with zero stock placeholder listings or forced buyer signups.
          </p>
        </div>
      </section>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 flex-1 flex flex-col gap-6">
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
              {/* <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-3" aria-hidden="true" /> */}
              <h2 className="font-display text-base font-bold text-[#0B2559]">{card.title}</h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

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
