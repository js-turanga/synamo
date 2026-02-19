export class FIFOStrategy {
    sort(_entities) {
    }
    getType() {
        return 'FIFO';
    }
}
export class LIFOStrategy {
    sort(entities) {
        entities.reverse();
    }
    getType() {
        return 'LIFO';
    }
}
export class HPFStrategy {
    sort(entities) {
        entities.sort((a, b) => {
            if (b.priority !== a.priority) {
                return b.priority - a.priority;
            }
            return a.stats.createdAt - b.stats.createdAt;
        });
    }
    getType() {
        return 'HPF';
    }
}
export class LPFStrategy {
    sort(entities) {
        entities.sort((a, b) => {
            if (a.priority !== b.priority) {
                return a.priority - b.priority;
            }
            return a.stats.createdAt - b.stats.createdAt;
        });
    }
    getType() {
        return 'LPF';
    }
}
export class SJFStrategy {
    sort(entities) {
        entities.sort((a, b) => {
            if (a.complexity !== b.complexity) {
                return a.complexity - b.complexity;
            }
            return a.stats.createdAt - b.stats.createdAt;
        });
    }
    getType() {
        return 'SJF';
    }
}
export class EDDStrategy {
    sort(entities) {
        entities.sort((a, b) => {
            const dueDateA = a.attributes.dueDate ?? Infinity;
            const dueDateB = b.attributes.dueDate ?? Infinity;
            if (dueDateA !== dueDateB) {
                return dueDateA - dueDateB;
            }
            return a.stats.createdAt - b.stats.createdAt;
        });
    }
    getType() {
        return 'EDD';
    }
}
export function createQueueStrategy(type) {
    switch (type) {
        case 'FIFO':
            return new FIFOStrategy();
        case 'LIFO':
            return new LIFOStrategy();
        case 'HPF':
            return new HPFStrategy();
        case 'LPF':
            return new LPFStrategy();
        case 'SJF':
            return new SJFStrategy();
        case 'EDD':
            return new EDDStrategy();
        default:
            throw new Error(`Unknown queue strategy: ${type}`);
    }
}
