import { Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatINR, formatKm, formatShortDate } from '../utils/formatters.js';
import { StatusBadge } from './StatusBadge.jsx';

export function CarDetailDrawer({ car, onClose, onEdit, onToggleSold, onArchive }) {
  const [selectedUrl, setSelectedUrl] = useState('');

  useEffect(() => {
    if (car) {
      setSelectedUrl(car.primaryImage?.url || car.images?.[0]?.url || '');
    }
  }, [car]);

  if (!car) return null;

  const isSold = car.availabilityStatus === 'SOLD';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55">
      <div className="w-full max-w-xl bg-surface min-h-screen overflow-y-auto p-4 sm:p-8 flex flex-col gap-5 sm:gap-6 shadow-xl">
        <div className="flex items-start justify-between pb-4 border-b border-outline gap-3">
          <div className="min-w-0">
            <span className="font-mono text-xs text-on-surface-variant break-all">{car.slug}</span>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">{car.name}</h2>
              {car.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-primary text-xs font-semibold">
                  <Star className="w-3 h-3 fill-current" /> Featured
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-outline cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {selectedUrl ? (
            <img
              src={selectedUrl}
              alt={car.name}
              className="w-full h-56 object-cover rounded-2xl bg-surface-container"
            />
          ) : (
            <div className="w-full h-56 rounded-2xl bg-surface-container flex items-center justify-center text-sm text-on-surface-variant">
              No images uploaded yet
            </div>
          )}

          {car.images?.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {car.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedUrl(img.url)}
                  className={`relative rounded-lg overflow-hidden border-2 cursor-pointer ${
                    selectedUrl === img.url ? 'border-brand-orange' : 'border-outline'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-14 object-cover" />
                  {img.isPrimary && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-medium">
                      Primary
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-surface-canvas border border-outline rounded-2xl p-4 grid grid-cols-1 min-[380px]:grid-cols-2 gap-4">
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Asking Price</span>
            <p className="font-headline text-xl font-semibold text-on-surface tabular-nums mt-0.5">
              {formatINR(car.sellingPrice)}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Listing Status</span>
            <div className="mt-1">
              <StatusBadge car={car} />
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Year / KM</span>
            <p className="text-sm text-on-surface tabular-nums mt-0.5">
              {car.manufacturingYear} · {formatKm(car.kilometersDriven)}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Fuel / Transmission</span>
            <p className="text-sm text-on-surface mt-0.5">
              {car.fuelType?.name} · {car.transmission?.name}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Location</span>
            <p className="text-sm text-on-surface mt-0.5">
              {[car.registrationCity, car.registrationState].filter(Boolean).join(', ') || 'Not specified'}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-on-surface-variant">Negotiable / Owner</span>
            <p className="text-sm text-on-surface mt-0.5">
              {car.isNegotiable ? 'Negotiable' : 'Fixed Price'} · {car.ownershipCount || 1} Owner
            </p>
          </div>
        </div>

        {car.description && (
          <div className="bg-surface-canvas border border-outline rounded-2xl p-4">
            <h3 className="text-sm font-semibold text-on-surface mb-1">Description</h3>
            <p className="text-sm text-on-surface-variant whitespace-pre-line">{car.description}</p>
          </div>
        )}

        <div className="text-xs text-on-surface-variant flex flex-wrap gap-4">
          <span>Created: {formatShortDate(car.createdAt)}</span>
          <span>Updated: {formatShortDate(car.updatedAt)}</span>
          {car.publishedAt && <span>Published: {formatShortDate(car.publishedAt)}</span>}
        </div>

        <div className="mt-auto pt-4 border-t border-outline grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onEdit(car)}
            className="px-4 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-brand-orange transition-colors cursor-pointer"
          >
            Edit Vehicle
          </button>
          <button
            type="button"
            onClick={() => onToggleSold(car)}
            className="px-4 py-2.5 rounded-full bg-surface border border-outline-strong text-on-surface text-sm font-semibold hover:border-brand-orange transition-colors cursor-pointer"
          >
            {isSold ? 'Re-open Available' : 'Mark as Sold'}
          </button>
          <button
            type="button"
            onClick={() => onArchive(car)}
            className="px-4 py-2.5 rounded-full bg-error text-on-primary text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            Archive Vehicle
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full bg-surface-container text-on-surface text-sm font-semibold hover:bg-outline cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
