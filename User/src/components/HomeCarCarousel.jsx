import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { HomeCarCard } from './HomeCarCard.jsx';
import { HomeCarCardSkeleton } from './Skeletons.jsx';

export function HomeCarCarousel({
  eyebrow,
  title,
  actionLabel,
  actionTo,
  actionVariant = 'navy',
  cars = [],
  loading = false,
  emptyMessage = 'No vehicles available right now.',
  sectionBg = 'bg-white',
}) {
  const trackRef = useRef(null);

  function scrollByCard(direction) {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({
      left: direction * 340,
      behavior: 'smooth',
    });
  }

  const ctaClasses =
    actionVariant === 'accent'
      ? 'bg-[#E63918] hover:bg-[#C82E11] text-white'
      : 'bg-[#0B2559] hover:bg-[#12367E] text-white';

  return (
    <section className={`${sectionBg} py-10 sm:py-12 border-t border-slate-200/80`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            {eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E63918] mb-1">
                {eyebrow}
              </p>
            )}
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2559] tracking-tight">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {cars.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  onClick={() => scrollByCard(-1)}
                  aria-label={`Scroll ${title} left`}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-[#0B2559] active:scale-95 flex items-center justify-center text-[#0B2559] transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCard(1)}
                  aria-label={`Scroll ${title} right`}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-[#0B2559] active:scale-95 flex items-center justify-center text-[#0B2559] transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {actionTo && actionLabel && (
              <Link
                to={actionTo}
                className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center transition-all active:scale-[0.99] ${ctaClasses}`}
              >
                {actionLabel}
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <div aria-busy="true" aria-label={`Loading ${title}`} className="flex gap-5 overflow-hidden pb-2">
            {[1, 2, 3, 4].map((n) => (
              <HomeCarCardSkeleton key={n} compact />
            ))}
          </div>
        ) : cars.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
            {emptyMessage}
          </div>
        ) : (
          <>
            <div
              ref={trackRef}
              role="region"
              aria-roledescription="carousel"
              aria-label={title}
              className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar"
            >
              {cars.map((car) => (
                <HomeCarCard key={car.id} car={car} compact />
              ))}
            </div>
            <p className="sm:hidden mt-2 text-[11px] text-slate-500 font-medium">
              Swipe left or right to browse cars · {cars.length} vehicle{cars.length === 1 ? '' : 's'}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
