/**
 * Entity Manager
 * Manages entity lifecycle, creation, and tracking
 */

import type { EntityTypeConfig, EntitySnapshot } from '../types/entity.ts';
import type { TimeDistribution } from '../types/entity.ts';
import { Entity } from './Entity.ts';
import { validatePositive, validateId } from '../utils/validation.ts';

/**
 * Manages all entities in the simulation
 * Handles creation based on arrival distributions and lifecycle tracking
 */
export class EntityManager {
  /** All entities by ID */
  private entities: Map<string, Entity> = new Map();

  /** Entity type configurations */
  private typeConfigs: Map<string, EntityTypeConfig> = new Map();

  /** Entities created per type (for counting) */
  private createdCounts: Map<string, number> = new Map();

  /** Next arrival time per type (for scheduling) */
  private nextArrivalTimes: Map<string, number> = new Map();

  /** Distribution sampler (injected) */
  private distributionSampler?: {
    sample(distribution: TimeDistribution): number;
  };

  /**
   * Add an entity type configuration
   * @param config - Entity type configuration
   */
  addEntityType(config: EntityTypeConfig): void {
    validateId(config.type);
    validatePositive(config.count, 'Entity count');

    this.typeConfigs.set(config.type, config);
    this.createdCounts.set(config.type, 0);
    this.nextArrivalTimes.set(config.type, 0);
  }

  /**
   * Set distribution sampler (dependency injection)
   * @param sampler - Distribution sampler instance
   */
  setDistributionSampler(sampler: { sample(distribution: TimeDistribution): number }): void {
    this.distributionSampler = sampler;
  }

  /**
   * Create entities that should arrive at current time
   * @param currentTime - Current simulation time in seconds
   * @returns Array of newly created entities
   */
  createEntities(currentTime: number): Entity[] {
    if (!this.distributionSampler) {
      throw new Error('Distribution sampler not set. Call setDistributionSampler() first.');
    }

    const created: Entity[] = [];

    for (const [type, config] of this.typeConfigs) {
      const createdCount = this.createdCounts.get(type) ?? 0;

      // Check if we've created all entities for this type
      if (createdCount >= config.count) {
        continue;
      }

      // Create all entities whose arrival time has been reached
      // Use while loop to handle multiple arrivals in same interval (e.g., interarrival=0)
      let typeCreatedCount = createdCount;
      while (typeCreatedCount < config.count) {
        const nextArrival = this.nextArrivalTimes.get(type) ?? 0;
        
        // Stop if next arrival is in the future
        if (currentTime < nextArrival) {
          break;
        }
        
        // Create entity
        const entity = new Entity({
          type: config.type,
          priority: config.priority,
          complexity: config.complexity,
          attributes: config.attributes ? { ...config.attributes } : {},
        });

        entity.stats.createdAt = currentTime;
        entity.setRemainingComplexity(entity.complexity);

        this.entities.set(entity.id, entity);
        created.push(entity);

        // Update count
        typeCreatedCount++;

        // Schedule next arrival
        const interarrivalTime = this.distributionSampler.sample(config.arrivalDistribution);
        this.nextArrivalTimes.set(type, currentTime + interarrivalTime);
      }
      
      // Update stored count
      this.createdCounts.set(type, typeCreatedCount);
    }

    return created;
  }

  /**
   * Get entity by ID
   * @param id - Entity ID
   * @returns Entity or undefined
   */
  getEntity(id: string): Entity | undefined {
    return this.entities.get(id);
  }

  /**
   * Get all entities
   * @returns Array of all entities
   */
  getAllEntities(): Entity[] {
    return Array.from(this.entities.values());
  }

  /**
   * Get entities by type
   * @param type - Entity type
   * @returns Array of entities of specified type
   */
  getEntitiesByType(type: string): Entity[] {
    return this.getAllEntities().filter((e) => e.type === type);
  }

  /**
   * Get completed entities
   * @returns Array of completed entities
   */
  getCompletedEntities(): Entity[] {
    return this.getAllEntities().filter((e) => e.isCompleted());
  }

  /**
   * Get in-process entities (not completed)
   * @returns Array of in-process entities
   */
  getInProcessEntities(): Entity[] {
    return this.getAllEntities().filter((e) => !e.isCompleted());
  }

  /**
   * Remove entity (when it exits simulation)
   * @param id - Entity ID
   */
  removeEntity(id: string): void {
    this.entities.delete(id);
  }

  /**
   * Get total entities created
   * @returns Total count of created entities
   */
  getTotalCreated(): number {
    return this.entities.size;
  }

  /**
   * Get entities created for a specific type
   * @param type - Entity type
   * @returns Count of entities created for this type
   */
  getCreatedCount(type: string): number {
    return this.createdCounts.get(type) ?? 0;
  }

  /**
   * Create snapshot of all entities
   * @returns Array of entity snapshots
   */
  snapshot(): EntitySnapshot[] {
    return this.getAllEntities().map((entity) => entity.snapshot());
  }

  /**
   * Reset all entities and counts (for simulation reset)
   */
  reset(): void {
    this.entities.clear();
    for (const type of this.typeConfigs.keys()) {
      this.createdCounts.set(type, 0);
      this.nextArrivalTimes.set(type, 0);
    }
  }

  /**
   * Get statistics summary
   */
  getStatistics() {
    const all = this.getAllEntities();
    const completed = this.getCompletedEntities();

    return {
      total: all.length,
      completed: completed.length,
      inProcess: all.length - completed.length,
      byType: Array.from(this.typeConfigs.keys()).map((type) => ({
        type,
        created: this.getCreatedCount(type),
        target: this.typeConfigs.get(type)!.count,
      })),
    };
  }
}
