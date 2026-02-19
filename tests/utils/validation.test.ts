import { describe, it, expect } from 'vitest';
import {
  isValidQueueStrategy,
  isValidWeekDay,
  validatePriority,
  validateComplexity,
  validateCapacity,
  validateSpeed,
  validatePositive,
  validateNonNegative,
  validateNonEmpty,
  validateId,
} from '../../src/utils/validation';

describe('Validation Utilities', () => {
  describe('isValidQueueStrategy', () => {
    it('should accept valid strategies', () => {
      expect(isValidQueueStrategy('FIFO')).toBe(true);
      expect(isValidQueueStrategy('LIFO')).toBe(true);
      expect(isValidQueueStrategy('HPF')).toBe(true);
      expect(isValidQueueStrategy('LPF')).toBe(true);
      expect(isValidQueueStrategy('SJF')).toBe(true);
      expect(isValidQueueStrategy('EDD')).toBe(true);
    });

    it('should reject invalid strategies', () => {
      expect(isValidQueueStrategy('INVALID')).toBe(false);
      expect(isValidQueueStrategy('fifo')).toBe(false);
      expect(isValidQueueStrategy('')).toBe(false);
    });
  });

  describe('isValidWeekDay', () => {
    it('should accept valid weekdays', () => {
      expect(isValidWeekDay('Monday')).toBe(true);
      expect(isValidWeekDay('Tuesday')).toBe(true);
      expect(isValidWeekDay('Wednesday')).toBe(true);
      expect(isValidWeekDay('Thursday')).toBe(true);
      expect(isValidWeekDay('Friday')).toBe(true);
      expect(isValidWeekDay('Saturday')).toBe(true);
      expect(isValidWeekDay('Sunday')).toBe(true);
    });

    it('should reject invalid weekdays', () => {
      expect(isValidWeekDay('monday')).toBe(false);
      expect(isValidWeekDay('Mon')).toBe(false);
      expect(isValidWeekDay('Invalid')).toBe(false);
    });
  });

  describe('validatePriority', () => {
    it('should accept valid priorities', () => {
      expect(() => validatePriority(1)).not.toThrow();
      expect(() => validatePriority(50)).not.toThrow();
      expect(() => validatePriority(100)).not.toThrow();
    });

    it('should reject invalid priorities', () => {
      expect(() => validatePriority(0)).toThrow(/between 1 and 100/);
      expect(() => validatePriority(101)).toThrow(/between 1 and 100/);
      expect(() => validatePriority(-1)).toThrow(/between 1 and 100/);
      expect(() => validatePriority(NaN)).toThrow(/finite number/);
      expect(() => validatePriority(Infinity)).toThrow(/finite number/);
    });
  });

  describe('validateComplexity', () => {
    it('should accept valid complexities', () => {
      expect(() => validateComplexity(1)).not.toThrow();
      expect(() => validateComplexity(100)).not.toThrow();
      expect(() => validateComplexity(1000)).not.toThrow();
    });

    it('should reject invalid complexities', () => {
      expect(() => validateComplexity(0)).toThrow(/between 1 and 1000/);
      expect(() => validateComplexity(1001)).toThrow(/between 1 and 1000/);
      expect(() => validateComplexity(-1)).toThrow(/between 1 and 1000/);
      expect(() => validateComplexity(NaN)).toThrow(/finite number/);
    });
  });

  describe('validateCapacity', () => {
    it('should accept valid capacities', () => {
      expect(() => validateCapacity(-1)).not.toThrow(); // unlimited
      expect(() => validateCapacity(0)).not.toThrow();
      expect(() => validateCapacity(10)).not.toThrow();
      expect(() => validateCapacity(1000)).not.toThrow();
    });

    it('should reject invalid capacities', () => {
      expect(() => validateCapacity(-2)).toThrow(/must be -1/);
      expect(() => validateCapacity(1.5)).toThrow(/must be an integer/);
      expect(() => validateCapacity(NaN)).toThrow(/must be an integer/);
    });
  });

  describe('validateSpeed', () => {
    it('should accept valid speeds', () => {
      expect(() => validateSpeed(0.1)).not.toThrow();
      expect(() => validateSpeed(1.0)).not.toThrow();
      expect(() => validateSpeed(10)).not.toThrow();
      expect(() => validateSpeed(100)).not.toThrow();
    });

    it('should reject invalid speeds', () => {
      expect(() => validateSpeed(0.09)).toThrow(/between 0.1 and 100/);
      expect(() => validateSpeed(101)).toThrow(/between 0.1 and 100/);
      expect(() => validateSpeed(-1)).toThrow(/between 0.1 and 100/);
      expect(() => validateSpeed(NaN)).toThrow(/finite number/);
      expect(() => validateSpeed(Infinity)).toThrow(/finite number/);
    });
  });

  describe('validatePositive', () => {
    it('should accept positive values', () => {
      expect(() => validatePositive(0.1, 'Test')).not.toThrow();
      expect(() => validatePositive(1, 'Test')).not.toThrow();
      expect(() => validatePositive(1000, 'Test')).not.toThrow();
    });

    it('should reject non-positive values', () => {
      expect(() => validatePositive(0, 'Test')).toThrow(/must be positive/);
      expect(() => validatePositive(-1, 'Test')).toThrow(/must be positive/);
      expect(() => validatePositive(NaN, 'Test')).toThrow(/finite number/);
    });
  });

  describe('validateNonNegative', () => {
    it('should accept non-negative values', () => {
      expect(() => validateNonNegative(0, 'Test')).not.toThrow();
      expect(() => validateNonNegative(1, 'Test')).not.toThrow();
      expect(() => validateNonNegative(1000, 'Test')).not.toThrow();
    });

    it('should reject negative values', () => {
      expect(() => validateNonNegative(-1, 'Test')).toThrow(/non-negative/);
      expect(() => validateNonNegative(-0.1, 'Test')).toThrow(/non-negative/);
      expect(() => validateNonNegative(NaN, 'Test')).toThrow(/finite number/);
    });
  });

  describe('validateNonEmpty', () => {
    it('should accept non-empty strings', () => {
      expect(() => validateNonEmpty('test', 'Test')).not.toThrow();
      expect(() => validateNonEmpty('  test  ', 'Test')).not.toThrow();
    });

    it('should reject empty strings', () => {
      expect(() => validateNonEmpty('', 'Test')).toThrow(/cannot be empty/);
      expect(() => validateNonEmpty('   ', 'Test')).toThrow(/cannot be empty/);
    });

    it('should reject non-strings', () => {
      expect(() => validateNonEmpty(123 as unknown as string, 'Test')).toThrow(/must be a string/);
    });
  });

  describe('validateId', () => {
    it('should accept valid IDs', () => {
      expect(() => validateId('test')).not.toThrow();
      expect(() => validateId('test-123')).not.toThrow();
      expect(() => validateId('test_123')).not.toThrow();
      expect(() => validateId('TEST')).not.toThrow();
      expect(() => validateId('node-1')).not.toThrow();
    });

    it('should reject invalid IDs', () => {
      expect(() => validateId('')).toThrow(/cannot be empty/);
      expect(() => validateId('test space')).toThrow(/can only contain/);
      expect(() => validateId('test@123')).toThrow(/can only contain/);
      expect(() => validateId('test.123')).toThrow(/can only contain/);
    });
  });
});
