import mmLogo from '../assets/brand/mm-logo.jpg';

const SIZE_CLASSES = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

export function BrandLogo({ size = 'md' }) {
  return (
    <img
      src={mmLogo}
      alt="M/S Mahaveer Motors Logo"
      width="48"
      height="48"
      decoding="async"
      className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} rounded-full object-cover border border-slate-200 bg-white shrink-0`}
    />
  );
}
