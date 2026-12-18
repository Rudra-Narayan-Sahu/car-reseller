import { Car } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSafeImageUrl } from '../utils/security.js';

/**
 * Renders ONLY verified car image URLs returned by the Autoza API.
 * Never injects placeholder/random stock image URLs; displays a clean icon frame if missing or broken.
 */
export function CarImageFrame({
  src,
  alt = 'Vehicle image',
  className = '',
  imgClassName = 'w-full h-full object-cover',
  loading = 'lazy',
  darkPlaceholder = false,
}) {
  const safeSrc = getSafeImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 ${
          darkPlaceholder ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-500'
        } ${className}`.trim()}
      >
        <Car className="w-8 h-8 opacity-65" aria-hidden="true" />
        <span className="text-[11px] font-medium">No photo uploaded</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`.trim()}>
      <img
        src={safeSrc}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
