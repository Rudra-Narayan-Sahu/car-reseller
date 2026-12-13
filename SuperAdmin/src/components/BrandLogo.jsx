export function BrandLogo({ size = 'md' }) {
  const dims = size === 'lg' ? { width: 32, height: 27 } : { width: 28, height: 24 };
  return (
    <svg
      width={dims.width}
      height={dims.height}
      viewBox="0 0 36 30"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M18 2L33 27H23.5L18 17.5L12.5 27H3L18 2Z" fill="#F04B27" />
      <path d="M9.5 21H26.5L29 25H7L9.5 21Z" fill="#FF795C" />
    </svg>
  );
}
