import { describe, it, expect, beforeEach } from 'vitest';
import { ProductManager } from '../../src/managers/product.manager';
import { CartManager } from '../../src/managers/cart.manager';
import { OrderManager } from '../../src/managers/order.manager';
import { ShippingAddress } from '../../src/interfaces/order.interface';

describe('OrderManager', () => {
  let productManager: ProductManager;
  let cartManager: CartManager;
  let orderManager: OrderManager;
  let address: ShippingAddress;

  beforeEach(() => {
    productManager = new ProductManager();
    cartManager = new CartManager(productManager);
    orderManager = new OrderManager(cartManager);

    address = {
      id: 'addr1',
      firstName: 'John',
      lastName: 'Doe',
      address1: '1 road',
      city: 'Paris',
      state: 'IDF',
      country: 'FR',
      postalCode: '75000',
      phone: '000'
    };
  });

  it('crée une commande et met à jour les statuts', () => {
    const product = productManager.createProduct({
      name: 'T-shirt',
      slug: 't',
      description: 'desc',
      sku: 'sku',
      categories: [{ id: 'c1', name: 'C1', slug: 'c1' }],
      price: { amount: 10, currency: 'EUR' },
      images: [],
      attributes: {},
      status: 'active'
    });

    const cart = cartManager.createCart('cust');
    cartManager.addItem(cart.id, product.id, 3);

    const order = orderManager.createOrder(cart.id, 'cust', address, 'std', {
      amount: cart.total,
      currency: 'EUR',
      method: 'card'
    });

    expect(order.total).toBe(30);

    const o1 = orderManager.updateOrderStatus(order.id, 'processing');
    expect(o1.status).toBe('processing');

    const o2 = orderManager.updatePaymentStatus(order.id, 'completed');
    expect(o2.paymentStatus).toBe('completed');
    expect(o2.payment.status).toBe('completed');

    expect(orderManager.getOrder(order.id)?.id).toBe(order.id);

    const list = orderManager.listOrders('cust');
    expect(list.length).toBe(1);
  });
});

describe('OrderManager - erreurs', () => {
  let productManager: ProductManager;
  let cartManager: CartManager;
  let orderManager: OrderManager;
  let address: ShippingAddress;

  beforeEach(() => {
    productManager = new ProductManager();
    cartManager = new CartManager(productManager);
    orderManager = new OrderManager(cartManager);
    address = { id: 'a', firstName: 'f', lastName: 'l', address1: 'r', city: 'c', state: 's', country: 'co', postalCode: 'p', phone: '0' };
  });

  it('createOrder - panier inconnu', () => {
    expect(() => orderManager.createOrder('nope', 'cust', address, 'std', { amount: 0, currency: 'EUR', method: 'card' })).toThrow("Panier avec l'ID nope non trouvé");
  });

  it('updateOrderStatus - commande inconnue', () => {
    expect(() => orderManager.updateOrderStatus('nope', 'processing' as any)).toThrow("Commande avec l'ID nope non trouvée");
  });

  it('updatePaymentStatus - commande inconnue', () => {
    expect(() => orderManager.updatePaymentStatus('nope', 'completed' as any)).toThrow("Commande avec l'ID nope non trouvée");
  });
});

describe('OrderManager - list sans filtre', () => {
  let pm: ProductManager; let cm: CartManager; let om: OrderManager; let addr: ShippingAddress;
  beforeEach(() => { pm = new ProductManager(); cm = new CartManager(pm); om = new OrderManager(cm); addr = { id: 'a', firstName: 'f', lastName: 'l', address1: 'r', city: 'c', state: 's', country: 'co', postalCode: 'p', phone: '0' }; });

  it('retourne toutes les commandes', () => {
    const p = pm.createProduct({ name: 'P', slug: 'p', description: 'd', sku: 's', categories: [{ id: 'c', name: 'C', slug: 'c' }], price: { amount: 5, currency: 'EUR' }, images: [], attributes: {}, status: 'active' });
    const c1 = cm.createCart('u1'); cm.addItem(c1.id, p.id, 1); om.createOrder(c1.id, 'u1', addr, 'std', { amount: c1.total, currency: 'EUR', method: 'card' });
    const c2 = cm.createCart('u2'); cm.addItem(c2.id, p.id, 2); om.createOrder(c2.id, 'u2', addr, 'std', { amount: c2.total, currency: 'EUR', method: 'card' });
    expect(om.listOrders().length).toBe(2);
  });
});