import { ArrowRight, Car, CheckCircle2, Clock, MessageSquare, Star, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/admin/AdminLayout.jsx';
import { StatusBadge } from '../components/admin/StatusBadge.jsx';
import { formatINR, formatShortDate } from '../utils/formatters.js';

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
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-surface border border-outline rounded-2xl p-6 h-28 animate-pulse" />
          ))}
        </section>
      ) : (
        <>
          {/* 4 Summary Statistic Cards matching Stitch code.html */}
          <section aria-label="Inventory KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <article className="bg-surface border border-outline rounded-2xl p-6 flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Total Cars</span>
                <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
                  {inv.totalListed}
                </span>
              </div>
              <span className="w-10 h-10 rounded-xl bg-surface-container text-on-surface flex items-center justify-center">
                <Car className="w-5 h-5" />
              </span>
            </article>

            <article className="bg-surface border border-outline rounded-2xl p-6 flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Available Listings</span>
                <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
                  {inv.available}
                </span>
              </div>
              <span className="w-10 h-10 rounded-xl bg-success-container text-success flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </span>
            </article>

            <article className="bg-surface border border-outline rounded-2xl p-6 flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Draft Listings</span>
                <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
                  {inv.draft}
                </span>
              </div>
              <span className="w-10 h-10 rounded-xl bg-primary-container text-brand-orange flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </span>
            </article>

            <article className="bg-surface border border-outline rounded-2xl p-6 flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Sold Cars</span>
                <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
                  {inv.sold}
                </span>
              </div>
              <span className="w-10 h-10 rounded-xl bg-info-container text-info flex items-center justify-center">
                <Car className="w-5 h-5" />
              </span>
            </article>
          </section>

          {/* Secondary Highlights: Featured & WhatsApp Inquiries */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-outline rounded-2xl p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center">
                  <Star className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-on-surface-variant">Featured on Homepage</p>
                  <p className="text-xl font-bold text-on-surface tabular-nums">{inv.featured} Vehicles</p>
                </div>
              </div>
              <Link
                to="/admin/cars"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                Manage <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-surface border border-outline rounded-2xl p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-success-container text-success flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-on-surface-variant">WhatsApp Inquiries (Last 7d / Total)</p>
                  <p className="text-xl font-bold text-on-surface tabular-nums">
                    {inq.inquiriesLast7Days} / {inq.totalInquiries}
                  </p>
                </div>
              </div>
              <Link
                to="/admin/inquiries"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                View Log <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>

          {/* Recent Additions & Updates */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {[
              { title: 'Recent Car Additions', rows: data?.recentAdditions || [], dateField: 'createdAt' },
              { title: 'Recent Updates', rows: data?.recentUpdates || [], dateField: 'updatedAt' },
            ].map((panel) => (
              <div key={panel.title} className="bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-lg font-semibold text-on-surface">{panel.title}</h2>
                  <Link to="/admin/cars" className="text-xs font-semibold text-primary hover:underline">
                    View All
                  </Link>
                </div>

                {panel.rows.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">No vehicles recorded yet.</p>
                ) : (
                  <div className="divide-y divide-outline">
                    {panel.rows.map((car) => (
                      <div key={car.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-on-surface truncate">{car.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {car.brandName} · {formatShortDate(car[panel.dateField])}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-semibold tabular-nums">{formatINR(car.sellingPrice)}</span>
                          <StatusBadge car={car} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
