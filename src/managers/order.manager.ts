import { Order, OrderStatus, PaymentStatus, ShippingAddress, OrderPayment } from '../interfaces/order.interface';
import { IdGenerator } from '../utils/id-generator';
import { CartManager } from './cart.manager';

export class OrderManager {
  private orders: Map<string, Order>;
  private cartManager: CartManager;

  constructor(cartManager: CartManager) {
    this.orders = new Map();
    this.cartManager = cartManager;
  }

  createOrder(
    cartId: string,
    customerId: string,
    shippingAddress: ShippingAddress,
    shippingMethod: string,
    payment: Omit<OrderPayment, 'id' | 'status'>
  ): Order {
    const cart = this.cartManager.getCart(cartId);
    if (!cart) {
      throw new Error(`Panier avec l'ID ${cartId} non trouvé`);
    }

    const id = this.generateId();
    const now = new Date();

    const order: Order = {
      id,
      customerId,
      cart,
      status: 'pending',
      paymentStatus: 'pending',
      payment: {
        ...payment,
        id: this.generateId(),
        status: 'pending'
      },
      shippingAddress,
      shippingMethod,
      shippingCost: 0, // À calculer selon la méthode d'expédition
      subtotal: cart.subtotal,
      discount: cart.discount || 0,
      tax: cart.tax || 0,
      total: cart.total,
      createdAt: now,
      updatedAt: now
    };

    this.orders.set(id, order);
    return order;
  }

  updateOrderStatus(orderId: string, status: OrderStatus): Order {
    const order = this.getOrder(orderId);
    if (!order) {
      throw new Error(`Commande avec l'ID ${orderId} non trouvée`);
    }

    order.status = status;
    order.updatedAt = new Date();
    this.orders.set(orderId, order);
    return order;
  }

  updatePaymentStatus(orderId: string, status: PaymentStatus): Order {
    const order = this.getOrder(orderId);
    if (!order) {
      throw new Error(`Commande avec l'ID ${orderId} non trouvée`);
    }

    order.paymentStatus = status;
    order.payment.status = status;
    order.updatedAt = new Date();
    this.orders.set(orderId, order);
    return order;
  }

  getOrder(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  listOrders(customerId?: string): Order[] {
    const orders = Array.from(this.orders.values());
    return customerId 
      ? orders.filter(order => order.customerId === customerId)
      : orders;
  }

  private generateId(): string {
    return IdGenerator.generate();
  }
}
