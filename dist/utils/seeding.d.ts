export declare class SeededRandom {
    private seed;
    constructor(seed?: number);
    next(): number;
    nextInt(min: number, max: number): number;
    nextRange(min: number, max: number): number;
    nextBoolean(probability?: number): boolean;
    getSeed(): number;
    setSeed(seed: number): void;
}
export declare function generateId(prefix?: string): string;
//# sourceMappingURL=seeding.d.ts.map