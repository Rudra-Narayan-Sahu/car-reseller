import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { CarImageFrame } from '../components/CarImageFrame.jsx';
import { Footer } from '../components/Footer.jsx';
import { HomeCarCard } from '../components/HomeCarCard.jsx';
import { HomeCarCarousel } from '../components/HomeCarCarousel.jsx';
import { HomeShowcaseSections } from '../components/HomeShowcaseSections.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { ShowroomTrustSection } from '../components/ShowroomTrustSection.jsx';
import { VehicleSpotlightPopup } from '../components/VehicleSpotlightPopup.jsx';
import {
  HeroCarSkeleton,
  HomeCarCardSkeleton,
  PopularBrandsSkeleton,
  SkeletonBox,
} from '../components/Skeletons.jsx';
import {
  getCarWhatsappHref,
  getCommonWhatsappHref,
  SHOWROOM_INFO,
} from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { formatINR, formatKm } from '../utils/formatters.js';
import { parseAdvisorPrompt } from '../utils/security.js';
import { buildAbsoluteUrl, buildLocalBusinessSchema, getPublicSiteOrigin, useSeo } from '../utils/seo.js';

const BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Under ₹5 Lakh', value: '0-500000' },
  { label: '₹5 Lakh – ₹10 Lakh', value: '500000-1000000' },
  { label: '₹10 Lakh – ₹18 Lakh', value: '1000000-1800000' },
  { label: 'Above ₹18 Lakh', value: '1800000-' },
];

const QUICK_BUDGET_PILLS = [
  { label: 'Under ₹8 Lakh', minPrice: '', maxPrice: '800000' },
  { label: '₹8 – ₹15 Lakh', minPrice: '800000', maxPrice: '1500000' },
  { label: '₹15 – ₹25 Lakh', minPrice: '1500000', maxPrice: '2500000' },
  { label: 'Above ₹25 Lakh', minPrice: '2500000', maxPrice: '' },
];

const YEAR_OPTIONS = [
  { label: 'Year: Any', value: '' },
  { label: '2023 & Newer', value: '2023' },
  { label: '2022 & Newer', value: '2022' },
  { label: '2021 & Newer', value: '2021' },
  { label: '2020 & Newer', value: '2020' },
];

const TRUST_PILLARS = [
  {
    code: '01',
    title: '200-Point Inspected',
    desc: 'Verified engine, chassis & non-accidental history',
    accent: 'border-l-[#0B2559]',
  },
  {
    code: '02',
    title: 'Re-Finance Facility',
    desc: 'Fast loan guidance & rapid Odisha approval support',
    accent: 'border-l-emerald-600',
  },
  {
    code: '03',
    title: '100% RC Transfer',
    desc: 'End-to-end RTO paperwork & valid insurance support',
    accent: 'border-l-[#E63918]',
  },
  {
    code: '04',
    title: 'Car Spa & Polish',
    desc: 'Ceramic shine, deep interior clean & service bay',
    accent: 'border-l-amber-500',
  },
];

const ADVISOR_EXAMPLES = [
  'Automatic SUV under 16 lakh',
  'Petrol under 8 lakh',
  'Diesel',
];

