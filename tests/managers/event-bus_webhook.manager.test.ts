import { describe, it, expect, vi } from 'vitest';
import { InMemoryEventBus } from '../../src/managers/event-bus.manager';
import { WebhookManager, ConsoleWebhookSender } from '../../src/managers/webhook.manager';

describe('EventBus & WebhookManager', () => {
  it('émet et reçoit un événement', async () => {
    const bus = new InMemoryEventBus();
    const spy = vi.fn();
    bus.on('order.created', ev => spy(ev.payload));
    await bus.emit('order.created', { id: 'o1' });
    expect(spy).toHaveBeenCalledWith({ id: 'o1' });
  });

  it('webhook: enregistre et dispatch', async () => {
    const sender = new ConsoleWebhookSender();
    const spy = vi.spyOn(sender, 'send').mockResolvedValue({ status: 200 });
    const mgr = new WebhookManager(sender);
    const hook = mgr.register('https://example.com/hook', ['order.created']);
    await mgr.dispatch({ type: 'order.created', payload: { id: 'o1' }, createdAt: new Date() });
    expect(spy).toHaveBeenCalledTimes(1);
    mgr.unregister(hook.id);
    await mgr.dispatch({ type: 'order.created', payload: { id: 'o2' }, createdAt: new Date() });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("EventBus: off retire le handler et emit sans handlers n'échoue pas", async () => {
    const bus = new InMemoryEventBus();
    const spy = vi.fn();
    const handler = (ev: any) => spy(ev.type);
    bus.on('x', handler);
    bus.off('x', handler);
    await expect(bus.emit('x', { a: 1 })).resolves.toBeUndefined();
    expect(spy).not.toHaveBeenCalled();
  });

  it('ConsoleWebhookSender: send retourne 200 et list() expose les hooks', async () => {
    const sender = new ConsoleWebhookSender();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = await sender.send(
      { id: 'h1', url: 'https://example.com', events: ['ping'] },
      { type: 'ping', payload: { ok: true }, createdAt: new Date() }
    );
    expect(res.status).toBe(200);

    const mgr = new WebhookManager(sender);
    const h = mgr.register('https://example.com/h2', ['ping']);
    expect(mgr.list().map(x => x.id)).toContain(h.id);
    logSpy.mockRestore();
  });
});
