/**
 * Validation Utilities
 * Type guards and validators for runtime type checking
 */

import type { QueueStrategy } from '../types/queue.ts';
import type { WeekDay } from '../types/simulation.ts';

/**
 * Check if value is a valid queue strategy
 */
export function isValidQueueStrategy(value: string): value is QueueStrategy {
  return ['FIFO', 'LIFO', 'HPF', 'LPF', 'SJF', 'EDD'].includes(value);
}

/**
 * Check if value is a valid weekday
 */
export function isValidWeekDay(value: string): value is WeekDay {
  return [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ].includes(value);
}

/**
 * Validate priority value (1-100)
 */
export function validatePriority(priority: number): void {
  if (!Number.isFinite(priority)) {
    throw new Error(`Priority must be a finite number, got: ${priority}`);
  }
  if (priority < 1 || priority > 100) {
    throw new Error(`Priority must be between 1 and 100, got: ${priority}`);
  }
}

/**
 * Validate complexity value (1-1000)
 */
export function validateComplexity(complexity: number): void {
  if (!Number.isFinite(complexity)) {
    throw new Error(`Complexity must be a finite number, got: ${complexity}`);
  }
  if (complexity < 1 || complexity > 1000) {
    throw new Error(`Complexity must be between 1 and 1000, got: ${complexity}`);
  }
}

/**
 * Validate capacity value (-1 or positive)
 */
export function validateCapacity(capacity: number): void {
  if (!Number.isInteger(capacity)) {
    throw new Error(`Capacity must be an integer, got: ${capacity}`);
  }
  if (capacity < -1) {
    throw new Error(`Capacity must be -1 (unlimited) or >= 0, got: ${capacity}`);
  }
}

/**
 * Validate speed value (0.1x - 100x)
 */
export function validateSpeed(speed: number): void {
  if (!Number.isFinite(speed)) {
    throw new Error(`Speed must be a finite number, got: ${speed}`);
  }
  if (speed < 0.1 || speed > 100) {
    throw new Error(`Speed must be between 0.1 and 100, got: ${speed}`);
  }
}

/**
 * Validate that a value is positive
 */
export function validatePositive(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number, got: ${value}`);
  }
  if (value <= 0) {
    throw new Error(`${name} must be positive, got: ${value}`);
  }
}

/**
 * Validate that a value is non-negative
 */
export function validateNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number, got: ${value}`);
  }
  if (value < 0) {
    throw new Error(`${name} must be non-negative, got: ${value}`);
  }
}

/**
 * Validate that a string is not empty
 */
export function validateNonEmpty(value: string, name: string): void {
  if (typeof value !== 'string') {
    throw new Error(`${name} must be a string, got: ${typeof value}`);
  }
  if (value.trim().length === 0) {
    throw new Error(`${name} cannot be empty`);
  }
}

/**
 * Validate ID format (alphanumeric, dash, underscore)
 */
export function validateId(id: string): void {
  validateNonEmpty(id, 'ID');
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    throw new Error(
      `ID can only contain alphanumeric characters, dash, and underscore. Got: "${id}"`
    );
  }
}
