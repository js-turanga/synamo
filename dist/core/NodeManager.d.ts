import type { NodeConfig, NodeSnapshot } from '../types/node.ts';
import type { Entity } from './Entity.ts';
import { Node } from './Node.ts';
export declare class NodeManager {
    private nodes;
    private entryNodeId?;
    private exitNodeId?;
    addNode(config: NodeConfig): void;
    getNode(id: string): Node | undefined;
    getEntryNode(): Node | undefined;
    getExitNode(): Node | undefined;
    processAll(resourceCapacities: Map<string, number>, interval: number, currentTime: number): Map<string, string[]>;
    routeEntity(entity: Entity, fromNodeId: string, toNodeId: string, currentTime: number): boolean;
    getAllNodeIds(): string[];
    snapshot(): NodeSnapshot[];
    clear(): void;
    reset(): void;
    getStatistics(): {
        totalNodes: number;
        entryNode: string | undefined;
        exitNode: string | undefined;
        nodes: {
            id: string;
            type: import("../types/node.ts").NodeType;
            inputQueueLength: number;
            outputQueueLength: number;
            entitiesInProcess: number;
            utilization: number;
        }[];
    };
}
//# sourceMappingURL=NodeManager.d.ts.map