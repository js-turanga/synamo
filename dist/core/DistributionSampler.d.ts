import type { TimeDistribution } from '../types/entity.ts';
export declare class DistributionSampler {
    private rng;
    constructor(seed?: number);
    sample(distribution: TimeDistribution): number;
    private sampleUniform;
    private sampleExponential;
    private sampleNormal;
    private sampleTriangular;
    sampleBoolean(probability: number): boolean;
    setSeed(seed: number): void;
    getSeed(): number;
}
//# sourceMappingURL=DistributionSampler.d.ts.map