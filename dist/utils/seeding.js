export class SeededRandom {
    seed;
    constructor(seed = Date.now()) {
        this.seed = seed >>> 0;
    }
    next() {
        let t = (this.seed += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    nextInt(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
    nextRange(min, max) {
        return this.next() * (max - min) + min;
    }
    nextBoolean(probability = 0.5) {
        return this.next() < probability;
    }
    getSeed() {
        return this.seed;
    }
    setSeed(seed) {
        this.seed = seed >>> 0;
    }
}
export function generateId(prefix) {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return prefix ? `${prefix}-${timestamp}-${random}` : `${timestamp}-${random}`;
}
