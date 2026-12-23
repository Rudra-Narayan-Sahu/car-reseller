import { ArrowRight, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDashboard();
      setData(res.data);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const inv = data?.inventory || { totalListed: 0, available: 0, draft: 0, sold: 0, featured: 0 };
  const inq = data?.inquiries || { totalInquiries: 0, inquiriesLast7Days: 0 };
  const sq = data?.showroomQueries || { totalQueries: 0, newQueries: 0, queriesLast7Days: 0 };

  return (
    <AdminLayout title="Dashboard Overview" breadcrumb="Overview">
      {error ? (
        <section className="bg-error-container border border-outline rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-full bg-surface text-error flex items-center justify-center shrink-0">
              <WifiOff className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-on-error-container">Connection Interrupted</h2>
              <p className="text-sm text-on-error-container/90">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-5 py-2.5 rounded-full bg-error text-on-primary text-sm font-semibold cursor-pointer"
          >
            Retry Sync
          </button>
        </section>
      ) : loading ? (
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-surface border border-outline rounded-2xl p-4 sm:p-6 h-24 sm:h-28 animate-pulse" />
          ))}
        </section>
      ) : (
        <>
          <section aria-label="Inventory KPIs" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Total Cars', value: inv.totalListed },
              { label: 'Available Listings', value: inv.available },
              { label: 'Draft Listings', value: inv.draft },
              { label: 'Sold Cars', value: inv.sold },
            ].map((kpi) => (
              <article key={kpi.label} className="bg-surface border border-outline rounded-2xl p-4 sm:p-6">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface-variant">{kpi.label}</span>
                  <span className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tabular-nums">
                    {kpi.value}
                  </span>
                </div>
              </article>
            ))}
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            <div className="bg-surface border border-outline rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-on-surface-variant">Featured on Homepage</p>
                <p className="text-xl font-bold text-on-surface tabular-nums">{inv.featured} Vehicles</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/discounts"
                  className="text-xs font-semibold text-on-surface-variant hover:text-primary hover:underline"
                >
                  Discounts
                </Link>
                <Link
                  to="/cars"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline shrink-0"
                >
                  Manage <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="bg-surface border border-outline rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-on-surface-variant">Showroom Queries (New / Total)</p>
                <p className="text-xl font-bold text-on-surface tabular-nums">
                  {sq.newQueries} / {sq.totalQueries}
                </p>
              </div>
              <Link
                to="/showroom-queries"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline shrink-0"
              >
                View Queries <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-surface border border-outline rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-on-surface-variant">WhatsApp Inquiries (Last 7d / Total)</p>
                <p className="text-xl font-bold text-on-surface tabular-nums">
                  {inq.inquiriesLast7Days} / {inq.totalInquiries}
                </p>
              </div>
              <Link
                to="/inquiries"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                View Log <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  );
}
