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

export function formatLakhs(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  if (num >= 100000) {
    const lakhs = (num / 100000).toFixed(num % 100000 === 0 ? 0 : 2).replace(/\.00$/, '');
    return `₹${lakhs} Lakh`;
  }
  return formatINR(num);
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Standard reducing-balance EMI estimate for display only (non-binding).
 */
export function calculateEstimatedEmi(price, { downPaymentPct = 20, tenureMonths = 48, annualRate = 9.75 } = {}) {
  const total = Number(price);
  if (!Number.isFinite(total) || total <= 0) return 0;

  const principal = total * (1 - downPaymentPct / 100);
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate <= 0 || tenureMonths <= 0) return Math.round(principal / Math.max(1, tenureMonths));

  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}
