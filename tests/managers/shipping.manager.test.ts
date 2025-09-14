import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryShippingRateProvider } from '../../src/managers/shipping.manager';

describe('InMemoryShippingRateProvider', () => {
  let provider: InMemoryShippingRateProvider;

  beforeEach(() => {
    provider = new InMemoryShippingRateProvider();
    provider.addRule({
      country: 'FR',
      service: 'standard',
      currency: 'EUR',
      tiers: [ { max: 1, amount: 5 }, { max: 5, amount: 10 }, { max: Infinity, amount: 20 } ],
      etaDays: 3,
    });
    provider.addRule({
      country: 'FR',
      region: 'IDF',
      service: 'express',
      currency: 'EUR',
      tiers: [ { max: 2, amount: 12 }, { max: Infinity, amount: 25 } ],
      etaDays: 1,
    });
  });

  it('retourne les tarifs par paliers de poids', () => {
    const rates = provider.getRates({
      from: { country: 'FR' },
      to: { country: 'FR' },
      itemsWeight: 0.5,
    });
    expect(rates.find(r => r.service === 'standard')!.amount).toBe(5);
  });

  it('prend en compte la région et express', () => {
    const rates = provider.getRates({
      from: { country: 'FR' },
      to: { country: 'FR', region: 'IDF' },
      itemsWeight: 1.5,
    });
    expect(rates.find(r => r.service === 'express')!.amount).toBe(12);
  });

  it('aucune règle -> aucun tarif', () => {
    const empty = new InMemoryShippingRateProvider();
    const rates = empty.getRates({ from: { country: 'FR' }, to: { country: 'FR' }, itemsWeight: 2 });
    expect(rates).toEqual([]);
  });

  it('utilise le dernier palier quand supérieur au max', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ country: 'FR', service: 'std', currency: 'EUR', tiers: [ { max: 1, amount: 3 }, { max: 3, amount: 6 } ] });
    const rates = p.getRates({ from: { country: 'FR' }, to: { country: 'FR' }, itemsWeight: 10 });
    expect(rates[0].amount).toBe(6);
  });

  it('filtre par préfixe postal', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ country: 'FR', postalPrefix: '75', service: 'paris', currency: 'EUR', tiers: [ { max: 5, amount: 7 } ] });
    const yes = p.getRates({ from: { country: 'FR' }, to: { country: 'FR', postalCode: '75001' }, itemsWeight: 1 });
    const no = p.getRates({ from: { country: 'FR' }, to: { country: 'FR', postalCode: '69001' }, itemsWeight: 1 });
    expect(yes.length).toBe(1);
    expect(no.length).toBe(0);
  });

  it('règle globale sans country/region/postalPrefix', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ service: 'global', currency: 'EUR', tiers: [ { max: 2, amount: 4 } ] });
    const rates = p.getRates({ from: { country: 'DE' }, to: { country: 'DE' }, itemsWeight: 1 });
    expect(rates.find(r => r.service === 'global')!.amount).toBe(4);
  });

  it('exclut une règle par pays différent', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ country: 'DE', service: 'de-only', currency: 'EUR', tiers: [ { max: 10, amount: 9 } ] });
    const rates = p.getRates({ from: { country: 'FR' }, to: { country: 'FR' }, itemsWeight: 1 });
    expect(rates.some(r => r.service === 'de-only')).toBe(false);
  });

  it('exclut une règle par région différente', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ country: 'FR', region: 'IDF', service: 'idf-only', currency: 'EUR', tiers: [ { max: 10, amount: 9 } ] });
    const rates = p.getRates({ from: { country: 'FR' }, to: { country: 'FR', region: 'NAQ' }, itemsWeight: 1 });
    expect(rates.some(r => r.service === 'idf-only')).toBe(false);
  });

  it('exclut une règle par postalPrefix sans postalCode', () => {
    const p = new InMemoryShippingRateProvider();
    p.addRule({ country: 'FR', postalPrefix: '75', service: 'paris-only', currency: 'EUR', tiers: [ { max: 2, amount: 5 } ] });
    const rates = p.getRates({ from: { country: 'FR' }, to: { country: 'FR' }, itemsWeight: 1 });
    expect(rates.length).toBe(0);
  });
});
