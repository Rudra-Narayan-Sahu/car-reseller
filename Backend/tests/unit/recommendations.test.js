import { describe, expect, it } from 'vitest';
import { rankRecommendations, scoreCar } from '../../src/modules/recommendations/recommendation.service.js';

const sampleCars = [
  {
    id: 1,
    name: '2022 Hyundai Creta SX',
    sellingPrice: '1200000.00',
    manufacturingYear: 2022,
    kilometersDriven: 20000,
    isFeatured: true,
    fuelType: { id: 1, code: 'PETROL', name: 'Petrol' },
    category: { id: 3, slug: 'suv', name: 'SUV' },
    transmission: { id: 2, code: 'AUTOMATIC', name: 'Automatic' },
  },
  {
    id: 2,
    name: '2021 Maruti Swift ZXi',
    sellingPrice: '650000.00',
    manufacturingYear: 2021,
    kilometersDriven: 30000,
    isFeatured: false,
    fuelType: { id: 1, code: 'PETROL', name: 'Petrol' },
    category: { id: 1, slug: 'hatchback', name: 'Hatchback' },
    transmission: { id: 1, code: 'MANUAL', name: 'Manual' },
  },
  {
    id: 3,
    name: '2023 Mahindra XUV700',
    sellingPrice: '1320000.00', // +10% over 12L budget -> partial 24/40 credit
    manufacturingYear: 2023,
    kilometersDriven: 12000,
    isFeatured: false,
    fuelType: { id: 2, code: 'DIESEL', name: 'Diesel' },
    category: { id: 3, slug: 'suv', name: 'SUV' },
    transmission: { id: 2, code: 'AUTOMATIC', name: 'Automatic' },
  },
];

describe('Recommendation Engine Scoring & Fallback (Milestone 5)', () => {
  it('scores full 100% match and partial +15% stretch budget correctly', () => {
    const prefs = {
      budget: 1200000,
      fuelCode: 'PETROL',
      categorySlug: 'suv',
      transmissionCode: 'AUTOMATIC',
    };

    const full = scoreCar(sampleCars[0], prefs);
    expect(full.earned).toBe(100);
    expect(full.matchPercentage).toBe(100);

    const stretch = scoreCar(sampleCars[2], prefs);
    // +15% budget (24) + SUV (20) + Automatic (15) = 59/100
    expect(stretch.earned).toBe(59);
    expect(stretch.matchPercentage).toBe(59);
  });

  it('normalizes denominator dynamically when some preferences are omitted', () => {
    // Only budget (40) + fuel (25) provided => total possible = 65
    const s = scoreCar(sampleCars[1], { budget: 700000, fuelCode: 'PETROL' });
    expect(s.earned).toBe(65);
    expect(s.possible).toBe(65);
    expect(s.matchPercentage).toBe(100);
  });

  it('returns fallback recommendations with isFallback=true when no cars match constraints', () => {
    const result = rankRecommendations(sampleCars, {
      budget: 200000,
      minYear: 2025,
    });

    expect(result.isFallback).toBe(true);
    expect(result.items.length).toBe(3);
    expect(result.items[0].id).toBe(1); // featured car first in fallback
    expect(result.items[0].matchPercentage).toBe(0);
    expect(result.items[0].isFallback).toBe(true);
  });
});
