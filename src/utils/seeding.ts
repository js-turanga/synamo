/**
 * Seeded Random Number Generator
 * Provides deterministic randomness for reproducible simulations
 */

/**
 * Seeded pseudo-random number generator using Mulberry32 algorithm
 * Provides deterministic random numbers for reproducible simulations
 */
export class SeededRandom {
  private seed: number;

  /**
   * Create a new seeded random number generator
   * @param seed - Initial seed (defaults to current timestamp)
   */
  constructor(seed: number = Date.now()) {
    this.seed = seed >>> 0; // Ensure unsigned 32-bit integer
  }

  /**
   * Generate next random number in [0, 1)
   * Uses Mulberry32 PRNG algorithm for good statistical properties
   * @returns Random number between 0 (inclusive) and 1 (exclusive)
   */
  next(): number {
    // Mulberry32 algorithm
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Generate random integer in range [min, max]
   * @param min - Minimum value (inclusive)
   * @param max - Maximum value (inclusive)
   * @returns Random integer
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generate random number in range [min, max)
   * @param min - Minimum value (inclusive)
   * @param max - Maximum value (exclusive)
   * @returns Random number
   */
  nextRange(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  /**
   * Generate random boolean with given probability
   * @param probability - Probability of true (0-1)
   * @returns Random boolean
   */
  nextBoolean(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Get current seed value
   */
  getSeed(): number {
    return this.seed;
  }

  /**
   * Reset to specific seed
   * @param seed - New seed value
   */
  setSeed(seed: number): void {
    this.seed = seed >>> 0;
  }
}

/**
 * Generate a unique ID with optional prefix
 * @param prefix - Optional prefix for the ID
 * @returns Unique ID string
 */
export function generateId(prefix?: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return prefix ? `${prefix}-${timestamp}-${random}` : `${timestamp}-${random}`;
}
