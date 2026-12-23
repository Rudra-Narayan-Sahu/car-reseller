import { CheckCircle2, Percent, RefreshCw, Tag, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { formatINR } from '../utils/formatters.js';

export function AdminDiscountsPage() {
  const [searchParams] = useSearchParams();
  const initialCarId = searchParams.get('carId') || '';

  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [selectedCarId, setSelectedCarId] = useState(initialCarId);
  const [discountType, setDiscountType] = useState('AMOUNT');
  const [discountValue, setDiscountValue] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCars = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listCars({ page: 1, limit: 50 });
      const items = res.data || [];
      setCars(items);
      setSelectedCarId((prev) => {
        if (prev && items.some((c) => String(c.id) === String(prev))) return String(prev);
        return items[0] ? String(items[0].id) : '';
      });
    } catch (err) {
      setError(err?.message || 'Unable to load showroom vehicles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCars();
  }, [loadCars]);

  const selectedCar = useMemo(
    () => cars.find((c) => String(c.id) === String(selectedCarId)) || null,
    [cars, selectedCarId]
  );

  // Sync editor inputs cleanly when switching car selection
  useEffect(() => {
    if (!selectedCar) return;
    if (Number(selectedCar.discountAmount || 0) > 0) {
      setDiscountType('AMOUNT');
      setDiscountValue(String(Math.round(Number(selectedCar.discountAmount))));
    } else {
      setDiscountValue('');
    }
  }, [selectedCar]);

  const basePrice = useMemo(() => {
    if (!selectedCar) return 0;
    const hasDiscount = Number(selectedCar.discountAmount || 0) > 0 && selectedCar.originalPrice;
    return hasDiscount ? Number(selectedCar.originalPrice) : Number(selectedCar.sellingPrice || 0);
  }, [selectedCar]);

  const preview = useMemo(() => {
    const raw = Number(discountValue);
    if (!selectedCar || !Number.isFinite(raw) || raw <= 0 || basePrice <= 0) {
      return { valid: false, amount: 0, percent: 0, finalPrice: basePrice };
    }
    const amount =
      discountType === 'PERCENT'
        ? Math.round(basePrice * (raw / 100) * 100) / 100
        : Math.round(raw * 100) / 100;
    const percent =
      discountType === 'PERCENT'
        ? Math.round(raw * 100) / 100
        : Math.round((amount / basePrice) * 10000) / 100;
    const valid = amount > 0 && amount < basePrice && percent < 100;
    return {
      valid,
      amount,
      percent,
      finalPrice: Math.max(0, Math.round((basePrice - amount) * 100) / 100),
    };
  }, [selectedCar, discountValue, discountType, basePrice]);

  const discountedCars = useMemo(
    () => cars.filter((c) => Number(c.discountAmount || 0) > 0),
    [cars]
  );

  const stats = useMemo(() => {
    const count = discountedCars.length;
    const highestSavings = discountedCars.reduce(
      (max, c) => Math.max(max, Number(c.discountAmount || 0)),
      0
    );
    const avgPercent =
      count > 0
        ? (
            discountedCars.reduce((sum, c) => sum + Number(c.discountPercent || 0), 0) / count
          ).toFixed(1)
        : '0';
    return { count, highestSavings, avgPercent };
  }, [discountedCars]);

  async function handleApplyDiscount(e) {
    e.preventDefault();
    if (!selectedCar) return;
    setError('');
    setToast('');

    const numVal = Number(discountValue);
    if (!Number.isFinite(numVal) || numVal <= 0) {
      setError('Please enter a positive discount value.');
      return;
    }
    if (!preview.valid) {
      setError('Discount cannot exceed or equal the vehicle base price.');
      return;
    }

    setSaving(true);
    try {
      await adminApi.updateCarDiscount(selectedCar.id, {
        discount_type: discountType,
        discount_value: numVal,
      });
      setToast(
        `Applied ${formatINR(preview.amount)} (${preview.percent}% OFF) discount on ${selectedCar.name}.`
      );
      await loadCars();
    } catch (err) {
      setError(err?.message || 'Unable to apply discount.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveDiscount(car) {
    if (!car) return;
    setError('');
    setToast('');
    setSaving(true);
    try {
      await adminApi.removeCarDiscount(car.id);
      setToast(`Removed discount from ${car.name} and restored base price.`);
      if (String(car.id) === String(selectedCarId)) {
        setDiscountValue('');
      }
      await loadCars();
    } catch (err) {
      setError(err?.message || 'Unable to remove discount.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout title="Discounts & Offers" breadcrumb="Discounts">
      {/* KPI Summary */}
      <section aria-label="Discount KPIs" className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <article className="bg-surface border border-outline rounded-2xl p-4 sm:p-5">
          <span className="text-xs font-medium text-on-surface-variant">Active Discounted Cars</span>
          <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-1">
            {stats.count} / {cars.length}
          </p>
        </article>
        <article className="bg-surface border border-outline rounded-2xl p-4 sm:p-5">
          <span className="text-xs font-medium text-on-surface-variant">Average Discount Rate</span>
          <p className="font-headline text-2xl font-bold text-primary tabular-nums mt-1">
            {stats.avgPercent}% OFF
          </p>
        </article>
        <article className="bg-surface border border-outline rounded-2xl p-4 sm:p-5">
          <span className="text-xs font-medium text-on-surface-variant">Highest Savings Offered</span>
          <p className="font-headline text-2xl font-bold text-success tabular-nums mt-1">
            {formatINR(stats.highestSavings)}
          </p>
        </article>
      </section>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl bg-success-container text-on-success-container px-5 py-3.5 text-sm font-medium border border-outline"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl bg-error-container text-on-error-container px-5 py-4 text-sm">
          {error}
        </div>
      )}

      {/* Apply / Edit Vehicle Discount Builder */}
      <section className="bg-surface border border-outline rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Apply Vehicle Discount
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Select a vehicle and choose how much discount (in ₹ or %) to apply on the storefront.
            </p>
          </div>
          <button
            type="button"
            onClick={loadCars}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-strong text-xs font-semibold text-on-surface hover:border-primary disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Inventory</span>
          </button>
        </div>

        <form onSubmit={handleApplyDiscount} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <label className="lg:col-span-5 flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
            Select Car
            <select
              value={selectedCarId}
              onChange={(e) => setSelectedCarId(e.target.value)}
              disabled={loading || cars.length === 0}
              className="min-h-[42px] rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
            >
              {cars.length === 0 ? (
                <option value="">No vehicles in inventory</option>
              ) : (
                cars.map((car) => {
                  const hasDiscount = Number(car.discountAmount || 0) > 0;
                  return (
                    <option key={car.id} value={car.id}>
                      {car.manufacturingYear} {car.name} — {formatINR(car.sellingPrice)}
                      {hasDiscount ? ` (${car.discountPercent}% OFF active)` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </label>

          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">Discount Type</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-container border border-outline">
              <button
                type="button"
                onClick={() => setDiscountType('AMOUNT')}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  discountType === 'AMOUNT'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Flat (₹)
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('PERCENT')}
                className={`min-h-[34px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  discountType === 'PERCENT'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Percent className="w-3 h-3" />
                <span>Percent</span>
              </button>
            </div>
          </div>

          <label className="lg:col-span-2 flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
            {discountType === 'PERCENT' ? 'Discount (%)' : 'Discount Amount (₹)'}
            <input
              type="number"
              min="1"
              step={discountType === 'PERCENT' ? '0.5' : '500'}
              max={discountType === 'PERCENT' ? '99' : basePrice > 1 ? String(basePrice - 1) : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === 'PERCENT' ? 'e.g. 5' : 'e.g. 50000'}
              className="min-h-[42px] rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2 text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
            />
          </label>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              disabled={saving || !selectedCar || !preview.valid}
              className="min-h-[42px] w-full px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Apply'}</span>
            </button>
          </div>
        </form>

        {/* Live Price Preview Bar */}
        {selectedCar && (
          <div className="rounded-xl bg-surface-container border border-outline px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div>
                <span className="text-on-surface-variant block text-[11px]">Base Asking Price</span>
                <strong className="text-on-surface font-bold tabular-nums">{formatINR(basePrice)}</strong>
              </div>
              <div>
                <span className="text-on-surface-variant block text-[11px]">Discount Preview</span>
                <strong className="text-primary font-bold tabular-nums">
                  {preview.valid ? `-${formatINR(preview.amount)} (${preview.percent}% OFF)` : 'Enter amount to preview'}
                </strong>
              </div>
              <div>
                <span className="text-on-surface-variant block text-[11px]">Customer Price</span>
                <strong className="text-success font-extrabold tabular-nums">
                  {preview.valid ? formatINR(preview.finalPrice) : formatINR(selectedCar.sellingPrice)}
                </strong>
              </div>
            </div>

            {Number(selectedCar.discountAmount || 0) > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleRemoveDiscount(selectedCar)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Current Discount</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Active Discounted Cars & Quick Select Table */}
      <section className="bg-surface border border-outline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-outline flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-base font-bold text-on-surface">
              Showroom Inventory &amp; Active Discounts
            </h2>
            <p className="text-xs text-on-surface-variant">
              Click Edit on any car below to configure or update its discount.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-6 flex flex-col gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 rounded-xl bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : cars.length === 0 ? (
          <div className="p-10 text-center text-sm text-on-surface-variant">
            No vehicles found in inventory.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-surface-container border-b border-outline text-xs font-semibold text-on-surface-variant">
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Base Price</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Final Price</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {cars.map((car) => {
                  const hasDiscount = Number(car.discountAmount || 0) > 0;
                  const orig = hasDiscount && car.originalPrice ? car.originalPrice : car.sellingPrice;
                  return (
                    <tr key={car.id} className="hover:bg-surface-canvas">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-on-surface">{car.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {car.brand?.name} · {car.manufacturingYear}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge car={car} />
                      </td>
                      <td className="py-3 px-4 tabular-nums text-on-surface-variant">
                        {hasDiscount ? (
                          <span className="line-through">{formatINR(orig)}</span>
                        ) : (
                          <span>{formatINR(orig)}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {hasDiscount ? (
                          <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold">
                            -{formatINR(car.discountAmount)} ({car.discountPercent}% OFF)
                          </span>
                        ) : (
                          <span className="text-xs text-secondary-text">None</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold text-on-surface tabular-nums">
                        {formatINR(car.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCarId(String(car.id))}
                            className="px-3 py-1.5 rounded-xl border border-outline-strong text-xs font-semibold text-on-surface hover:border-primary cursor-pointer"
                          >
                            {hasDiscount ? 'Edit' : 'Add Discount'}
                          </button>
                          {hasDiscount && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleRemoveDiscount(car)}
                              className="px-3 py-1.5 rounded-xl bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
