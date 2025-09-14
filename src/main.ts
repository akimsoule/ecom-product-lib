import {
  ProductManager,
  CartManager,
  OrderManager,
  DiscountManager,
  ReviewManager,
  CustomerManager,
  ProductCategory,
  ShippingAddress,
  MailManager,
  ConsoleMailTransport,
  InMemorySimpleTaxCalculator,
  InMemoryShippingRateProvider,
  InMemoryPaymentGateway,
  InMemoryEventBus,
  WebhookManager,
  ConsoleWebhookSender,
} from './index';

async function run() {
  // Initialisation des managers de domaine
  const productManager = new ProductManager();
  const cartManager = new CartManager(productManager);
  const orderManager = new OrderManager(cartManager);
  const discountManager = new DiscountManager();
  const reviewManager = new ReviewManager();
  const customerManager = new CustomerManager();

  // Services annexes (mail, taxes, shipping, paiement, events/webhooks)
  const mail = new MailManager();
  mail.setTransport(new ConsoleMailTransport());
  const tax = new InMemorySimpleTaxCalculator();
  tax.setDefaultRule({ rate: 0.2, name: 'TVA' }); // 20%
  const shipping = new InMemoryShippingRateProvider();
  shipping.addRule({ country: 'FR', service: 'standard', currency: 'EUR', tiers: [{ max: 5, amount: 6 }, { max: Infinity as any, amount: 10 }], etaDays: 3 });
  shipping.addRule({ country: 'FR', region: 'IDF', service: 'express', currency: 'EUR', tiers: [{ max: 2, amount: 12 }, { max: Infinity as any, amount: 20 }], etaDays: 1 });
  const payments = new InMemoryPaymentGateway();
  const bus = new InMemoryEventBus();
  const webhooks = new WebhookManager(new ConsoleWebhookSender());

  // Abonnements d'événements
  bus.on('order.created', (ev) => {
    // eslint-disable-next-line no-console
    console.log('[EVENT] order.created', ev.payload);
  });
  const hook = webhooks.register('https://example.com/webhook', ['order.created']);

  // 1) Catégorie et produit
  const categoryVetements: ProductCategory = { id: 'cat1', name: 'Vêtements', slug: 'vetements' };
  const tshirt = productManager.createProduct({
    name: 'T-shirt Premium',
    slug: 't-shirt-premium',
    description: 'T-shirt en coton bio de haute qualité',
    sku: 'TS001',
    categories: [categoryVetements],
    price: { amount: 29.99, currency: 'EUR' },
    images: [{ id: 'img1', url: 'https://example.com/images/tshirt.jpg', alt: 'T-shirt Premium blanc', position: 1 }],
    attributes: { color: 'Blanc', size: 'M', material: '100% coton bio' },
    status: 'active',
  });

  // 2) Client + adresse par défaut
  const customer = customerManager.createCustomer('jean.dupont@example.com', 'Jean', 'Dupont', '+33612345678', {
    currency: 'EUR',
    language: 'fr',
    newsletter: true,
  });
  const address: Omit<ShippingAddress, 'id'> = {
    firstName: 'Jean', lastName: 'Dupont', address1: '123 Rue de la Paix', city: 'Paris', state: 'Île-de-France', country: 'France', postalCode: '75001', phone: '+33612345678',
  };
  const updatedCustomer = customerManager.addAddress(customer.id, address);
  customerManager.setDefaultAddress(customer.id, updatedCustomer.addresses[0].id);

  // 3) Panier + ajout d’articles
  const cart = cartManager.createCart(customer.id);
  cartManager.addItem(cart.id, tshirt.id, 2);

  // 4) Remise
  discountManager.createDiscount('BIENVENUE', 'percentage', 10, { minAmount: 50, startDate: new Date(), endDate: new Date(2025, 11, 31) });
  if (discountManager.validateDiscount('BIENVENUE', cart, customer.id)) {
    const discountAmount = discountManager.applyDiscount('BIENVENUE', cart, customer.id);
    // eslint-disable-next-line no-console
    console.log(`[DISCOUNT] BIENVENUE -> -${discountAmount} EUR`);
  }

  // 5) Taxes (calcul sur le montant du panier)
  const taxResult = tax.calculate({ amount: cart.total, currency: 'EUR', country: 'FR', region: 'IDF', includeTax: false });

  // 6) Livraison (sélection d’un tarif)
  const itemsWeight = 2 * 0.2; // 200g par t-shirt (exemple)
  const rates = shipping.getRates({ from: { country: 'FR' }, to: { country: 'FR', region: 'IDF', postalCode: '75001' }, itemsWeight });
  const chosen = rates.find(r => r.service === 'standard') || rates[0];

  // 7) Paiement (authorize -> capture)
  const grandTotal = taxResult.total + (chosen?.amount || 0);
  const auth = await payments.authorize(Math.round(grandTotal * 100) / 100, 'EUR', { orderPreview: true });
  const captured = await payments.capture(auth.id);

  // 8) Commande
  const order = orderManager.createOrder(
    cart.id,
    customer.id,
    updatedCustomer.addresses[0],
    chosen?.service || 'standard',
    { amount: grandTotal, currency: 'EUR', method: 'card' },
  );
  orderManager.updateOrderStatus(order.id, 'processing');
  orderManager.updatePaymentStatus(order.id, 'completed');

  // 9) Events + Webhooks
  await bus.emit('order.created', { id: order.id, total: grandTotal });
  await webhooks.dispatch({ type: 'order.created', payload: { id: order.id, total: grandTotal }, createdAt: new Date() });
  webhooks.unregister(hook.id);

  // 10) Mailing (confirmation de commande)
  mail.registerTemplate({ id: 'order_confirmation', subject: 'Commande {{order.id}} confirmée', text: 'Total: {{order.total}} EUR' });
  await mail.sendTemplate('order_confirmation', { order: { id: order.id, total: grandTotal.toFixed(2) } }, { to: [customer.email] });

  // 11) Avis client
  const review = reviewManager.createReview(tshirt.id, customer.id, 5, 'Excellent produit, très confortable et belle qualité !', 'Parfait !', ['https://example.com/images/review1.jpg']);
  reviewManager.verifyReview(review.id);
  reviewManager.updateReviewStatus(review.id, 'approved');

  // Résumé
  // eslint-disable-next-line no-console
  console.log('[SUMMARY]', {
    cart: cartManager.getCart(cart.id),
    tax: taxResult,
    shipping: chosen,
    payment: captured,
    order: orderManager.getOrder(order.id),
    rating: reviewManager.calculateProductRating(tshirt.id),
  });
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Erreur dans la démonstration:', err);
  process.exit(1);
});
