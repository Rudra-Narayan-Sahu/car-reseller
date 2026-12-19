import mmLogo from '../assets/mm-logo.jpg';

const SIZE_CLASSES = {
  sm: 'w-8 h-8',
  md: 'w-9 h-9',
  lg: 'w-11 h-11',
};

export function BrandLogo({ size = 'md' }) {
  return (
    <img
      src={mmLogo}
      alt="Mahaveer Motors Logo"
      className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} rounded-full object-cover border border-outline bg-white shrink-0`}
    />
  );
}
