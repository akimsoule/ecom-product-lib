export interface Price {
  amount: number;
  currency: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  price: Price;
  attributes: Record<string, string>;
  stockLevel: number;
}

export interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  position: number;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  parent?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  sku: string;
  categories: ProductCategory[];
  price: Price;
  compareAtPrice?: Price;
  variants?: ProductVariant[];
  images: ProductImage[];
  attributes: Record<string, string>;
  status: 'active' | 'draft' | 'archived';
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}
