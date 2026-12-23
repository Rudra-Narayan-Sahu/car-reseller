import crypto from 'node:crypto';

function calculateDimensions(expectedItems, falsePositiveRate) {
  const n = Math.max(64, Number(expectedItems) || 64);
  const p = Math.min(0.25, Math.max(0.0001, Number(falsePositiveRate) || 0.005));
  const m = Math.max(512, Math.ceil(-(n * Math.log(p)) / (Math.LN2 * Math.LN2)));
  const k = Math.max(2, Math.min(12, Math.round((m / n) * Math.LN2)));
  return { bitCount: m, hashCount: k };
}

function hashPair(value) {
  const digest = crypto.createHash('sha256').update(String(value)).digest();
  const h1 = digest.readUInt32BE(0);
  // Ensure h2 is odd and non-zero so double-hashing steps visit full bit range
  const h2 = (digest.readUInt32BE(4) | 1) >>> 0;
  return [h1, h2];
}

/**
 * Compact in-memory bitset Bloom Filter using SHA-256 Kirsch-Mitzenmacher double hashing.
 * Starts with `ready = false` (fail-open until populated) so unseeded test harnesses
 * or temporary DB bootstrap failures never trigger false-negative 404s.
 */
export class BloomFilter {
  constructor({ expectedItems = 4096, falsePositiveRate = 0.005, ready = false } = {}) {
    this.minExpectedItems = Math.max(64, Number(expectedItems) || 64);
    this.falsePositiveRate = falsePositiveRate;
    const { bitCount, hashCount } = calculateDimensions(this.minExpectedItems, falsePositiveRate);
    this.bitCount = bitCount;
    this.hashCount = hashCount;
    this.bytes = new Uint8Array(Math.ceil(bitCount / 8));
    this.itemCount = 0;
    this.ready = Boolean(ready);
  }

  #setBit(bitIdx) {
    this.bytes[bitIdx >>> 3] |= 1 << (bitIdx & 7);
  }

  #getBit(bitIdx) {
    return (this.bytes[bitIdx >>> 3] & (1 << (bitIdx & 7))) !== 0;
  }

  add(key) {
    if (key === undefined || key === null) return;
    const str = String(key);
    if (!str) return;

    const [h1, h2] = hashPair(str);
    for (let i = 0; i < this.hashCount; i += 1) {
      const bitIdx = ((h1 + Math.imul(i, h2)) >>> 0) % this.bitCount;
      this.#setBit(bitIdx);
    }
    this.itemCount += 1;
  }

  addMany(keys = []) {
    for (const key of keys) {
      this.add(key);
    }
  }

  markReady() {
    this.ready = true;
  }

  mightContain(key) {
    if (!this.ready) return true;
    if (key === undefined || key === null) return false;
    const str = String(key);
    if (!str) return false;

    const [h1, h2] = hashPair(str);
    for (let i = 0; i < this.hashCount; i += 1) {
      const bitIdx = ((h1 + Math.imul(i, h2)) >>> 0) % this.bitCount;
      if (!this.#getBit(bitIdx)) {
        return false;
      }
    }
    return true;
  }

  replaceAll(keys = []) {
    const list = Array.isArray(keys) ? keys : Array.from(keys);
    const targetCapacity = Math.max(this.minExpectedItems, list.length * 2);
    const { bitCount, hashCount } = calculateDimensions(targetCapacity, this.falsePositiveRate);
    const next = new BloomFilter({
      expectedItems: targetCapacity,
      falsePositiveRate: this.falsePositiveRate,
      ready: true,
    });
    next.bitCount = bitCount;
    next.hashCount = hashCount;
    next.bytes = new Uint8Array(Math.ceil(bitCount / 8));
    next.addMany(list);

    this.bitCount = next.bitCount;
    this.hashCount = next.hashCount;
    this.bytes = next.bytes;
    this.itemCount = next.itemCount;
    this.ready = true;
  }

  reset({ ready = false } = {}) {
    this.bytes.fill(0);
    this.itemCount = 0;
    this.ready = Boolean(ready);
  }

  getStats() {
    return {
      ready: this.ready,
      itemCount: this.itemCount,
      bitCount: this.bitCount,
      hashCount: this.hashCount,
      memoryBytes: this.bytes.byteLength,
    };
  }
}
