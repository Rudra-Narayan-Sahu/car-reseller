import { Car } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getOptimizedImageUrl } from '../utils/security.js';

/**
 * Renders ONLY verified car image URLs returned by the Autoza API.
 * Never injects placeholder/random stock image URLs; displays a shimmer skeleton while loading
 * and a clean icon frame if missing or broken.
 */
export function CarImageFrame({
  src,
  alt = 'Vehicle image',
  className = '',
  imgClassName = 'w-full h-full object-cover',
  loading = 'lazy',
  fetchPriority = undefined,
  width = 800,
  height = 500,
  optimizeWidth = 900,
  darkPlaceholder = false,
}) {
  const safeSrc = getOptimizedImageUrl(src, { width: optimizeWidth });
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const alreadyReady = Boolean(
      safeSrc && imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0
    );
    setLoaded(alreadyReady);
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
    <div className={`relative overflow-hidden ${className}`.trim()}>
      {!loaded && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${darkPlaceholder ? 'skeleton-shimmer-dark' : 'skeleton-shimmer'}`}
        />
      )}
      <img
        ref={imgRef}
        src={safeSrc}
        alt={alt}
        width={width || 800}
        height={height || 500}
        loading={loading}
        decoding={loading === 'eager' ? 'sync' : 'async'}
        fetchPriority={fetchPriority || (loading === 'eager' ? 'high' : undefined)}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${imgClassName} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`.trim()}
      />
    </div>
  );
}
