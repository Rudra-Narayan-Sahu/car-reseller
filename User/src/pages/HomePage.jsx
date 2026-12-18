import {
  CarFront,
  Check,
  FileCheck2,
  GitCompareArrows,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { CarCarousel } from '../components/CarCarousel.jsx';
import { CarImageFrame } from '../components/CarImageFrame.jsx';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { ShowroomTrustSection } from '../components/ShowroomTrustSection.jsx';
import { WhatsappInquiryModal } from '../components/WhatsappInquiryModal.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import { calculateEstimatedEmi, formatINR, formatKm } from '../utils/formatters.js';
import { parseAdvisorPrompt } from '../utils/security.js';

const BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Under ₹8 Lakh', value: '0-800000' },
  { label: '₹8 – ₹15 Lakh', value: '800000-1500000' },
  { label: '₹15 – ₹25 Lakh', value: '1500000-2500000' },
  { label: 'Above ₹25 Lakh', value: '2500000-' },
];

const ADVISOR_SAMPLE_PROMPTS = [
  'Petrol SUV under 15 Lakh',
  'Automatic car under 12 Lakh',
  'Diesel family car under 18 Lakh',
];

const VALUE_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Vehicle Specs',
    desc: 'Every published car includes accurate ownership, mileage, engine, and registration details.',
  },
  {
    icon: Wallet,
    title: 'Transparent Pricing & EMI',
    desc: 'Clear asking prices with negotiable indicators and instant illustrative monthly EMI estimates.',
  },
  {
    icon: FileCheck2,
    title: 'Rule-Based Car Finder',
    desc: 'Score vehicles across budget, fuel type, category, and transmission without guesswork.',
  },
  {
    icon: MessageCircle,
    title: 'Direct WhatsApp Concierge',
    desc: 'Start a prefilled vehicle inquiry directly on WhatsApp without forced customer signups.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { isCompared, toggleCompare } = useCompare();

  const [metadata, setMetadata] = useState({ categories: [], brands: [], fuelTypes: [], transmissionTypes: [] });
  const [featuredCars, setFeaturedCars] = useState([]);
  const [latestCars, setLatestCars] = useState([]);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [loading, setLoading] = useState(true);

  // Hero search state
  const [searchQuery, setSearchQuery] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [fuelCode, setFuelCode] = useState('');
  const [minYear, setMinYear] = useState('');

  // Smart Car Advisor state
  const [advisorPrompt, setAdvisorPrompt] = useState('');
  const [advisorBudget, setAdvisorBudget] = useState('');
  const [advisorFuel, setAdvisorFuel] = useState('');
  const [advisorCategory, setAdvisorCategory] = useState('');
  const [advisorTransmission, setAdvisorTransmission] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [advisorResults, setAdvisorResults] = useState(null);

  const [inquiryCar, setInquiryCar] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      userApi.getFiltersMetadata({ signal: controller.signal }),
      userApi.getFeaturedCars(8, { signal: controller.signal }),
      userApi.listCars({ sort: 'newest', limit: 8 }, { signal: controller.signal }),
    ])
      .then(([metaRes, featRes, listRes]) => {
        setMetadata(metaRes.data || { categories: [], brands: [], fuelTypes: [], transmissionTypes: [] });
        setFeaturedCars(featRes.data || []);
        setLatestCars(listRes.data || []);
        setTotalAvailable(listRes.meta?.total ?? (listRes.data?.length || 0));
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setFeaturedCars([]);
          setLatestCars([]);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const heroCar = featuredCars[0] || latestCars[0] || null;

  function handleHeroSearch(e) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchQuery.trim()) qs.set('q', searchQuery.trim());
    if (budgetRange) {
      const [minP, maxP] = budgetRange.split('-');
      if (minP) qs.set('min_price', minP);
      if (maxP) qs.set('max_price', maxP);
    }
    if (fuelCode) qs.set('fuel', fuelCode);
    if (minYear) qs.set('min_year', minYear);
    navigate(`/cars${qs.toString() ? `?${qs.toString()}` : ''}`);
  }

  async function runAdvisorSearch(overrides) {
    const useChip = Boolean(overrides);
    const activePrompt = useChip ? overrides.prompt : advisorPrompt;
    setAdvisorError('');
    setAdvisorLoading(true);

    const parsed = parseAdvisorPrompt(activePrompt, metadata);
    const params = {
      budget: (useChip ? overrides.budget : advisorBudget) || parsed.budget || undefined,
      fuel: (useChip ? overrides.fuel : advisorFuel) || parsed.fuel || undefined,
      category: (useChip ? overrides.category : advisorCategory) || parsed.category || undefined,
      transmission: (useChip ? overrides.transmission : advisorTransmission) || parsed.transmission || undefined,
      limit: 6,
    };

    try {
      const res = await userApi.getRecommendations(params);
      setAdvisorResults({
        items: res.data || [],
        meta: res.meta || {},
        applied: params,
      });
    } catch (err) {
      setAdvisorError(err?.message || 'Unable to compute recommendations right now.');
    } finally {
      setAdvisorLoading(false);
    }
  }

  function handleAdvisorSubmit(e) {
    e.preventDefault();
    runAdvisorSearch();
  }

  function handleAdvisorChip(sampleText) {
    setAdvisorPrompt(sampleText);
    setAdvisorBudget('');
    setAdvisorFuel('');
    setAdvisorCategory('');
    setAdvisorTransmission('');
    runAdvisorSearch({ prompt: sampleText });
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Band 1: Navy Hero Split */}
        <section className="bg-gradient-to-br from-[#06183D] via-[#0B2559] to-[#12367E] text-white py-12 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Copy + Search Card */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Find Your Next Verified Used Car With Full Clarity.
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                Search inspected cars by budget, fuel type, transmission, and year. Inspect real vehicle
                photos and connect directly via WhatsApp.
              </p>

              {/* Search Card */}
              <form
                onSubmit={handleHeroSearch}
                className="bg-white text-slate-900 rounded-3xl p-4 sm:p-5 shadow-2xl border border-white/20 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B2559] text-white text-xs font-bold">
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    Search Live Inventory
                  </span>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {totalAvailable} vehicle{totalAvailable === 1 ? '' : 's'} available
                  </span>
                </div>

                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    id="hero-search-q"
                    name="q"
                    type="search"
                    maxLength={80}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search brand, model or variant (e.g. Creta, Swift, SUV)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0B2559]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    id="hero-budget"
                    name="budget"
                    aria-label="Select budget range"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0B2559]"
                  >
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    id="hero-fuel"
                    name="fuel"
                    aria-label="Select fuel type"
                    value={fuelCode}
                    onChange={(e) => setFuelCode(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0B2559]"
                  >
                    <option value="">Fuel: Any</option>
                    {(metadata.fuelTypes || []).map((ft) => (
                      <option key={ft.id} value={ft.code}>
                        {ft.name}
                      </option>
                    ))}
                  </select>

                  <select
                    id="hero-min-year"
                    name="min_year"
                    aria-label="Select minimum year"
                    value={minYear}
                    onChange={(e) => setMinYear(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0B2559]"
                  >
                    <option value="">Year: Any</option>
                    {[2024, 2023, 2022, 2021, 2020, 2018].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} &amp; Newer
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-0.5">Quick Budget:</span>
                  {BUDGET_OPTIONS.slice(1).map((opt) => {
                    const selected = budgetRange === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBudgetRange(selected ? '' : opt.value)}
                        aria-pressed={selected}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0B2559] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-[#0B2559]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-6 rounded-full bg-[#E63918] hover:bg-[#C82E11] text-white text-sm font-extrabold transition-colors cursor-pointer"
                >
                  Search {totalAvailable} Available Car{totalAvailable === 1 ? '' : 's'}
                </button>
              </form>
            </div>

            {/* Right Column: Hero Featured Car (Strictly from Live API) */}
            <div className="lg:col-span-5">
              {loading ? (
                <div className="h-[400px] rounded-3xl bg-white/10 border border-white/15 animate-pulse" />
              ) : heroCar ? (
                <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-5 shadow-2xl flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCompare(heroCar)}
                      aria-pressed={isCompared(heroCar.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        isCompared(heroCar.id)
                          ? 'bg-[#FACC15] text-[#0B2559]'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      }`}
                    >
                      {isCompared(heroCar.id) ? (
                        <Check className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <GitCompareArrows className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{isCompared(heroCar.id) ? 'Comparing' : 'Compare'}</span>
                    </button>
                    <span className="text-xs font-semibold text-slate-200">
                      {heroCar.brand?.name} · {heroCar.category?.name}
                    </span>
                  </div>

                  <Link to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}>
                    <CarImageFrame
                      src={heroCar.primaryImage?.url}
                      alt={heroCar.name}
                      loading="eager"
                      darkPlaceholder
                      className="w-full aspect-[16/10] rounded-2xl border border-white/10"
                    />
                  </Link>

                  <div>
                    <h2 className="font-display text-xl font-extrabold text-white line-clamp-1">
                      {heroCar.name}
                    </h2>
                    <p className="text-xs text-slate-200 mt-1 tabular-nums">
                      {[
                        heroCar.variant,
                        formatKm(heroCar.kilometersDriven),
                        heroCar.fuelType?.name,
                        heroCar.transmission?.name,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <span className="font-display text-2xl font-extrabold text-[#FACC15] tabular-nums">
                        {formatINR(heroCar.sellingPrice)}
                      </span>
                      <span className="text-xs font-semibold text-emerald-300">
                        {heroCar.isNegotiable ? 'Negotiable' : 'Fixed Price'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}
                      className="py-2.5 px-4 rounded-full bg-white text-[#0B2559] hover:bg-slate-100 text-xs font-bold text-center transition-colors"
                    >
                      Inspect Full Specs
                    </Link>
                    <button
                      type="button"
                      onClick={() => setInquiryCar(heroCar)}
                      className="py-2.5 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>WhatsApp Deal</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl bg-white/10 border border-white/15 p-8 text-center flex flex-col items-center gap-3">
                  <CarFront className="w-10 h-10 text-[#FACC15]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-white">No Live Listings Yet</h2>
                  <p className="text-xs text-slate-200 max-w-xs">
                    Published vehicles from M/S Mahaveer Motors&apos; inventory will appear here automatically with
                    verified photos and pricing.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Band 2: Value Props + Live Category Shortcuts */}
        <section className="py-10 bg-slate-50 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {VALUE_PILLARS.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col gap-2"
                >
                  <span className="w-10 h-10 rounded-xl bg-red-50 text-[#E63918] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display font-bold text-sm text-[#0B2559]">{title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            {metadata.categories?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mr-1">
                  Browse Category:
                </span>
                {metadata.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/cars?category=${encodeURIComponent(cat.slug)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-[#0B2559] hover:text-[#0B2559] text-xs font-bold text-slate-700 transition-colors shadow-2xs"
                  >
                    <CarFront className="w-3.5 h-3.5 text-[#E63918]" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Band 3: Rule-Based Smart Car Advisor */}
        <section id="advisor" className="py-10 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="rounded-3xl bg-[#0B2559] text-white p-6 sm:p-8 shadow-xl flex flex-col gap-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FACC15] text-[#0B2559] text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    Smart Car Advisor
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-2.5 leading-snug">
                    Not sure which car fits your budget &amp; drive?
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1.5">
                    Describe what you need or pick your preferences below — powered by M/S Mahaveer
                    Motors&apos; deterministic scoring engine (Budget 40 · Fuel 25 · Category 20 · Transmission 15).
                  </p>
                </div>

                <form onSubmit={handleAdvisorSubmit} className="lg:col-span-7 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="advisor-prompt"
                      name="advisor_prompt"
                      type="text"
                      maxLength={120}
                      value={advisorPrompt}
                      onChange={(e) => setAdvisorPrompt(e.target.value)}
                      placeholder="Try: Automatic SUV under 15 lakh petrol..."
                      className="flex-1 rounded-full bg-white text-slate-900 px-5 py-3 text-sm focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={advisorLoading}
                      className="px-6 py-3 rounded-full bg-[#E63918] hover:bg-[#C82E11] disabled:opacity-60 text-white text-sm font-extrabold shrink-0 cursor-pointer"
                    >
                      {advisorLoading ? 'Matching...' : 'Find Best Match'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <select
                      id="advisor-budget"
                      name="advisor_budget"
                      aria-label="Advisor max budget"
                      value={advisorBudget}
                      onChange={(e) => setAdvisorBudget(e.target.value)}
                      className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white [&>option]:text-slate-900"
                    >
                      <option value="">Budget: From text / Any</option>
                      <option value="800000">Up to ₹8 Lakh</option>
                      <option value="1200000">Up to ₹12 Lakh</option>
                      <option value="1500000">Up to ₹15 Lakh</option>
                      <option value="2500000">Up to ₹25 Lakh</option>
                    </select>

                    <select
                      id="advisor-fuel"
                      name="advisor_fuel"
                      aria-label="Advisor preferred fuel"
                      value={advisorFuel}
                      onChange={(e) => setAdvisorFuel(e.target.value)}
                      className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white [&>option]:text-slate-900"
                    >
                      <option value="">Fuel: Any</option>
                      {(metadata.fuelTypes || []).map((f) => (
                        <option key={f.id} value={f.code}>
                          {f.name}
                        </option>
                      ))}
                    </select>

                    <select
                      id="advisor-category"
                      name="advisor_category"
                      aria-label="Advisor preferred category"
                      value={advisorCategory}
                      onChange={(e) => setAdvisorCategory(e.target.value)}
                      className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white [&>option]:text-slate-900"
                    >
                      <option value="">Category: Any</option>
                      {(metadata.categories || []).map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <select
                      id="advisor-transmission"
                      name="advisor_transmission"
                      aria-label="Advisor preferred transmission"
                      value={advisorTransmission}
                      onChange={(e) => setAdvisorTransmission(e.target.value)}
                      className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white [&>option]:text-slate-900"
                    >
                      <option value="">Transmission: Any</option>
                      {(metadata.transmissionTypes || []).map((t) => (
                        <option key={t.id} value={t.code}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-300 font-medium">Try asking:</span>
                    {ADVISOR_SAMPLE_PROMPTS.map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => handleAdvisorChip(sample)}
                        className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </form>
              </div>

              {advisorError && (
                <div className="rounded-2xl bg-red-500/20 border border-red-300/30 px-4 py-3 text-xs text-red-100">
                  {advisorError}
                </div>
              )}

              {advisorResults && (
                <div className="rounded-2xl bg-white text-slate-900 p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#0B2559]">
                        {advisorResults.meta?.isFallback
                          ? 'No exact match found — showing closest available alternatives'
                          : `Top ${advisorResults.items.length} recommended match${advisorResults.items.length === 1 ? '' : 'es'}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        Ranked strictly from live inventory via backend rule scoring
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-[#0B2559] text-[11px] font-bold">
                      Deterministic Inventory Scorer
                    </span>
                  </div>

                  {advisorResults.items.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No available vehicles in inventory right now.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {advisorResults.items.slice(0, 3).map((rec) => (
                        <Link
                          key={rec.id}
                          to={`/cars/${encodeURIComponent(rec.slug || rec.id)}`}
                          className="rounded-2xl border border-slate-200 hover:border-[#0B2559] p-3 flex items-center gap-3 transition-colors"
                        >
                          <CarImageFrame
                            src={rec.primaryImage?.url}
                            alt={rec.name}
                            className="w-24 h-20 rounded-xl shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold tabular-nums">
                              {rec.isFallback ? 'Closest Match' : `${rec.matchPercentage}% Match`}
                            </span>
                            <p className="font-display font-bold text-sm text-[#0B2559] truncate mt-1">
                              {rec.name}
                            </p>
                            <p className="font-display font-extrabold text-sm text-[#E63918] tabular-nums mt-0.5">
                              {formatINR(rec.sellingPrice)}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums truncate">
                              {rec.matchReasons?.[0] ||
                                `Est. EMI ~${formatINR(calculateEstimatedEmi(rec.sellingPrice))}/mo`}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Band 4: Featured Showroom Cars */}
        <CarCarousel
          eyebrow="Spotlight Selection"
          title="Featured Cars"
          actionLabel="View All Featured →"
          actionTo="/cars?featured=true"
          cars={featuredCars}
          loading={loading}
          emptyMessage="No featured cars are currently marked in inventory."
          onWhatsappClick={setInquiryCar}
          sectionBg="bg-slate-50"
        />

        {/* Band 5: Latest Available Cars */}
        <CarCarousel
          eyebrow="Fresh Arrivals"
          title="Latest Available Cars"
          actionLabel="Explore Full Catalog →"
          actionTo="/cars"
          cars={latestCars}
          loading={loading}
          emptyMessage="No available vehicles published yet."
          onWhatsappClick={setInquiryCar}
          sectionBg="bg-white"
        />

        {/* Band 6: Showroom Hub Split (Proprietor, Inspection, Counters & Official Card) */}
        <ShowroomTrustSection />
      </main>

      <Footer />

      <WhatsappInquiryModal car={inquiryCar} onClose={() => setInquiryCar(null)} />
    </div>
  );
}
