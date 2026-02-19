export interface ReportSection {
    title: string;
    metrics?: ReportMetric[];
    tables?: ReportTable[];
    percentiles?: ReportPercentiles[];
    distributions?: ReportDistribution[];
    text?: string;
}
export interface ReportMetric {
    name: string;
    value: number;
    unit?: string;
    decimals?: number;
    format?: 'number' | 'percentage' | 'duration';
}
export interface ReportTable {
    headers: string[];
    rows: any[][];
    units?: {
        [column: string]: string;
    };
}
export interface ReportPercentiles {
    metric: string;
    values: {
        [percentile: string]: number;
    };
    unit?: string;
}
export interface ReportDistribution {
    metric: string;
    buckets: {
        range: string;
        count: number;
        percentage: number;
    }[];
}
export interface ReportConfig {
    title?: string;
    sections: ReportSection[];
}
declare class SectionBuilder {
    private section;
    constructor(title: string);
    metric(name: string, value: number, options?: {
        unit?: string;
        decimals?: number;
        format?: 'number' | 'percentage' | 'duration';
    }): this;
    table(data: any[], options?: {
        columns?: string[];
        units?: {
            [column: string]: string;
        };
    }): this;
    percentiles(data: {
        [percentile: string]: number;
    }, options?: {
        metric?: string;
        unit?: string;
    }): this;
    distribution(data: any[], options?: {
        metric?: string;
    }): this;
    text(content: string): this;
    private getValue;
    build(): ReportSection;
}
export declare class ReportBuilder {
    private config;
    title(title: string): this;
    section(title: string, builder: (s: SectionBuilder) => void): this;
    build(): ReportConfig;
    toConsole(): string;
    toCSV(): string;
    toJSON(): string;
    toMarkdown(): string;
    toHTML(): string;
    render(format: 'console' | 'csv' | 'json' | 'markdown' | 'html'): string;
}
export {};
//# sourceMappingURL=ReportBuilder.d.ts.map