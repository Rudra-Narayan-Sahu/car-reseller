import {
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { CarCard } from '../components/CarCard.jsx';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { CarCardSkeleton, CatalogFilterPillsSkeleton, SkeletonBox } from '../components/Skeletons.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatLakhs } from '../utils/formatters.js';
import { buildAbsoluteUrl, buildBreadcrumbSchema, useSeo } from '../utils/seo.js';

const SORT_OPTIONS = [
  { label: 'Sort: Latest Added', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Year: Newest First', value: 'year_desc' },
  { label: 'Lowest Kilometers', value: 'km_asc' },
];

const YEAR_OPTIONS = [2024, 2023, 2022, 2021, 2020, 2018, 2015];

const KM_OPTIONS = [
  { label: 'Any Kilometers', value: '' },
  { label: 'Under 20,000 km', value: '20000' },
  { label: 'Under 35,000 km', value: '35000' },
  { label: 'Under 50,000 km', value: '50000' },
  { label: 'Under 80,000 km', value: '80000' },
];

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { savedIds, savedCount } = useWishlist();

  const [metadata, setMetadata] = useState({ categories: [], brands: [], fuelTypes: [], transmissionTypes: [] });
  const [metaLoading, setMetaLoading] = useState(true);
  const [cars, setCars] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const fuel = searchParams.get('fuel') || '';
  const transmission = searchParams.get('transmission') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const minYear = searchParams.get('min_year') || '';
  const maxKm = searchParams.get('max_km') || '';
  const featured = searchParams.get('featured') === 'true';
  const discounted = searchParams.get('discounted') === 'true';
  const savedOnly = searchParams.get('saved') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const [searchInput, setSearchInput] = useState(q);

  const selectedBrandObj = (metadata.brands || []).find((b) => b.slug === brand);
  const selectedCategoryObj = (metadata.categories || []).find((c) => c.slug === category);
  const extraFacets = [fuel, transmission, minPrice, maxPrice, minYear, maxKm, discounted ? '1' : ''].filter(Boolean);
  const isSingleBrandPage =
    Boolean(brand) && !category && !q && !featured && !savedOnly && extraFacets.length === 0 && page === 1;
  const isSingleCategoryPage =
    Boolean(category) && !brand && !q && !featured && !savedOnly && extraFacets.length === 0 && page === 1;

  const catalogCanonicalPath = isSingleBrandPage
    ? `/cars?brand=${encodeURIComponent(brand)}`
    : isSingleCategoryPage
      ? `/cars?category=${encodeURIComponent(category)}`
      : featured && !brand && !category && !q && !savedOnly && extraFacets.length === 0 && page === 1
        ? '/cars?featured=true'
        : '/cars';

  const shouldIndexCatalog = !savedOnly && !q && extraFacets.length === 0 && !(brand && category);
  const catalogTitle = savedOnly
    ? 'Saved Cars Shortlist | M/S Mahaveer Motors'
    : q
      ? `Search "${q}" — Second Hand & Used Cars in Bhubaneswar | M/S Mahaveer Motors`
      : isSingleBrandPage && selectedBrandObj
        ? `Used ${selectedBrandObj.name} Second Hand Cars in Bhubaneswar | M/S Mahaveer Motors`
        : isSingleCategoryPage && selectedCategoryObj
          ? `Used ${selectedCategoryObj.name} Pre-Owned Cars in Bhubaneswar | M/S Mahaveer Motors`
          : featured
            ? 'Featured Pre-Owned Cars & Deals in Bhubaneswar | M/S Mahaveer Motors'
            : 'Buy Second Hand & Pre-Owned Cars in Bhubaneswar | M/S Mahaveer Motors';

  const catalogDescription =
    'Buy certified second hand cars, budget-friendly used cars, and affordable pre-owned car deals in Bhubaneswar, Odisha at M/S Mahaveer Motors showroom (Pandara / Pandra, BBSR). Filter by budget, brand, fuel type, and year.';

  useSeo({
    title: catalogTitle,
    description: catalogDescription,
    canonicalPath: catalogCanonicalPath,
    robots: shouldIndexCatalog ? 'index, follow' : 'noindex, follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbSchema([
          { name: 'Home', url: buildAbsoluteUrl('/') },
          { name: 'Buy Cars', url: buildAbsoluteUrl('/cars') },
        ]),
        {
          '@type': 'CollectionPage',
          name: catalogTitle,
          description: catalogDescription,
          url: buildAbsoluteUrl(catalogCanonicalPath),
        },
      ],
    },
  });

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    if (!mobileFiltersOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

  useEffect(() => {
    const controller = new AbortController();
    setMetaLoading(true);
    userApi
      .getFiltersMetadata({ signal: controller.signal })
      .then((res) => setMetadata(res.data || { categories: [], brands: [], fuelTypes: [], transmissionTypes: [] }))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setMetaLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    if (savedOnly) {
      if (savedIds.length === 0) {
        setCars([]);
        setMeta({ page: 1, limit: 12, total: 0, totalPages: 1 });
        setLoading(false);
        return () => controller.abort();
      }

      Promise.all(
        savedIds.map((id) =>
          userApi.getCarDetail(id, { signal: controller.signal }).then((r) => r.data).catch(() => null)
        )
      )
        .then((items) => {
          const valid = items.filter(Boolean);
          setCars(valid);
          setMeta({ page: 1, limit: valid.length || 12, total: valid.length, totalPages: 1 });
        })
        .catch(() => setCars([]))
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });

      return () => controller.abort();
    }

    userApi
      .listCars(
        {
          q: q || undefined,
          category: category || undefined,
          brand: brand || undefined,
          fuel: fuel || undefined,
          transmission: transmission || undefined,
          min_price: minPrice || undefined,
          max_price: maxPrice || undefined,
          min_year: minYear || undefined,
          max_km: maxKm || undefined,
          featured: featured ? 'true' : undefined,
          discounted: discounted ? 'true' : undefined,
          sort,
          page,
          limit: 12,
        },
        { signal: controller.signal }
      )
      .then((res) => {
        setCars(res.data || []);
        setMeta(res.meta || { page: 1, limit: 12, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Unable to load inventory.');
          setCars([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, category, brand, fuel, transmission, minPrice, maxPrice, minYear, maxKm, featured, discounted, savedOnly, savedIds, sort, page]);

  function updateParam(updates) {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === undefined || val === null || val === '' || val === false) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function clearAllFilters() {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateParam({ q: searchInput.trim() || undefined, saved: false });
  }

  const activeFilterCount = [
    q,
    category,
    brand,
    fuel,
    transmission,
    minPrice,
    maxPrice,
    minYear,
    maxKm,
    featured ? '1' : '',
    savedOnly ? '1' : '',
  ].filter(Boolean).length;

  const sliderMaxBudget = Number(maxPrice || 5000000);

  const filtersForm = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <span className="font-display text-base font-bold text-[#0B2559]">
          Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
        </span>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs font-semibold text-[#E63918] hover:underline cursor-pointer transition-colors"
        >
          Clear All
        </button>
      </div>

      {/* Budget Range */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
          <span>Max Budget</span>
          <span className="font-bold text-[#0B2559] tabular-nums">
            {maxPrice ? formatLakhs(maxPrice) : 'Up to ₹50 Lakh+'}
          </span>
        </div>
        <input
          id="filter-budget-range"
          name="budget_slider"
          type="range"
          min={300000}
          max={5000000}
          step={50000}
          value={Math.min(5000000, Math.max(300000, sliderMaxBudget))}
          onChange={(e) => updateParam({ max_price: e.target.value, saved: false })}
          className="w-full accent-[#0B2559] cursor-pointer"
        />
        <div className="grid grid-cols-2 gap-2 mt-2">
          <input
            id="filter-min-price"
            name="min_price"
            type="number"
            min={0}
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => updateParam({ min_price: e.target.value, saved: false })}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors tabular-nums"
          />
          <input
            id="filter-max-price"
            name="max_price"
            type="number"
            min={0}
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => updateParam({ max_price: e.target.value, saved: false })}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors tabular-nums"
          />
        </div>
      </div>

      {/* Brand */}
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Brand
        <select
          id="filter-brand"
          name="brand"
          value={brand}
          onChange={(e) => updateParam({ brand: e.target.value, saved: false })}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors cursor-pointer"
        >
          <option value="">All Brands</option>
          {(metadata.brands || []).map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </label>

      {/* Category */}
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Category
        <select
          id="filter-category"
          name="category"
          value={category}
          onChange={(e) => updateParam({ category: e.target.value, saved: false })}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors cursor-pointer"
        >
          <option value="">All Categories</option>
          {(metadata.categories || []).map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      {/* Manufacturing Year */}
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Manufacturing Year (From)
        <select
          id="filter-min-year"
          name="min_year"
          value={minYear}
          onChange={(e) => updateParam({ min_year: e.target.value, saved: false })}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors cursor-pointer"
        >
          <option value="">Any Year</option>
          {YEAR_OPTIONS.map((yr) => (
            <option key={yr} value={yr}>
              {yr} &amp; Newer
            </option>
          ))}
        </select>
      </label>

      {/* Fuel Pills */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 mb-2">Fuel Type</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => updateParam({ fuel: '', saved: false })}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              !fuel ? 'bg-[#0B2559] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {metaLoading && (metadata.fuelTypes || []).length === 0 ? (
            <CatalogFilterPillsSkeleton count={3} />
          ) : (
            (metadata.fuelTypes || []).map((ft) => {
              const active = fuel.toUpperCase() === ft.code;
              return (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => updateParam({ fuel: active ? '' : ft.code, saved: false })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-[#0B2559] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {ft.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Transmission Pills */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 mb-2">Transmission</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => updateParam({ transmission: '', saved: false })}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              !transmission ? 'bg-[#0B2559] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {metaLoading && (metadata.transmissionTypes || []).length === 0 ? (
            <CatalogFilterPillsSkeleton count={2} />
          ) : (
            (metadata.transmissionTypes || []).map((t) => {
              const active = transmission.toUpperCase() === t.code;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateParam({ transmission: active ? '' : t.code, saved: false })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-[#0B2559] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Kilometers Driven */}
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Kilometers Driven
        <select
          id="filter-max-km"
          name="max_km"
          value={maxKm}
          onChange={(e) => updateParam({ max_km: e.target.value, saved: false })}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors cursor-pointer"
        >
          {KM_OPTIONS.map((opt) => (
            <option key={opt.label} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      {/* Navy Page Header */}
      <section className="bg-gradient-to-r from-[#06183D] to-[#0B2559] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {savedOnly ? 'Saved Shortlist' : featured ? 'Featured Certified Pre-Owned Cars in Bhubaneswar' : 'Buy Second Hand & Pre-Owned Cars in Bhubaneswar'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1">
              Affordable, budget-friendly second hand &amp; certified pre-owned cars in Bhubaneswar, Odisha — live at M/S Mahaveer Motors, Pandara (Pandra).
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full md:w-96 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none" />
            <input
              id="catalog-search-q"
              name="q"
              type="search"
              maxLength={80}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search brand, model, or variant..."
              className="w-full rounded-full bg-white text-slate-900 pl-10 pr-24 py-2.5 text-sm focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 px-4 py-1.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] text-white text-xs font-bold cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {/* Top Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0B2559] text-white text-xs font-bold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => updateParam({ featured: featured ? '' : 'true', saved: false })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                featured
                  ? 'bg-[#0B2559] text-white border-[#0B2559]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#0B2559]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
              <span>Featured Only</span>
            </button>

            <button
              type="button"
              onClick={() => updateParam({ saved: savedOnly ? '' : 'true' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                savedOnly
                  ? 'bg-[#E63918] text-white border-[#E63918]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#E63918]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-white' : 'text-[#E63918]'}`} aria-hidden="true" />
              <span>Saved ({savedCount})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {loading ? (
                <SkeletonBox as="span" className="inline-block h-4 w-32 rounded-full align-middle" />
              ) : (
                `Showing ${cars.length} of ${meta.total} car${meta.total === 1 ? '' : 's'}`
              )}
            </span>

            <div className="hidden sm:inline-flex rounded-full border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('slide')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  viewMode === 'slide' ? 'bg-[#0B2559] text-white' : 'text-slate-600'
                }`}
              >
                ↔ Slide
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#0B2559] text-white' : 'text-slate-600'
                }`}
              >
                <LayoutGrid className="w-3 h-3" aria-hidden="true" />
                Grid
              </button>
            </div>

            {!savedOnly && (
              <select
                id="catalog-sort"
                name="sort"
                aria-label="Sort vehicles"
                value={sort}
                onChange={(e) => updateParam({ sort: e.target.value })}
                className="min-h-[36px] rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Desktop Layout: Sidebar + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 sticky top-24">
            {filtersForm}
          </aside>

          <div className="lg:col-span-9 flex flex-col gap-6">
            <h2 className="sr-only">Matching Vehicles</h2>
            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              viewMode === 'slide' ? (
                <div aria-busy="true" aria-label="Loading vehicles" className="flex gap-5 overflow-hidden pb-3">
                  {[1, 2, 3, 4].map((n) => (
                    <CarCardSkeleton key={n} compact />
                  ))}
                </div>
              ) : (
                <div
                  aria-busy="true"
                  aria-label="Loading vehicles"
                  className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <CarCardSkeleton key={n} />
                  ))}
                </div>
              )
            ) : cars.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center gap-3">
                <p className="font-display text-lg font-bold text-[#0B2559]">
                  {savedOnly ? 'Your Saved Shortlist Is Empty' : 'No Vehicles Match These Filters'}
                </p>
                <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                  {savedOnly
                    ? "Tap the heart icon on any vehicle's detail page to bookmark cars here."
                    : 'Try expanding your budget range or clearing one of the active filters.'}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-1 min-h-[38px] px-5 py-2 rounded-full bg-[#0B2559] hover:bg-[#12367E] active:scale-[0.99] text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'slide' ? (
              <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 no-scrollbar">
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} compact />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {!savedOnly && meta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => updateParam({ page: meta.page - 1 })}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-slate-200 bg-white disabled:opacity-40 text-xs font-bold text-[#0B2559] cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Previous
                </button>
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => updateParam({ page: meta.page + 1 })}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-slate-200 bg-white disabled:opacity-40 text-xs font-bold text-[#0B2559] cursor-pointer disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filters Slide-Over Drawer (portaled cleanly outside flow) */}
      {mobileFiltersOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter vehicles"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileFiltersOpen(false);
            }}
            className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/55 backdrop-blur-[1px] animate-modal-backdrop"
          >
            <div className="w-80 max-w-full h-full bg-white flex flex-col shadow-2xl animate-modal-panel">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display text-base font-bold text-[#0B2559]">Filter Vehicles</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 flex-1 overflow-y-auto">{filtersForm}</div>
              <div className="p-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full min-h-[44px] py-2.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-sm font-semibold transition-all cursor-pointer"
                >
                  Show {meta.total} Car{meta.total === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <Footer />
    </div>
  );
}
