/**
 * Test Setup and Utilities
 * Common helpers and configuration for tests
 */

import type { EntityConfig, TimeDistribution } from '../src/types/index.js';

/**
 * Create a simple entity config for testing
 */
export function createTestEntity(overrides?: Partial<EntityConfig>): EntityConfig {
  return {
    type: 'TestEntity',
    priority: 50,
    complexity: 100,
    ...overrides,
  };
}

/**
 * Create a uniform time distribution for testing
 */
export function createUniformDistribution(value: number): TimeDistribution {
  return {
    type: 'uniform',
    value,
  };
}

/**
 * Create an exponential distribution for testing
 */
export function createExponentialDistribution(mean: number): TimeDistribution {
  return {
    type: 'exponential',
    mean,
  };
}

/**
 * Create a normal distribution for testing
 */
export function createNormalDistribution(mean: number, stdDev: number): TimeDistribution {
  return {
    type: 'normal',
    mean,
    stdDev,
  };
}

/**
 * Create a triangular distribution for testing
 */
export function createTriangularDistribution(
  min: number,
  mode: number,
  max: number
): TimeDistribution {
  return {
    type: 'triangular',
    min,
    mode,
    max,
  };
}

/**
 * Sleep for specified milliseconds (for async tests)
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generate array of test data
 */
export function generateTestData<T>(count: number, factory: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, i) => factory(i));
}
