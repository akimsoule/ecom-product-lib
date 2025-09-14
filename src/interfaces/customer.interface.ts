import { ShippingAddress } from './order.interface';

export interface CustomerPreferences {
  currency?: string;
  language?: string;
  newsletter?: boolean;
  marketing?: boolean;
}

export type { ShippingAddress };

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  addresses: ShippingAddress[];
  defaultAddressId?: string;
  preferences: CustomerPreferences;
  status: 'active' | 'inactive' | 'blocked';
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}
