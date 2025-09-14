export interface Package {
  weight: number; // kg
  volume?: number; // m^3
}

export interface AddressLike {
  country: string;
  region?: string;
  postalCode?: string;
}

export interface ShippingRequest {
  from: AddressLike;
  to: AddressLike;
  itemsWeight: number; // kg total
  package?: Package;
}

export interface ShippingRate {
  service: string; // ex: 'standard', 'express'
  amount: number;
  currency: string;
  etaDays?: number;
}

export interface ShippingRateProvider {
  getRates(request: ShippingRequest): ShippingRate[];
}
