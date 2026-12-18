import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { userApi } from '../api/userApi.js';
import { getSafeImageUrl } from '../utils/security.js';

const COMPARE_STORAGE_KEY = 'autoza_compare_cars_v1';
export const MAX_COMPARE_CARS = 3;

const CompareContext = createContext(null);

function sanitizeCompareCar(car) {
  if (!car || !car.id) return null;
  const numericId = Number(car.id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;

  const safeImageUrl = getSafeImageUrl(
    car.primaryImage?.url || (Array.isArray(car.images) ? car.images[0]?.url : null)
  );

  return {
    id: numericId,
    slug: typeof car.slug === 'string' ? car.slug : String(numericId),
    name: typeof car.name === 'string' ? car.name : 'Vehicle',
    model: typeof car.model === 'string' ? car.model : '',
    variant: typeof car.variant === 'string' ? car.variant : '',
    manufacturingYear: Number(car.manufacturingYear) || null,
    registrationYear: Number(car.registrationYear) || null,
    kilometersDriven: Number(car.kilometersDriven) || 0,
    sellingPrice: Number(car.sellingPrice) || 0,
    isNegotiable: Boolean(car.isNegotiable),
    engineCc: car.engineCc ? Number(car.engineCc) : null,
    mileageKmpl: car.mileageKmpl ? Number(car.mileageKmpl) : null,
    ownershipCount: car.ownershipCount ? Number(car.ownershipCount) : null,
    color: typeof car.color === 'string' ? car.color : '',
    registrationCity: typeof car.registrationCity === 'string' ? car.registrationCity : '',
    registrationState: typeof car.registrationState === 'string' ? car.registrationState : '',
    availabilityStatus: typeof car.availabilityStatus === 'string' ? car.availabilityStatus : 'AVAILABLE',
    brand: car.brand?.name ? { id: car.brand.id, name: String(car.brand.name) } : null,
    category: car.category?.name ? { id: car.category.id, name: String(car.category.name) } : null,
    fuelType: car.fuelType?.name ? { id: car.fuelType.id, name: String(car.fuelType.name) } : null,
    transmission: car.transmission?.name ? { id: car.transmission.id, name: String(car.transmission.name) } : null,
    primaryImage: safeImageUrl ? { url: safeImageUrl } : null,
  };
}

function loadInitialCompareCars() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const cleaned = [];
    for (const item of parsed) {
      const safe = sanitizeCompareCar(item);
      if (safe && !seen.has(safe.id)) {
        seen.add(safe.id);
        cleaned.push(safe);
      }
      if (cleaned.length >= MAX_COMPARE_CARS) break;
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [compareCars, setCompareCars] = useState(loadInitialCompareCars);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState('');
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((msg) => {
    setCompareNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setCompareNotice(''), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareCars));
    } catch {
      // Ignore storage write errors in restricted browsing modes
    }
  }, [compareCars]);

  // Refresh live car specs when opening the comparison modal
  useEffect(() => {
    if (!compareOpen || compareCars.length === 0) return undefined;
    const controller = new AbortController();
    Promise.all(
      compareCars.map((c) =>
        userApi
          .getCarDetail(c.id, { signal: controller.signal })
          .then((res) => sanitizeCompareCar(res.data))
          .catch(() => c)
      )
    )
      .then((refreshed) => {
        const valid = refreshed.filter(Boolean);
        if (valid.length > 0) setCompareCars(valid);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [compareOpen]);

  const compareIds = useMemo(() => new Set(compareCars.map((c) => c.id)), [compareCars]);
  const isCompared = useCallback((carId) => compareIds.has(Number(carId)), [compareIds]);

  const toggleCompare = useCallback(
    (car) => {
      const safe = sanitizeCompareCar(car);
      if (!safe) return;

      setCompareCars((prev) => {
        const exists = prev.some((item) => item.id === safe.id);
        if (exists) {
          const next = prev.filter((item) => item.id !== safe.id);
          if (next.length === 0) setCompareOpen(false);
          showNotice(`Removed "${safe.name}" from compare.`);
          return next;
        }
        if (prev.length >= MAX_COMPARE_CARS) {
          showNotice(`Compare limit reached (max ${MAX_COMPARE_CARS} vehicles).`);
          return prev;
        }
        showNotice(`Added "${safe.name}" to compare.`);
        return [...prev, safe];
      });
    },
    [showNotice]
  );

  const removeCompare = useCallback((carId) => {
    const id = Number(carId);
    setCompareCars((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) setCompareOpen(false);
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareCars([]);
    setCompareOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      compareCars,
      compareCount: compareCars.length,
      maxCompare: MAX_COMPARE_CARS,
      compareOpen,
      setCompareOpen,
      compareNotice,
      isCompared,
      toggleCompare,
      removeCompare,
      clearCompare,
    }),
    [compareCars, compareOpen, compareNotice, isCompared, toggleCompare, removeCompare, clearCompare]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}
