import { ShippingRateProvider, ShippingRequest, ShippingRate } from '../interfaces/shipping.interface';

export interface ZoneRule {
  country?: string;
  region?: string;
  postalPrefix?: string; // ex: '75' -> Paris
  service: string; // 'standard' | 'express' | ...
  currency: string;
  // paliers par poids (kg): ex [{ max: 1, amount: 5 }, { max: 5, amount: 10 }, { max: Infinity, amount: 20 }]
  tiers: Array<{ max: number; amount: number }>;
  etaDays?: number;
}

export class InMemoryShippingRateProvider implements ShippingRateProvider {
  private rules: ZoneRule[] = [];

  addRule(rule: ZoneRule) {
    // tri des paliers pour cohérence
    rule.tiers = [...rule.tiers].sort((a, b) => a.max - b.max);
    this.rules.push(rule);
  }

  getRates(req: ShippingRequest): ShippingRate[] {
    const candidates = this.rules.filter(r =>
      (!r.country || r.country === req.to.country) &&
      (!r.region || r.region === req.to.region) &&
      (!r.postalPrefix || (req.to.postalCode || '').startsWith(r.postalPrefix))
    );

    const rates: ShippingRate[] = [];
    for (const r of candidates) {
      const tier = r.tiers.find(t => req.itemsWeight <= t.max) || r.tiers[r.tiers.length - 1];
      rates.push({ service: r.service, amount: tier.amount, currency: r.currency, etaDays: r.etaDays });
    }

    // fallback: aucune règle -> aucun tarif
    return rates;
  }
}
