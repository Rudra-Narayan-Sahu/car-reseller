import crypto from 'node:crypto';

export function slugifyText(input) {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

export function buildCarSlug({ manufacturingYear, brandName, name, model }) {
  const base = slugifyText([manufacturingYear, brandName, model || name].filter(Boolean).join(' ')) || 'used-car';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}
