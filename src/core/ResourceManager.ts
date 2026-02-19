/**
 * Resource Manager
 * Manages resources, capacity calculation, and utilization tracking
 */

import type {
  ResourceConfig,
  ResourceAllocation,
  ResourceSnapshot,
  AvailabilityConfig,
  TimeBlock,
} from '../types/resource.ts';
import { validatePositive, validateId } from '../utils/validation.ts';
import { parseTimeOfDay } from '../utils/time.ts';

interface Resource {
  id: string;
  name: string;
  type: string;
  count: number;
  availability?: AvailabilityConfig[]; // Optional: undefined = 24/7 available
  unavailable: TimeBlock[];
  blocked: TimeBlock[];
}

/**
 * Manages resources and calculates available capacity
 */
export class ResourceManager {
  /** All resources by ID */
  private resources: Map<string, Resource> = new Map();

  /** Resource allocations per interval */
  private allocations: Map<string, ResourceAllocation[]> = new Map();

  /** Utilization history per resource */
  private utilizationHistory: Map<string, number[]> = new Map();

  /** Contention count (times at full capacity) */
  private contentionCount: Map<string, number> = new Map();

  /** Track which intervals have been processed per resource */
  private processedIntervals: Map<string, Set<number>> = new Map();

  /**
   * Add a resource
   * @param config - Resource configuration
   */
  addResource(config: ResourceConfig): void {
    validateId(config.id);
    validatePositive(config.count, 'Resource count');

    const resource: Resource = {
      id: config.id,
      name: config.name,
      type: config.type,
      count: config.count,
      availability: config.availability,
      unavailable: config.unavailable ?? [],
      blocked: config.blocked ?? [],
    };

    this.resources.set(resource.id, resource);
    this.allocations.set(resource.id, []);
    this.utilizationHistory.set(resource.id, []);
    this.contentionCount.set(resource.id, 0);
  }

  /**
   * Get resource by ID
   * @param id - Resource ID
   * @returns Resource or undefined
   */
  getResource(id: string): Resource | undefined {
    return this.resources.get(id);
  }

  /**
   * Calculate available capacity for resources
   * @param resourceIds - Resource IDs
   * @param interval - Interval length (seconds)
   * @param currentTime - Current simulation time (seconds since start)
   * @returns Total available capacity
   */
  getAvailableCapacity(resourceIds: string[], interval: number, currentTime: number): number {
    let totalCapacity = 0;

    for (const resourceId of resourceIds) {
      const resource = this.resources.get(resourceId);
      if (!resource) {
        continue;
      }

      // Base capacity (number of resources × interval)
      let capacity = resource.count * interval;

      // Apply availability factor
      const availFactor = this.getAvailabilityFactor(resource, currentTime);
      capacity *= availFactor;

      // Apply unavailable factor (reduce)
      const unavailFactor = this.getUnavailableFactor(resource, currentTime);
      capacity *= 1 - unavailFactor;

      // Apply blocked factor (reduce)
      const blockedFactor = this.getBlockedFactor(resource, currentTime);
      capacity *= 1 - blockedFactor;

      // Subtract shared usage from other processors
      const sharedUsage = this.getSharedUsage(resourceId);
      capacity -= sharedUsage;

      totalCapacity += Math.max(0, capacity);
    }

    return totalCapacity;
  }

  /**
   * Allocate resource capacity
   * @param resourceIds - Resource IDs to allocate
   * @param processorId - Processor ID making allocation
   * @param complexity - Entity complexity being processed
   * @param interval - Current interval number
   */
  allocate(resourceIds: string[], processorId: string, complexity: number, interval: number): void {
    for (const resourceId of resourceIds) {
      const allocations = this.allocations.get(resourceId) ?? [];
      allocations.push({
        processorId,
        entityComplexity: complexity,
        interval,
        timestamp: Date.now(),
      });
      this.allocations.set(resourceId, allocations);
    }
  }

  /**
   * Clear allocations for a specific interval
   * @param interval - Interval number to clear
   */
  clearAllocations(interval: number): void {
    for (const [resourceId, allocations] of this.allocations) {
      const filtered = allocations.filter((a) => a.interval !== interval);
      this.allocations.set(resourceId, filtered);
    }
  }

  /**
   * Update utilization for current interval
   * @param interval - Current interval number
   * @param intervalLength - Interval length (seconds)
   */
  updateUtilization(interval: number, intervalLength: number): void {
    for (const [resourceId, resource] of this.resources) {
      // Check if this interval was already processed for this resource
      const processed = this.processedIntervals.get(resourceId) ?? new Set();
      if (processed.has(interval)) {
        continue; // Skip already processed intervals
      }
      
      const totalCapacity = resource.count * intervalLength;
      
      // Only count allocations for THIS interval
      const allocations = this.allocations.get(resourceId) ?? [];
      const currentIntervalAllocations = allocations.filter((a) => a.interval === interval);
      const usedCapacity = currentIntervalAllocations.reduce((sum, a) => sum + a.entityComplexity, 0);
      
      const utilization = totalCapacity > 0 ? Math.min(1, usedCapacity / totalCapacity) : 0;

      // Track history
      const history = this.utilizationHistory.get(resourceId) ?? [];
      history.push(utilization);
      this.utilizationHistory.set(resourceId, history);

      // Track contention (full capacity usage)
      if (utilization >= 1.0) {
        const count = this.contentionCount.get(resourceId) ?? 0;
        this.contentionCount.set(resourceId, count + 1);
      }
      
      // Mark this interval as processed
      processed.add(interval);
      this.processedIntervals.set(resourceId, processed);
    }
  }

