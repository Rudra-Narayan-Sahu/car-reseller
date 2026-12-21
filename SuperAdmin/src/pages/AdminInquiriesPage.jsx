import { MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';
import { formatShortDate } from '../utils/formatters.js';

export function AdminInquiriesPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listInquiries({ page, limit: 20 });
      setItems(res.data || []);
      setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Unable to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminLayout title="WhatsApp Inquiries" breadcrumb="Inquiries">
      {error && (
        <div className="rounded-2xl bg-error-container text-on-error-container px-5 py-4 text-sm">{error}</div>
      )}

      <section className="bg-surface border border-outline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 flex flex-col gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 rounded-xl bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-2">
            <MessageSquare className="w-8 h-8 text-on-surface-variant" />
            <h2 className="font-headline text-lg font-semibold">No WhatsApp Inquiries Yet</h2>
            <p className="text-sm text-on-surface-variant">
              Customer Click-to-Chat inquiries will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-outline">
              {items.map((row) => (
                <article key={row.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-on-surface">{row.carName || `#${row.carId}`}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {row.customerName || 'Anonymous'} ·{' '}
                        <span className="font-mono">{row.customerPhoneMasked || '—'}</span>
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold shrink-0">
                      {row.channel}
                    </span>
                  </div>
                  {row.messagePreview && (
                    <p className="text-xs text-on-surface-variant bg-surface-canvas border border-outline rounded-xl p-2.5 leading-relaxed">
                      {row.messagePreview}
                    </p>
                  )}
                  <p className="text-[11px] text-secondary-text tabular-nums">
                    {formatShortDate(row.createdAt)}
                  </p>
                </article>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container border-b border-outline text-xs font-semibold text-on-surface-variant">
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Masked Phone</th>
                    <th className="py-3 px-4">Message Preview</th>
                    <th className="py-3 px-4">Channel</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-canvas">
                      <td className="py-3 px-4 font-medium">{row.carName || `#${row.carId}`}</td>
                      <td className="py-3 px-4">{row.customerName || 'Anonymous'}</td>
                      <td className="py-3 px-4 font-mono text-xs">{row.customerPhoneMasked || '—'}</td>
                      <td className="py-3 px-4 text-on-surface-variant max-w-md truncate">
                        {row.messagePreview || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
                          {row.channel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant tabular-nums">
                        {formatShortDate(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 sm:px-6 py-4 border-t border-outline flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
              <span>Total inquiries: {meta.total}</span>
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
