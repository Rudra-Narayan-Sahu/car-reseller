import { Check, Fuel, Gauge, GitCompareArrows, MessageCircle, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { getCarWhatsappHref } from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { calculateEstimatedEmi, formatINR, formatKm } from '../utils/formatters.js';
import { CarImageFrame } from './CarImageFrame.jsx';

export function CarCard({ car, compact = false }) {
  const { isCompared, toggleCompare } = useCompare();
  const compared = isCompared(car.id);
  const estEmi = calculateEstimatedEmi(car.sellingPrice);
  const isSold = car.availabilityStatus === 'SOLD';
  const whatsappHref = !isSold ? getCarWhatsappHref(car) : null;

  return (
    <article
      className={`group bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col ${
        compact ? 'w-[295px] sm:w-[310px] shrink-0 snap-start' : 'w-full'
      }`}
    >
      {/* Image Frame (Strictly API Image Only) */}
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Link to={`/cars/${encodeURIComponent(car.slug || car.id)}`} className="block w-full h-full">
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

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link to={`/cars/${encodeURIComponent(car.slug || car.id)}`}>
            <h3 className="font-display font-bold text-base leading-snug text-[#0B2559] group-hover:text-[#E63918] transition-colors line-clamp-1">
              {car.name}
            </h3>
          </Link>
          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
            {[car.variant, car.category?.name].filter(Boolean).join(' · ') || '\u00A0'}
          </p>

          {/* Spec Chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100/90 text-slate-700 px-2.5 py-1 text-[11px] font-medium tabular-nums">
              <Gauge className="w-3 h-3 text-slate-500" aria-hidden="true" />
              {formatKm(car.kilometersDriven)}
            </span>
            {car.fuelType?.name && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100/90 text-slate-700 px-2.5 py-1 text-[11px] font-medium">
                <Fuel className="w-3 h-3 text-slate-500" aria-hidden="true" />
                {car.fuelType.name}
              </span>
            )}
            {car.transmission?.name && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100/90 text-slate-700 px-2.5 py-1 text-[11px] font-medium">
                <Settings2 className="w-3 h-3 text-slate-500" aria-hidden="true" />
                {car.transmission.name}
              </span>
            )}
          </div>
        </div>

        {/* Pricing + Dual Action Footer */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display font-bold text-xl text-[#0B2559] tabular-nums">
                {formatINR(car.sellingPrice)}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {car.isNegotiable ? 'Negotiable' : 'Fixed Price'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              {estEmi > 0 ? (
                <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
                  Est. EMI from {formatINR(estEmi)}/mo*
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => toggleCompare(car)}
                aria-pressed={compared}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                  compared
                    ? 'bg-[#0B2559] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-[#0B2559]'
                }`}
              >
                {compared ? (
                  <Check className="w-3 h-3 text-[#FACC15]" aria-hidden="true" />
                ) : (
                  <GitCompareArrows className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{compared ? 'Comparing' : 'Compare'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/cars/${encodeURIComponent(car.slug || car.id)}`}
              className="min-h-[38px] py-2 px-3 rounded-full border border-[#0B2559] text-[#0B2559] hover:bg-[#0B2559] hover:text-white active:scale-[0.99] text-xs font-semibold inline-flex items-center justify-center transition-all"
            >
              View Details
            </Link>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => userApi.trackWhatsappClick(car.id)}
                className="min-h-[38px] py-2 px-3 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            ) : (
              <span className="min-h-[38px] py-2 px-3 rounded-full bg-slate-200 text-slate-500 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed">
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSold ? 'Sold' : 'WhatsApp'}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
