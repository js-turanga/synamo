export function isValidQueueStrategy(value) {
    return ['FIFO', 'LIFO', 'HPF', 'LPF', 'SJF', 'EDD'].includes(value);
}
export function isValidWeekDay(value) {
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
export function validatePriority(priority) {
    if (!Number.isFinite(priority)) {
        throw new Error(`Priority must be a finite number, got: ${priority}`);
    }
    if (priority < 1 || priority > 100) {
        throw new Error(`Priority must be between 1 and 100, got: ${priority}`);
    }
}
export function validateComplexity(complexity) {
    if (!Number.isFinite(complexity)) {
        throw new Error(`Complexity must be a finite number, got: ${complexity}`);
    }
    if (complexity < 1 || complexity > 1000) {
        throw new Error(`Complexity must be between 1 and 1000, got: ${complexity}`);
    }
}
export function validateCapacity(capacity) {
    if (!Number.isInteger(capacity)) {
        throw new Error(`Capacity must be an integer, got: ${capacity}`);
    }
    if (capacity < -1) {
        throw new Error(`Capacity must be -1 (unlimited) or >= 0, got: ${capacity}`);
    }
}
export function validateSpeed(speed) {
    if (!Number.isFinite(speed)) {
        throw new Error(`Speed must be a finite number, got: ${speed}`);
    }
    if (speed < 0.1 || speed > 100) {
        throw new Error(`Speed must be between 0.1 and 100, got: ${speed}`);
    }
}
export function validatePositive(value, name) {
    if (!Number.isFinite(value)) {
        throw new Error(`${name} must be a finite number, got: ${value}`);
    }
    if (value <= 0) {
        throw new Error(`${name} must be positive, got: ${value}`);
    }
}
export function validateNonNegative(value, name) {
    if (!Number.isFinite(value)) {
        throw new Error(`${name} must be a finite number, got: ${value}`);
    }
    if (value < 0) {
        throw new Error(`${name} must be non-negative, got: ${value}`);
    }
}
export function validateNonEmpty(value, name) {
    if (typeof value !== 'string') {
        throw new Error(`${name} must be a string, got: ${typeof value}`);
    }
    if (value.trim().length === 0) {
        throw new Error(`${name} cannot be empty`);
    }
}
export function validateId(id) {
    validateNonEmpty(id, 'ID');
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
        throw new Error(`ID can only contain alphanumeric characters, dash, and underscore. Got: "${id}"`);
    }
}
