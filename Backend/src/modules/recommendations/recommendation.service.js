import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { CacheManager, cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { toPublicCarDTO } from '../cars/cars.schema.js';

export const DEFAULT_RECOMMENDATION_WEIGHTS = Object.freeze({
  budget: 40,
  fuel: 25,
  category: 20,
  transmission: 15,
});

function matchesBudget(price, budget, weight) {
  if (price <= budget) {
    return { points: weight, reason: 'Within your budget' };
  }
  if (price <= budget * 1.15) {
    return { points: Math.round(weight * 0.6), reason: 'Slightly above budget (+15%)' };
  }
  return { points: 0, reason: null };
}

export function scoreCar(car, prefs = {}, weights = DEFAULT_RECOMMENDATION_WEIGHTS) {
  let earned = 0;
  let possible = 0;
  const reasons = [];

  if (prefs.budget !== undefined) {
    possible += weights.budget;
    const { points, reason } = matchesBudget(Number(car.sellingPrice), prefs.budget, weights.budget);
    earned += points;
    if (reason) reasons.push(reason);
  }

  if (prefs.fuelTypeId !== undefined || prefs.fuelCode) {
    possible += weights.fuel;
    const matched =
      (prefs.fuelTypeId !== undefined && car.fuelType?.id === prefs.fuelTypeId) ||
      (prefs.fuelCode && car.fuelType?.code?.toUpperCase() === prefs.fuelCode.toUpperCase());
    if (matched) {
      earned += weights.fuel;
      reasons.push(`Matches ${car.fuelType.name} preference`);
    }
  }

  if (prefs.categoryId !== undefined || prefs.categorySlug) {
    possible += weights.category;
    const matched =
      (prefs.categoryId !== undefined && car.category?.id === prefs.categoryId) ||
      (prefs.categorySlug && car.category?.slug?.toLowerCase() === prefs.categorySlug.toLowerCase());
    if (matched) {
      earned += weights.category;
      reasons.push(`Matches ${car.category.name} category`);
    }
  }

  if (prefs.transmissionId !== undefined || prefs.transmissionCode) {
    possible += weights.transmission;
    const matched =
      (prefs.transmissionId !== undefined && car.transmission?.id === prefs.transmissionId) ||
      (prefs.transmissionCode && car.transmission?.code?.toUpperCase() === prefs.transmissionCode.toUpperCase());
    if (matched) {
      earned += weights.transmission;
      reasons.push(`Matches ${car.transmission.name} transmission`);
    }
  }

  const matchPercentage = possible > 0 ? Math.round((earned / possible) * 100) : 100;
  return { earned, possible, matchPercentage, reasons };
}

export function rankRecommendations(
  availableCars = [],
  prefs = {},
  limit = 6,
  weights = DEFAULT_RECOMMENDATION_WEIGHTS
) {
  const hasAnyScoredPreference =
    prefs.budget !== undefined ||
    prefs.fuelTypeId !== undefined ||
    Boolean(prefs.fuelCode) ||
    prefs.categoryId !== undefined ||
    Boolean(prefs.categorySlug) ||
    prefs.transmissionId !== undefined ||
    Boolean(prefs.transmissionCode);

  const filteredPool = availableCars.filter((car) => {
    if (prefs.minYear !== undefined && car.manufacturingYear < prefs.minYear) return false;
    if (prefs.maxKm !== undefined && car.kilometersDriven > prefs.maxKm) return false;
    return true;
  });

  const scored = filteredPool
    .map((car) => ({ car, ...scoreCar(car, prefs, weights) }))
    .filter((entry) => !hasAnyScoredPreference || entry.earned > 0)
    .sort(
      (a, b) =>
        b.matchPercentage - a.matchPercentage ||
        b.earned - a.earned ||
        Number(b.car.isFeatured) - Number(a.car.isFeatured) ||
        b.car.manufacturingYear - a.car.manufacturingYear ||
        a.car.kilometersDriven - b.car.kilometersDriven ||
        Number(a.car.sellingPrice) - Number(b.car.sellingPrice)
    );

  if (scored.length === 0) {
    const fallback = [...availableCars]
      .sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          Number(a.sellingPrice) - Number(b.sellingPrice) ||
          b.manufacturingYear - a.manufacturingYear
      )
      .slice(0, limit)
      .map((car) => ({
        ...car,
        matchPercentage: 0,
        matchReasons: ['Popular available alternative'],
        isFallback: true,
      }));

    return { items: fallback, isFallback: true };
  }

  return {
    items: scored.slice(0, limit).map((entry) => ({
      ...entry.car,
      matchPercentage: entry.matchPercentage,
      matchReasons: entry.reasons.length > 0 ? entry.reasons : ['Available verified listing'],
      isFallback: false,
    })),
    isFallback: false,
  };
}

function mapQueryToPrefs(query) {
  return {
    budget: query.budget,
    fuelTypeId: query.fuel_type_id,
    fuelCode: query.fuel,
    categoryId: query.category_id,
    categorySlug: query.category,
    transmissionId: query.transmission_id,
    transmissionCode: query.transmission,
    minYear: query.min_year,
    maxKm: query.max_km,
  };
}

export function createRecommendationService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  cache = defaultCacheManager,
  weights = DEFAULT_RECOMMENDATION_WEIGHTS,
} = {}) {
  return {
    async getRecommendations(query = {}) {
      const limit = query.limit ?? 6;
      const prefs = mapQueryToPrefs(query);

      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      const recKey = carsNs
        ? cacheKeys.recommendations(carsNs, CacheManager.hashParams({ ...query, limit }))
        : null;

      return cache.getOrSet(recKey, CACHE_TTLS.RECOMMENDATIONS, async () => {
        const poolKey = carsNs ? cacheKeys.recPool(carsNs) : null;
        const { value: availableCars } = await cache.getOrSet(poolKey, CACHE_TTLS.REC_POOL, async () => {
          const rows = await carsRepo.findAllAvailableForRecommendations(db);
          return rows.map(toPublicCarDTO);
        });

        return rankRecommendations(availableCars, prefs, limit, weights);
      });
    },
  };
}

export const recommendationService = createRecommendationService();
