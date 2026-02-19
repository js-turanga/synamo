import { Node } from './Node.js';
import { validateId } from '../utils/validation.js';
export class NodeManager {
    nodes = new Map();
    entryNodeId;
    exitNodeId;
    addNode(config) {
        validateId(config.id);
        const node = new Node(config);
        this.nodes.set(node.id, node);
        if (node.isEntry()) {
            this.entryNodeId = node.id;
        }
        if (node.isExit()) {
            this.exitNodeId = node.id;
        }
    }
    getNode(id) {
        return this.nodes.get(id);
    }
    getEntryNode() {
        return this.entryNodeId ? this.nodes.get(this.entryNodeId) : undefined;
    }
    getExitNode() {
        return this.exitNodeId ? this.nodes.get(this.exitNodeId) : undefined;
    }
    processAll(resourceCapacities, interval, currentTime) {
        const completedByNode = new Map();
        for (const [nodeId, node] of this.nodes) {
            const processor = node.getProcessor();
            let totalCapacity = 0;
            if (processor) {
                const resourceIds = processor.getResourceIds();
                for (const resourceId of resourceIds) {
                    totalCapacity += resourceCapacities.get(resourceId) ?? 0;
                }
            }
            const completed = node.process(totalCapacity, interval, currentTime);
            if (completed.length > 0) {
                completedByNode.set(nodeId, completed);
            }
            node.updateMetrics();
        }
        return completedByNode;
    }
    routeEntity(entity, fromNodeId, toNodeId, currentTime) {
        const fromNode = this.nodes.get(fromNodeId);
        if (!fromNode) {
            return false;
        }
        const dequeuedEntity = fromNode.dequeueOutput(currentTime);
        if (!dequeuedEntity) {
            console.warn(`Warning: Could not dequeue entity ${entity.id} from node ${fromNodeId}`);
        }
        else if (dequeuedEntity.id !== entity.id) {
            console.warn(`Warning: Dequeued wrong entity from node ${fromNodeId}: expected ${entity.id}, got ${dequeuedEntity.id}`);
            fromNode.enqueueOutput(dequeuedEntity, currentTime);
        }
        const toNode = this.nodes.get(toNodeId);
        if (toNode && toNode.type === 'exit') {
            entity.complete(currentTime);
            return true;
        }
        if (toNodeId === 'EXIT') {
            entity.complete(currentTime);
            return true;
        }
        if (!toNode) {
            return false;
        }
        return toNode.enqueueInput(entity, currentTime);
    }
    getAllNodeIds() {
        return Array.from(this.nodes.keys());
    }
    snapshot() {
        return Array.from(this.nodes.values()).map((node) => node.snapshot());
    }
    clear() {
        for (const node of this.nodes.values()) {
            node.clear();
        }
    }
    reset() {
        this.nodes.clear();
        this.entryNodeId = undefined;
        this.exitNodeId = undefined;
    }
    getStatistics() {
        return {
            totalNodes: this.nodes.size,
            entryNode: this.entryNodeId,
            exitNode: this.exitNodeId,
            nodes: Array.from(this.nodes.values()).map((node) => ({
                id: node.id,
                type: node.type,
                inputQueueLength: node.getInputQueueLength(),
                outputQueueLength: node.getOutputQueueLength(),
                entitiesInProcess: node.getEntitiesInProcess(),
                utilization: node.getProcessorUtilization(),
            })),
        };
    }
}
