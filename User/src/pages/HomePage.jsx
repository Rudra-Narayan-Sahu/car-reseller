import {
  ArrowRight,
  CarFront,
  Check,
  GitCompareArrows,
  MessageCircle,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { CarCarousel } from '../components/CarCarousel.jsx';
import { CarImageFrame } from '../components/CarImageFrame.jsx';
import { Footer } from '../components/Footer.jsx';
import { HomeShowcaseSections } from '../components/HomeShowcaseSections.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { HeroCarSkeleton, PopularBrandsSkeleton, SkeletonBox } from '../components/Skeletons.jsx';
import { ShowroomTrustSection } from '../components/ShowroomTrustSection.jsx';
import { getCarWhatsappHref } from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { formatINR, formatKm } from '../utils/formatters.js';

const BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Under ₹8 Lakh', value: '0-800000' },
  { label: '₹8 – ₹15 Lakh', value: '800000-1500000' },
  { label: '₹15 – ₹25 Lakh', value: '1500000-2500000' },
  { label: 'Above ₹25 Lakh', value: '2500000-' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { isCompared, toggleCompare } = useCompare();

  const [metadata, setMetadata] = useState({ categories: [], brands: [], fuelTypes: [], transmissionTypes: [] });
  const [brandsWithCounts, setBrandsWithCounts] = useState([]);
  const [featuredCars, setFeaturedCars] = useState([]);
  const [latestCars, setLatestCars] = useState([]);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [loading, setLoading] = useState(true);

  // Quick Search section state
  const [quickCategory, setQuickCategory] = useState('');
  const [quickBrand, setQuickBrand] = useState('');
  const [quickBudget, setQuickBudget] = useState('');
  const [quickFuel, setQuickFuel] = useState('');
  const [quickTransmission, setQuickTransmission] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      userApi.getFiltersMetadata({ signal: controller.signal }),
      userApi.getBrands(true, { signal: controller.signal }).catch(() => ({ data: [] })),
      userApi.getFeaturedCars(8, { signal: controller.signal }),
      userApi.listCars({ sort: 'newest', limit: 8 }, { signal: controller.signal }),
    ])
      .then(([metaRes, brandCountRes, featRes, listRes]) => {
        const metaData = metaRes.data || { categories: [], brands: [], fuelTypes: [], transmissionTypes: [] };
        setMetadata(metaData);
        const liveBrands = Array.isArray(brandCountRes?.data) && brandCountRes.data.length > 0
          ? brandCountRes.data
          : metaData.brands || [];
        setBrandsWithCounts(liveBrands);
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
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const heroCar = featuredCars[0] || latestCars[0] || null;

  const popularBrands = useMemo(() => {
    return [...brandsWithCounts]
      .sort((a, b) => (Number(b.availableCount || 0) - Number(a.availableCount || 0)) || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [brandsWithCounts]);

  function handleQuickSearch(e) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (quickCategory) qs.set('category', quickCategory);
    if (quickBrand) qs.set('brand', quickBrand);
    if (quickBudget) {
      const [minP, maxP] = quickBudget.split('-');
      if (minP) qs.set('min_price', minP);
      if (maxP) qs.set('max_price', maxP);
    }
    if (quickFuel) qs.set('fuel', quickFuel);
    if (quickTransmission) qs.set('transmission', quickTransmission);
    navigate(`/cars${qs.toString() ? `?${qs.toString()}` : ''}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Band 1: Navy Hero Split */}
        <section className="bg-gradient-to-br from-[#06183D] via-[#0B2559] to-[#12367E] text-white py-10 sm:py-12 lg:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headline, Description & Primary CTAs */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12]">
                Find Your Next Verified Used Car With Full Clarity
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
                Search inspected cars by budget, fuel type, transmission, and year. Inspect real vehicle
                photos and connect directly via WhatsApp.
              </p>

              <div className="flex flex-col min-[420px]:flex-row flex-wrap items-stretch min-[420px]:items-center gap-3 pt-1">
                <Link
                  to="/cars"
                  className="min-h-[46px] px-6 sm:px-7 py-2.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <span>
                    {loading ? (
                      <>
                        Browse <SkeletonBox as="span" variant="dark" className="inline-block h-3.5 w-6 rounded align-middle mx-0.5" /> Available Cars
                      </>
                    ) : (
                      `Browse ${totalAvailable} Available Car${totalAvailable === 1 ? '' : 's'}`
                    )}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#quick-search"
                  className="min-h-[46px] px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Quick Search</span>
                </a>
              </div>

              <div className="pt-4 mt-1 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 tabular-nums">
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

            {/* Right Column: Hero Featured Car (Strictly from Live API) */}
            <div className="lg:col-span-5">
              {loading ? (
                <HeroCarSkeleton />
              ) : heroCar ? (
                <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-4 sm:p-5 shadow-2xl flex flex-col gap-4">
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

                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                    <Link
                      to={`/cars/${encodeURIComponent(heroCar.slug || heroCar.id)}`}
                      className="min-h-[40px] py-2 px-4 rounded-full bg-white text-[#0B2559] hover:bg-slate-100 active:scale-[0.99] text-xs font-semibold inline-flex items-center justify-center transition-all"
                    >
                      Inspect Full Specs
                    </Link>
                    {heroCar.availabilityStatus !== 'SOLD' && getCarWhatsappHref(heroCar) ? (
                      <a
                        href={getCarWhatsappHref(heroCar)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => userApi.trackWhatsappClick(heroCar.id)}
                        className="min-h-[40px] py-2 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>WhatsApp Deal</span>
                      </a>
                    ) : (
                      <span className="min-h-[40px] py-2 px-4 rounded-full bg-white/15 text-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed">
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{heroCar.availabilityStatus === 'SOLD' ? 'Sold' : 'WhatsApp Deal'}</span>
                      </span>
                    )}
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

        {/* Band 2 & 3: Quick Search Card + Browse by Popular Brands (Live API) */}
        <section id="quick-search" className="py-10 sm:py-12 bg-slate-50/70 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-10 sm:gap-12">
            {/* Quick Search Card */}
            <form
              onSubmit={handleQuickSearch}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-7 flex flex-col gap-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2559] tracking-tight">
                    Quick Search
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
                    {loading ? (
                      <>
                        Filter from <SkeletonBox as="span" className="inline-block h-3.5 w-6 rounded align-middle mx-0.5" /> inspected live cars at M/S Mahaveer Motors
                      </>
                    ) : (
                      `Filter from ${totalAvailable} inspected live car${totalAvailable === 1 ? '' : 's'} at M/S Mahaveer Motors`
                    )}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#E63918]">
                  Live Inventory · Pandara, Bhubaneswar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <label className="flex flex-col gap-1.5 text-[11px] font-medium text-slate-500">
                  Select Category
                  <select
                    id="quick-category"
                    name="quick_category"
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 transition-colors cursor-pointer"
                  >
                    <option value="">All Categories</option>
                    {(metadata.categories || []).map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-[11px] font-medium text-slate-500">
                  Select Brand
                  <select
                    id="quick-brand"
                    name="quick_brand"
                    value={quickBrand}
                    onChange={(e) => setQuickBrand(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 transition-colors cursor-pointer"
                  >
                    <option value="">All Brands</option>
                    {(metadata.brands || []).map((b) => (
                      <option key={b.id} value={b.slug}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-[11px] font-medium text-slate-500">
                  Budget Range
                  <select
                    id="quick-budget"
                    name="quick_budget"
                    value={quickBudget}
                    onChange={(e) => setQuickBudget(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 transition-colors cursor-pointer"
                  >
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-[11px] font-medium text-slate-500">
                  Fuel Type
                  <select
                    id="quick-fuel"
                    name="quick_fuel"
                    value={quickFuel}
                    onChange={(e) => setQuickFuel(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 transition-colors cursor-pointer"
                  >
                    <option value="">Any Fuel</option>
                    {(metadata.fuelTypes || []).map((f) => (
                      <option key={f.id} value={f.code}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-[11px] font-medium text-slate-500">
                  Transmission
                  <select
                    id="quick-transmission"
                    name="quick_transmission"
                    value={quickTransmission}
                    onChange={(e) => setQuickTransmission(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/15 transition-colors cursor-pointer"
                  >
                    <option value="">Any Transmission</option>
                    {(metadata.transmissionTypes || []).map((t) => (
                      <option key={t.id} value={t.code}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  className="min-h-[42px] w-full px-5 py-2 rounded-xl bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Search Cars</span>
                </button>
              </div>
            </form>

            {/* Browse by Popular Brands */}
            {loading ? (
              <PopularBrandsSkeleton />
            ) : popularBrands.length > 0 && (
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
            )}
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
          sectionBg="bg-white"
        />

        {/* Band 6: Showroom Hub Split (Proprietor, Inspection & Official Card) */}
        <ShowroomTrustSection />

        {/* Band 7 & 8: Why Choose, How It Works, Driver Stories & Final CTA */}
        <HomeShowcaseSections />
      </main>

      <Footer />
    </div>
  );
}
