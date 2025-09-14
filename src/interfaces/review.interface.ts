export interface Review {
  id: string;
  productId: string;
  customerId: string;
  rating: number;
  title?: string;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  images?: string[];
  helpful: number;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}
