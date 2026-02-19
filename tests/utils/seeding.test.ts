import { describe, it, expect } from 'vitest';
import { SeededRandom, generateId } from '../../src/utils/seeding';

describe('Seeding Utilities', () => {
  describe('SeededRandom', () => {
    it('should generate numbers between 0 and 1', () => {
      const rng = new SeededRandom(12345);
      for (let i = 0; i < 100; i++) {
        const value = rng.next();
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    });

    it('should be deterministic with same seed', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(12345);

      const values1 = Array.from({ length: 10 }, () => rng1.next());
      const values2 = Array.from({ length: 10 }, () => rng2.next());

      expect(values1).toEqual(values2);
    });

    it('should produce different sequences with different seeds', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(54321);

      const values1 = Array.from({ length: 10 }, () => rng1.next());
      const values2 = Array.from({ length: 10 }, () => rng2.next());

      expect(values1).not.toEqual(values2);
    });

    it('should generate integers in range', () => {
      const rng = new SeededRandom(12345);
      for (let i = 0; i < 100; i++) {
        const value = rng.nextInt(1, 10);
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(10);
        expect(Number.isInteger(value)).toBe(true);
      }
    });

    it('should generate numbers in range', () => {
      const rng = new SeededRandom(12345);
      for (let i = 0; i < 100; i++) {
        const value = rng.nextRange(1.0, 10.0);
        expect(value).toBeGreaterThanOrEqual(1.0);
        expect(value).toBeLessThan(10.0);
      }
    });

    it('should generate booleans with probability', () => {
      const rng = new SeededRandom(12345);
      const results = Array.from({ length: 1000 }, () => rng.nextBoolean(0.7));
      const trueCount = results.filter((v) => v).length;
      const ratio = trueCount / results.length;

      // Should be close to 0.7 (within 5% margin)
      expect(ratio).toBeGreaterThan(0.65);
      expect(ratio).toBeLessThan(0.75);
    });

    it('should get and set seed', () => {
      const rng = new SeededRandom(12345);
      expect(rng.getSeed()).toBeGreaterThan(0);

      const value1 = rng.next();

      rng.setSeed(12345);
      const value2 = rng.next();

      // After reset, should produce same value
      expect(value1).toBe(value2);
    });

    it('should handle default seed (timestamp)', () => {
      const rng = new SeededRandom();
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });

  describe('generateId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it('should generate IDs with prefix', () => {
      const id = generateId('entity');
      expect(id).toMatch(/^entity-/);
    });

    it('should generate IDs without prefix', () => {
      const id = generateId();
      expect(id).not.toMatch(/^-/);
      expect(id.length).toBeGreaterThan(0);
    });

    it('should generate IDs in valid format', () => {
      const id = generateId('test');
      expect(id).toMatch(/^test-[a-z0-9]+-[a-z0-9]+$/);
    });
  });
});
