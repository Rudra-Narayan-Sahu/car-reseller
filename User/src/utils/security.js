const WISHLIST_STORAGE_KEY = 'autoza_saved_cars';
const MAX_WISHLIST_ITEMS = 50;

/**
 * Validates external car image URLs from API before passing to <img src>.
 * Prevents javascript:, data:text/html, or malformed URI injection.
 */
export function getSafeImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Applies non-destructive Cloudinary automatic format (WebP/AVIF) & quality compression
 * when serving uploaded vehicle images, preserving original URLs for non-Cloudinary sources.
 */
export function getOptimizedImageUrl(rawUrl, { width = 900 } = {}) {
  const safe = getSafeImageUrl(rawUrl);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    if (parsed.hostname === 'res.cloudinary.com') {
      const marker = '/image/upload/';
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        const rest = parsed.pathname.slice(idx + marker.length);
        if (/^(?:v\d+\/|autoza\/)/.test(rest)) {
          const widthClause = Number.isFinite(Number(width)) && Number(width) > 0 ? `,c_limit,w_${Math.round(Number(width))}` : '';
          parsed.pathname = `${parsed.pathname.slice(0, idx + marker.length)}f_auto,q_auto${widthClause}/${rest}`;
          return parsed.toString();
        }
      }
    }
  } catch {
    return safe;
  }

  return safe;
}

/**
 * Validates backend-returned WhatsApp deep links strictly against https://wa.me/.
 */
export function getSafeWhatsappUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' && parsed.hostname === 'wa.me') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function loadWishlistIds() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = [];
    const seen = new Set();
    for (const item of parsed) {
      const id = Number(item);
      if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
        seen.add(id);
        valid.push(id);
      }
      if (valid.length >= MAX_WISHLIST_ITEMS) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveWishlistIds(ids) {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = Array.from(
      new Set(ids.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))
    ).slice(0, MAX_WISHLIST_ITEMS);
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // Ignore storage write errors (private browsing/quota)
  }
}

/**
 * Extracts structured recommendation criteria from a buyer's natural-language query
 * using live API catalog metadata (categories, fuels, transmissions).
 */
export function parseAdvisorPrompt(promptText, metadata = {}) {
  const text = String(promptText || '').toLowerCase().trim();
  const params = {};

  const lakhMatch = text.match(/(?:under|below|upto|max|budget)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)/i);
  if (lakhMatch) {
    params.budget = Math.round(Number(lakhMatch[1]) * 100000);
  } else {
    const numMatch = text.match(/\b(\d{6,8})\b/);
    if (numMatch) {
      params.budget = Number(numMatch[1]);
    }
  }

  for (const cat of metadata.categories || []) {
    if (text.includes(cat.name.toLowerCase()) || text.includes(cat.slug.toLowerCase())) {
      params.category = cat.slug;
      break;
    }
  }

  for (const fuel of metadata.fuelTypes || []) {
    if (text.includes(fuel.name.toLowerCase()) || text.includes(fuel.code.toLowerCase())) {
      params.fuel = fuel.code;
      break;
    }
  }

  for (const trans of metadata.transmissionTypes || metadata.transmissions || []) {
    if (text.includes(trans.name.toLowerCase()) || text.includes(trans.code.toLowerCase())) {
      params.transmission = trans.code;
      break;
    }
  }

  return params;
}
