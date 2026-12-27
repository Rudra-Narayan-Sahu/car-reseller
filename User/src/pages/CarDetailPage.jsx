import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitCompareArrows,
  Heart,
  Maximize2,
  MessageCircle,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { CarCarousel } from '../components/CarCarousel.jsx';
import { CarImageFrame } from '../components/CarImageFrame.jsx';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { CarDetailSkeleton } from '../components/Skeletons.jsx';
import { getCarWhatsappHref } from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatINR, formatKm, formatShortDate } from '../utils/formatters.js';
import { getSafeWhatsappUrl } from '../utils/security.js';
import { buildAbsoluteUrl, buildBreadcrumbSchema, useSeo } from '../utils/seo.js';

export function CarDetailPage() {
  const { carIdOrSlug } = useParams();
  const { isSaved, toggleSaved } = useWishlist();
  const { isCompared, toggleCompare, compareCount, setCompareOpen } = useCompare();

  const [car, setCar] = useState(null);
  const [similarCars, setSimilarCars] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImageUrl, setSelectedImageUrl] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Embedded optional note toggle & inquiry state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const lastSubmitAt = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setSimilarLoading(true);
    setError('');
    setWhatsappLink('');
    setInquiryError('');
    setShowCustomForm(false);

    userApi
      .getCarDetail(carIdOrSlug, { signal: controller.signal })
      .then((res) => {
        const detail = res.data;
        setCar(detail);
        const primaryUrl = detail?.images?.find((img) => img.isPrimary)?.url || detail?.images?.[0]?.url || detail?.primaryImage?.url || '';
        setSelectedImageUrl(primaryUrl);

        if (detail?.id) {
          userApi
            .getSimilarCars(detail.id, 6, { signal: controller.signal })
            .then((simRes) => setSimilarCars(simRes.data || []))
            .catch(() => setSimilarCars([]))
            .finally(() => {
              if (!controller.signal.aborted) setSimilarLoading(false);
            });
        } else {
          setSimilarCars([]);
          setSimilarLoading(false);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Vehicle not found or no longer available.');
          setCar(null);
          setSimilarCars([]);
          setSimilarLoading(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [carIdOrSlug]);

  const gallery = useMemo(() => {
    if (!car) return [];
    if (Array.isArray(car.images) && car.images.length > 0) return car.images;
    if (car.primaryImage?.url) return [{ id: 'primary', url: car.primaryImage.url, isPrimary: true }];
    return [];
  }, [car]);

  const selectedIndex = useMemo(() => {
    if (gallery.length === 0) return 0;
    const idx = gallery.findIndex((img) => img.url === selectedImageUrl);
    return idx >= 0 ? idx : 0;
  }, [gallery, selectedImageUrl]);

  function stepGallery(delta) {
    if (gallery.length <= 1) return;
    const nextIdx = (selectedIndex + delta + gallery.length) % gallery.length;
    setSelectedImageUrl(gallery[nextIdx].url);
  }

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') stepGallery(1);
      if (e.key === 'ArrowLeft') stepGallery(-1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, selectedIndex, gallery]);

  async function handleDirectInquiry(e) {
    e.preventDefault();
    if (!car || car.availabilityStatus === 'SOLD') return;
    const now = Date.now();
    if (now - lastSubmitAt.current < 2000) return;
    lastSubmitAt.current = now;

    setInquiryError('');
    setSubmitting(true);
    try {
      const res = await userApi.createWhatsappInquiry({
        car_id: car.id,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        note: note.trim() || undefined,
        website: websiteHoneypot,
      });

      const safeUrl = getSafeWhatsappUrl(res.data?.whatsappUrl);
      if (!safeUrl) {
        throw new Error('Invalid WhatsApp redirect URL returned by server.');
      }

      setWhatsappLink(safeUrl);
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setInquiryError(err?.message || 'Unable to submit WhatsApp inquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  const isSold = car?.availabilityStatus === 'SOLD';
  const saved = car ? isSaved(car.id) : false;
  const compared = car ? isCompared(car.id) : false;

  const carYearPrefix =
    car?.manufacturingYear && !String(car?.name || '').startsWith(String(car.manufacturingYear))
      ? `${car.manufacturingYear} `
      : '';
  const carFullTitle = car
    ? `${carYearPrefix}${car.name}${car.variant ? ` ${car.variant}` : ''}`
    : '';
  const carCanonicalPath = car?.slug
    ? `/cars/${encodeURIComponent(car.slug)}`
    : carIdOrSlug
      ? `/cars/${encodeURIComponent(carIdOrSlug)}`
      : '/cars';
  const carPriceLabel = car ? formatINR(car.sellingPrice) : '';
  const carKmLabel = car ? formatKm(car.kilometersDriven) : '';
  const carGalleryUrls = (car?.images || []).map((img) => img?.url).filter(Boolean);
  const carOgImage = car?.primaryImage?.url || carGalleryUrls[0] || null;

  const carSeoTitle = car
    ? `${carFullTitle} — Second Hand & Pre-Owned Car in Bhubaneswar | M/S Mahaveer Motors`
    : !loading && (error || !car)
      ? 'Vehicle Unavailable | M/S Mahaveer Motors'
      : 'Vehicle Details | M/S Mahaveer Motors';

  const carSeoDescription = car
    ? `${carFullTitle} (${[carKmLabel, car.fuelType?.name, car.transmission?.name].filter(Boolean).join(', ')}) — certified pre-owned 2nd hand car deal at ${carPriceLabel} at M/S Mahaveer Motors showroom, Pandara (Pandra), Bhubaneswar, Odisha.`
    : 'Inspect verified specifications, pricing, and direct WhatsApp enquiry details at M/S Mahaveer Motors, Pandara, Bhubaneswar, Odisha.';

  useSeo({
    title: carSeoTitle,
    description: carSeoDescription,
    canonicalPath: !loading && (error || !car) ? null : carCanonicalPath,
    robots: !loading && (error || !car) ? 'noindex, nofollow' : 'index, follow',
    ogType: car ? 'product' : 'website',
    ogImage: carOgImage,
    ogImageAlt: car ? `${carFullTitle} — M/S Mahaveer Motors` : undefined,
    jsonLd: car
      ? {
          '@context': 'https://schema.org',
          '@graph': [
            buildBreadcrumbSchema([
              { name: 'Home', url: buildAbsoluteUrl('/') },
              { name: 'Buy Cars', url: buildAbsoluteUrl('/cars') },
              { name: carFullTitle, url: buildAbsoluteUrl(carCanonicalPath) },
            ]),
            {
              '@type': ['Vehicle', 'Product'],
              name: carFullTitle,
              description: carSeoDescription,
              url: buildAbsoluteUrl(carCanonicalPath),
              image: carGalleryUrls.length > 0 ? carGalleryUrls : carOgImage ? [carOgImage] : undefined,
              brand: car.brand?.name ? { '@type': 'Brand', name: car.brand.name } : undefined,
              model: car.model || undefined,
              vehicleModelDate: car.manufacturingYear ? String(car.manufacturingYear) : undefined,
              fuelType: car.fuelType?.name || undefined,
              vehicleTransmission: car.transmission?.name || undefined,
              color: car.color || undefined,
              numberOfPreviousOwners: car.ownershipCount ?? undefined,
              mileageFromOdometer: {
                '@type': 'QuantitativeValue',
                value: Number(car.kilometersDriven),
                unitCode: 'KMT',
              },
              offers: {
                '@type': 'Offer',
                url: buildAbsoluteUrl(carCanonicalPath),
                priceCurrency: 'INR',
                price: Number(car.sellingPrice),
                itemCondition: 'https://schema.org/UsedCondition',
                availability: isSold ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
                seller: {
                  '@type': 'AutoDealer',
                  name: 'M/S MAHAVEER MOTORS',
                },
              },
            },
          ],
        }
      : null,
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2559] hover:text-[#E63918] mb-5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Car Inventory</span>
          </Link>

          {loading ? (
            <CarDetailSkeleton />
          ) : error || !car ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center flex flex-col items-center gap-3">
              {/* <AlertCircle className="w-10 h-10 text-[#E63918]" aria-hidden="true" /> */}
              <h1 className="font-display text-2xl font-extrabold text-[#0B2559]">Vehicle Unavailable</h1>
              <p className="text-sm text-slate-600 max-w-md">{error}</p>
              <Link
                to="/cars"
                className="mt-2 px-6 py-2.5 rounded-full bg-[#0B2559] text-white text-xs font-bold"
              >
                Browse Available Inventory
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Gallery & Verified Specs */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                {/* SOLD Status Banner */}
                {isSold && (
                  <div className="rounded-2xl bg-red-50 border border-red-200 px-5 py-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-[#E63918] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-extrabold text-[#0B2559]">
                        This vehicle has been marked as SOLD
                        {car.soldAt ? ` (${formatShortDate(car.soldAt)})` : ''}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Direct links remain accessible for reference. Explore similar available vehicles below.
                      </p>
                    </div>
                  </div>
                )}

                {/* Main Image + API Thumbnails */}
                <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-xs flex flex-col gap-3">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => gallery.length > 0 && setLightboxOpen(true)}
                      aria-label="Zoom vehicle photo"
                      className="block w-full text-left cursor-zoom-in rounded-2xl overflow-hidden"
                    >
                      <CarImageFrame
                        src={selectedImageUrl || car.primaryImage?.url}
                        alt={carFullTitle || car.name}
                        width={gallery[selectedIndex]?.width || car.primaryImage?.width || 1200}
                        height={gallery[selectedIndex]?.height || car.primaryImage?.height || 750}
                        loading="eager"
                        fetchPriority="high"
                        optimizeWidth={1280}
                        className="w-full aspect-[16/10] rounded-2xl"
                      />
                    </button>
                    {gallery.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label="Open fullscreen gallery"
                        className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-[#0B2559]/80 hover:bg-[#0B2559] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-xs"
                      >
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{gallery.length > 1 ? `View ${selectedIndex + 1}/${gallery.length}` : 'Zoom'}</span>
                      </button>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
                      {car.category?.name && (
                        <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#0B2559] text-xs font-extrabold uppercase">
                          {car.category.name}
                        </span>
                      )}
                      {car.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0B2559] text-white text-xs font-bold">
                          
                          Featured
                        </span>
                      )}
                      {isSold && (
                        <span className="px-3 py-1 rounded-full bg-[#E63918] text-white text-xs font-extrabold uppercase">
                          Sold
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSaved(car.id)}
                      aria-label={saved ? 'Remove car from wishlist' : 'Save car to wishlist'}
                      className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      <Heart className={`w-5 h-5 ${saved ? 'fill-[#E63918] text-[#E63918]' : ''}`} />
                    </button>
                  </div>

                  {gallery.length > 1 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                      {gallery.map((img, idx) => (
                        <button
                          key={img.id || idx}
                          type="button"
                          onClick={() => setSelectedImageUrl(img.url)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                            selectedImageUrl === img.url
                              ? 'border-[#E63918] ring-2 ring-[#E63918]/20'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <CarImageFrame
                            src={img.url}
                            alt={`${carFullTitle || car.name} photo ${idx + 1}`}
                            width={img.width || 320}
                            height={img.height || 200}
                            optimizeWidth={320}
                            className="w-full h-14 sm:h-16"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Complete Specifications Grid */}
                <section className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#0B2559]">
                      Verified Vehicle Specifications
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        group: 'Basic Details',
                        rows: [
                          ['Brand', car.brand?.name],
                          ['Model & Variant', [car.model, car.variant].filter(Boolean).join(' ')],
                          ['Body Category', car.category?.name],
                          ['Exterior Color', car.color || '—'],
                        ],
                      },
                      {
                        group: 'Engine & Performance',
                        rows: [
                          ['Fuel Type', car.fuelType?.name],
                          ['Transmission', car.transmission?.name],
                          ['Engine Capacity', car.engineCc ? `${car.engineCc} cc` : '—'],
                          ['Mileage (Claimed)', car.mileageKmpl ? `${car.mileageKmpl} km/l` : '—'],
                        ],
                      },
                      {
                        group: 'Usage & Ownership',
                        rows: [
                          ['Manufacturing Year', car.manufacturingYear],
                          ['Registration Year', car.registrationYear || '—'],
                          ['Kilometers Driven', formatKm(car.kilometersDriven)],
                          [
                            'Ownership Count',
                            car.ownershipCount ? `${car.ownershipCount} Owner${car.ownershipCount > 1 ? 's' : ''}` : '—',
                          ],
                        ],
                      },
                      {
                        group: 'Registration & Status',
                        rows: [
                          ['Registration City', car.registrationCity || '—'],
                          ['Registration State', car.registrationState || '—'],
                          ['Availability', car.availabilityStatus],
                          ['Published On', formatShortDate(car.publishedAt)],
                        ],
                      },
                    ].map((section) => (
                      <div key={section.group} className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2559] mb-2.5">
                          {section.group}
                        </h3>
                        <dl className="flex flex-col gap-2 text-xs">
                          {section.rows.map(([label, val]) => (
                            <div key={label} className="flex items-center justify-between gap-3">
                              <dt className="text-slate-500 font-medium">{label}</dt>
                              <dd className="font-bold text-slate-900 text-right tabular-nums">{val ?? '—'}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                  </div>

                  {car.description && (
                    <div className="pt-2 border-t border-slate-100">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2559] mb-2">
                        Listing Notes
                      </h3>
                      <p className="font-merriweather text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {car.description}
                      </p>
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Sticky Pricing, EMI & WhatsApp Concierge */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col gap-5">
                <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col gap-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {[car.manufacturingYear, formatKm(car.kilometersDriven), car.fuelType?.name, car.transmission?.name]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <h1 className="font-display text-2xl font-bold text-[#0B2559] mt-1 tracking-tight">{car.name}</h1>
                    {car.variant && <p className="text-sm text-slate-600 mt-0.5">{car.variant}</p>}
                  </div>

                  {/* Price Box */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Asking Price
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                      <span className="font-display text-3xl font-bold text-[#0B2559] tabular-nums">
                        {formatINR(car.sellingPrice)}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(car)}
                        aria-pressed={compared}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          compared
                            ? 'bg-[#0B2559] text-white'
                            : 'bg-white border border-slate-300 text-[#0B2559] hover:border-[#0B2559]'
                        }`}
                      >
                        {compared ? (
                          <Check className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                        ) : (
                          <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{compared ? 'Added to Compare' : 'Compare Vehicle'}</span>
                      </button>
                      {compareCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setCompareOpen(true)}
                          className="text-xs font-bold text-[#E63918] hover:underline cursor-pointer"
                        >
                          Open Comparison ({compareCount}) →
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Direct WhatsApp Concierge */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B2559] mb-1">
                        Contact Showroom on WhatsApp
                      </h2>
                      <p className="text-xs text-slate-500">
                        {isSold
                          ? 'Inquiries are closed because this vehicle is sold.'
                          : 'Opens a direct WhatsApp message with full car details.'}
                      </p>
                    </div>

                    {!isSold && getCarWhatsappHref(car) ? (
                      <a
                        href={getCarWhatsappHref(car)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => userApi.trackWhatsappClick(car.id)}
                        className="min-h-[44px] py-2.5 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    ) : (
                      <span className="min-h-[44px] py-2.5 px-5 rounded-full bg-slate-200 text-slate-500 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed">
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>{isSold ? 'Vehicle Sold' : 'WhatsApp Unavailable'}</span>
                      </span>
                    )}

                    {!isSold && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowCustomForm((prev) => !prev)}
                          className="text-xs font-semibold text-[#0B2559] hover:text-[#E63918] transition-colors cursor-pointer"
                        >
                          {showCustomForm ? 'Hide custom message options −' : '+ Add custom name or test-drive note (optional)'}
                        </button>

                        {showCustomForm && (
                          <div className="mt-3 flex flex-col gap-2.5">
                            {inquiryError && (
                              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                                {inquiryError}
                              </div>
                            )}

                            {whatsappLink ? (
                              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col gap-2.5 text-center">
                                <p className="text-xs font-bold text-emerald-900">Custom WhatsApp message ready.</p>
                                <a
                                  href={whatsappLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[40px] py-2 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                                >
                                  <span>Open WhatsApp Chat</span>
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              </div>
                            ) : (
                              <form onSubmit={handleDirectInquiry} className="flex flex-col gap-2.5">
                                {/* Hidden anti-spam honeypot */}
                                <input
                                  type="text"
                                  name="website"
                                  tabIndex={-1}
                                  autoComplete="off"
                                  aria-hidden="true"
                                  value={websiteHoneypot}
                                  onChange={(e) => setWebsiteHoneypot(e.target.value)}
                                  className="hidden"
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <input
                                    id="detail-customer-name"
                                    name="customer_name"
                                    type="text"
                                    maxLength={100}
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    placeholder="Your Name (Optional)"
                                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors"
                                  />
                                  <input
                                    id="detail-customer-phone"
                                    name="customer_phone"
                                    type="tel"
                                    maxLength={20}
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value)}
                                    placeholder="Mobile (Optional)"
                                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors tabular-nums"
                                  />
                                </div>

                                <textarea
                                  id="detail-inquiry-note"
                                  name="note"
                                  rows={2}
                                  maxLength={300}
                                  value={note}
                                  onChange={(e) => setNote(e.target.value)}
                                  placeholder="Ask about inspection, test drive or final offer..."
                                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors"
                                />

                                <p className="text-[11px] text-slate-500">
                                  Phone numbers are masked before storing; no login required.
                                </p>

                                <button
                                  type="submit"
                                  disabled={submitting}
                                  className="min-h-[40px] py-2 px-5 rounded-full bg-[#0B2559] hover:bg-[#12367E] active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{submitting ? 'Connecting...' : 'Send Custom Message on WhatsApp'}</span>
                                </button>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>

        {/* Similar Cars (Strictly from /cars/:id/similar) */}
        {car && (similarLoading || similarCars.length > 0) && (
          <div className="mt-10">
            <CarCarousel
              eyebrow="You Might Also Consider"
              title="Similar Cars in Category"
              actionLabel="Browse More →"
              actionTo={`/cars?category=${encodeURIComponent(car.category?.slug || '')}`}
              cars={similarCars}
              loading={similarLoading}
              sectionBg="bg-white"
            />
          </div>
        )}
      </main>

      <Footer />

      {/* Fullscreen Photo Gallery Lightbox */}
      {lightboxOpen &&
        gallery.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vehicle photo gallery lightbox"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 animate-modal-backdrop"
          >
            <div className="w-full max-w-5xl flex items-center justify-between text-white pb-3">
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-bold truncate">{car?.name}</p>
                <p className="text-xs text-slate-300 tabular-nums">
                  Photo {selectedIndex + 1} of {gallery.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close photo gallery"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full max-w-5xl flex items-center justify-center">
              {gallery.length > 1 && (
                <button
                  type="button"
                  onClick={() => stepGallery(-1)}
                  aria-label="Previous vehicle photo"
                  className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}
              <CarImageFrame
                src={gallery[selectedIndex]?.url}
                alt={car?.name}
                loading="eager"
                imgClassName="w-full h-full object-contain bg-black"
                className="w-full max-h-[75vh] aspect-[16/10] rounded-2xl bg-black"
              />
              {gallery.length > 1 && (
                <button
                  type="button"
                  onClick={() => stepGallery(1)}
                  aria-label="Next vehicle photo"
                  className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
