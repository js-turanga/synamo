export function parseTime(time) {
    if (typeof time === 'number') {
        if (time < 0) {
            throw new Error('Time value cannot be negative');
        }
        return time;
    }
    if (time.startsWith('-')) {
        throw new Error('Time value cannot be negative');
    }
    const match = time.match(/^(\d+(?:\.\d+)?)(s|m|h|d)$/);
    if (!match) {
        throw new Error(`Invalid time format: "${time}". Expected format: <number><unit> (e.g., '15m', '2h', '1d')`);
    }
    const [, valueStr, unit] = match;
    const value = parseFloat(valueStr);
    const multipliers = {
        s: 1,
        m: 60,
        h: 3600,
        d: 86400,
    };
    return value * multipliers[unit];
}
export function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
export function formatTimeExtended(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
export function parseTimeOfDay(time) {
    const match = time.match(/^(-?\d{1,2}):(-?\d{1,2})(?::(-?\d{1,2}))?$/);
    if (!match) {
        throw new Error(`Invalid time format: "${time}". Expected format: HH:MM or HH:MM:SS`);
    }
    const [, hoursStr, minutesStr, secondsStr] = match;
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
export function formatTimeOfDay(seconds) {
    const hours = Math.floor(seconds / 3600) % 24;
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
