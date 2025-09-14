export interface Event<T = any> {
  type: string;
  payload: T;
  createdAt: Date;
}

export type EventHandler = (event: Event) => void | Promise<void>;

export interface EventBus {
  on(type: string, handler: EventHandler): void;
  off(type: string, handler: EventHandler): void;
  emit<T = any>(type: string, payload: T): Promise<void>;
}

export interface Webhook {
  id: string;
  url: string;
  secret?: string;
  events: string[]; // liste d’événements souscrits
  headers?: Record<string, string>;
}

export interface WebhookSender {
  send(webhook: Webhook, event: Event): Promise<{ status: number }>;
}
