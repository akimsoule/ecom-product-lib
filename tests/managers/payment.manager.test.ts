import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryPaymentGateway } from '../../src/managers/payment.manager';

describe('InMemoryPaymentGateway', () => {
  let gw: InMemoryPaymentGateway;

  beforeEach(() => {
    gw = new InMemoryPaymentGateway();
  });

  it('authorize -> capture -> refund', async () => {
    const a = await gw.authorize(100, 'EUR');
    expect(a.status).toBe('authorized');
    const c = await gw.capture(a.id);
    expect(c.status).toBe('captured');
    const r = await gw.refund(c.id);
    expect(r.status).toBe('refunded');
  });

  it('authorize -> void', async () => {
    const a = await gw.authorize(50, 'EUR');
    const v = await gw.void(a.id);
    expect(v.status).toBe('voided');
  });

  it('erreurs de transitions invalides', async () => {
    await expect(gw.authorize(0, 'EUR')).rejects.toThrow('Montant invalide');
    const a = await gw.authorize(10, 'EUR');
    await expect(gw.refund(a.id)).rejects.toThrow('Seul un paiement capturé peut être remboursé');
    await expect(gw.capture(a.id)).resolves.toBeDefined();
    await expect(gw.capture(a.id)).rejects.toThrow('Seul un paiement autorisé peut être capturé');
    const v = await gw.authorize(5, 'EUR');
    await expect(gw.capture(v.id)).resolves.toBeDefined();
    await expect(gw.void(v.id)).rejects.toThrow('Seul un paiement autorisé peut être annulé');
    await expect(gw.capture('unknown')).rejects.toThrow('Paiement unknown introuvable');
  });

  it('get() retourne undefined pour un id inconnu', () => {
    expect(gw.get('missing')).toBeUndefined();
  });
});
