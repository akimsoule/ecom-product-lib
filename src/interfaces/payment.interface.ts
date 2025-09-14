export type PaymentIntentStatus = 'authorized' | 'captured' | 'refunded' | 'voided' | 'failed';

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: PaymentIntentStatus;
  metadata?: Record<string, unknown>;
}

export interface PaymentGateway {
  authorize(amount: number, currency: string, metadata?: Record<string, unknown>): Promise<PaymentIntent>;
  capture(id: string): Promise<PaymentIntent>;
  refund(id: string, amount?: number): Promise<PaymentIntent>;
  void(id: string): Promise<PaymentIntent>;
  get(id: string): PaymentIntent | undefined;
}
