import { describe, it, expect } from 'vitest';
import { DistributionSampler } from '../../src/core/DistributionSampler';

describe('DistributionSampler', () => {
  describe('constructor', () => {
    it('should create sampler with default seed', () => {
      const sampler = new DistributionSampler();
      const value = sampler.sample({ type: 'uniform', value: 10 });
      expect(value).toBe(10);
    });

    it('should create sampler with custom seed', () => {
      const sampler = new DistributionSampler(12345);
      const value = sampler.sample({ type: 'uniform', value: 10 });
      expect(value).toBe(10);
    });
  });

  describe('uniform distribution', () => {
    it('should return constant value', () => {
      const sampler = new DistributionSampler(12345);
      const value = sampler.sample({ type: 'uniform', value: 42 });
      expect(value).toBe(42);
    });

    it('should throw without value', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'uniform' } as any)).toThrow(/requires "value"/);
    });

    it('should validate non-negative', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'uniform', value: -1 })).toThrow(/non-negative/);
    });
  });

  describe('exponential distribution', () => {
    it('should sample from exponential with mean', () => {
      const sampler = new DistributionSampler(12345);
      const values = Array.from({ length: 1000 }, () =>
        sampler.sample({ type: 'exponential', mean: 10 })
      );

      const avg = values.reduce((sum, v) => sum + v, 0) / values.length;

      // Should be close to mean (within 15%)
      expect(avg).toBeGreaterThan(8);
      expect(avg).toBeLessThan(12);
    });

    it('should sample from exponential with value', () => {
      const sampler = new DistributionSampler(12345);
      const value = sampler.sample({ type: 'exponential', value: 10 });
      expect(value).toBeGreaterThan(0);
    });

    it('should throw without mean or value', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'exponential' } as any)).toThrow(
        /requires "mean" or "value"/
      );
    });

    it('should validate positive mean', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'exponential', mean: 0 })).toThrow(/must be positive/);
      expect(() => sampler.sample({ type: 'exponential', mean: -1 })).toThrow(/must be positive/);
    });

    it('should produce different values with different seeds', () => {
      const sampler1 = new DistributionSampler(12345);
      const sampler2 = new DistributionSampler(54321);

      const values1 = Array.from({ length: 10 }, () =>
        sampler1.sample({ type: 'exponential', mean: 10 })
      );
      const values2 = Array.from({ length: 10 }, () =>
        sampler2.sample({ type: 'exponential', mean: 10 })
      );

      expect(values1).not.toEqual(values2);
    });
  });

  describe('normal distribution', () => {
    it('should sample from normal distribution', () => {
      const sampler = new DistributionSampler(12345);
      const values = Array.from({ length: 1000 }, () =>
        sampler.sample({ type: 'normal', mean: 100, stdDev: 10 })
      );

      const avg = values.reduce((sum, v) => sum + v, 0) / values.length;

      // Should be close to mean (within 20%)
      expect(avg).toBeGreaterThan(80);
      expect(avg).toBeLessThan(120);
    });

    it('should ensure non-negative values', () => {
      const sampler = new DistributionSampler(12345);
      const values = Array.from({ length: 100 }, () =>
        sampler.sample({ type: 'normal', mean: 5, stdDev: 10 })
      );

      // All should be >= 0 (clamped)
      expect(values.every((v) => v >= 0)).toBe(true);
    });

    it('should throw without mean', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'normal', stdDev: 10 } as any)).toThrow(
        /requires "mean" and "stdDev"/
      );
    });

    it('should throw without stdDev', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'normal', mean: 100 } as any)).toThrow(
        /requires "mean" and "stdDev"/
      );
    });

    it('should validate non-negative mean', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'normal', mean: -1, stdDev: 10 })).toThrow(
        /non-negative/
      );
    });

    it('should validate positive stdDev', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'normal', mean: 100, stdDev: 0 })).toThrow(
        /must be positive/
      );
    });
  });

  describe('triangular distribution', () => {
    it('should sample from triangular distribution', () => {
      const sampler = new DistributionSampler(12345);
      const values = Array.from({ length: 1000 }, () =>
        sampler.sample({ type: 'triangular', min: 10, mode: 20, max: 30 })
      );

      // All values should be in range
      expect(values.every((v) => v >= 10 && v <= 30)).toBe(true);

      // Average should be close to (min + mode + max) / 3
      const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
      expect(avg).toBeGreaterThan(18);
      expect(avg).toBeLessThan(22);
    });

    it('should throw without min', () => {
      const sampler = new DistributionSampler();
      expect(() =>
        sampler.sample({ type: 'triangular', mode: 20, max: 30 } as any)
      ).toThrow(/requires "min", "mode", and "max"/);
    });

    it('should throw without mode', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'triangular', min: 10, max: 30 } as any)).toThrow(
        /requires "min", "mode", and "max"/
      );
    });

    it('should throw without max', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'triangular', min: 10, mode: 20 } as any)).toThrow(
        /requires "min", "mode", and "max"/
      );
    });

    it('should validate min <= mode <= max', () => {
      const sampler = new DistributionSampler();
      expect(() =>
        sampler.sample({ type: 'triangular', min: 30, mode: 20, max: 10 })
      ).toThrow(/min <= mode <= max/);
      expect(() =>
        sampler.sample({ type: 'triangular', min: 10, mode: 30, max: 20 })
      ).toThrow(/min <= mode <= max/);
    });

    it('should allow min = mode = max', () => {
      const sampler = new DistributionSampler(12345);
      const value = sampler.sample({ type: 'triangular', min: 10, mode: 10, max: 10 });
      expect(value).toBe(10);
    });
  });

  describe('unknown distribution', () => {
    it('should throw on unknown type', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sample({ type: 'unknown' } as any)).toThrow(/Unknown distribution/);
    });
  });

  describe('sampleBoolean', () => {
    it('should sample boolean with probability', () => {
      const sampler = new DistributionSampler(12345);
      const results = Array.from({ length: 1000 }, () => sampler.sampleBoolean(0.7));
      const trueCount = results.filter((v) => v).length;
      const ratio = trueCount / results.length;

      // Should be close to 0.7 (within 10%)
      expect(ratio).toBeGreaterThan(0.6);
      expect(ratio).toBeLessThan(0.8);
    });

    it('should return always false with 0 probability', () => {
      const sampler = new DistributionSampler(12345);
      const results = Array.from({ length: 100 }, () => sampler.sampleBoolean(0));
      expect(results.every((v) => !v)).toBe(true);
    });

    it('should return always true with 1 probability', () => {
      const sampler = new DistributionSampler(12345);
      const results = Array.from({ length: 100 }, () => sampler.sampleBoolean(1));
      expect(results.every((v) => v)).toBe(true);
    });

    it('should validate probability range', () => {
      const sampler = new DistributionSampler();
      expect(() => sampler.sampleBoolean(-0.1)).toThrow(/between 0 and 1/);
      expect(() => sampler.sampleBoolean(1.1)).toThrow(/between 0 and 1/);
    });
  });

  describe('setSeed', () => {
    it('should reset to specific seed', () => {
      const sampler = new DistributionSampler(12345);

      const value1 = sampler.sample({ type: 'exponential', mean: 10 });

      sampler.setSeed(12345);
      const value2 = sampler.sample({ type: 'exponential', mean: 10 });

      // Should produce same value after reset
      expect(value1).toBe(value2);
    });
  });

  describe('getSeed', () => {
    it('should return current seed', () => {
      const sampler = new DistributionSampler(12345);
      expect(sampler.getSeed()).toBeGreaterThan(0);
    });
  });

  describe('determinism', () => {
    it('should produce same sequence with same seed', () => {
      const sampler1 = new DistributionSampler(12345);
      const sampler2 = new DistributionSampler(12345);

      const values1 = Array.from({ length: 10 }, () =>
        sampler1.sample({ type: 'exponential', mean: 10 })
      );
      const values2 = Array.from({ length: 10 }, () =>
        sampler2.sample({ type: 'exponential', mean: 10 })
      );

      expect(values1).toEqual(values2);
    });
  });
});
