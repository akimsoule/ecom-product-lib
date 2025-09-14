import { describe, it, expect, beforeEach } from 'vitest';
import { InMemorySimpleTaxCalculator } from '../../src/managers/tax.manager';

describe('InMemorySimpleTaxCalculator', () => {
  let tax: InMemorySimpleTaxCalculator;

  beforeEach(() => {
    tax = new InMemorySimpleTaxCalculator();
    tax.setDefaultRule({ rate: 0.2, name: 'TVA 20%' });
    tax.setRule('FR-IDF', { rate: 0.21, name: 'IDF 21%' });
  });

  it('calcule la TVA hors taxe (includeTax=false)', () => {
    const r = tax.calculate({ amount: 100, currency: 'EUR', country: 'FR' });
    expect(r.tax).toBe(20);
    expect(r.total).toBe(120);
    expect(r.rate).toBe(0.2);
  });

  it('calcule la TVA incluse (includeTax=true)', () => {
    const r = tax.calculate({ amount: 121, currency: 'EUR', includeTax: true });
    expect(Math.round(r.tax * 100) / 100).toBe(20.17);
    expect(r.total).toBe(121);
  });

  it('priorise la région sur le pays', () => {
    const r = tax.calculate({ amount: 100, currency: 'EUR', country: 'FR', region: 'FR-IDF' });
    expect(r.rate).toBe(0.21);
    expect(r.tax).toBe(21);
    expect(r.total).toBe(121);
  });

  it('sans règle -> pas de taxe', () => {
    const empty = new InMemorySimpleTaxCalculator();
    const r = empty.calculate({ amount: 100, currency: 'EUR' });
    expect(r.tax).toBe(0);
    expect(r.total).toBe(100);
    expect(r.rate).toBe(0);
  });

  it('valide le taux [0..1]', () => {
    expect(() => tax.setRule('X', { rate: -0.1 })).toThrow('Taux de taxe invalide');
    expect(() => tax.setRule('X', { rate: 1.1 })).toThrow('Taux de taxe invalide');
  });
});
