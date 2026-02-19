export class EventEmitter {
    listeners = new Map();
    errorHandler;
    on(event, listener) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(listener);
    }
    off(event, listener) {
        const eventListeners = this.listeners.get(event);
        if (eventListeners) {
            eventListeners.delete(listener);
        }
    }
    removeAllListeners(event) {
        if (event) {
            this.listeners.delete(event);
        }
        else {
            this.listeners.clear();
        }
    }
    async emit(event, data) {
        const eventListeners = this.listeners.get(event);
        if (!eventListeners || eventListeners.size === 0) {
            return;
        }
        const promises = [];
        for (const listener of eventListeners) {
            const promise = Promise.resolve()
                .then(() => listener(data))
                .catch((error) => {
                if (this.errorHandler) {
                    this.errorHandler(error, event);
                }
                else {
                    console.error(`Error in ${event} listener:`, error);
                }
            });
            promises.push(promise);
        }
        await Promise.all(promises);
    }
    onError(handler) {
        this.errorHandler = handler;
    }
    listenerCount(event) {
        return this.listeners.get(event)?.size ?? 0;
    }
    eventNames() {
        return Array.from(this.listeners.keys());
    }
    hasListeners(event) {
        const listeners = this.listeners.get(event);
        return listeners !== undefined && listeners.size > 0;
    }
}
