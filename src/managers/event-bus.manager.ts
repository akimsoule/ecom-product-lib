import { Event, EventBus, EventHandler } from '../interfaces/events.interface';

export class InMemoryEventBus implements EventBus {
  private handlers = new Map<string, Set<EventHandler>>();

  on(type: string, handler: EventHandler): void {
    const set = this.handlers.get(type) || new Set<EventHandler>();
    set.add(handler);
    this.handlers.set(type, set);
  }

  off(type: string, handler: EventHandler): void {
    const set = this.handlers.get(type);
    if (set) set.delete(handler);
  }

  async emit<T = any>(type: string, payload: T): Promise<void> {
    const ev: Event<T> = { type, payload, createdAt: new Date() };
    const set = this.handlers.get(type);
    if (!set || set.size === 0) return;
    for (const h of set) {
      await h(ev);
    }
  }
}
