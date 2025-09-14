import { PaymentGateway, PaymentIntent } from '../interfaces/payment.interface';
import { IdGenerator } from '../utils/id-generator';

export class InMemoryPaymentGateway implements PaymentGateway {
  private store = new Map<string, PaymentIntent>();

  async authorize(amount: number, currency: string, metadata?: Record<string, unknown>): Promise<PaymentIntent> {
    if (amount <= 0) throw new Error('Montant invalide');
    const id = IdGenerator.generate();
    const intent: PaymentIntent = { id, amount, currency, status: 'authorized', metadata };
    this.store.set(id, intent);
    return intent;
  }

  async capture(id: string): Promise<PaymentIntent> {
    const intent = this.getOrThrow(id);
    if (intent.status !== 'authorized') throw new Error('Seul un paiement autorisé peut être capturé');
    intent.status = 'captured';
    this.store.set(id, intent);
    return intent;
  }

  async refund(id: string, _amount?: number): Promise<PaymentIntent> {
    const intent = this.getOrThrow(id);
    if (intent.status !== 'captured') throw new Error('Seul un paiement capturé peut être remboursé');
    intent.status = 'refunded';
    this.store.set(id, intent);
    return intent;
  }

  async void(id: string): Promise<PaymentIntent> {
    const intent = this.getOrThrow(id);
    if (intent.status !== 'authorized') throw new Error('Seul un paiement autorisé peut être annulé');
    intent.status = 'voided';
    this.store.set(id, intent);
    return intent;
  }

  get(id: string): PaymentIntent | undefined {
    return this.store.get(id);
  }

  private getOrThrow(id: string): PaymentIntent {
    const i = this.store.get(id);
    if (!i) throw new Error(`Paiement ${id} introuvable`);
    return i;
  }
}
