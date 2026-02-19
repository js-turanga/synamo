import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from '../../src/engine/EventEmitter';

describe('EventEmitter', () => {
  let emitter: EventEmitter;

  beforeEach(() => {
    emitter = new EventEmitter();
  });

  describe('on/off', () => {
    it('should register event listener', () => {
      const listener = vi.fn();
      emitter.on('start', listener);

      expect(emitter.listenerCount('start')).toBe(1);
    });

    it('should register multiple listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('start', listener1);
      emitter.on('start', listener2);

      expect(emitter.listenerCount('start')).toBe(2);
    });

    it('should remove specific listener', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('start', listener1);
      emitter.on('start', listener2);
      emitter.off('start', listener1);

      expect(emitter.listenerCount('start')).toBe(1);
    });

    it('should handle removing non-existent listener', () => {
      const listener = vi.fn();
      emitter.off('start', listener); // Should not throw
    });
  });

  describe('emit', () => {
    it('should call listener with data', async () => {
      const listener = vi.fn();
      emitter.on('start', listener);

      await emitter.emit('start', { test: 'data' });

      expect(listener).toHaveBeenCalledWith({ test: 'data' });
    });

    it('should call all listeners', async () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('start', listener1);
      emitter.on('start', listener2);

      await emitter.emit('start');

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });

    it('should handle async listeners', async () => {
      const asyncListener = vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });

      emitter.on('start', asyncListener);
      await emitter.emit('start');

      expect(asyncListener).toHaveBeenCalled();
    });

    it('should isolate listener errors', async () => {
      const goodListener = vi.fn();
      const badListener = vi.fn(() => {
        throw new Error('Listener error');
      });

      emitter.on('start', badListener);
      emitter.on('start', goodListener);

      await emitter.emit('start'); // Should not throw

      expect(badListener).toHaveBeenCalled();
      expect(goodListener).toHaveBeenCalled();
    });

    it('should call error handler on listener failure', async () => {
      const errorHandler = vi.fn();
      const badListener = vi.fn(() => {
        throw new Error('Test error');
      });

      emitter.onError(errorHandler);
      emitter.on('start', badListener);

      await emitter.emit('start');

      expect(errorHandler).toHaveBeenCalled();
      expect(errorHandler.mock.calls[0]?.[0]).toBeInstanceOf(Error);
      expect(errorHandler.mock.calls[0]?.[1]).toBe('start');
    });

    it('should do nothing when no listeners', async () => {
      await emitter.emit('start'); // Should not throw
    });
  });

  describe('removeAllListeners', () => {
    it('should remove all listeners for event', () => {
      emitter.on('start', vi.fn());
      emitter.on('start', vi.fn());
      emitter.on('pause', vi.fn());

      emitter.removeAllListeners('start');

      expect(emitter.listenerCount('start')).toBe(0);
      expect(emitter.listenerCount('pause')).toBe(1);
    });

    it('should remove all listeners for all events', () => {
      emitter.on('start', vi.fn());
      emitter.on('pause', vi.fn());
      emitter.on('stop', vi.fn());

      emitter.removeAllListeners();

      expect(emitter.listenerCount('start')).toBe(0);
      expect(emitter.listenerCount('pause')).toBe(0);
      expect(emitter.listenerCount('stop')).toBe(0);
    });
  });

  describe('utility methods', () => {
    it('should return event names', () => {
      emitter.on('start', vi.fn());
      emitter.on('pause', vi.fn());

      const names = emitter.eventNames();
      expect(names).toContain('start');
      expect(names).toContain('pause');
    });

    it('should check if has listeners', () => {
      expect(emitter.hasListeners('start')).toBe(false);

      emitter.on('start', vi.fn());
      expect(emitter.hasListeners('start')).toBe(true);
    });
  });
});
