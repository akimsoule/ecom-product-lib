import { Product, ProductVariant } from './product.interface';

export interface CartItem {
  id: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface Cart {
  id: string;
  customerId?: string;
  items: CartItem[];
  subtotal: number;
  discount?: number;
  tax?: number;
  total: number;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}
