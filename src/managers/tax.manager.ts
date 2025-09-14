import { TaxCalculator, TaxRequest, TaxResult } from '../interfaces/tax.interface';

export type TaxRuleKey = string; // ex: 'FR', 'FR-IDF', 'DEFAULT'

export interface TaxRule {
  rate: number; // 0..1 (ex: 0.2 pour 20%)
  name?: string;
}

export class InMemorySimpleTaxCalculator implements TaxCalculator {
  private rules = new Map<TaxRuleKey, TaxRule>();
  private defaultKey: TaxRuleKey = 'DEFAULT';

  setRule(key: TaxRuleKey, rule: TaxRule) {
    if (rule.rate < 0 || rule.rate > 1) throw new Error('Taux de taxe invalide');
    this.rules.set(key, rule);
  }

  setDefaultRule(rule: TaxRule) {
    this.setRule(this.defaultKey, rule);
  }

  calculate(req: TaxRequest): TaxResult {
    const key = req.region || req.country || this.defaultKey;
    const rule = this.rules.get(key) || this.rules.get(this.defaultKey);
    if (!rule) {
      // pas de règle: pas de taxe
      return { tax: 0, total: req.amount, rate: 0 };
    }

    const rate = rule.rate;
    if (req.includeTax) {
      const base = req.amount / (1 + rate);
      const tax = req.amount - base;
      return { tax, total: req.amount, rate };
    }
    const tax = req.amount * rate;
    const total = req.amount + tax;
    return { tax, total, rate };
  }
}
