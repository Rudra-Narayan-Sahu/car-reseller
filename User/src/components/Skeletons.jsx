/**
 * Reusable Skeleton UI primitives and layout-matched placeholders for the User storefront.
 * Mirrors exact component proportions (cards, hero, brand grid, detail page) to avoid layout shift.
 */

export function SkeletonBox({ variant = 'light', className = '', as: Component = 'div' }) {
  const tone = variant === 'dark' ? 'skeleton-shimmer-dark' : 'skeleton-shimmer';
  return <Component aria-hidden="true" className={`${tone} ${className}`.trim()} />;
}

export function CarCardSkeleton({ compact = false }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs flex flex-col ${
        compact ? 'w-[295px] sm:w-[310px] shrink-0 snap-start' : 'w-full'
      }`}
    >
      <SkeletonBox className="aspect-[16/10] w-full rounded-none" />

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <SkeletonBox className="h-5 w-4/5 rounded-md" />
          <SkeletonBox className="h-3 w-1/2 rounded-md mt-1.5" />

          <div className="mt-3 flex flex-wrap gap-1.5">
            <SkeletonBox className="h-6 w-20 rounded-md" />
            <SkeletonBox className="h-6 w-14 rounded-md" />
            <SkeletonBox className="h-6 w-16 rounded-md" />
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <SkeletonBox className="h-6 w-28 rounded-md" />
              <SkeletonBox className="h-3.5 w-16 rounded-md" />
            </div>
            <div className="flex items-center justify-between gap-2 mt-1.5">
              <SkeletonBox className="h-3.5 w-32 rounded-md" />
              <SkeletonBox className="h-6 w-20 rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <SkeletonBox className="h-[38px] rounded-full" />
            <SkeletonBox className="h-[38px] rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeCarCardSkeleton({ compact = false }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs flex flex-col ${
        compact ? 'w-[285px] sm:w-[308px] shrink-0 snap-start' : 'w-full'
      }`}
    >
      <SkeletonBox className="aspect-[16/10] w-full rounded-none" />

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <SkeletonBox className="h-3 w-24 rounded-md" />
            <SkeletonBox className="h-5 w-12 rounded-full" />
          </div>
          <SkeletonBox className="h-5 w-4/5 rounded-md mt-2" />
          <SkeletonBox className="h-3 w-1/2 rounded-md mt-1.5" />

          <div className="mt-3 flex flex-wrap gap-1.5">
            <SkeletonBox className="h-6 w-20 rounded-md" />
            <SkeletonBox className="h-6 w-14 rounded-md" />
            <SkeletonBox className="h-6 w-16 rounded-md" />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <SkeletonBox className="h-6 w-28 rounded-md" />
              <SkeletonBox className="h-3.5 w-16 rounded-md" />
            </div>
            <div className="flex items-center justify-between gap-2 mt-1.5">
              <SkeletonBox className="h-3 w-28 rounded-md" />
              <SkeletonBox className="h-6 w-20 rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <SkeletonBox className="h-[38px] rounded-xl" />
            <SkeletonBox className="h-[38px] rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroCarSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading featured vehicle"
      className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-4 sm:p-5 shadow-2xl flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-2">
        <SkeletonBox variant="dark" className="h-6 w-28 rounded-full" />
        <SkeletonBox variant="dark" className="h-6 w-20 rounded-full" />
      </div>

      <SkeletonBox variant="dark" className="w-full aspect-[16/10] rounded-2xl border border-white/10" />

      <div>
        <SkeletonBox variant="dark" className="h-6 w-4/5 rounded-md" />
        <SkeletonBox variant="dark" className="h-3.5 w-3/5 rounded-md mt-2" />
        <div className="mt-3.5 flex items-baseline justify-between gap-2">
          <SkeletonBox variant="dark" className="h-7 w-32 rounded-md" />
          <SkeletonBox variant="dark" className="h-3.5 w-20 rounded-md" />
        </div>
      </div>

      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
        <SkeletonBox variant="dark" className="h-[42px] rounded-xl" />
        <SkeletonBox variant="dark" className="h-[42px] rounded-xl" />
      </div>
    </div>
  );
}

export function PopularBrandsSkeleton({ count = 10 }) {
  return (
    <div aria-busy="true" aria-label="Loading showroom brands" className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <SkeletonBox className="h-7 sm:h-8 w-64 rounded-lg" />
          <SkeletonBox className="h-3.5 w-80 max-w-full rounded-md mt-2" />
        </div>
        <SkeletonBox className="h-4 w-32 rounded-md" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className="rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs flex items-center gap-2.5 sm:gap-3"
          >
            <SkeletonBox className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl shrink-0" />
            <div className="min-w-0 flex-1">
              <SkeletonBox className="h-4 w-24 max-w-full rounded-md" />
              <SkeletonBox className="h-3 w-12 rounded-md mt-1.5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CatalogFilterPillsSkeleton({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonBox key={idx} className="h-[26px] w-16 rounded-full" />
      ))}
    </>
  );
}

export function CarDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading vehicle details"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
    >
      {/* Left Column: Gallery & Specifications Skeleton */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-xs flex flex-col gap-3">
          <SkeletonBox className="w-full aspect-[16/10] rounded-2xl" />
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
            {[1, 2, 3, 4].map((n) => (
              <SkeletonBox key={n} className="w-full h-14 sm:h-16 rounded-xl" />
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col gap-5">
          <SkeletonBox className="h-6 w-56 rounded-md" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((group) => (
              <div key={group} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-3">
                <SkeletonBox className="h-3.5 w-28 rounded-md" />
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-2">
                    <SkeletonBox className="h-3 w-24 rounded-md" />
                    <SkeletonBox className="h-3.5 w-20 rounded-md" />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
            <SkeletonBox className="h-3.5 w-28 rounded-md mb-1" />
            <SkeletonBox className="h-3.5 w-full rounded-md" />
            <SkeletonBox className="h-3.5 w-11/12 rounded-md" />
            <SkeletonBox className="h-3.5 w-3/4 rounded-md" />
          </div>
        </div>
      </div>

      {/* Right Column: Pricing & WhatsApp CTA Skeleton */}
      <div className="lg:col-span-5">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col gap-5">
          <div>
            <SkeletonBox className="h-3.5 w-44 rounded-md" />
            <SkeletonBox className="h-7 w-full rounded-md mt-2" />
            <SkeletonBox className="h-7 w-2/3 rounded-md mt-1.5" />
            <SkeletonBox className="h-4 w-32 rounded-md mt-2" />
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col gap-2.5">
            <SkeletonBox className="h-3 w-24 rounded-md" />
            <div className="flex items-center justify-between gap-2">
              <SkeletonBox className="h-9 w-36 rounded-md" />
              <SkeletonBox className="h-6 w-24 rounded-full" />
            </div>
            <SkeletonBox className="h-8 w-36 rounded-full mt-1" />
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-3">
            <SkeletonBox className="h-5 w-52 rounded-md" />
            <SkeletonBox className="h-3.5 w-64 max-w-full rounded-md" />
            <SkeletonBox className="h-[44px] w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
