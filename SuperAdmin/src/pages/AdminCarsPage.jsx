import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Edit3,
  Eye,
  Percent,
  Plus,
  Search,
  SearchX,
  Star,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';
import { CarDetailDrawer } from '../components/CarDetailDrawer.jsx';
import { CarFormModal } from '../components/CarFormModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { formatINR, formatKm, formatShortDate } from '../utils/formatters.js';

/**
 * Shared dropdown menu for car publication/availability transitions across mobile and desktop views.
 */
function CarStatusMenu({ car, isOpen, onToggle, onTransition, align = 'left' }) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex items-center gap-1 cursor-pointer"
      >
        <StatusBadge car={car} />
        <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
      </button>

      {isOpen && (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-1 w-48 bg-surface border border-outline rounded-xl shadow-lg py-1 z-30`}
        >
          {car.publicationStatus !== 'PUBLISHED' && (
            <button
              type="button"
              onClick={() => onTransition(car, { publication_status: 'PUBLISHED' })}
              className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-surface-container cursor-pointer"
            >
              Publish Listing
            </button>
          )}
          {car.publicationStatus === 'PUBLISHED' && (
            <button
              type="button"
              onClick={() => onTransition(car, { publication_status: 'DRAFT' })}
              className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-surface-container cursor-pointer"
            >
              Unpublish to Draft
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onTransition(car, {
                availability_status: car.availabilityStatus === 'SOLD' ? 'AVAILABLE' : 'SOLD',
              })
            }
            className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-surface-container cursor-pointer"
          >
            {car.availabilityStatus === 'SOLD' ? 'Re-open Available' : 'Mark as Sold'}
          </button>
          <button
            type="button"
            onClick={() => onTransition(car, { is_featured: !car.isFeatured })}
            className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-surface-container cursor-pointer"
          >
            {car.isFeatured ? 'Remove Featured' : 'Mark Featured'}
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminCarsPage() {
  const [cars, setCars] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [summary, setSummary] = useState({ totalListed: 0, available: 0, draft: 0, sold: 0 });
  const [metadata, setMetadata] = useState(null);

  const [filters, setFilters] = useState({
    q: '',
    publication_status: 'all',
    availability_status: 'all',
    page: 1,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [selectedIds, setSelectedIds] = useState([]);
  const [openStatusCarId, setOpenStatusCarId] = useState(null);
  const [drawerCar, setDrawerCar] = useState(null);
  const [formState, setFormState] = useState({ open: false, car: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [carsRes, dashRes] = await Promise.all([
        adminApi.listCars(filters),
        adminApi.getDashboard(),
      ]);
      setCars(carsRes.data || []);
      setMeta(carsRes.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      if (dashRes?.data?.inventory) {
        setSummary(dashRes.data.inventory);
      }
      setSelectedIds([]);
    } catch (err) {
      setError(err?.message || 'Unable to sync live vehicle inventory.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    adminApi
      .getFiltersMetadata()
      .then((res) => setMetadata(res.data))
      .catch(() => {});
  }, []);

  function showToast(msg) {
    setToast(msg);
  }

  function updateFilter(key, val) {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }

  function clearFilters() {
    setFilters({ q: '', publication_status: 'all', availability_status: 'all', page: 1, limit: 10 });
  }

  const allSelected = useMemo(
    () => cars.length > 0 && cars.every((c) => selectedIds.includes(c.id)),
    [cars, selectedIds]
  );

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cars.map((c) => c.id));
    }
  }

  function toggleRow(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  async function handleStatusTransition(car, patch) {
    setOpenStatusCarId(null);
    try {
      const res = await adminApi.updateCarStatus(car.id, patch);
      if (drawerCar?.id === car.id) {
        setDrawerCar(res.data);
      }
      showToast(`Updated status for ${car.name}.`);
      fetchData();
    } catch (err) {
      showToast(err?.message || 'Status update failed.');
    }
  }

  async function handleBulkStatus(patch) {
    try {
      await Promise.all(selectedIds.map((id) => adminApi.updateCarStatus(id, patch)));
      showToast(`Updated ${selectedIds.length} vehicle(s).`);
      fetchData();
    } catch (err) {
      showToast(err?.message || 'One or more bulk updates failed.');
      fetchData();
    }
  }

  async function handleBulkArchive() {
    try {
      await Promise.all(selectedIds.map((id) => adminApi.archiveCar(id)));
      showToast(`Archived ${selectedIds.length} vehicle(s).`);
      fetchData();
    } catch (err) {
      showToast(err?.message || 'Bulk archive failed.');
    }
  }

  async function confirmArchive() {
    if (!deleteTarget) return;
    try {
      await adminApi.archiveCar(deleteTarget.id);
      if (drawerCar?.id === deleteTarget.id) setDrawerCar(null);
      showToast(`Archived ${deleteTarget.name}.`);
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      showToast(err?.message || 'Failed to archive vehicle.');
      setDeleteTarget(null);
    }
  }

  async function openCarDetails(car) {
    try {
      const res = await adminApi.getCarById(car.id);
      setDrawerCar(res.data);
    } catch {
      setDrawerCar(car);
    }
  }

  async function openEditModal(car) {
    try {
      const res = await adminApi.getCarById(car.id);
      setFormState({ open: true, car: res.data });
    } catch {
      setFormState({ open: true, car });
    }
  }

  function exportCsv() {
    const headers = ['ID', 'Slug', 'Name', 'Brand', 'Year', 'KM', 'Price', 'Publication', 'Availability'];
    const rows = cars.map((c) => [
      c.id,
      c.slug,
      `"${String(c.name).replace(/"/g, '""')}"`,
      `"${String(c.brand?.name || '').replace(/"/g, '""')}"`,
      c.manufacturingYear,
      c.kilometersDriven,
      c.sellingPrice,
      c.publicationStatus,
      c.availabilityStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mahaveer-motors-vehicles.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminLayout
      title="Manage Cars"
      breadcrumb="Manage Cars"
      searchValue={filters.q}
      onSearchChange={(val) => updateFilter('q', val)}
    >
      {toast && (
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-success-container text-on-success-container border border-outline">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss" className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <section aria-label="Manage Cars Overview" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Cars', value: summary.totalListed },
          { label: 'Active Listings', value: summary.available },
          { label: 'Draft Listings', value: summary.draft },
          { label: 'Sold Cars', value: summary.sold },
        ].map((card) => (
          <article key={card.label} className="bg-surface border border-outline rounded-2xl p-4 sm:p-6 flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">{card.label}</span>
            <span className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tabular-nums">{card.value}</span>
          </article>
        ))}
      </section>

      <section className="bg-surface border border-outline rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">All Vehicles</h2>
            <p className="text-sm text-on-surface-variant">Manage and monitor all vehicle listings on Mahaveer Motors.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-surface border border-outline-strong text-sm font-semibold text-on-surface hover:border-brand-orange transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setFormState({ open: true, car: null })}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary hover:bg-brand-orange text-on-primary text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Car</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-outline">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder="Search name, brand, or model..."
              className="w-full rounded-xl border border-outline-strong bg-surface-canvas pl-10 pr-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            aria-label="Publication status"
            value={filters.publication_status}
            onChange={(e) => updateFilter('publication_status', e.target.value)}
            className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2 text-sm text-on-surface"
          >
            <option value="all">All Publication</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>

          <select
            aria-label="Availability status"
            value={filters.availability_status}
            onChange={(e) => updateFilter('availability_status', e.target.value)}
            className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2 text-sm text-on-surface"
          >
            <option value="all">All Availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="SOLD">Sold</option>
          </select>

          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 rounded-xl border border-outline-strong bg-surface text-sm font-medium text-on-surface-variant hover:text-on-surface hover:border-brand-orange transition-colors cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </section>

      {selectedIds.length > 0 && (
        <section className="bg-surface border-2 border-brand-orange rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center tabular-nums">
              {selectedIds.length}
            </span>
            <span className="text-sm font-semibold text-on-surface">vehicles selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkStatus({ publication_status: 'PUBLISHED' })}
              className="px-4 py-1.5 rounded-full bg-success-container text-on-success-container text-xs font-semibold cursor-pointer"
            >
              Publish Selected
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus({ availability_status: 'SOLD' })}
              className="px-4 py-1.5 rounded-full bg-info-container text-on-info-container text-xs font-semibold cursor-pointer"
            >
              Mark as Sold
            </button>
            <button
              type="button"
              onClick={handleBulkArchive}
              className="px-4 py-1.5 rounded-full bg-error text-on-primary text-xs font-semibold cursor-pointer"
            >
              Archive Selected
            </button>
          </div>
        </section>
      )}

      {error ? (
        <section className="bg-error-container border border-outline rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-full bg-surface text-error flex items-center justify-center shrink-0">
              <WifiOff className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-on-error-container">Connection Interrupted</h3>
              <p className="text-sm text-on-error-container">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchData}
            className="px-5 py-2.5 rounded-full bg-error text-on-primary text-sm font-semibold cursor-pointer"
          >
            Retry Sync
          </button>
        </section>
      ) : loading ? (
        <section className="bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 bg-surface-container rounded-xl animate-pulse" />
          ))}
        </section>
      ) : cars.length === 0 ? (
        <section className="bg-surface border border-outline rounded-2xl p-12 text-center flex flex-col items-center gap-3">
          <span className="w-14 h-14 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
            <SearchX className="w-6 h-6" />
          </span>
          <h3 className="font-headline text-xl font-semibold text-on-surface">No Vehicles Match Your Filters</h3>
          <p className="text-sm text-on-surface-variant max-w-md">
            Try clearing filters or add a new vehicle listing to the Mahaveer Motors inventory.
          </p>
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={clearFilters}
              className="px-5 py-2.5 rounded-full border border-outline-strong text-sm font-semibold cursor-pointer"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={() => setFormState({ open: true, car: null })}
              className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold cursor-pointer"
            >
              Add New Car
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-surface border border-outline rounded-2xl overflow-hidden">
          <div className="md:hidden divide-y divide-outline">
            {cars.map((car) => (
              <article key={car.id} className="p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(car.id)}
                    onChange={() => toggleRow(car.id)}
                    aria-label={`Select ${car.name}`}
                    className="mt-1 rounded text-primary focus:ring-primary shrink-0"
                  />
                  {car.primaryImage?.url ? (
                    <img
                      src={car.primaryImage.url}
                      alt={car.name}
                      className="w-16 h-12 object-cover rounded-lg bg-surface-container shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-lg bg-surface-container flex items-center justify-center text-[10px] text-on-surface-variant shrink-0">
                      No img
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-sm text-on-surface truncate">{car.name}</p>
                      {car.isFeatured && (
                        <Star className="w-3.5 h-3.5 text-brand-orange fill-current shrink-0" aria-label="Featured" />
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      {car.brand?.name} · {car.variant || car.model}
                    </p>
                    <p className="font-semibold text-sm text-on-surface tabular-nums mt-1">
                      {formatINR(car.sellingPrice)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant pl-7">
                  <span className="tabular-nums">
                    #{car.id} · {car.manufacturingYear} · {formatKm(car.kilometersDriven)}
                  </span>
                  <span>
                    {car.fuelType?.name} · {car.transmission?.name}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pl-7 pt-1">
                  <CarStatusMenu
                    car={car}
                    align="left"
                    isOpen={openStatusCarId === car.id}
                    onToggle={() => setOpenStatusCarId((prev) => (prev === car.id ? null : car.id))}
                    onTransition={handleStatusTransition}
                  />

                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openCarDetails(car)}
                      aria-label={`View ${car.name}`}
                      className="p-2 rounded-lg border border-outline bg-surface-canvas text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(car)}
                      aria-label={`Edit ${car.name}`}
                      className="p-2 rounded-lg border border-outline bg-surface-canvas text-on-surface-variant hover:text-primary cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(car)}
                      aria-label={`Archive ${car.name}`}
                      className="p-2 rounded-lg border border-outline bg-surface-canvas text-on-surface-variant hover:text-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container border-b border-outline text-xs font-semibold text-on-surface-variant">
                  <th className="py-3 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all vehicles"
                      className="rounded text-primary focus:ring-primary"
                    />
                  </th>
                  <th className="py-3 px-3">Vehicle</th>
                  <th className="py-3 px-3">ID / Slug</th>
                  <th className="py-3 px-3">Year / KM</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Fuel / Trans</th>
                  <th className="py-3 px-3">Updated</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline text-sm text-on-surface">
                {cars.map((car) => (
                  <tr key={car.id} className="hover:bg-surface-canvas transition-colors">
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(car.id)}
                        onChange={() => toggleRow(car.id)}
                        aria-label={`Select ${car.name}`}
                        className="rounded text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {car.primaryImage?.url ? (
                          <img
                            src={car.primaryImage.url}
                            alt={car.name}
                            className="w-14 h-10 object-cover rounded-lg bg-surface-container shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-10 rounded-lg bg-surface-container flex items-center justify-center text-[10px] text-on-surface-variant shrink-0">
                            No img
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-on-surface">{car.name}</span>
                            {car.isFeatured && (
                              <Star className="w-3.5 h-3.5 text-brand-orange fill-current" aria-label="Featured" />
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant">
                            {car.brand?.name} · {car.variant || car.model}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      #{car.id}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      <p className="font-medium">{car.manufacturingYear}</p>
                      <p className="text-xs text-on-surface-variant">{formatKm(car.kilometersDriven)}</p>
                    </td>
                    <td className="py-3 px-3 font-semibold tabular-nums whitespace-nowrap">
                      <div>{formatINR(car.sellingPrice)}</div>
                      {Number(car.discountAmount || 0) > 0 && car.originalPrice && (
                        <div className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1.5 mt-0.5">
                          <span className="line-through">{formatINR(car.originalPrice)}</span>
                          <span className="text-primary font-bold">{car.discountPercent}% OFF</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <p>{car.fuelType?.name}</p>
                      <p className="text-xs text-on-surface-variant">{car.transmission?.name}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatShortDate(car.updatedAt)}
                    </td>
                    <td className="py-3 px-3">
                      <CarStatusMenu
                        car={car}
                        align="right"
                        isOpen={openStatusCarId === car.id}
                        onToggle={() => setOpenStatusCarId((prev) => (prev === car.id ? null : car.id))}
                        onTransition={handleStatusTransition}
                      />
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCarDetails(car)}
                          aria-label={`View ${car.name}`}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/discounts?carId=${car.id}`}
                          aria-label={`Manage discount for ${car.name}`}
                          title="Add / Edit Discount"
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer"
                        >
                          <Percent className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(car)}
                          aria-label={`Edit ${car.name}`}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(car)}
                          aria-label={`Archive ${car.name}`}
                          className="p-1.5 rounded-lg hover:bg-error-container text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 sm:px-6 py-4 border-t border-outline flex flex-wrap items-center justify-between gap-4 text-sm text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span>Rows:</span>
              <select
                value={filters.limit}
                onChange={(e) => updateFilter('limit', Number(e.target.value))}
                className="rounded-lg border border-outline-strong bg-surface-canvas px-2.5 py-1 text-xs font-medium text-on-surface"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span className="tabular-nums text-xs">
                Showing <strong className="text-on-surface">{cars.length}</strong> of {meta.total}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!meta.hasPrev}
                onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
                className="px-4 py-1.5 rounded-full border border-outline-strong bg-surface text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-3 text-xs font-medium tabular-nums">
                Page {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={!meta.hasNext}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                className="px-4 py-1.5 rounded-full border border-outline-strong bg-surface text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      <CarDetailDrawer
        car={drawerCar}
        onClose={() => setDrawerCar(null)}
        onEdit={(car) => {
          setDrawerCar(null);
          openEditModal(car);
        }}
        onToggleSold={(car) =>
          handleStatusTransition(car, {
            availability_status: car.availabilityStatus === 'SOLD' ? 'AVAILABLE' : 'SOLD',
          })
        }
        onArchive={(car) => setDeleteTarget(car)}
      />

      <CarFormModal
        open={formState.open}
        car={formState.car}
        metadata={metadata}
        onClose={() => setFormState({ open: false, car: null })}
        onSaved={(msg) => {
          showToast(msg);
          fetchData();
        }}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-2xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4">
            <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-headline text-xl font-semibold text-on-surface">Archive Vehicle?</h3>
            <p className="text-sm text-on-surface-variant">
              Are you sure you want to archive <strong>{deleteTarget.name}</strong>? It will be removed from public
              listings while preserving audit history.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 rounded-full border border-outline-strong text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmArchive}
                className="px-5 py-2.5 rounded-full bg-error text-on-primary text-sm font-semibold cursor-pointer"
              >
                Archive Vehicle
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
