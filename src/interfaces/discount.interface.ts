export type DiscountType = 'percentage' | 'fixed' | 'buy_x_get_y';

export interface DiscountCondition {
  minAmount?: number;
  minQuantity?: number;
  productIds?: string[];
  categoryIds?: string[];
  customerIds?: string[];
  startDate?: Date;
  endDate?: Date;
}

export interface Discount {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  conditions: DiscountCondition;
  usageLimit?: number;
  usageCount: number;
  status: 'active' | 'inactive' | 'expired';
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}
