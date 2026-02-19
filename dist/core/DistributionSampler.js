import { SeededRandom } from '../utils/seeding.js';
import { validatePositive, validateNonNegative } from '../utils/validation.js';
export class DistributionSampler {
    rng;
    constructor(seed) {
        this.rng = new SeededRandom(seed);
    }
    sample(distribution) {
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
                throw new Error(`Unknown distribution type: ${distribution.type}`);
        }
    }
    sampleUniform(distribution) {
        if (distribution.value === undefined) {
            throw new Error('Uniform distribution requires "value" parameter');
        }
        validateNonNegative(distribution.value, 'Uniform value');
        return distribution.value;
    }
    sampleExponential(distribution) {
        const mean = distribution.mean ?? distribution.value;
        if (mean === undefined) {
            throw new Error('Exponential distribution requires "mean" or "value" parameter');
        }
        validatePositive(mean, 'Exponential mean');
        const u = this.rng.next();
        return -mean * Math.log(1 - u);
    }
    sampleNormal(distribution) {
        const mean = distribution.mean ?? distribution.value;
        const stdDev = distribution.stdDev;
        if (mean === undefined || stdDev === undefined) {
            throw new Error('Normal distribution requires "mean" and "stdDev" parameters');
        }
        validateNonNegative(mean, 'Normal mean');
        validatePositive(stdDev, 'Normal stdDev');
        const u1 = this.rng.next();
        const u2 = this.rng.next();
        const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        const value = mean + z0 * stdDev;
        return Math.max(0, value);
    }
    sampleTriangular(distribution) {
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
        }
        else {
            return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
        }
    }
    sampleBoolean(probability) {
        if (probability < 0 || probability > 1) {
            throw new Error(`Probability must be between 0 and 1, got: ${probability}`);
        }
        return this.rng.next() < probability;
    }
    setSeed(seed) {
        this.rng.setSeed(seed);
    }
    getSeed() {
        return this.rng.getSeed();
    }
}
