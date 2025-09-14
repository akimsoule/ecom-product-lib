import { Event, Webhook, WebhookSender } from '../interfaces/events.interface';
import { IdGenerator } from '../utils/id-generator';

export class ConsoleWebhookSender implements WebhookSender {
  async send(webhook: Webhook, event: Event): Promise<{ status: number }> {
    // eslint-disable-next-line no-console
    console.log('[WEBHOOK]', webhook.url, event.type, JSON.stringify(event.payload));
    return { status: 200 };
  }
}

export class WebhookManager {
  private hooks = new Map<string, Webhook>();
  constructor(private sender: WebhookSender = new ConsoleWebhookSender()) {}

  register(url: string, events: string[], secret?: string, headers?: Record<string, string>): Webhook {
    const id = IdGenerator.generate();
    const hook: Webhook = { id, url, secret, events, headers };
    this.hooks.set(id, hook);
    return hook;
  }

  unregister(id: string) {
    this.hooks.delete(id);
  }

  list(): Webhook[] {
    return Array.from(this.hooks.values());
  }

  async dispatch(event: Event) {
    const targets = Array.from(this.hooks.values()).filter(h => h.events.includes(event.type));
    for (const h of targets) {
      await this.sender.send(h, event);
    }
  }
}
