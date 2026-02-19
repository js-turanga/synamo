import { validateId } from '../utils/validation.js';
import { parseTime } from '../utils/time.js';
export class FlowRouter {
    flows = [];
    flowMap = new Map();
    flowUsage = new Map();
    addFlow(config) {
        validateId(config.id);
        validateId(config.from);
        if (config.to !== 'EXIT') {
            validateId(config.to);
        }
        const flow = {
            id: config.id,
            from: config.from,
            to: config.to,
            transportTime: config.transportTime ? parseTime(config.transportTime) : 0,
            condition: config.condition,
            isDefault: config.isDefault ?? false,
        };
        this.flows.push(flow);
        if (!this.flowMap.has(flow.from)) {
            this.flowMap.set(flow.from, []);
        }
        this.flowMap.get(flow.from).push(flow);
        this.flowUsage.set(flow.id, 0);
    }
    route(entity, fromNodeId) {
        const flows = this.flowMap.get(fromNodeId) ?? [];
        if (flows.length === 0) {
            return 'EXIT';
        }
        if (flows.length === 1) {
            const flow = flows[0];
            if (flow.condition) {
                if (this.evaluateCondition(entity, flow.condition)) {
                    this.applyFlow(entity, flow);
                    return flow.to;
                }
                throw new Error(`No matching flow and no default flow for entity ${entity.id} at node ${fromNodeId}`);
            }
            this.applyFlow(entity, flow);
            return flow.to;
        }
        for (const flow of flows) {
            if (flow.isDefault) {
                continue;
            }
            if (this.evaluateCondition(entity, flow.condition)) {
                this.applyFlow(entity, flow);
                return flow.to;
            }
        }
        const defaultFlow = flows.find((f) => f.isDefault);
        if (!defaultFlow) {
            throw new Error(`No matching flow and no default flow for entity ${entity.id} at node ${fromNodeId}`);
        }
        this.applyFlow(entity, defaultFlow);
        return defaultFlow.to;
    }
    applyFlow(entity, flow) {
        entity.stats.waitTime += flow.transportTime;
        entity.stats.transportTime += flow.transportTime;
        const usage = this.flowUsage.get(flow.id) ?? 0;
        this.flowUsage.set(flow.id, usage + 1);
    }
    evaluateCondition(entity, condition) {
        if (!condition) {
            return true;
        }
        const { attribute, operator, value } = condition;
        let entityValue;
        if (attribute in entity) {
            entityValue = entity[attribute];
        }
        else {
            entityValue = entity.attributes[attribute];
        }
        return this.compareValues(entityValue, operator, value);
    }
    compareValues(entityValue, operator, conditionValue) {
        switch (operator) {
            case '=':
                return entityValue === conditionValue;
            case '!=':
                return entityValue !== conditionValue;
            case '>':
                return typeof entityValue === 'number' &&
                    typeof conditionValue === 'number' &&
                    entityValue > conditionValue;
            case '<':
                return typeof entityValue === 'number' &&
                    typeof conditionValue === 'number' &&
                    entityValue < conditionValue;
            case '>=':
                return typeof entityValue === 'number' &&
                    typeof conditionValue === 'number' &&
                    entityValue >= conditionValue;
            case '<=':
                return typeof entityValue === 'number' &&
                    typeof conditionValue === 'number' &&
                    entityValue <= conditionValue;
            case 'in':
                return Array.isArray(conditionValue) && conditionValue.includes(entityValue);
            default:
                return false;
        }
    }
    validateNoCycles() {
        const errors = [];
        const visited = new Set();
        const recursionStack = new Set();
        const allNodes = this.getAllNodeIds();
        for (const nodeId of allNodes) {
            if (this.detectCycle(nodeId, visited, recursionStack)) {
                errors.push(`Circular flow detected involving node: ${nodeId}`);
            }
        }
        return {
            valid: errors.length === 0,
            errors,
        };
    }
    detectCycle(nodeId, visited, recStack) {
        if (recStack.has(nodeId)) {
            return true;
        }
        if (visited.has(nodeId)) {
            return false;
        }
        visited.add(nodeId);
        recStack.add(nodeId);
        const flows = this.flowMap.get(nodeId) ?? [];
        for (const flow of flows) {
            if (flow.to === 'EXIT') {
                continue;
            }
            if (this.detectCycle(flow.to, visited, recStack)) {
                return true;
            }
        }
        recStack.delete(nodeId);
        return false;
    }
    validateAllNodesHavePredecessors(entryNodeId) {
        const errors = [];
        const nodesWithPredecessors = new Set();
        for (const flow of this.flows) {
            if (flow.to !== 'EXIT') {
                nodesWithPredecessors.add(flow.to);
            }
        }
        const allNodes = this.getAllNodeIds();
        for (const nodeId of allNodes) {
            if (nodeId === entryNodeId) {
                continue;
            }
            if (!nodesWithPredecessors.has(nodeId)) {
                errors.push(`Node ${nodeId} has no predecessor (unreachable)`);
            }
        }
        return {
            valid: errors.length === 0,
            errors,
        };
    }
    validateAllNodesHaveSuccessors(exitNodeId) {
        const errors = [];
        const allNodes = this.getAllNodeIds();
        for (const nodeId of allNodes) {
            if (nodeId === exitNodeId) {
                continue;
            }
            const flows = this.flowMap.get(nodeId) ?? [];
            if (flows.length === 0) {
                errors.push(`Node ${nodeId} has no successor (dead end)`);
            }
        }
        return {
            valid: errors.length === 0,
            errors,
        };
    }
    getAllNodeIds() {
        const nodes = new Set();
        for (const flow of this.flows) {
            nodes.add(flow.from);
            if (flow.to !== 'EXIT') {
                nodes.add(flow.to);
            }
        }
        return nodes;
    }
    getFlowUsage(flowId) {
        return this.flowUsage.get(flowId) ?? 0;
    }
    getFlowsFrom(nodeId) {
        return [...(this.flowMap.get(nodeId) ?? [])];
    }
    getAllFlows() {
        return [...this.flows];
    }
    resetUsage() {
        for (const flowId of this.flowUsage.keys()) {
            this.flowUsage.set(flowId, 0);
        }
    }
    clear() {
        this.flows = [];
        this.flowMap.clear();
        this.flowUsage.clear();
    }
}
