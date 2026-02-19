/**
 * Time Utilities
 * Functions for parsing and formatting time values
 */

/**
 * Parse time string or number to seconds
 * @param time - Time as string ('5m', '2h', '1d') or number (seconds)
 * @returns Time in seconds
 * @throws Error if format is invalid
 */
export function parseTime(time: string | number): number {
  if (typeof time === 'number') {
    if (time < 0) {
      throw new Error('Time value cannot be negative');
    }
    return time;
  }

  // Check for negative values in string format
  if (time.startsWith('-')) {
    throw new Error('Time value cannot be negative');
  }

  const match = time.match(/^(\d+(?:\.\d+)?)(s|m|h|d)$/);
  if (!match) {
    throw new Error(`Invalid time format: "${time}". Expected format: <number><unit> (e.g., '15m', '2h', '1d')`);
  }

  const [, valueStr, unit] = match;
  const value = parseFloat(valueStr);

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return value * multipliers[unit]!;
}

/**
 * Format seconds to sexagesimal format (MM:SS)
 * @param seconds - Time in seconds
 * @returns Formatted time string
 */
export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format seconds to extended sexagesimal format (HH:MM:SS)
 * @param seconds - Time in seconds
 * @returns Formatted time string
 */
export function formatTimeExtended(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Parse time string in 24h format to seconds since midnight
 * @param time - Time in format 'HH:MM' or 'HH:MM:SS'
 * @returns Seconds since midnight
 * @throws Error if format is invalid
 */
export function parseTimeOfDay(time: string): number {
  // Match time format, allowing negative values for better error messages
  // But require 2 digits for valid times (01-23, not 1-23)
  const match = time.match(/^(-?\d{1,2}):(-?\d{1,2})(?::(-?\d{1,2}))?$/);
  if (!match) {
    throw new Error(`Invalid time format: "${time}". Expected format: HH:MM or HH:MM:SS`);
  }

  const [, hoursStr, minutesStr, secondsStr] = match;
  
  // Check that we have exactly 2 digits (no leading zeros check, but must be 2 chars when positive)
  if (!hoursStr.startsWith('-') && hoursStr.length !== 2) {
    throw new Error(`Invalid time format: "${time}". Expected format: HH:MM or HH:MM:SS`);
  }
  if (!minutesStr.startsWith('-') && minutesStr.length !== 2) {
    throw new Error(`Invalid time format: "${time}". Expected format: HH:MM or HH:MM:SS`);
  }
  if (secondsStr && !secondsStr.startsWith('-') && secondsStr.length !== 2) {
    throw new Error(`Invalid time format: "${time}". Expected format: HH:MM or HH:MM:SS`);
  }
  
  const hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10);
  const seconds = secondsStr ? parseInt(secondsStr, 10) : 0;

  if (hours < 0 || hours > 23) {
    throw new Error(`Invalid hours: ${hours}. Must be 0-23`);
  }
  if (minutes < 0 || minutes > 59) {
    throw new Error(`Invalid minutes: ${minutes}. Must be 0-59`);
  }
  if (seconds < 0 || seconds > 59) {
    throw new Error(`Invalid seconds: ${seconds}. Must be 0-59`);
  }

  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Format seconds since midnight to 24h time format
 * @param seconds - Seconds since midnight
 * @returns Time in format HH:MM:SS
 */
export function formatTimeOfDay(seconds: number): string {
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
