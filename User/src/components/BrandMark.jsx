import { useEffect, useId, useState } from 'react';
import { getSafeImageUrl } from '../utils/security.js';

function BrandVector({ slug, name }) {
  const uid = useId().replace(/:/g, '');
  const key = String(slug || '').toLowerCase();

  switch (key) {
    case 'maruti-suzuki': {
      const gradLight = `${uid}-sz-light`;
      const gradDark = `${uid}-sz-dark`;
      return (
        <svg viewBox="0 0 28 28" className="w-8 h-8" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradLight} x1="4" y1="3" x2="23" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E5E7EB" />
              <stop offset="45%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id={gradDark} x1="4" y1="12" x2="24" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9CA3AF" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <path
            d="M14.5 2.5L23.5 8.2L19.8 10.6L14.5 7.2L10.8 9.6L21.5 16.4L13.5 25.5L4.5 19.8L8.2 17.4L13.5 20.8L17.2 18.4L6.5 11.6L14.5 2.5Z"
            fill={`url(#${gradLight})`}
            stroke={`url(#${gradDark})`}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 2.5L23.5 8.2L19.8 10.6L14.5 7.2L10.8 9.6L6.5 11.6L14.5 2.5Z"
            fill="#F8FAFC"
            opacity="0.55"
          />
        </svg>
      );
    }

    case 'hyundai':
      return (
        <svg viewBox="0 0 64 40" className="w-9 h-6" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="20" rx="28" ry="15.5" stroke="#002C5F" strokeWidth="3.8" />
          <path
            d="M16.2 31.2C18.8 20.5 21.8 12.2 26.2 6.8C26.8 6.1 28.4 6.2 27.7 7.6C25.1 12.8 23.6 17.6 23.1 20.2C27.5 17.6 34.4 16.8 39.6 17.8C41.8 12.4 43.2 9.4 45.2 7.2C45.9 6.4 47.2 6.7 46.7 8.1C43.9 15.8 41.2 23.8 37.8 32.8C37.3 33.9 35.8 33.6 36.2 32.2C37.8 26.8 38.9 23.2 39.4 20.8C34.5 22.8 28.2 23.4 22.3 22.4C20.6 26.6 19.6 29.5 18.4 32.2C17.8 33.4 15.8 32.9 16.2 31.2Z"
            fill="#002C5F"
          />
        </svg>
      );

    case 'tata': {
      const tataBlue = `${uid}-tata-blue`;
      return (
        <svg viewBox="0 0 64 40" className="w-9 h-6" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={tataBlue} x1="8" y1="6" x2="56" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1B82E6" />
              <stop offset="100%" stopColor="#0960BD" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="20" rx="28" ry="17" fill={`url(#${tataBlue})`} />
          <path
            d="M8.5 18.2C16.2 12.6 47.8 12.6 55.5 18.2C47.5 15.2 38.8 15.1 35.8 17.5C34.6 18.5 34.4 24.5 34.4 36.4H29.6C29.6 24.5 29.4 18.5 28.2 17.5C25.2 15.1 16.5 15.2 8.5 18.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    }

    case 'honda':
      return (
        <svg viewBox="0 0 48 42" className="w-8 h-7" fill="none" aria-hidden="true">
          <path
            d="M6.8 6.8C6.8 5 8.2 3.8 10.1 3.8H37.9C39.8 3.8 41.2 5 41.2 6.8L39.4 31.4C39.1 35.2 36.2 37.8 32.4 37.8H15.6C11.8 37.8 8.9 35.2 8.6 31.4L6.8 6.8Z"
            stroke="#D81921"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M13.2 7.5H18.4L19.6 20.1C21.4 20.6 26.6 20.6 28.4 20.1L29.6 7.5H34.8L32.6 34.2H27.8L27.1 24.6C25 24.2 23 24.2 20.9 24.6L20.2 34.2H15.4L13.2 7.5Z"
            fill="#D81921"
          />
        </svg>
      );

    case 'toyota':
      return (
        <svg viewBox="0 0 64 44" className="w-9 h-6" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="22" rx="28" ry="18.5" stroke="#EB0A1E" strokeWidth="3.4" />
          <ellipse cx="32" cy="22" rx="7.8" ry="17.8" stroke="#EB0A1E" strokeWidth="3.1" />
          <ellipse cx="32" cy="13.5" rx="18.2" ry="6.6" stroke="#EB0A1E" strokeWidth="3.1" />
        </svg>
      );

    case 'kia':
      return (
        <svg viewBox="0 0 72 28" className="w-10 h-5" fill="none" aria-hidden="true">
          <path
            d="M8 21V7H12.2V13.2L20.4 7H25.8L16.8 13.9L25.4 21H19.6L12.2 15.1V21H8Z"
            fill="#05141F"
          />
          <path d="M31.5 21V7H35.8V21H31.5Z" fill="#05141F" />
          <path d="M42.5 21L51.4 7H56.2L63.5 21H58.8L53.8 11.1L47.2 21H42.5Z" fill="#05141F" />
        </svg>
      );

    case 'mahindra': {
      const mGrad = `${uid}-mah-grad`;
      return (
        <svg viewBox="0 0 64 36" className="w-9 h-6" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={mGrad} x1="6" y1="6" x2="58" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <path
            d="M6 27L16.5 8.5L32 19.5L47.5 8.5L58 27L49.5 27L44.8 18.2L32 27.5L19.2 18.2L14.5 27H6Z"
            fill={`url(#${mGrad})`}
            stroke="#94A3B8"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M18.5 14L32 23.2L45.5 14" stroke="#E31837" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }

    case 'mg':
      return (
        <svg viewBox="0 0 44 44" className="w-8 h-8" fill="none" aria-hidden="true">
          <polygon
            points="14.2,3 29.8,3 41,14.2 41,29.8 29.8,41 14.2,41 3,29.8 3,14.2"
            fill="#FFFFFF"
            stroke="#C8102E"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon
            points="15.4,6.5 28.6,6.5 37.5,15.4 37.5,28.6 28.6,37.5 15.4,37.5 6.5,28.6 6.5,15.4"
            stroke="#CBD5E1"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <text
            x="22"
            y="26.5"
            textAnchor="middle"
            fill="#C8102E"
            fontSize="14.5"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-0.5"
          >
            MG
          </text>
        </svg>
      );

    case 'volkswagen':
      return (
        <svg viewBox="0 0 44 44" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#001E50" />
          <circle cx="22" cy="22" r="16.2" stroke="#FFFFFF" strokeWidth="2.1" />
          <path
            d="M14.2 8.8L22 22.8L29.8 8.8"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.4 15.5L17.4 34.2L22 25.4L26.6 34.2L33.6 15.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'skoda':
      return (
        <svg viewBox="0 0 44 44" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="18.5" fill="#F8FAFC" stroke="#0E3A2F" strokeWidth="2.8" />
          <circle cx="22" cy="22" r="15" stroke="#4BA82E" strokeWidth="1.5" />
          <path
            d="M10.5 24.5C15.5 17.2 23 14.5 34.2 15.5L28.8 21.2L35.2 23.8H20.8C16.2 23.8 12.8 26.2 10.5 24.5Z"
            fill="#4BA82E"
            stroke="#0E3A2F"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="25.5" cy="19.2" r="1.4" fill="#FFFFFF" />
        </svg>
      );

    case 'bmw':
      return (
        <svg viewBox="0 0 44 44" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19.5" fill="#111827" stroke="#CBD5E1" strokeWidth="1.2" />
          <circle cx="22" cy="22" r="11.8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.1" />
          <path d="M22 10.2A11.8 11.8 0 0 0 10.2 22H22V10.2Z" fill="#0066B1" />
          <path d="M33.8 22A11.8 11.8 0 0 1 22 33.8V22H33.8Z" fill="#0066B1" />
          <circle cx="22" cy="22" r="11.8" stroke="#111827" strokeWidth="1" />
        </svg>
      );

    case 'mercedes-benz':
      return (
        <svg viewBox="0 0 44 44" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="18.5" stroke="#334155" strokeWidth="3.2" />
          <circle cx="22" cy="22" r="16.5" stroke="#CBD5E1" strokeWidth="1.2" />
          <path
            d="M22 4.5V22M22 22L8.2 31.2M22 22L35.8 31.2"
            stroke="#334155"
            strokeWidth="2.8"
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
    <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white border border-slate-200/90 group-hover:border-[#0B2559]/30 shadow-xs group-hover:shadow-sm flex items-center justify-center p-1 sm:p-1.5 shrink-0 overflow-hidden transition-all">
      {safeLogo && !imgFailed ? (
        <img
          src={safeLogo}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
        />
      ) : (
        <BrandVector slug={brand?.slug} name={brand?.name} />
      )}
    </span>
  );
}
