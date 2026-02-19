/**
 * Timeline Manager
 * Manages simulation snapshots with compression and time traversal
 */

import type { Snapshot, CompressedSnapshot, TimelineConfig } from '../types/snapshot.ts';

/**
 * Manages timeline of simulation snapshots
 * Supports time traversal (seek, rewind, fast-forward) and compression
 */
export class TimelineManager {
  /** Main timeline (compressed snapshots) */
  private timeline: CompressedSnapshot[] = [];

  /** Warmup snapshots (separate from main timeline) */
  private warmupSnapshots: Snapshot[] = [];

  /** Timeline configuration */
  private config: TimelineConfig;

  /** Current position in timeline */
  private currentIndex: number = 0;

  /**
   * Create a new timeline manager
   * @param config - Timeline configuration
   */
  constructor(config: TimelineConfig) {
    this.config = config;
  }

  /**
   * Append snapshot to timeline
   * @param snapshot - Snapshot to append
   * @param isWarmup - Whether this is a warmup snapshot
   */
  append(snapshot: Snapshot, isWarmup: boolean = false): void {
    if (isWarmup) {
      this.warmupSnapshots.push(snapshot);
      return;
    }

    // Decide whether to store as full or delta
    const compressed = this.compressSnapshot(snapshot);
    this.timeline.push(compressed);
    this.currentIndex = this.timeline.length - 1;

    // Prune old snapshots if over limit
    this.pruneIfNeeded();
  }

  /**
   * Compress snapshot (full vs delta)
   * @param snapshot - Snapshot to compress
   * @returns Compressed snapshot
   */
  private compressSnapshot(snapshot: Snapshot): CompressedSnapshot {
    if (!this.config.compressionEnabled) {
      return { type: 'full', data: snapshot };
    }

    // Every 100th snapshot is full, others are delta
    const shouldBeFull = this.timeline.length % 100 === 0;

    if (shouldBeFull || this.timeline.length === 0) {
      return { type: 'full', data: snapshot };
    }

    // Delta compression (simplified - just reference full for now)
    // In production, would compute actual deltas
    return { type: 'full', data: snapshot };
  }

  /**
   * Prune old snapshots to stay within limits
   */
  private pruneIfNeeded(): void {
    if (this.timeline.length <= this.config.maxSnapshots) {
      return;
    }

    // Keep last N snapshots
    const toRemove = this.timeline.length - this.config.maxSnapshots;
    this.timeline.splice(0, toRemove);
    this.currentIndex = Math.max(0, this.currentIndex - toRemove);
  }

  /**
   * Get snapshot at specific interval
   * @param interval - Interval number
   * @returns Snapshot or null if not found
   */
  getSnapshotAt(interval: number): Snapshot | null {
    const index = this.timeline.findIndex((s) => s.data.interval === interval);

    if (index === -1) {
      return null;
    }

    return this.reconstructSnapshot(index);
  }

  /**
   * Get current snapshot
   * @returns Current snapshot or null
   */
  getCurrentSnapshot(): Snapshot | null {
    if (this.timeline.length === 0) {
      return null;
    }

    return this.reconstructSnapshot(this.currentIndex);
  }

  /**
   * Seek to specific interval
   * @param interval - Target interval
   * @returns Snapshot at that interval or null
   */
  seek(interval: number): Snapshot | null {
    const index = this.timeline.findIndex((s) => s.data.interval === interval);

    if (index === -1) {
      return null;
    }

    this.currentIndex = index;
    return this.reconstructSnapshot(index);
  }

  /**
   * Rewind by N intervals
   * @param steps - Number of intervals to rewind (default: 1)
   * @returns Snapshot at new position or null
   */
  rewind(steps: number = 1): Snapshot | null {
    const newIndex = Math.max(0, this.currentIndex - steps);
    if (newIndex === this.currentIndex) {
      return this.getCurrentSnapshot();
    }

    this.currentIndex = newIndex;
    return this.reconstructSnapshot(newIndex);
  }

  /**
   * Fast-forward by N intervals
   * @param steps - Number of intervals to fast-forward (default: 1)
   * @returns Snapshot at new position or null
   */
  fastForward(steps: number = 1): Snapshot | null {
    const newIndex = Math.min(this.timeline.length - 1, this.currentIndex + steps);
    if (newIndex === this.currentIndex) {
      return this.getCurrentSnapshot();
    }

    this.currentIndex = newIndex;
    return this.reconstructSnapshot(newIndex);
  }

  /**
   * Reconstruct full snapshot from compressed data
   * @param index - Index in timeline
   * @returns Reconstructed snapshot
   */
  private reconstructSnapshot(index: number): Snapshot | null {
    if (index < 0 || index >= this.timeline.length) {
      return null;
    }

    const compressed = this.timeline[index]!;

    if (compressed.type === 'full') {
      return compressed.data;
    }

    // For delta: reconstruct from base + delta
    // Simplified: just return the data
    return compressed.data as unknown as Snapshot;
  }

  /**
   * Get all snapshots (reconstructed)
   * @returns Array of snapshots
   */
  getAllSnapshots(): Snapshot[] {
    return this.timeline.map((_, index) => this.reconstructSnapshot(index)!).filter(Boolean);
  }

  /**
   * Get warmup snapshots
   * @returns Array of warmup snapshots
   */
  getWarmupSnapshots(): Snapshot[] {
    return [...this.warmupSnapshots];
  }

  /**
   * Get timeline length
   * @returns Number of snapshots
   */
  length(): number {
    return this.timeline.length;
  }

  /**
   * Get current position
   * @returns Current index
   */
  getCurrentIndex(): number {
    return this.currentIndex;
  }

  /**
   * Check if at end of timeline
   * @returns true if at end
   */
  isAtEnd(): boolean {
    return this.currentIndex >= this.timeline.length - 1;
  }

  /**
   * Check if at start of timeline
   * @returns true if at start
   */
  isAtStart(): boolean {
    return this.currentIndex <= 0;
  }

  /**
   * Export timeline for persistence
   * @returns Timeline export
   */
  export() {
    return {
      snapshots: [...this.timeline],
      warmup: [...this.warmupSnapshots],
      config: { ...this.config },
    };
  }

  /**
   * Clear all snapshots
   */
  clear(): void {
    this.timeline = [];
    this.warmupSnapshots = [];
    this.currentIndex = 0;
  }

  /**
   * Get statistics about timeline
   */
  getStatistics() {
    const fullCount = this.timeline.filter((s) => s.type === 'full').length;
    const deltaCount = this.timeline.filter((s) => s.type === 'delta').length;

    return {
      totalSnapshots: this.timeline.length,
      warmupSnapshots: this.warmupSnapshots.length,
      fullSnapshots: fullCount,
      deltaSnapshots: deltaCount,
      currentIndex: this.currentIndex,
      compressionRatio: deltaCount > 0 ? deltaCount / this.timeline.length : 0,
    };
  }
}
