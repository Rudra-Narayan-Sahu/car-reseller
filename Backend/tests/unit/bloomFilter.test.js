import { describe, expect, it } from 'vitest';
import { BloomFilter } from '../../src/cache/bloomFilter.js';

describe('BloomFilter bitset utility', () => {
  it('fails open when ready=false and filters cleanly once ready', () => {
    const bf = new BloomFilter({ expectedItems: 512, falsePositiveRate: 0.005 });

    expect(bf.ready).toBe(false);
    expect(bf.mightContain('anything-when-unready')).toBe(true);

    bf.replaceAll(['101', '2022-hyundai-creta-sx-101', 'maruti-suzuki']);

    expect(bf.ready).toBe(true);
    expect(bf.mightContain('101')).toBe(true);
    expect(bf.mightContain('2022-hyundai-creta-sx-101')).toBe(true);
    expect(bf.mightContain('maruti-suzuki')).toBe(true);
    expect(bf.mightContain('nonexistent-car-999')).toBe(false);
    expect(bf.mightContain('')).toBe(false);
    expect(bf.mightContain(null)).toBe(false);
  });

  it('maintains zero false negatives and low false-positive rate across 1,000 items', () => {
    const bf = new BloomFilter({ expectedItems: 2048, falsePositiveRate: 0.005 });
    const members = Array.from({ length: 1000 }, (_, i) => `car-slug-${i}`);
    bf.replaceAll(members);

    for (const key of members) {
      expect(bf.mightContain(key)).toBe(true);
    }

    let falsePositives = 0;
    const probeCount = 2000;
    for (let i = 0; i < probeCount; i += 1) {
      if (bf.mightContain(`unknown-car-${i}`)) {
        falsePositives += 1;
      }
    }

    expect(falsePositives / probeCount).toBeLessThan(0.02);
  });

  it('removes deleted members on atomic replaceAll()', () => {
    const bf = new BloomFilter({ expectedItems: 128 });
    bf.replaceAll(['car-1', 'car-2', 'car-3']);
    expect(bf.mightContain('car-2')).toBe(true);

    bf.replaceAll(['car-1', 'car-3']);
    expect(bf.mightContain('car-1')).toBe(true);
    expect(bf.mightContain('car-3')).toBe(true);
    expect(bf.mightContain('car-2')).toBe(false);
  });
});
