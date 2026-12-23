import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { formatINR, formatKm } from '../utils/formatters.js';
import { CarImageFrame } from './CarImageFrame.jsx';

const COOKIE_CONSENT_STORAGE_KEY = 'mahaveer_cookie_consent_v1';
const SPOTLIGHT_DISMISSED_KEY = 'mahaveer_spotlight_popup_dismissed_v1';

function hasCookieDecision() {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    return val === 'accepted' || val === 'declined';
  } catch {
    return true;
  }
}

function getDismissedSignature() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(SPOTLIGHT_DISMISSED_KEY) || '';
  } catch {
    return '';
  }
}

function saveDismissedSignature(sig) {
  if (typeof window === 'undefined' || !sig) return;
  try {
    window.localStorage.setItem(SPOTLIGHT_DISMISSED_KEY, sig);
  } catch {
    // Ignore restricted storage errors
  }
}

function parseTimestamp(iso) {
  if (!iso) return 0;
  const ts = new Date(iso).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

export function VehicleSpotlightPopup({ latestCars = [], discountedCars = [], loading = false }) {
  const [cookieDone, setCookieDone] = useState(hasCookieDecision);
  const [dismissedSig, setDismissedSig] = useState(getDismissedSignature);
  const [open, setOpen] = useState(false);

  // Pick the most recent New Arrival or Discounted Car cleanly from live API data
  const candidate = useMemo(() => {
    const topDiscount = [...discountedCars].sort(
      (a, b) =>
        parseTimestamp(b.updatedAt || b.publishedAt) - parseTimestamp(a.updatedAt || a.publishedAt) ||
        Number(b.discountAmount || 0) - Number(a.discountAmount || 0)
    )[0];

    const topNewest = latestCars[0] || null;

    if (!topDiscount && !topNewest) return null;

    if (topDiscount && !topNewest) {
      return {
        type: 'discount',
        car: topDiscount,
        sig: `discount:${topDiscount.id}:${topDiscount.discountAmount}:${topDiscount.sellingPrice}`,
      };
    }

    if (topNewest && !topDiscount) {
      return {
        type: 'new',
        car: topNewest,
        sig: `new:${topNewest.id}:${topNewest.publishedAt || ''}`,
      };
    }

    // Both exist: choose whichever happened more recently (discount update vs new car publication)
    const discountTime = parseTimestamp(topDiscount.updatedAt || topDiscount.publishedAt);
    const newestTime = parseTimestamp(topNewest.publishedAt || topNewest.updatedAt);

    if (newestTime > discountTime && Number(topNewest.discountAmount || 0) <= 0) {
      return {
        type: 'new',
        car: topNewest,
        sig: `new:${topNewest.id}:${topNewest.publishedAt || ''}`,
      };
    }

    return {
      type: 'discount',
      car: topDiscount,
      sig: `discount:${topDiscount.id}:${topDiscount.discountAmount}:${topDiscount.sellingPrice}`,
    };
  }, [latestCars, discountedCars]);

  useEffect(() => {
    if (cookieDone) return undefined;
    const onResolved = () => setCookieDone(true);
    window.addEventListener('mahaveer-cookie-consent-resolved', onResolved);
    return () => window.removeEventListener('mahaveer-cookie-consent-resolved', onResolved);
  }, [cookieDone]);

  useEffect(() => {
    if (loading || !cookieDone || !candidate) {
      setOpen(false);
      return undefined;
    }

    if (candidate.sig === dismissedSig) {
      setOpen(false);
      return undefined;
    }

    const timer = window.setTimeout(() => setOpen(true), 350);
    return () => window.clearTimeout(timer);
  }, [loading, cookieDone, candidate, dismissedSig]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (candidate?.sig) {
          saveDismissedSignature(candidate.sig);
          setDismissedSig(candidate.sig);
        }
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, candidate]);

  function handleClose() {
    if (candidate?.sig) {
      saveDismissedSignature(candidate.sig);
      setDismissedSig(candidate.sig);
    }
    setOpen(false);
  }

  if (!open || !candidate?.car || typeof document === 'undefined') return null;

  const { car, type } = candidate;
  const isDiscount = type === 'discount' && Number(car.discountAmount || 0) > 0;
  const carTitle = [
    car.manufacturingYear && !String(car.name || '').startsWith(String(car.manufacturingYear))
      ? String(car.manufacturingYear)
      : '',
    car.name,
  ]
    .filter(Boolean)
    .join(' ');
  const detailPath = `/cars/${encodeURIComponent(car.slug || car.id)}`;
  const primaryHref = isDiscount ? '/cars?discounted=true' : detailPath;
  const primaryLabel = isDiscount ? 'View Discounted Cars' : 'View New Arrival';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-popup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-modal-backdrop"
    >
      <div className="w-full max-w-[440px] bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-modal-panel">
        {/* Top Navy Hero Car Photo Header */}
        <div className="relative aspect-[16/10] bg-gradient-to-b from-[#12367E] via-[#0B2559] to-[#06183D] overflow-hidden">
          <Link to={detailPath} onClick={handleClose} className="block w-full h-full">
            <CarImageFrame
              src={car.primaryImage?.url}
              alt={carTitle || car.name}
              loading="eager"
              darkPlaceholder
              className="w-full h-full"
              imgClassName="w-full h-full object-cover"
            />
          </Link>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#06183D]/70 to-transparent"
          />

          <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#FACC15] text-[#0B2559] text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
            {isDiscount ? 'HOT DEAL' : 'NEW ARRIVAL'}
          </span>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close spotlight popup"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white text-[#0B2559] hover:bg-slate-100 shadow-md flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 flex flex-col gap-3">
          <span
            className={`self-start px-3 py-1 rounded-full border text-xs font-bold tabular-nums ${
              isDiscount
                ? 'border-red-200 bg-red-50/70 text-[#E63918]'
                : 'border-blue-200 bg-blue-50/70 text-[#0B2559]'
            }`}
          >
            {isDiscount
              ? `Save ${formatINR(car.discountAmount)} (${car.discountPercent}% OFF)`
              : `Just Arrived · ${car.brand?.name || 'Showroom Certified'}`}
          </span>

          <Link to={detailPath} onClick={handleClose}>
            <h2
              id="spotlight-popup-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2559] hover:text-[#E63918] leading-tight transition-colors"
            >
              {carTitle}
            </h2>
          </Link>

          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-display text-xl font-extrabold text-[#0B2559] tabular-nums">
              {formatINR(car.sellingPrice)}
            </span>
            {isDiscount && car.originalPrice && (
              <span className="text-xs sm:text-sm text-slate-400 line-through tabular-nums">
                {formatINR(car.originalPrice)}
              </span>
            )}
            <span className="text-xs font-semibold text-emerald-700">
              {car.isNegotiable ? 'Negotiable' : 'Fixed Price'}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed tabular-nums">
            {[
              car.variant,
              car.category?.name,
              formatKm(car.kilometersDriven),
              car.fuelType?.name,
              car.transmission?.name,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <Link
              to={primaryHref}
              onClick={handleClose}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-[#E63918] hover:bg-[#C82E11] active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center shadow-md transition-all"
            >
              {primaryLabel}
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[44px] px-5 py-2.5 rounded-full border border-slate-200 hover:bg-slate-100 text-[#0B2559] text-xs sm:text-sm font-semibold inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
