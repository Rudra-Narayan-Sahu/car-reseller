import {
  ArrowRight,
  GitCompareArrows,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { userApi } from '../api/userApi.js';
import { getCarWhatsappHref } from '../config/showroom.js';
import { useCompare } from '../context/CompareContext.jsx';
import { calculateEstimatedEmi, formatINR, formatKm } from '../utils/formatters.js';
import { CarImageFrame } from './CarImageFrame.jsx';

const DOWN_PAYMENT_OPTIONS = [10, 20, 30];
const TENURE_OPTIONS = [36, 48, 60];

export function CompareTrayModal() {
  const {
    compareCars,
    compareCount,
    maxCompare,
    compareOpen,
    setCompareOpen,
    compareNotice,
    removeCompare,
    clearCompare,
  } = useCompare();

  const [diffOnly, setDiffOnly] = useState(false);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureMonths, setTenureMonths] = useState(48);

  useEffect(() => {
    if (!compareOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setCompareOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareOpen, setCompareOpen]);

  // Dynamic best metrics across compared vehicles (>= 2 vehicles)
  const highlights = useMemo(() => {
    if (compareCars.length < 2) return { lowestPrice: null, lowestKm: null, newestYear: null };
    const prices = compareCars.map((c) => Number(c.sellingPrice)).filter((n) => n > 0);
    const kms = compareCars.map((c) => Number(c.kilometersDriven)).filter((n) => Number.isFinite(n));
    const years = compareCars.map((c) => Number(c.manufacturingYear)).filter((n) => n > 0);

    const lowestPrice = prices.length ? Math.min(...prices) : null;
    const lowestKm = kms.length ? Math.min(...kms) : null;
    const newestYear = years.length ? Math.max(...years) : null;

    // Avoid highlighting ties when every vehicle has the exact same value
    return {
      lowestPrice: new Set(prices).size > 1 ? lowestPrice : null,
      lowestKm: new Set(kms).size > 1 ? lowestKm : null,
      newestYear: new Set(years).size > 1 ? newestYear : null,
    };
  }, [compareCars]);

  const specRows = useMemo(() => {
    const rows = [
      {
        key: 'price',
        label: 'Asking Price',
        getValue: (c) => formatINR(c.sellingPrice),
        isBest: (c) => highlights.lowestPrice !== null && Number(c.sellingPrice) === highlights.lowestPrice,
        bestLabel: 'Lowest Price',
      },
      {
        key: 'negotiable',
        label: 'Price Flexibility',
        getValue: (c) => (c.isNegotiable ? 'Negotiable' : 'Fixed Price'),
      },
      {
        key: 'emi',
        label: `Est. EMI (${downPaymentPct}% DP · ${tenureMonths}m)`,
        getValue: (c) => {
          const emi = calculateEstimatedEmi(c.sellingPrice, { downPaymentPct, tenureMonths });
          return emi > 0 ? `${formatINR(emi)}/mo` : '—';
        },
      },
      {
        key: 'km',
        label: 'Kilometers Driven',
        getValue: (c) => formatKm(c.kilometersDriven),
        isBest: (c) => highlights.lowestKm !== null && Number(c.kilometersDriven) === highlights.lowestKm,
        bestLabel: 'Lowest KM',
      },
      {
        key: 'year',
        label: 'Manufacturing Year',
        getValue: (c) => (c.manufacturingYear ? String(c.manufacturingYear) : '—'),
        isBest: (c) => highlights.newestYear !== null && Number(c.manufacturingYear) === highlights.newestYear,
        bestLabel: 'Newest',
      },
      {
        key: 'regYear',
        label: 'Registration Year',
        getValue: (c) => (c.registrationYear ? String(c.registrationYear) : '—'),
      },
      {
        key: 'fuel',
        label: 'Fuel Type',
        getValue: (c) => c.fuelType?.name || '—',
      },
      {
        key: 'transmission',
        label: 'Transmission',
        getValue: (c) => c.transmission?.name || '—',
      },
      {
        key: 'engine',
        label: 'Engine Capacity',
        getValue: (c) => (c.engineCc ? `${c.engineCc} cc` : '—'),
      },
      {
        key: 'mileage',
        label: 'Claimed Mileage',
        getValue: (c) => (c.mileageKmpl ? `${c.mileageKmpl} km/l` : '—'),
      },
      {
        key: 'category',
        label: 'Body Category',
        getValue: (c) => c.category?.name || '—',
      },
      {
        key: 'ownership',
        label: 'Ownership',
        getValue: (c) => (c.ownershipCount ? `${c.ownershipCount} Owner${c.ownershipCount > 1 ? 's' : ''}` : '—'),
      },
      {
        key: 'location',
        label: 'Registration Location',
        getValue: (c) => [c.registrationCity, c.registrationState].filter(Boolean).join(', ') || '—',
      },
      {
        key: 'status',
        label: 'Availability',
        getValue: (c) => c.availabilityStatus || 'AVAILABLE',
      },
    ];

    if (!diffOnly || compareCars.length < 2) return rows;
    return rows.filter((row) => {
      const vals = compareCars.map((c) => row.getValue(c));
      return new Set(vals).size > 1;
    });
  }, [compareCars, diffOnly, downPaymentPct, tenureMonths, highlights]);

  const emptySlotsCount = Math.max(0, maxCompare - compareCars.length);

  return (
    <>
      {/* Ephemeral Compare Toast Notice */}
      {compareNotice && !compareOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 sm:bottom-20 left-3 sm:left-4 z-40 rounded-full bg-[#0B2559] text-white text-xs font-semibold px-4 py-2 shadow-lg border border-white/15 max-w-[calc(100vw-24px)]"
        >
          {compareNotice}
        </div>
      )}

      {/* Floating Sticky Compare Dock (spaced clear of bottom-right WhatsApp button) */}
      {compareCount > 0 && !compareOpen && (
        <div className="fixed bottom-3 left-3 right-[68px] sm:bottom-4 sm:left-4 sm:right-52 max-w-2xl z-40 animate-modal-panel">
          <div className="rounded-2xl bg-[#0B2559] text-white border border-white/15 shadow-xl px-3 sm:px-3.5 py-2 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar">
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-[#FACC15] shrink-0 pr-1">
                <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                <span>Compare ({compareCount}/{maxCompare})</span>
              </div>

              {compareCars.map((car) => (
                <div
                  key={car.id}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 pl-1.5 pr-2 py-1 shrink-0 max-w-[165px]"
                >
                  <CarImageFrame
                    src={car.primaryImage?.url}
                    alt=""
                    className="w-8 h-6 rounded-md shrink-0"
                    darkPlaceholder
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{car.name}</p>
                    <p className="text-[10px] text-[#FACC15] font-semibold tabular-nums">
                      {formatINR(car.sellingPrice)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCompare(car.id)}
                    aria-label={`Remove ${car.name} from compare`}
                    className="text-slate-300 hover:text-white p-0.5 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={clearCompare}
                aria-label="Clear compare list"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                title="Clear all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E63918] hover:bg-[#C82E11] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                <span>Compare ({compareCount})</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Side-by-side car comparison"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCompareOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-5 animate-modal-backdrop"
          >
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden animate-modal-panel">
              {/* Modal Header */}
              <div className="px-4 sm:px-6 py-4 bg-[#0B2559] text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-[#FACC15]">
                    <GitCompareArrows className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-bold">
                      Side-by-Side Car Comparison
                    </h2>
                    <p className="text-xs text-slate-300">
                      Comparing {compareCount} vehicle{compareCount === 1 ? '' : 's'} from live showroom inventory
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareOpen(false)}
                    aria-label="Close comparison modal"
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Interactive Comparison Toolbar */}
              <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-[#0B2559] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={diffOnly}
                    disabled={compareCount < 2}
                    onChange={(e) => setDiffOnly(e.target.checked)}
                    className="w-4 h-4 accent-[#E63918] rounded cursor-pointer disabled:opacity-50"
                  />
                  <span>Highlight &amp; filter differences only</span>
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 font-semibold">Down Payment:</span>
                    {DOWN_PAYMENT_OPTIONS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDownPaymentPct(pct)}
                        className={`px-2.5 py-1 rounded-full font-bold tabular-nums cursor-pointer transition-colors ${
                          downPaymentPct === pct
                            ? 'bg-[#0B2559] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0B2559]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 font-semibold">Tenure:</span>
                    {TENURE_OPTIONS.map((months) => (
                      <button
                        key={months}
                        type="button"
                        onClick={() => setTenureMonths(months)}
                        className={`px-2.5 py-1 rounded-full font-bold tabular-nums cursor-pointer transition-colors ${
                          tenureMonths === months
                            ? 'bg-[#E63918] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#E63918]'
                        }`}
                      >
                        {months}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Comparison Table Container */}
              <div className="flex-1 overflow-auto p-4 sm:p-6">
                <div className="min-w-[640px]">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="align-top border-b border-slate-200">
                        <th className="sticky left-0 bg-white z-10 w-32 sm:w-44 p-2.5 sm:p-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                          Specification
                        </th>

                        {compareCars.map((car) => {
                          const isSold = car.availabilityStatus === 'SOLD';
                          return (
                            <th key={car.id} className="w-60 p-3 font-normal align-top">
                              <div className="rounded-2xl border border-slate-200 bg-white p-3 flex flex-col gap-2.5 relative shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => removeCompare(car.id)}
                                  aria-label={`Remove ${car.name}`}
                                  className="self-end p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>

                                <Link
                                  to={`/cars/${encodeURIComponent(car.slug || car.id)}`}
                                  onClick={() => setCompareOpen(false)}
                                >
                                  <CarImageFrame
                                    src={car.primaryImage?.url}
                                    alt={car.name}
                                    className="w-full aspect-[16/10] rounded-xl"
                                  />
                                </Link>

                                <div>
                                  <Link
                                    to={`/cars/${encodeURIComponent(car.slug || car.id)}`}
                                    onClick={() => setCompareOpen(false)}
                                    className="font-display font-bold text-sm text-[#0B2559] hover:text-[#E63918] line-clamp-2"
                                  >
                                    {car.name}
                                  </Link>
                                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {[car.brand?.name, car.variant].filter(Boolean).join(' · ')}
                                  </p>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5 pt-1">
                                  <Link
                                    to={`/cars/${encodeURIComponent(car.slug || car.id)}`}
                                    onClick={() => setCompareOpen(false)}
                                    className="py-1.5 px-2 rounded-full border border-[#0B2559] text-[#0B2559] hover:bg-[#0B2559] hover:text-white text-[11px] font-bold text-center transition-colors"
                                  >
                                    Full Specs
                                  </Link>
                                  {!isSold && getCarWhatsappHref(car) ? (
                                    <a
                                      href={getCarWhatsappHref(car)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        userApi.trackWhatsappClick(car.id);
                                        setCompareOpen(false);
                                      }}
                                      className="py-1.5 px-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                                    >
                                      <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                      <span>WhatsApp</span>
                                    </a>
                                  ) : (
                                    <span className="py-1.5 px-2 rounded-full bg-slate-200 text-slate-500 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-not-allowed">
                                      <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                      <span>{isSold ? 'Sold' : 'WhatsApp'}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </th>
                          );
                        })}

                        {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                          <th key={`empty-${idx}`} className="w-56 p-3 font-normal align-top">
                            <Link
                              to="/cars"
                              onClick={() => setCompareOpen(false)}
                              className="h-full min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#0B2559] bg-slate-50/70 hover:bg-slate-100/70 p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors"
                            >
                              <span className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0B2559] shadow-2xs">
                                <Plus className="w-5 h-5" aria-hidden="true" />
                              </span>
                              <span className="text-xs font-bold text-[#0B2559]">
                                Add Car to Compare
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Pick another vehicle from live inventory
                              </span>
                            </Link>
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {specRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={1 + compareCars.length + emptySlotsCount}
                            className="py-8 text-center text-xs text-slate-500"
                          >
                            All compared attributes match across the selected vehicles. Uncheck &quot;Highlight &amp; filter differences only&quot; to view all specs.
                          </td>
                        </tr>
                      ) : (
                        specRows.map((row, rIdx) => (
                          <tr
                            key={row.key}
                            className={`transition-colors hover:bg-slate-100/60 ${
                              rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'
                            }`}
                          >
                            <td className="sticky left-0 bg-inherit z-10 p-3 text-xs font-semibold text-slate-600 border-b border-slate-100">
                              {row.label}
                            </td>

                            {compareCars.map((car) => {
                              const best = row.isBest?.(car);
                              return (
                                <td
                                  key={car.id}
                                  className={`p-3 text-xs font-bold border-b border-slate-100 tabular-nums ${
                                    best ? 'text-emerald-700 bg-emerald-50/60' : 'text-[#0B2559]'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span>{row.getValue(car)}</span>
                                    {best && (
                                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                        {row.bestLabel}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              );
                            })}

                            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                              <td
                                key={`empty-cell-${idx}`}
                                className="p-3 text-xs text-slate-300 border-b border-slate-100"
                              >
                                —
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
