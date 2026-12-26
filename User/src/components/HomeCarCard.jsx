import { Link } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { getCarWhatsappHref } from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatINR, formatKm } from '../utils/formatters.js';
import { CarImageFrame } from './CarImageFrame.jsx';

export function HomeCarCard({ car, compact = false, matchPercentage = null, matchReasons = null }) {
  const { isCompared, toggleCompare } = useCompare();
  const { isSaved, toggleSaved } = useWishlist();

  const compared = isCompared(car.id);
  const saved = isSaved(car.id);
  const isSold = car.availabilityStatus === 'SOLD';
  const whatsappHref = !isSold ? getCarWhatsappHref(car) : null;
  const detailPath = `/cars/${encodeURIComponent(car.slug || car.id)}`;

  const showMatchScore = Number.isFinite(Number(matchPercentage)) && Number(matchPercentage) > 0;
  const reasonText = Array.isArray(matchReasons) && matchReasons.length > 0 ? matchReasons[0] : null;

  return (
    <article
      className={`group bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col ${
        compact ? 'w-[285px] sm:w-[308px] shrink-0 snap-start' : 'w-full'
      }`}
    >
      {/* Clean API Vehicle Image (No overlay sticker clutter) */}
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Link to={detailPath} className="block w-full h-full">
          <CarImageFrame
            src={car.primaryImage?.url}
            alt={[car.manufacturingYear, car.name, 'in Bhubaneswar'].filter(Boolean).join(' ')}
            width={car.primaryImage?.width || 800}
            height={car.primaryImage?.height || 500}
            optimizeWidth={720}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>
      </div>

      {/* Card Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
            <span className="truncate">
              {[car.manufacturingYear, car.brand?.name].filter(Boolean).join(' · ') || 'Showroom Listing'}
            </span>
            <button
              type="button"
              onClick={() => toggleSaved(car.id)}
              aria-pressed={saved}
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                saved
                  ? 'bg-red-50 text-[#E63918] border border-red-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B2559]'
              }`}
            >
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>

          <Link to={detailPath} className="block mt-1.5">
            <h3 className="font-display font-bold text-base sm:text-[17px] leading-snug text-[#0B2559] group-hover:text-[#E63918] transition-colors line-clamp-1">
              {car.name}
            </h3>
          </Link>

          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
            {[car.variant, car.category?.name].filter(Boolean).join(' · ') || '\u00A0'}
          </p>

          {/* Clean Spec Pills (Sticker-free) */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center rounded-md bg-slate-100 text-slate-700 px-2.5 py-1 text-[11px] font-medium tabular-nums">
              {formatKm(car.kilometersDriven)}
            </span>
            {car.fuelType?.name && (
              <span className="inline-flex items-center rounded-md bg-slate-100 text-slate-700 px-2.5 py-1 text-[11px] font-medium">
                {car.fuelType.name}
              </span>
            )}
            {car.transmission?.name && (
              <span className="inline-flex items-center rounded-md bg-slate-100 text-slate-700 px-2.5 py-1 text-[11px] font-medium">
                {car.transmission.name}
              </span>
            )}
          </div>

          {(showMatchScore || reasonText) && (
            <p className="mt-2.5 text-[11px] font-semibold text-emerald-700 line-clamp-1">
              {showMatchScore ? `${matchPercentage}% Match` : 'Showroom Match'}
              {reasonText ? ` · ${reasonText}` : ''}
            </p>
          )}
        </div>

        {/* Pricing + Compare + Action Footer */}
        <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0 flex-wrap">
                <span className="font-display font-extrabold text-xl text-[#0B2559] tabular-nums">
                  {formatINR(car.sellingPrice)}
                </span>
                {Number(car.discountAmount || 0) > 0 && car.originalPrice && (
                  <span className="text-xs text-slate-400 line-through tabular-nums">
                    {formatINR(car.originalPrice)}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] font-semibold shrink-0 ${
                  car.isNegotiable ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {car.isNegotiable ? 'Negotiable' : 'Fixed Price'}
              </span>
            </div>

            {Number(car.discountAmount || 0) > 0 && (
              <p className="mt-1 text-[11px] font-bold text-[#E63918] tabular-nums">
                Save {formatINR(car.discountAmount)} ({car.discountPercent}% OFF)
              </p>
            )}

            <div className="flex items-center justify-between gap-2 mt-1.5">
              <span
                className={`text-[11px] font-medium ${
                  isSold ? 'text-[#E63918]' : 'text-slate-500'
                }`}
              >
                {isSold ? 'Marked Sold' : 'Available at Pandara'}
              </span>

              <button
                type="button"
                onClick={() => toggleCompare(car)}
                aria-pressed={compared}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                  compared
                    ? 'bg-[#0B2559] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-[#0B2559]'
                }`}
              >
                {compared ? 'Comparing' : 'Compare'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={detailPath}
              className="min-h-[38px] py-2 px-3 rounded-xl border border-[#0B2559] text-[#0B2559] hover:bg-[#0B2559] hover:text-white active:scale-[0.99] text-xs font-semibold inline-flex items-center justify-center transition-all"
            >
              View Details
            </Link>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => userApi.trackWhatsappClick(car.id)}
                className="min-h-[38px] py-2 px-3 rounded-xl bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center transition-all"
              >
                WhatsApp
              </a>
            ) : (
              <span className="min-h-[38px] py-2 px-3 rounded-xl bg-slate-200 text-slate-500 text-xs font-semibold inline-flex items-center justify-center cursor-not-allowed">
                {isSold ? 'Sold' : 'WhatsApp'}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
