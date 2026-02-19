export type FlowOperator = '=' | '!=' | '>' | '<' | '>=' | '<=' | 'in';
export interface FlowCondition {
    attribute: string;
    operator: FlowOperator;
    value: unknown;
}
export interface FlowConfig {
    id: string;
    from: string;
    to: string;
    transportTime?: number | string;
    condition?: FlowCondition;
    isDefault?: boolean;
}
export interface FlowSnapshot {
    id: string;
    from: string;
    to: string;
    transportTime: number;
    entitiesTransported: number;
}
//# sourceMappingURL=flow.d.ts.map