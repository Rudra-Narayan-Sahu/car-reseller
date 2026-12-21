import { SHOWROOM_INFO } from '../config/showroom.js';

function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
    </svg>
  );
}

function FacebookIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M13.6 21v-8.1h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.8V21h3.4z" />
    </svg>
  );
}

const SOCIAL_ITEMS = [
  {
    key: 'instagram',
    label: 'Instagram',
    href: SHOWROOM_INFO.socialLinks.instagram,
    ariaLabel: 'Visit M/S Mahaveer Motors on Instagram',
    Icon: InstagramIcon,
    aboutAccent: 'text-[#E1306C]',
    footerAccent: 'text-[#FF795C]',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    href: SHOWROOM_INFO.socialLinks.facebook,
    ariaLabel: 'Visit M/S Mahaveer Motors on Facebook',
    Icon: FacebookIcon,
    aboutAccent: 'text-[#1877F2]',
    footerAccent: 'text-[#60A5FA]',
  },
];

export function SocialLinks({ variant = 'footer', className = '' }) {
  const isFooter = variant === 'footer';

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`.trim()}>
      {SOCIAL_ITEMS.map(({ key, label, href, ariaLabel, Icon, aboutAccent, footerAccent }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          className={
            isFooter
              ? 'inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors'
              : 'inline-flex items-center justify-center gap-2 min-h-[40px] flex-1 px-4 py-2 rounded-full bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#0B2559] text-xs font-semibold text-[#0B2559] shadow-2xs transition-all'
          }
        >
          <Icon className={`w-4 h-4 shrink-0 ${isFooter ? footerAccent : aboutAccent}`} />
          <span>{label}</span>
        </a>
      ))}
    </div>
  );
}
