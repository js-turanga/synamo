import { describe, it, expect, beforeEach } from 'vitest';
import { FlowRouter } from '../../src/core/FlowRouter';
import { Entity } from '../../src/core/Entity';

describe('FlowRouter', () => {
  let router: FlowRouter;

  beforeEach(() => {
    router = new FlowRouter();
  });

  describe('addFlow', () => {
    it('should add flow', () => {
      router.addFlow({ id: 'flow-1', from: 'node-1', to: 'node-2' });
      expect(router.getAllFlows()).toHaveLength(1);
    });

    it('should accept EXIT as target', () => {
      router.addFlow({ id: 'flow-1', from: 'node-1', to: 'EXIT' });
      expect(router.getAllFlows()[0]?.to).toBe('EXIT');
    });

    it('should parse transport time', () => {
      router.addFlow({ id: 'flow-1', from: 'n1', to: 'n2', transportTime: '5m' });
      // Transport time parsed to 300 seconds
    });
  });

  describe('route - single flow', () => {
    it('should route through single flow', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      const entity = new Entity({ type: 'Test' });

      const target = router.route(entity, 'n1');
      expect(target).toBe('n2');
    });

    it('should return EXIT when no flows', () => {
      const entity = new Entity({ type: 'Test' });
      const target = router.route(entity, 'n1');
      expect(target).toBe('EXIT');
    });

    it('should add transport time', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2', transportTime: 10 });
      const entity = new Entity({ type: 'Test' });

      router.route(entity, 'n1');
      expect(entity.stats.transportTime).toBe(10);
      expect(entity.stats.waitTime).toBe(10);
    });
  });

  describe('route - multi flow with conditions', () => {
    it('should route based on condition', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'priority', operator: '>', value: 70 },
      });
      router.addFlow({
        id: 'f2',
        from: 'n1',
        to: 'n3',
        isDefault: true,
      });

      const highPriority = new Entity({ type: 'Test', priority: 80 });
      const lowPriority = new Entity({ type: 'Test', priority: 50 });

      expect(router.route(highPriority, 'n1')).toBe('n2');
      expect(router.route(lowPriority, 'n1')).toBe('n3'); // Default
    });

    it('should use default when no condition matches', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'type', operator: '=', value: 'VIP' },
      });
      router.addFlow({ id: 'f2', from: 'n1', to: 'n3', isDefault: true });

      const entity = new Entity({ type: 'Regular' });
      expect(router.route(entity, 'n1')).toBe('n3');
    });

    it('should throw when no default and no match', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'type', operator: '=', value: 'VIP' },
      });

      const entity = new Entity({ type: 'Regular' });
      expect(() => router.route(entity, 'n1')).toThrow(/no default flow/);
    });
  });

  describe('condition evaluation', () => {
    beforeEach(() => {
      router.addFlow({ id: 'default', from: 'n1', to: 'EXIT', isDefault: true });
    });

    it('should evaluate = operator', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'region', operator: '=', value: 'EMEA' },
      });

      const entity = new Entity({ type: 'Test', attributes: { region: 'EMEA' } });
      expect(router.route(entity, 'n1')).toBe('n2');
    });

    it('should evaluate != operator', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'region', operator: '!=', value: 'APAC' },
      });

      const entity = new Entity({ type: 'Test', attributes: { region: 'EMEA' } });
      expect(router.route(entity, 'n1')).toBe('n2');
    });

    it('should evaluate > operator', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'score', operator: '>', value: 80 },
      });

      const entity = new Entity({ type: 'Test', attributes: { score: 90 } });
      expect(router.route(entity, 'n1')).toBe('n2');
    });

    it('should evaluate in operator', () => {
      router.addFlow({
        id: 'f1',
        from: 'n1',
        to: 'n2',
        condition: { attribute: 'region', operator: 'in', value: ['EMEA', 'APAC'] },
      });

      const entity = new Entity({ type: 'Test', attributes: { region: 'EMEA' } });
      expect(router.route(entity, 'n1')).toBe('n2');
    });
  });

  describe('validateNoCycles', () => {
    it('should pass without cycles', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      router.addFlow({ id: 'f2', from: 'n2', to: 'n3' });
      router.addFlow({ id: 'f3', from: 'n3', to: 'EXIT' });

      const result = router.validateNoCycles();
      expect(result.valid).toBe(true);
    });

    it('should detect simple cycle', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      router.addFlow({ id: 'f2', from: 'n2', to: 'n1' }); // Cycle

      const result = router.validateNoCycles();
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(2); // Both nodes in cycle
    });

    it('should detect longer cycle', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      router.addFlow({ id: 'f2', from: 'n2', to: 'n3' });
      router.addFlow({ id: 'f3', from: 'n3', to: 'n1' }); // Cycle

      const result = router.validateNoCycles();
      expect(result.valid).toBe(false);
    });
  });

  describe('validatePredecessors', () => {
    it('should pass when all nodes have predecessors', () => {
      router.addFlow({ id: 'f1', from: 'ENTRY', to: 'n1' });
      router.addFlow({ id: 'f2', from: 'n1', to: 'n2' });

      const result = router.validateAllNodesHavePredecessors('ENTRY');
      expect(result.valid).toBe(true);
    });

    it('should fail for unreachable node', () => {
      router.addFlow({ id: 'f1', from: 'ENTRY', to: 'n1' });
      router.addFlow({ id: 'f2', from: 'n2', to: 'EXIT' }); // n2 unreachable

      const result = router.validateAllNodesHavePredecessors('ENTRY');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('n2');
    });
  });

  describe('validateSuccessors', () => {
    it('should pass when all nodes have successors', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      router.addFlow({ id: 'f2', from: 'n2', to: 'EXIT' });

      const result = router.validateAllNodesHaveSuccessors('EXIT');
      expect(result.valid).toBe(true);
    });

    it('should fail for dead-end node', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      // n2 has no successor

      const result = router.validateAllNodesHaveSuccessors('EXIT');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('n2');
    });
  });

  describe('statistics', () => {
    it('should track flow usage', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });

      const e1 = new Entity({ type: 'Test' });
      const e2 = new Entity({ type: 'Test' });

      router.route(e1, 'n1');
      router.route(e2, 'n1');

      expect(router.getFlowUsage('f1')).toBe(2);
    });

    it('should reset usage', () => {
      router.addFlow({ id: 'f1', from: 'n1', to: 'n2' });
      router.route(new Entity({ type: 'Test' }), 'n1');

      router.resetUsage();
      expect(router.getFlowUsage('f1')).toBe(0);
    });
  });
});
