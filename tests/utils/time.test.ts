import { describe, it, expect } from 'vitest';
import {
  parseTime,
  formatTime,
  formatTimeExtended,
  parseTimeOfDay,
  formatTimeOfDay,
} from '../../src/utils/time';

describe('Time Utilities', () => {
  describe('parseTime', () => {
    it('should parse seconds', () => {
      expect(parseTime('30s')).toBe(30);
      expect(parseTime('1s')).toBe(1);
      expect(parseTime('0s')).toBe(0);
    });

    it('should parse minutes', () => {
      expect(parseTime('15m')).toBe(900);
      expect(parseTime('1m')).toBe(60);
      expect(parseTime('0.5m')).toBe(30);
    });

    it('should parse hours', () => {
      expect(parseTime('2h')).toBe(7200);
      expect(parseTime('1h')).toBe(3600);
      expect(parseTime('0.25h')).toBe(900);
    });

    it('should parse days', () => {
      expect(parseTime('1d')).toBe(86400);
      expect(parseTime('0.5d')).toBe(43200);
    });

    it('should handle number input', () => {
      expect(parseTime(100)).toBe(100);
      expect(parseTime(0)).toBe(0);
    });

    it('should throw on invalid format', () => {
      expect(() => parseTime('invalid')).toThrow(/Invalid time format/);
      expect(() => parseTime('15')).toThrow(/Invalid time format/);
      expect(() => parseTime('15ms')).toThrow(/Invalid time format/);
    });

    it('should throw on negative values', () => {
      expect(() => parseTime(-100)).toThrow(/cannot be negative/);
      expect(() => parseTime('-5m')).toThrow(/cannot be negative/);
    });
  });

  describe('formatTime', () => {
    it('should format seconds correctly', () => {
      expect(formatTime(0)).toBe('0:00');
      expect(formatTime(30)).toBe('0:30');
      expect(formatTime(59)).toBe('0:59');
    });

    it('should format minutes correctly', () => {
      expect(formatTime(60)).toBe('1:00');
      expect(formatTime(90)).toBe('1:30');
      expect(formatTime(900)).toBe('15:00');
    });

    it('should format hours as minutes', () => {
      expect(formatTime(3600)).toBe('60:00');
      expect(formatTime(7200)).toBe('120:00');
    });

    it('should handle large values', () => {
      expect(formatTime(86400)).toBe('1440:00'); // 1 day
    });
  });

  describe('formatTimeExtended', () => {
    it('should format without hours when < 1 hour', () => {
      expect(formatTimeExtended(0)).toBe('0:00');
      expect(formatTimeExtended(90)).toBe('1:30');
      expect(formatTimeExtended(3599)).toBe('59:59');
    });

    it('should include hours when >= 1 hour', () => {
      expect(formatTimeExtended(3600)).toBe('1:00:00');
      expect(formatTimeExtended(3661)).toBe('1:01:01');
      expect(formatTimeExtended(7200)).toBe('2:00:00');
    });

    it('should pad correctly', () => {
      expect(formatTimeExtended(3605)).toBe('1:00:05');
      expect(formatTimeExtended(3665)).toBe('1:01:05');
    });
  });

  describe('parseTimeOfDay', () => {
    it('should parse HH:MM format', () => {
      expect(parseTimeOfDay('09:00')).toBe(32400); // 9 * 3600
      expect(parseTimeOfDay('12:30')).toBe(45000); // 12.5 * 3600
      expect(parseTimeOfDay('00:00')).toBe(0);
      expect(parseTimeOfDay('23:59')).toBe(86340);
    });

    it('should parse HH:MM:SS format', () => {
      expect(parseTimeOfDay('09:00:00')).toBe(32400);
      expect(parseTimeOfDay('12:30:45')).toBe(45045);
      expect(parseTimeOfDay('00:00:01')).toBe(1);
    });

    it('should throw on invalid format', () => {
      expect(() => parseTimeOfDay('invalid')).toThrow(/Invalid time format/);
      expect(() => parseTimeOfDay('9:00')).toThrow(/Invalid time format/);
      expect(() => parseTimeOfDay('09')).toThrow(/Invalid time format/);
    });

    it('should throw on invalid hours', () => {
      expect(() => parseTimeOfDay('24:00')).toThrow(/Invalid hours/);
      expect(() => parseTimeOfDay('-1:00')).toThrow(/Invalid hours/);
    });

    it('should throw on invalid minutes', () => {
      expect(() => parseTimeOfDay('09:60')).toThrow(/Invalid minutes/);
      expect(() => parseTimeOfDay('09:-1')).toThrow(/Invalid minutes/);
    });

    it('should throw on invalid seconds', () => {
      expect(() => parseTimeOfDay('09:00:60')).toThrow(/Invalid seconds/);
      expect(() => parseTimeOfDay('09:00:-1')).toThrow(/Invalid seconds/);
    });
  });

  describe('formatTimeOfDay', () => {
    it('should format seconds since midnight', () => {
      expect(formatTimeOfDay(0)).toBe('00:00:00');
      expect(formatTimeOfDay(32400)).toBe('09:00:00');
      expect(formatTimeOfDay(45000)).toBe('12:30:00');
      expect(formatTimeOfDay(86399)).toBe('23:59:59');
    });

    it('should wrap after 24 hours', () => {
      expect(formatTimeOfDay(86400)).toBe('00:00:00');
      expect(formatTimeOfDay(90000)).toBe('01:00:00');
    });

    it('should pad correctly', () => {
      expect(formatTimeOfDay(3661)).toBe('01:01:01');
      expect(formatTimeOfDay(36)).toBe('00:00:36');
    });
  });
});
