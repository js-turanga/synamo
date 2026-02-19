/**
 * Distribution Sampler
 * Samples from various probability distributions for entity arrivals and processing times
 */

import type { TimeDistribution } from '../types/entity.ts';
import { SeededRandom } from '../utils/seeding.ts';
import { validatePositive, validateNonNegative } from '../utils/validation.ts';

/**
 * Samples values from time distributions
 * Supports uniform, exponential, normal, and triangular distributions
 */
export class DistributionSampler {
  /** Seeded random number generator for deterministic sampling */
  private rng: SeededRandom;

  /**
   * Create a new distribution sampler
   * @param seed - Optional seed for deterministic randomness
   */
  constructor(seed?: number) {
    this.rng = new SeededRandom(seed);
  }

  /**
   * Sample from a time distribution
   * @param distribution - Time distribution configuration
   * @returns Sampled value (in seconds or intervals)
   */
  sample(distribution: TimeDistribution): number {
    switch (distribution.type) {
      case 'constant':
        return distribution.value || 0;
      case 'uniform':
        return this.sampleUniform(distribution);
      case 'exponential':
        return this.sampleExponential(distribution);
      case 'normal':
        return this.sampleNormal(distribution);
      case 'triangular':
        return this.sampleTriangular(distribution);
      default:
        throw new Error(`Unknown distribution type: ${(distribution as any).type}`);
    }
  }

  /**
   * Sample from uniform distribution (constant value)
   * @param distribution - Uniform distribution config
   * @returns Constant value
   */
  private sampleUniform(distribution: TimeDistribution): number {
    if (distribution.value === undefined) {
      throw new Error('Uniform distribution requires "value" parameter');
    }
    validateNonNegative(distribution.value, 'Uniform value');
    return distribution.value;
  }

  /**
   * Sample from exponential distribution
   * Used for interarrival times (Poisson process)
   * @param distribution - Exponential distribution config
   * @returns Sampled value
   */
  private sampleExponential(distribution: TimeDistribution): number {
    const mean = distribution.mean ?? distribution.value;
    if (mean === undefined) {
      throw new Error('Exponential distribution requires "mean" or "value" parameter');
    }
    validatePositive(mean, 'Exponential mean');

    const u = this.rng.next();
    return -mean * Math.log(1 - u);
  }

  /**
   * Sample from normal (Gaussian) distribution
   * Uses Box-Muller transform
   * @param distribution - Normal distribution config
   * @returns Sampled value
   */
  private sampleNormal(distribution: TimeDistribution): number {
    const mean = distribution.mean ?? distribution.value;
    const stdDev = distribution.stdDev;

    if (mean === undefined || stdDev === undefined) {
      throw new Error('Normal distribution requires "mean" and "stdDev" parameters');
    }
    validateNonNegative(mean, 'Normal mean');
    validatePositive(stdDev, 'Normal stdDev');

    // Box-Muller transform
    const u1 = this.rng.next();
    const u2 = this.rng.next();

    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const value = mean + z0 * stdDev;

    // Ensure non-negative for time distributions
    return Math.max(0, value);
  }

  /**
   * Sample from triangular distribution
   * Useful for representing min/mode/max estimates
   * @param distribution - Triangular distribution config
   * @returns Sampled value
   */
  private sampleTriangular(distribution: TimeDistribution): number {
    const { min, mode, max } = distribution;

    if (min === undefined || mode === undefined || max === undefined) {
      throw new Error('Triangular distribution requires "min", "mode", and "max" parameters');
    }

    validateNonNegative(min, 'Triangular min');
    validateNonNegative(mode, 'Triangular mode');
    validateNonNegative(max, 'Triangular max');

    if (min > mode || mode > max) {
      throw new Error('Triangular distribution requires min <= mode <= max');
    }

    const u = this.rng.next();
    const fc = (mode - min) / (max - min);

    if (u < fc) {
      return min + Math.sqrt(u * (max - min) * (mode - min));
    } else {
      return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
    }
  }

  /**
   * Sample boolean with given probability
   * @param probability - Probability of true (0-1)
   * @returns Random boolean
   */
  sampleBoolean(probability: number): boolean {
    if (probability < 0 || probability > 1) {
      throw new Error(`Probability must be between 0 and 1, got: ${probability}`);
    }
    return this.rng.next() < probability;
  }

  /**
   * Reset RNG to specific seed
   * @param seed - New seed value
   */
  setSeed(seed: number): void {
    this.rng.setSeed(seed);
  }

  /**
   * Get current seed
   * @returns Current seed value
   */
  getSeed(): number {
    return this.rng.getSeed();
  }
}
