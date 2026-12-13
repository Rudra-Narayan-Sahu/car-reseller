export function formatINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatKm(km) {
  const num = Number(km);
  if (!Number.isFinite(num)) return '0 km';
  return `${new Intl.NumberFormat('en-IN').format(num)} km`;
}
