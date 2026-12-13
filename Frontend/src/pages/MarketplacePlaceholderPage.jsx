import { ArrowRight, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { formatINR, formatKm } from '../utils/formatters.js';

export function MarketplacePlaceholderPage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .listPublicCars()
      .then((res) => setCars(res.data || []))
      .catch(() => setCars([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-surface-canvas text-on-surface flex flex-col">
      <header className="bg-surface border-b border-outline px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandLogo size="md" />
            <span className="font-headline text-xl font-bold tracking-tight">Autoza</span>
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold transition-colors"
          >
            <Shield className="w-4 h-4" />
            <span>Super Admin Login</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-12 flex-1 flex flex-col gap-8">
        <section className="bg-surface border border-outline rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-primary-container text-primary text-xs font-semibold mb-3">
              Autoza Marketplace
            </span>
            <h1 className="font-headline text-3xl font-bold text-on-surface">
              Verified Used Cars, Direct Admin Concierge
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant max-w-xl">
              Customer storefront preview connected to <code className="font-mono text-xs">/api/v1/cars</code>.
              Manage inventory, Cloudinary photos, and inquiries from the Super Admin Console.
            </p>
          </div>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold shrink-0"
          >
            <span>Open Admin Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        <section>
          <h2 className="font-headline text-xl font-semibold mb-4">Available Inventory Preview</h2>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-64 rounded-2xl bg-surface border border-outline animate-pulse" />
              ))}
            </div>
          ) : cars.length === 0 ? (
            <div className="bg-surface border border-outline rounded-2xl p-10 text-center text-sm text-on-surface-variant">
              No published cars live yet. Sign in to the Super Admin Dashboard to publish your first listing.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cars.map((car) => (
                <article key={car.id} className="bg-surface border border-outline rounded-2xl overflow-hidden flex flex-col">
                  {car.primaryImage?.url ? (
                    <img src={car.primaryImage.url} alt={car.name} className="w-full h-44 object-cover" />
                  ) : (
                    <div className="w-full h-44 bg-surface-container flex items-center justify-center text-xs text-on-surface-variant">
                      No image
                    </div>
                  )}
                  <div className="p-4 flex flex-col gap-1">
                    <h3 className="font-semibold text-base text-on-surface">{car.name}</h3>
                    <p className="text-xs text-on-surface-variant">
                      {car.manufacturingYear} · {formatKm(car.kilometersDriven)} · {car.fuelType?.name}
                    </p>
                    <p className="mt-2 font-headline text-lg font-bold text-primary tabular-nums">
                      {formatINR(car.sellingPrice)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