  /**
   * Get shared usage for a resource (sum of allocations)
   * @param resourceId - Resource ID
   * @returns Total shared usage
   */
  private getSharedUsage(resourceId: string): number {
    const allocations = this.allocations.get(resourceId) ?? [];
    return allocations.reduce((sum, a) => sum + a.entityComplexity, 0);
  }

  /**
   * Calculate availability factor (0-1)
   * @param resource - Resource
   * @param currentTime - Current time (seconds since start)
   * @returns Availability factor
   */
  private getAvailabilityFactor(resource: Resource, currentTime: number): number {
    // If no availability schedule specified → 24/7 available
    if (!resource.availability || resource.availability.length === 0) {
      return 1;
    }

    // For simplicity: return 1 if any availability slot is active
    // In real implementation, would check day of week and time
    // This is a placeholder for the basic implementation
    return 1;
  }

  /**
   * Calculate unavailable factor (0-1)
   * @param resource - Resource
   * @param currentTime - Current time
   * @returns Fraction of time unavailable
   */
  private getUnavailableFactor(resource: Resource, currentTime: number): number {
    if (resource.unavailable.length === 0) {
      return 0;
    }

    // Simplified: return 0 (no unavailability)
    // In real implementation, would check if current time falls in unavailable blocks
    return 0;
  }

  /**
   * Calculate blocked factor (0-1)
   * @param resource - Resource
   * @param currentTime - Current time
   * @returns Fraction of time blocked
   */
  private getBlockedFactor(resource: Resource, currentTime: number): number {
    if (resource.blocked.length === 0) {
      return 0;
    }

    // Simplified: return 0 (no blocking)
    // In real implementation, would check if current time falls in blocked time
    return 0;
  }

  /**
   * Get average utilization for a resource
   * @param resourceId - Resource ID
   * @returns Average utilization (0-1)
   */
  getAverageUtilization(resourceId: string): number {
    const history = this.utilizationHistory.get(resourceId) ?? [];
    if (history.length === 0) {
      return 0;
    }

    const sum = history.reduce((acc, val) => acc + val, 0);
    return sum / history.length;
  }

  /**
   * Get peak utilization for a resource
   * @param resourceId - Resource ID
   * @returns Peak utilization (0-1)
   */
  getPeakUtilization(resourceId: string): number {
    const history = this.utilizationHistory.get(resourceId) ?? [];
    if (history.length === 0) {
      return 0;
    }

    return Math.max(...history);
  }

  /**
   * Get contention count for a resource
   * @param resourceId - Resource ID
   * @returns Number of times at full capacity
   */
  getContentionCount(resourceId: string): number {
    return this.contentionCount.get(resourceId) ?? 0;
  }

  /**
   * Get utilization distribution for a resource
   * @param resourceId - Resource ID
   * @returns Distribution by bands
   */
  getUtilizationDistribution(resourceId: string) {
    const history = this.utilizationHistory.get(resourceId) ?? [];
    if (history.length === 0) {
      return { idle: 0, normal: 0, critical: 0, overload: 0 };
    }

    const distribution = {
      idle: 0, // < 50%
      normal: 0, // 50-75%
      critical: 0, // 76-85%
      overload: 0, // > 85%
    };

    for (const util of history) {
      if (util < 0.5) {
        distribution.idle++;
      } else if (util < 0.75) {
        distribution.normal++;
      } else if (util < 0.85) {
        distribution.critical++;
      } else {
        distribution.overload++;
      }
    }

    // Convert to percentages
    const total = history.length;
    return {
      idle: distribution.idle / total,
      normal: distribution.normal / total,
      critical: distribution.critical / total,
      overload: distribution.overload / total,
    };
  }

  /**
   * Create snapshot of all resources
   * @returns Array of resource snapshots
   */
  snapshot(): ResourceSnapshot[] {
    return Array.from(this.resources.values()).map((resource) => ({
      id: resource.id,
      name: resource.name,
      type: resource.type,
      count: resource.count,
      utilization: this.getAverageUtilization(resource.id),
      allocations: [...(this.allocations.get(resource.id) ?? [])],
      metrics: {
        avgUtilization: this.getAverageUtilization(resource.id),
        peakUtilization: this.getPeakUtilization(resource.id),
        idleTime: 0, // Calculated separately
        contentionCount: this.getContentionCount(resource.id),
        utilizationDistribution: this.getUtilizationDistribution(resource.id),
      },
    }));
  }

  /**
   * Reset all tracking data
   */
  reset(): void {
    for (const resourceId of this.resources.keys()) {
      this.allocations.set(resourceId, []);
      this.utilizationHistory.set(resourceId, []);
      this.contentionCount.set(resourceId, 0);
      this.processedIntervals.set(resourceId, new Set());
    }
  }

  /**
   * Get all resource IDs
   * @returns Array of resource IDs
   */
  getAllResourceIds(): string[] {
    return Array.from(this.resources.keys());
  }
}
