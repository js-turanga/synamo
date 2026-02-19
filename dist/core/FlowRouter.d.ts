import type { FlowConfig, FlowCondition } from '../types/flow.ts';
import type { ValidationResult } from '../types/simulation.ts';
import type { Entity } from './Entity.ts';
interface Flow {
    id: string;
    from: string;
    to: string;
    transportTime: number;
    condition?: FlowCondition;
    isDefault: boolean;
}
export declare class FlowRouter {
    private flows;
    private flowMap;
    private flowUsage;
    addFlow(config: FlowConfig): void;
    route(entity: Entity, fromNodeId: string): string;
    private applyFlow;
    private evaluateCondition;
    private compareValues;
    validateNoCycles(): ValidationResult;
    private detectCycle;
    validateAllNodesHavePredecessors(entryNodeId: string): ValidationResult;
    validateAllNodesHaveSuccessors(exitNodeId: string): ValidationResult;
    private getAllNodeIds;
    getFlowUsage(flowId: string): number;
    getFlowsFrom(nodeId: string): Flow[];
    getAllFlows(): Flow[];
    resetUsage(): void;
    clear(): void;
}
export {};
//# sourceMappingURL=FlowRouter.d.ts.map