function extractAdvisorKeywordQuery(promptText, metadata = {}) {
  const stopWords = new Set([
    'under',
    'below',
    'upto',
    'up',
    'to',
    'max',
    'budget',
    'lakh',
    'lac',
    'lakhs',
    'l',
    'rs',
    'inr',
    'car',
    'cars',
    'best',
    'good',
    'for',
    'family',
    'with',
    'and',
    'in',
    'a',
    'an',
    'the',
  ]);

  const tokenList = String(promptText || '')
    .toLowerCase()
    .replace(/[₹,?!."']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const structuredTokens = new Set();
  const addTokens = (val) => {
    for (const part of String(val || '').toLowerCase().split(/[\s/&,-]+/)) {
      if (part) structuredTokens.add(part);
    }
  };
  for (const cat of metadata.categories || []) {
    addTokens(cat.name);
    addTokens(cat.slug);
  }
  for (const f of metadata.fuelTypes || []) {
    addTokens(f.name);
    addTokens(f.code);
  }
  for (const t of metadata.transmissionTypes || []) {
    addTokens(t.name);
    addTokens(t.code);
  }

  const remaining = tokenList.filter((tok) => {
    if (stopWords.has(tok)) return false;
    if (/^\d+(?:\.\d+)?$/.test(tok)) return false;
    if (structuredTokens.has(tok)) return false;
    return tok.length >= 2;
  });

  return remaining.join(' ').trim();
}

export function HomePage() {
  const navigate = useNavigate();
  const { isCompared, toggleCompare } = useCompare();

  const [metadata, setMetadata] = useState({
    categories: [],
    brands: [],
    fuelTypes: [],
    transmissionTypes: [],
  });
  const [brandsWithCounts, setBrandsWithCounts] = useState([]);
  const [featuredCars, setFeaturedCars] = useState([]);
  const [discountedCars, setDiscountedCars] = useState([]);
  const [latestCars, setLatestCars] = useState([]);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Hero white card tab state
  const [heroTab, setHeroTab] = useState('buy');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Hero Quick Search state (all Catalog filters preserved)
  const [quickQuery, setQuickQuery] = useState('');
  const [quickBudget, setQuickBudget] = useState('');
  const [quickFuel, setQuickFuel] = useState('');
  const [quickYear, setQuickYear] = useState('');
  const [quickCategory, setQuickCategory] = useState('');
  const [quickBrand, setQuickBrand] = useState('');
  const [quickTransmission, setQuickTransmission] = useState('');

  // Sell Car / Valuation state inside Hero tab
  const [sellModel, setSellModel] = useState('');
  const [sellYear, setSellYear] = useState('');
  const [sellKm, setSellKm] = useState('');
  const [sellPhone, setSellPhone] = useState('');
  const [sellError, setSellError] = useState('');

  // Smart Car Advisor state (backed by /api/v1/recommendations & /api/v1/cars)
  const [advisorInput, setAdvisorInput] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [advisorResults, setAdvisorResults] = useState(null);
  const [advisorCatalogUrl, setAdvisorCatalogUrl] = useState('/cars');
  const [advisorSummary, setAdvisorSummary] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    const loadLegacyHome = () =>
      Promise.all([
        userApi.getFiltersMetadata({ signal: controller.signal }),
        userApi.getBrands(true, { signal: controller.signal }).catch(() => ({ data: [] })),
        userApi.getFeaturedCars(8, { signal: controller.signal }),
        userApi.listCars({ sort: 'newest', limit: 8 }, { signal: controller.signal }),
        userApi.listCars({ discounted: 'true', limit: 8 }, { signal: controller.signal }).catch(() => ({ data: [] })),
      ]).then(([metaRes, brandsRes, featuredRes, latestRes, discountedRes]) => ({
        metadata:
          metaRes?.data || {
            categories: [],
            brands: [],
            fuelTypes: [],
            transmissionTypes: [],
          },
        brandsWithCounts: brandsRes?.data || [],
        featuredCars: featuredRes?.data || [],
        latestCars: latestRes?.data || [],
        discountedCars: discountedRes?.data || [],
        totalAvailable: Number(latestRes?.meta?.total ?? latestRes?.data?.length ?? 0),
      }));

    userApi
      .getHomeData({ signal: controller.signal })
      .then((homeRes) => {
        if (homeRes?.data && typeof homeRes.data === 'object') {
          return homeRes.data;
        }
        return loadLegacyHome();
      })
      .catch((err) => {
        if (err?.name === 'AbortError') throw err;
        return loadLegacyHome();
      })
      .then((bundle) => {
        setMetadata(
          bundle?.metadata || {
            categories: [],
            brands: [],
            fuelTypes: [],
            transmissionTypes: [],
          }
        );
        setBrandsWithCounts(bundle?.brandsWithCounts || []);
        setFeaturedCars(bundle?.featuredCars || []);
        setLatestCars(bundle?.latestCars || []);
        setDiscountedCars(bundle?.discountedCars || []);
        setTotalAvailable(Number(bundle?.totalAvailable ?? bundle?.latestCars?.length ?? 0));
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setLoadError(err?.message || 'Unable to connect to showroom inventory right now.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const heroCar = featuredCars[0] || latestCars[0] || null;

  const siteOrigin = getPublicSiteOrigin();
  const homeSchemaCars = (featuredCars.length ? featuredCars : latestCars).slice(0, 8);
  useSeo({
    title: 'M/S Mahaveer Motors | Trusted Used & 2nd Hand Car Showroom in Bhubaneswar',
    description:
      'Looking for a reliable pre-owned car showroom in Pandara (Pandra), Bhubaneswar, Odisha? Buy, sell & exchange certified second hand cars and budget-friendly 2nd hand car deals at M/S Mahaveer Motors, BBSR.',
    canonicalPath: '/',
    ogImage: buildAbsoluteUrl('/images/brand/mahaveer-card.jpg'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildLocalBusinessSchema(siteOrigin),
        {
          '@type': 'WebSite',
          name: SHOWROOM_INFO.brandName,
          url: siteOrigin,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${siteOrigin}/cars?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        ...(homeSchemaCars.length > 0
          ? [
              {
                '@type': 'ItemList',
                name: 'Featured & Latest Pre-Owned Cars at M/S Mahaveer Motors',
                itemListElement: homeSchemaCars.map((c, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: c.name,
                  url: buildAbsoluteUrl(`/cars/${encodeURIComponent(c.slug || c.id)}`),
                })),
              },
            ]
          : []),
      ],
    },
  });

  // Top 10 popular brands matching reference showcase (prioritize brands with live stock)
  const popularBrands = [...(brandsWithCounts.length ? brandsWithCounts : metadata.brands || [])]
    .sort((a, b) => Number(b.availableCount || 0) - Number(a.availableCount || 0))
    .slice(0, 10);

  function handleQuickSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickQuery.trim()) params.set('q', quickQuery.trim());
    if (quickCategory) params.set('category', quickCategory);
    if (quickBrand) params.set('brand', quickBrand);
    if (quickFuel) params.set('fuel', quickFuel);
    if (quickTransmission) params.set('transmission', quickTransmission);
    if (quickYear) params.set('min_year', quickYear);
    if (quickBudget) {
      const [minP, maxP] = quickBudget.split('-');
      if (minP) params.set('min_price', minP);
      if (maxP) params.set('max_price', maxP);
    }
    const qs = params.toString();
    navigate(qs ? `/cars?${qs}` : '/cars');
  }

  function handleQuickBudgetJump(pill) {
    const params = new URLSearchParams();
    if (pill.minPrice) params.set('min_price', pill.minPrice);
    if (pill.maxPrice) params.set('max_price', pill.maxPrice);
    navigate(`/cars?${params.toString()}`);
  }

  function handleSellSubmit(e) {
    e.preventDefault();
    setSellError('');

    const cleanModel = sellModel.trim();
    const cleanPhone = sellPhone.replace(/[^\d]/g, '');

    if (cleanModel.length < 2) {
      setSellError('Please enter your car brand and model.');
      return;
    }
    if (cleanPhone && (cleanPhone.length < 7 || cleanPhone.length > 15)) {
      setSellError('Please enter a valid 10-digit mobile number or leave it blank.');
      return;
    }

    const lines = [
      `Namaste M/S Mahaveer Motors (${SHOWROOM_INFO.proprietor} ji)! I want a valuation for selling / exchanging my car:`,
      `Car: ${cleanModel}`,
      sellYear ? `Year: ${sellYear}` : null,
      sellKm ? `Kilometers: ${sellKm} km` : null,
      cleanPhone ? `Contact No: ${cleanPhone}` : null,
    ].filter(Boolean);

    const href = getCommonWhatsappHref(lines.join('\n'));
    if (href) {
      window.open(href, '_blank', 'noopener,noreferrer');
    }
  }

  async function runAdvisorSearch(rawPrompt) {
    const queryText = String(rawPrompt || '').trim();
    setAdvisorError('');

    if (!queryText) {
      setAdvisorResults(null);
      return;
    }

    setAdvisorLoading(true);
    const parsed = parseAdvisorPrompt(queryText, metadata);
    const residualKeywords = extractAdvisorKeywordQuery(queryText, metadata);

    const catalogParams = new URLSearchParams();
    if (residualKeywords) catalogParams.set('q', residualKeywords);
    if (parsed.budget) catalogParams.set('max_price', String(parsed.budget));
    if (parsed.category) catalogParams.set('category', parsed.category);
    if (parsed.fuel) catalogParams.set('fuel', parsed.fuel);
    if (parsed.transmission) catalogParams.set('transmission', parsed.transmission);
    const nextCatalogUrl = catalogParams.toString() ? `/cars?${catalogParams.toString()}` : '/cars';
    setAdvisorCatalogUrl(nextCatalogUrl);

    try {
      const hasStructuredPrefs = Boolean(
        parsed.budget || parsed.category || parsed.fuel || parsed.transmission
      );

      if (residualKeywords) {
        const [listRes, recRes] = await Promise.all([
          userApi.listCars({
            q: residualKeywords,
            max_price: parsed.budget,
            category: parsed.category,
            fuel: parsed.fuel,
            transmission: parsed.transmission,
            limit: 4,
          }),
          hasStructuredPrefs
            ? userApi.getRecommendations({ ...parsed, limit: 4 }).catch(() => null)
            : Promise.resolve(null),
        ]);

        const keywordItems = listRes?.data || [];
        if (keywordItems.length > 0) {
          setAdvisorResults(keywordItems);
          setAdvisorSummary(
            `Showing ${keywordItems.length} showroom match${keywordItems.length === 1 ? '' : 'es'} for "${queryText}"`
          );
          return;
        }

        if (recRes?.data?.length > 0) {
          setAdvisorResults(recRes.data);
          setAdvisorSummary(`Closest live alternatives for "${queryText}"`);
          return;
        }

        setAdvisorResults([]);
        setAdvisorSummary(`No exact matches found for "${queryText}"`);
        return;
      }

      const recRes = await userApi.getRecommendations({ ...parsed, limit: 4 });
      const recItems = recRes?.data || [];
      setAdvisorResults(recItems);
      setAdvisorSummary(
        recRes?.meta?.isFallback
          ? `Showing closest available showroom alternatives for "${queryText}"`
          : `Showing ${recItems.length} smart match${recItems.length === 1 ? '' : 'es'} for "${queryText}"`
      );
    } catch (err) {
      setAdvisorError(err?.message || 'Unable to run Smart Car Advisor right now.');
    } finally {
      setAdvisorLoading(false);
    }
  }

  function handleAdvisorSubmit(e) {
    e.preventDefault();
    runAdvisorSearch(advisorInput);
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 overflow-x-hidden">
      <Navbar />

      <main className="flex-1">
        {/* Band 1: Deep Navy Hero Split */}
        <section className="bg-gradient-to-br from-[#06183D] via-[#0B2559] to-[#12367E] text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Left Column: Editorial Headline + Tabbed Search / Valuation Card */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#0B2559] text-xs font-bold tracking-wide">
                  Bhubaneswar Certified Car Hub
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-slate-200 text-xs font-semibold">
                  M/S MAHAVEER MOTORS ASSURED
                </span>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] leading-[1.15] tracking-tight text-white">
                Certified Pre-Owned &amp; 2nd Hand Cars in Bhubaneswar (BBSR)
              </h1>

              <p className="text-sm sm:text-[15px] text-slate-200 max-w-2xl leading-relaxed">
                Visit M/S Mahaveer Motors — Pandara (Pandra), Bhubaneswar&apos;s trusted second
                hand car dealer to buy, sell &amp; exchange affordable pre-owned cars with
                200-point inspection, odometer verification, RC transfer, and re-finance.
              </p>

              {/* Reverse-Engineered Interactive White Search / Valuation Card */}
              <div
                id="quick-search"
                className="bg-white rounded-3xl p-4 sm:p-5 shadow-2xl border border-white/10 text-slate-900 flex flex-col gap-4"
              >
                {/* Segmented Tab Switch */}
                <div
                  role="tablist"
                  aria-label="Showroom search or valuation mode"
                  className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === 'buy'}
                    onClick={() => setHeroTab('buy')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      heroTab === 'buy'
                        ? 'bg-[#0B2559] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#0B2559]'
                    }`}
                  >
                    Buy Certified Cars
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === 'sell'}
                    onClick={() => setHeroTab('sell')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      heroTab === 'sell'
                        ? 'bg-[#0B2559] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#0B2559]'
                    }`}
                  >
                    Sell Car / Instant Valuation
                  </button>
                </div>

                {heroTab === 'buy' ? (
                  <form onSubmit={handleQuickSearch} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 px-0.5">
                      <span>Search Live Inventory</span>
                      <span className="tabular-nums text-[#0B2559]">
                        {loading ? (
                          <SkeletonBox as="span" className="inline-block h-3.5 w-24 rounded align-middle" />
                        ) : (
                          `${totalAvailable} vehicle${totalAvailable === 1 ? '' : 's'} available`
                        )}
                      </span>
                    </div>

                    <input
                      id="hero-search-query"
                      type="text"
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Search brand, model or variant (e.g. Creta, Swift, Fortuner)..."
                      aria-label="Search brand, model or variant"
                      className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15"
                    />

                    {/* Primary 3-column Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <select
                        id="quick-budget"
                        aria-label="Filter by budget"
                        value={quickBudget}
                        onChange={(e) => setQuickBudget(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                      >
                        {BUDGET_OPTIONS.map((opt) => (
                          <option key={opt.label} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <select
                        id="quick-fuel"
                        aria-label="Filter by fuel type"
                        value={quickFuel}
                        onChange={(e) => setQuickFuel(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                      >
                        <option value="">Fuel: Any</option>
                        {(metadata.fuelTypes || []).map((f) => (
                          <option key={f.id} value={f.code}>
                            {f.name}
                          </option>
                        ))}
                      </select>

                      <select
                        id="quick-year"
                        aria-label="Filter by manufacturing year"
                        value={quickYear}
                        onChange={(e) => setQuickYear(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                      >
                        {YEAR_OPTIONS.map((opt) => (
                          <option key={opt.label} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Expandable Extra Filters (Category, Brand, Transmission) */}
                    {showMoreFilters && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
                        <select
                          id="quick-category"
                          aria-label="Filter by body category"
                          value={quickCategory}
                          onChange={(e) => setQuickCategory(e.target.value)}
                          className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                        >
                          <option value="">All Categories</option>
                          {(metadata.categories || []).map((cat) => (
                            <option key={cat.id} value={cat.slug}>
                              {cat.name}
                            </option>
                          ))}
                        </select>

                        <select
                          id="quick-brand"
                          aria-label="Filter by brand"
                          value={quickBrand}
                          onChange={(e) => setQuickBrand(e.target.value)}
                          className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                        >
                          <option value="">All Brands</option>
                          {(metadata.brands || []).map((b) => (
                            <option key={b.id} value={b.slug}>
                              {b.name}
                            </option>
                          ))}
                        </select>

                        <select
                          id="quick-transmission"
                          aria-label="Filter by transmission"
                          value={quickTransmission}
                          onChange={(e) => setQuickTransmission(e.target.value)}
                          className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 cursor-pointer"
                        >
                          <option value="">Any Transmission</option>
                          {(metadata.transmissionTypes || []).map((t) => (
                            <option key={t.id} value={t.code}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Quick Budget Shortcuts + More Filters Toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 mr-0.5">
                          Quick Budget:
                        </span>
                        {QUICK_BUDGET_PILLS.map((pill) => (
                          <button
                            key={pill.label}
                            type="button"
                            onClick={() => handleQuickBudgetJump(pill)}
                            className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-[#0B2559] hover:text-white text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowMoreFilters((v) => !v)}
                        className="text-[11px] font-semibold text-[#0B2559] hover:text-[#E63918] underline underline-offset-2 cursor-pointer"
                      >
                        {showMoreFilters ? 'Fewer filters' : 'Category, Brand & Transmission'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="min-h-[46px] w-full px-6 py-2.5 rounded-2xl bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center shadow-md transition-all cursor-pointer"
                    >
                      {loading ? (
                        <span>Searching Showroom Inventory...</span>
                      ) : (
                        `Search ${totalAvailable} Available Car${totalAvailable === 1 ? '' : 's'}`
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSellSubmit} className="flex flex-col gap-3">
                    <p className="text-xs text-slate-600">
                      Share your vehicle details below for an instant showroom evaluation via WhatsApp.
                    </p>

                    <input
                      type="text"
                      value={sellModel}
                      onChange={(e) => setSellModel(e.target.value)}
                      placeholder="Brand & Model (e.g. 2020 Hyundai Creta SX) *"
                      aria-label="Your car brand and model"
                      required
                      className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="number"
                        min="1995"
                        max={new Date().getFullYear() + 1}
                        value={sellYear}
                        onChange={(e) => setSellYear(e.target.value)}
                        placeholder="Year (e.g. 2020)"
                        aria-label="Manufacturing year"
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] tabular-nums"
                      />
                      <input
                        type="number"
                        min="0"
                        value={sellKm}
                        onChange={(e) => setSellKm(e.target.value)}
                        placeholder="Kms Driven"
                        aria-label="Kilometers driven"
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] tabular-nums"
                      />
                      <input
                        type="tel"
                        value={sellPhone}
                        onChange={(e) => setSellPhone(e.target.value)}
                        placeholder="Mobile Number"
                        aria-label="Contact mobile number"
                        className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] tabular-nums"
                      />
                    </div>

                    {sellError && (
                      <p role="alert" className="text-xs font-medium text-[#E63918]">
                        {sellError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="min-h-[46px] w-full px-6 py-2.5 rounded-2xl bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center shadow-md transition-all cursor-pointer"
                    >
                      Get Instant Valuation on WhatsApp
                    </button>
                  </form>
                )}
              </div>

              <div className="pt-2 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 tabular-nums">
                <span>
                  {loading ? (
                    <SkeletonBox as="span" variant="dark" className="inline-block h-3.5 w-6 rounded align-middle mr-1" />
                  ) : (
                    <strong className="font-semibold text-white">{totalAvailable}</strong>
                  )}{' '}
                  Live Listed {!loading && totalAvailable === 1 ? 'Vehicle' : 'Vehicles'}
                </span>
                <span>
                  {loading ? (
                    <SkeletonBox as="span" variant="dark" className="inline-block h-3.5 w-5 rounded align-middle mr-1" />
                  ) : (
                    <strong className="font-semibold text-white">{brandsWithCounts.length}</strong>
                  )}{' '}
                  Showroom Brands
                </span>
                <span>Pandara, Bhubaneswar Hub</span>
              </div>
            </div>

            {/* Right Column: Hero Spotlight Car (Strictly from Live API) */}
            <div className="lg:col-span-5">
              {loading ? (
                <HeroCarSkeleton />
              ) : heroCar ? (
                <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-4 sm:p-5 shadow-2xl flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#0B2559] text-[11px] font-bold uppercase tracking-wide">
                      {heroCar.isFeatured ? 'Hero Featured Car' : 'Spotlight Arrival'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(heroCar)}
                      aria-pressed={isCompared(heroCar.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        isCompared(heroCar.id)
                          ? 'bg-white text-[#0B2559]'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                      }`}
                    >
                      {isCompared(heroCar.id) ? 'Comparing' : 'Compare'}
                    </button>
                  </div>

                  <Link to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}>
                    <CarImageFrame
                      src={heroCar.primaryImage?.url}
                      alt={[heroCar.manufacturingYear, heroCar.name, 'at M/S Mahaveer Motors Bhubaneswar'].filter(Boolean).join(' ')}
                      width={heroCar.primaryImage?.width || 800}
                      height={heroCar.primaryImage?.height || 500}
                      loading="eager"
                      fetchPriority="high"
                      optimizeWidth={1200}
                      darkPlaceholder
                      className="w-full aspect-[16/10] rounded-2xl border border-white/10"
                    />
                  </Link>

                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-300 mb-1">
                      <span>{[heroCar.brand?.name, heroCar.category?.name].filter(Boolean).join(' · ')}</span>
                      {heroCar.manufacturingYear && <span className="tabular-nums">{heroCar.manufacturingYear}</span>}
                    </div>
                    <Link to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}>
                      <h2 className="font-display text-xl font-extrabold text-white hover:text-[#FACC15] transition-colors line-clamp-1">
                        {heroCar.name}
                      </h2>
                    </Link>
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
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-display text-2xl font-extrabold text-[#FACC15] tabular-nums">
                          {formatINR(heroCar.sellingPrice)}
                        </span>
                        {Number(heroCar.discountAmount || 0) > 0 && heroCar.originalPrice && (
                          <span className="text-xs text-slate-300 line-through tabular-nums">
                            {formatINR(heroCar.originalPrice)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-emerald-300 shrink-0">
                        {Number(heroCar.discountAmount || 0) > 0
                          ? `Save ${heroCar.discountPercent}%`
                          : heroCar.isNegotiable
                            ? 'Negotiable'
                            : 'Fixed Price'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                    <Link
                      to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}
                      className="min-h-[42px] py-2 px-4 rounded-xl bg-white text-[#0B2559] hover:bg-slate-100 active:scale-[0.99] text-xs font-bold inline-flex items-center justify-center transition-all"
                    >
                      Inspect Full Specs
                    </Link>
                    {heroCar.availabilityStatus !== 'SOLD' && getCarWhatsappHref(heroCar) ? (
                      <a
                        href={getCarWhatsappHref(heroCar)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => userApi.trackWhatsappClick(heroCar.id)}
                        className="min-h-[42px] py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold inline-flex items-center justify-center transition-all"
                      >
                        WhatsApp Deal
                      </a>
                    ) : (
                      <span className="min-h-[42px] py-2 px-4 rounded-xl bg-white/15 text-slate-300 text-xs font-bold inline-flex items-center justify-center cursor-not-allowed">
                        {heroCar.availabilityStatus === 'SOLD' ? 'Sold Out' : 'WhatsApp Deal'}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl bg-white/10 border border-white/15 p-8 text-center flex flex-col items-center gap-3">
                  <h2 className="font-display text-lg font-bold text-white">No Live Listings Yet</h2>
                  <p className="text-xs text-slate-200 max-w-xs">
                    Published vehicles from M/S Mahaveer Motors&apos; inventory will appear here
                    automatically with verified photos and pricing.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {loadError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E63918] font-medium">
              {loadError}
            </div>
          </div>
        )}

        {/* Band 2: 4-Pillar Trust Strip + Browse Category Pills */}
        <section className="py-8 sm:py-10 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {TRUST_PILLARS.map((item) => (
                <div
                  key={item.code}
                  className={`rounded-2xl border border-slate-200/90 border-l-4 ${item.accent} bg-slate-50/50 p-4 shadow-2xs flex flex-col gap-1`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[#0B2559]">{item.title}</h2>
                    <span className="text-[11px] font-bold text-slate-400 tabular-nums">{item.code}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Dynamic Categories Row */}
            <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1.5">
                Browse Category:
              </span>
              {loading ? (
                [1, 2, 3, 4, 5].map((n) => (
                  <SkeletonBox key={n} className="h-8 w-20 rounded-full" />
                ))
              ) : (metadata.categories || []).length > 0 ? (
                (metadata.categories || []).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/cars?category=${encodeURIComponent(cat.slug)}`}
                    className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:border-[#0B2559] hover:bg-[#0B2559] hover:text-white text-xs font-semibold text-[#0B2559] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))
              ) : (
                <Link
                  to="/cars"
                  className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:border-[#0B2559] text-xs font-semibold text-[#0B2559]"
                >
                  All Inventory
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Band 3: Smart Car Advisor Banner + Live Backend Match Drawer */}
        <section className="py-8 sm:py-10 bg-slate-50/70 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-6">
            <div className="rounded-3xl bg-gradient-to-r from-[#06183D] via-[#0B2559] to-[#12367E] p-6 sm:p-8 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-xl flex flex-col gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FACC15]">
                  SMART CAR ADVISOR
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  Not sure which car fits your budget &amp; family?
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Type naturally — e.g. &ldquo;Automatic SUV under 16 lakh&rdquo; or &ldquo;Diesel
                  Creta&rdquo; — and get instant matches from live inventory.
                </p>
              </div>

              <div className="w-full lg:max-w-xl flex flex-col gap-2.5">
                <form onSubmit={handleAdvisorSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={advisorInput}
                    onChange={(e) => setAdvisorInput(e.target.value)}
                    placeholder="Try: Automatic SUV under 16 lakh..."
                    aria-label="Describe the car you want"
                    className="min-h-[46px] flex-1 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  />
                  <button
                    type="submit"
                    disabled={advisorLoading}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#E63918] hover:bg-[#C82E11] disabled:opacity-60 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer"
                  >
                    {advisorLoading ? 'Matching...' : 'Find Best Match'}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-300 font-medium mr-1">Try:</span>
                  {ADVISOR_EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => {
                        setAdvisorInput(example);
                        runAdvisorSearch(example);
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 font-medium transition-colors cursor-pointer"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {advisorError && (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E63918]">
                {advisorError}
              </div>
            )}

            {advisorLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
                {[1, 2, 3, 4].map((n) => (
                  <HomeCarCardSkeleton key={n} />
                ))}
              </div>
            )}

            {!advisorLoading && advisorResults !== null && (
              <div className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0B2559]">
                      Smart Advisor Recommendations
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{advisorSummary}</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Link
                      to={advisorCatalogUrl}
                      className="px-3.5 py-1.5 rounded-xl bg-[#0B2559] hover:bg-[#12367E] text-white text-xs font-semibold transition-colors"
                    >
                      Open in Full Catalog →
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setAdvisorResults(null);
                        setAdvisorInput('');
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {advisorResults.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center flex flex-col items-center gap-2">
                    <p className="text-sm font-semibold text-[#0B2559]">
                      No cars matched all of those filters right now.
                    </p>
                    <Link to="/cars" className="text-xs font-semibold text-[#E63918] hover:underline">
                      Browse all available inventory →
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {advisorResults.map((car) => (
                      <HomeCarCard
                        key={car.id}
                        car={car}
                        matchPercentage={car.matchPercentage}
                        matchReasons={car.matchReasons}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Band 4: Browse by Popular Brands (Live API + Brand Logos) */}
        <section className="py-10 sm:py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            {loading ? (
              <PopularBrandsSkeleton />
            ) : (
              popularBrands.length > 0 && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] tracking-tight">
                        Browse by Popular Brands
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Trusted Indian and global marques in our verified showroom inventory
                      </p>
                    </div>
                    <Link
                      to="/cars"
                      className="text-xs sm:text-sm font-semibold text-[#E63918] hover:underline self-start sm:self-auto whitespace-nowrap"
                    >
                      View all inventory →
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
                    {popularBrands.map((brand) => {
                      const count = Number(brand.availableCount || 0);

                      return (
                        <Link
                          key={brand.id}
                          to={`/cars?brand=${encodeURIComponent(brand.slug)}`}
                          className="group rounded-2xl border border-slate-200/90 hover:border-[#0B2559] bg-white p-3 sm:p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center gap-2.5 sm:gap-3"
                        >
                          <BrandMark brand={brand} />
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-[#0B2559] group-hover:text-[#E63918] truncate transition-colors">
                              {brand.name}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                              {count} {count === 1 ? 'car' : 'cars'}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </div>
        </section>

        {/* Band 5: Featured Showroom Cars */}
        <HomeCarCarousel
          eyebrow="HANDPICKED BY PROPRIETOR"
          title="Featured Showroom Cars"
          actionLabel="View All Featured →"
          actionTo="/cars?featured=true"
          cars={featuredCars}
          loading={loading}
          emptyMessage="No featured cars are currently marked in inventory."
          sectionBg="bg-slate-50/70"
        />

        {/* Band 5b: Live Discounted Deals (shown automatically when SuperAdmin applies discounts) */}
        {discountedCars.length > 0 && (
          <HomeCarCarousel
            eyebrow="SPECIAL OFFERS & PRICE DROPS"
            title="Discounted Showroom Cars"
            actionLabel="View All Deals →"
            actionTo="/cars?discounted=true"
            actionVariant="accent"
            cars={discountedCars}
            loading={false}
            sectionBg="bg-white"
          />
        )}

        {/* Band 6: Latest Available Cars */}
        <HomeCarCarousel
          eyebrow="FRESHLY INSPECTED INVENTORY"
          title="Latest Available Cars"
          actionLabel="Explore Full Catalog →"
          actionTo="/cars"
          actionVariant="accent"
          cars={latestCars}
          loading={loading}
          emptyMessage="No available vehicles published yet."
          sectionBg="bg-white"
        />

        {/* Band 7: Showroom Hub Split (Proprietor, Guarantees, Live Counters & Official Card) */}
        <ShowroomTrustSection
          totalAvailable={totalAvailable}
          brandsCount={brandsWithCounts.length}
          loading={loading}
        />

        {/* Band 8: Why Choose Us, How It Works, Driver Stories, Visit Pandara Enquiry & Final CTA */}
        <HomeShowcaseSections latestCars={latestCars} />
      </main>

      <Footer />

      <VehicleSpotlightPopup
        latestCars={latestCars}
        discountedCars={discountedCars}
        loading={loading}
      />
    </div>
  );
}
