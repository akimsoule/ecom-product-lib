export interface TaxRequest {
  amount: number; // montant d'entrée (net si includeTax=false, TTC si includeTax=true)
  currency: string;
  country?: string; // ex: 'FR'
  region?: string;  // ex: 'FR-IDF' ou code interne
  includeTax?: boolean; // si true, amount inclut déjà la taxe
}

export interface TaxLine {
  name?: string;
  rate: number; // 0..1
  amount: number; // montant de taxe pour cette ligne
}

export interface TaxResult {
  tax: number;   // montant de taxe total
  total: number; // total TTC
  breakdown?: TaxLine[];
  rate?: number; // taux effectif appliqué si simple
}

export interface TaxCalculator {
  calculate(request: TaxRequest): TaxResult;
}
