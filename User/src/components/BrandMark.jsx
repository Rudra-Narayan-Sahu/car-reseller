import { useEffect, useState } from 'react';
import { getSafeImageUrl } from '../utils/security.js';

function BrandVector({ slug, name }) {
  const key = String(slug || '').toLowerCase();

  switch (key) {
    case 'hyundai':
      return (
        <svg viewBox="0 0 36 24" className="w-6 h-4 text-[#0B2559]" fill="none" aria-hidden="true">
          <ellipse cx="18" cy="12" rx="16.5" ry="10.2" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M9.5 18L13.5 6.2M26.5 6.2L22.5 18M12 12.6C15.5 12.2 20.5 11.8 24 11.4"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'maruti-suzuki':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="currentColor" aria-hidden="true">
          <path d="M14.5 2.5L23.5 8.2L19.8 10.6L14.5 7.2L10.8 9.6L21.5 16.4L13.5 25.5L4.5 19.8L8.2 17.4L13.5 20.8L17.2 18.4L6.5 11.6L14.5 2.5Z" />
        </svg>
      );

    case 'tata':
      return (
        <svg viewBox="0 0 36 24" className="w-6 h-4 text-[#0B2559]" fill="none" aria-hidden="true">
          <ellipse cx="18" cy="12" rx="16.5" ry="10.2" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M6.5 9.2C11.8 6.4 24.2 6.4 29.5 9.2M18 7.5V21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'mahindra':
      return (
        <svg viewBox="0 0 34 24" className="w-6 h-4 text-[#0B2559]" fill="none" aria-hidden="true">
          <path
            d="M3.5 18.5L9.8 6.5L17 13.5L24.2 6.5L30.5 18.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 16L14.5 11.2M24.5 16L19.5 11.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'honda':
      return (
        <svg viewBox="0 0 30 24" className="w-5 h-4 text-[#0B2559]" fill="none" aria-hidden="true">
          <path
            d="M4.5 4.2C4.5 3.4 5.2 2.8 6 2.8H24C24.8 2.8 25.5 3.4 25.5 4.2L24.2 18.5C24.1 20.1 22.8 21.2 21.2 21.2H8.8C7.2 21.2 5.9 20.1 5.8 18.5L4.5 4.2Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M9.2 6.2L10.8 18.2M20.8 6.2L19.2 18.2M10.2 12.6C13.3 13.3 16.7 13.3 19.8 12.6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'toyota':
      return (
        <svg viewBox="0 0 36 24" className="w-6 h-4 text-[#0B2559]" fill="none" aria-hidden="true">
          <ellipse cx="18" cy="12" rx="16.5" ry="10.2" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="18" cy="12" rx="4.4" ry="9.8" stroke="currentColor" strokeWidth="1.9" />
          <ellipse cx="18" cy="7.2" rx="10.8" ry="3.8" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      );

    case 'kia':
      return (
        <svg viewBox="0 0 42 18" className="w-6 h-3.5 text-[#0B2559]" fill="none" aria-hidden="true">
          <path
            d="M3.5 14V4L10.8 12.8V4.2M15.5 14V4L21 9.5L26.5 4V14M29 14L34.2 4L38.5 14M31.2 10.8H36.6"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'volkswagen':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M8.5 5.2L14 14L19.5 5.2M6.2 10.2L10.8 22L14 15.6L17.2 22L21.8 10.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'mg':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="none" aria-hidden="true">
          <polygon
            points="9.5,2.5 18.5,2.5 25.5,9.5 25.5,18.5 18.5,25.5 9.5,25.5 2.5,18.5 2.5,9.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <text
            x="14"
            y="17.2"
            textAnchor="middle"
            fill="currentColor"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="Rubik, system-ui, sans-serif"
          >
            MG
          </text>
        </svg>
      );

    case 'skoda':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M6.5 15.5C9.5 11.5 14 10 20.5 10.5L17.5 13.8L21.5 15.5H12.5C9.5 15.5 7.8 17 6.5 15.5Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'bmw':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="14" cy="14" r="6.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 7.2V20.8M7.2 14H20.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 7.2A6.8 6.8 0 0 0 7.2 14H14V7.2Z" fill="currentColor" opacity="0.85" />
          <path d="M20.8 14A6.8 6.8 0 0 1 14 20.8V14H20.8Z" fill="currentColor" opacity="0.85" />
        </svg>
      );

    case 'mercedes-benz':
      return (
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#0B2559]" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M14 3.2V14M14 14L5.2 19.6M14 14L22.8 19.6"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    default: {
      const initials = String(name || 'AU')
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');
      return <span className="font-display text-xs font-bold text-[#0B2559]">{initials}</span>;
    }
  }
}

export function BrandMark({ brand }) {
  const safeLogo = getSafeImageUrl(brand?.logoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeLogo]);

  return (
    <span className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-[#0B2559]/5 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden transition-colors">
      {safeLogo && !imgFailed ? (
        <img
          src={safeLogo}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-6 h-6 object-contain"
        />
      ) : (
        <BrandVector slug={brand?.slug} name={brand?.name} />
      )}
    </span>
  );
}
