import { ClipboardList, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All Queries' },
  { id: 'NEW', label: 'New' },
  { id: 'CONTACTED', label: 'Contacted' },
  { id: 'RESOLVED', label: 'Resolved' },
];

const STATUS_STYLES = {
  NEW: 'bg-primary-container text-on-primary-container',
  CONTACTED: 'bg-info-container text-on-info-container',
  RESOLVED: 'bg-success-container text-on-success-container',
};

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminShowroomQueriesPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    totalQueries: 0,
    newCount: 0,
    contactedCount: 0,
    resolvedCount: 0,
  });
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listShowroomQueries({
        status: statusFilter,
        search: searchQuery || undefined,
        page,
        limit: 20,
      });
      setItems(res.data || []);
      setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
      if (res.meta?.summary) {
        setSummary(res.meta.summary);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load showroom queries.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page]);

  useEffect(() => {
    load();
  }, [load]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  async function handleStatusChange(queryId, nextStatus) {
    setUpdatingId(queryId);
    setError('');
    try {
      await adminApi.updateShowroomQueryStatus(queryId, nextStatus);
      await load();
    } catch (err) {
      setError(err?.message || 'Unable to update query status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminLayout title="Showroom Queries" breadcrumb="Showroom Queries">
      {/* Status KPIs */}
      <section aria-label="Showroom Query Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Queries', value: summary.totalQueries },
          { label: 'New Pending', value: summary.newCount },
          { label: 'Contacted', value: summary.contactedCount },
          { label: 'Resolved', value: summary.resolvedCount },
        ].map((card) => (
          <article key={card.label} className="bg-surface border border-outline rounded-2xl p-4 sm:p-5">
            <span className="text-xs font-medium text-on-surface-variant">{card.label}</span>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-1">
              {card.value}
            </p>
          </article>
        ))}
      </section>

      {/* Filters & Search Bar */}
      <section className="bg-surface border border-outline rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer, service, car..."
                className="w-full rounded-full border border-outline-strong bg-surface-canvas pl-9 pr-3 py-1.5 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full bg-surface-container hover:bg-outline text-xs font-semibold text-on-surface cursor-pointer"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-strong text-xs font-semibold text-on-surface hover:border-brand-orange disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl bg-error-container text-on-error-container px-5 py-4 text-sm">
          {error}
        </div>
      )}

      {/* Results Table / Cards */}
      <section className="bg-surface border border-outline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 flex flex-col gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-2">
            <ClipboardList className="w-8 h-8 text-on-surface-variant" />
            <h2 className="font-headline text-lg font-semibold">No Showroom Queries Found</h2>
            <p className="text-sm text-on-surface-variant">
              Customer enquiries submitted from the homepage Pandara Showroom form will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="md:hidden divide-y divide-outline">
              {items.map((row) => (
                <article key={row.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-on-surface">
                        #{row.id} · {row.customerName}
                      </p>
                      <p className="text-xs text-on-surface-variant font-mono mt-0.5">
                        {row.customerPhoneMasked}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        STATUS_STYLES[row.status] || 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface font-medium">
                      {row.serviceInterest}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-canvas border border-outline text-on-surface-variant">
                      {row.carName || 'General Showroom Enquiry'}
                    </span>
                  </div>

                  {row.message && (
                    <p className="text-xs text-on-surface-variant bg-surface-canvas border border-outline rounded-xl p-2.5 leading-relaxed">
                      {row.message}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-secondary-text tabular-nums">
                      {formatDateTime(row.createdAt)}
                    </span>
                    <select
                      aria-label={`Update status for query ${row.id}`}
                      value={row.status}
                      disabled={updatingId === row.id}
                      onChange={(e) => handleStatusChange(row.id, e.target.value)}
                      className="rounded-lg border border-outline-strong bg-surface-canvas px-2.5 py-1 text-xs font-medium text-on-surface cursor-pointer"
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container border-b border-outline text-xs font-semibold text-on-surface-variant">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Masked Phone</th>
                    <th className="py-3 px-4">Service Interest</th>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Message</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-canvas">
                      <td className="py-3 px-4 font-mono text-xs text-on-surface-variant">
                        #{row.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-on-surface">{row.customerName}</td>
                      <td className="py-3 px-4 font-mono text-xs">{row.customerPhoneMasked}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-xs font-medium whitespace-nowrap">
                          {row.serviceInterest}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        {row.carName || 'General Showroom Enquiry'}
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant max-w-xs">
                        <span className="line-clamp-2">{row.message || '—'}</span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Update status for query ${row.id}`}
                          value={row.status}
                          disabled={updatingId === row.id}
                          onChange={(e) => handleStatusChange(row.id, e.target.value)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold border border-outline-strong cursor-pointer ${
                            STATUS_STYLES[row.status] || 'bg-surface-container text-on-surface'
                          }`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDateTime(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-outline flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
              <span>Total matching queries: {meta.total}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!meta.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-1.5 rounded-full border border-outline-strong disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span>
                  Page {meta.page} / {meta.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!meta.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3.5 py-1.5 rounded-full border border-outline-strong disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </AdminLayout>
  );
}
