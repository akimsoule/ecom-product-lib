# ecom-product-lib

Une bibliothèque TypeScript complète pour la gestion e-commerce: produits, panier, commandes, remises, avis, clients, mailing, taxes, livraison, paiement, events et webhooks. Testée à 100% avec Vitest.

## Installation

```bash
npm install ecom-product-lib
```

## Fonctionnalités

- Produits: CRUD, variantes, catégories, images, attributs, métadonnées, filtrage, stock, prix/devise
- Panier: ajout/suppression/mise à jour des items (avec variantes), totaux, remises, taxes, contrôle de stock
- Commandes: création depuis un panier, mise à jour des statuts (commande/paiement), options de livraison
- Remises: codes promo (pourcentage/montant), validation des conditions (montant minimum, dates, client)
- Avis: création, modération (pending/approved/rejected), « helpful », vérification d’achat, note moyenne par produit
- Clients: création, préférences, gestion d’adresses et adresse par défaut
- Mailing: envoi via transports (InMemory/Console), templates {{variable}} avec mode strict/non‑strict
- Taxes: calcul simple par région/pays (InMemorySimpleTaxCalculator), prise en charge TTC/HT
- Livraison: provider en mémoire par zones, services, paliers de poids
- Paiement: passerelle en mémoire avec authorize/capture/refund/void
- Events & Webhooks: bus d’événements en mémoire et envoi webhooks (console)
- IDs déterministes via un générateur centralisé
- 100% de couverture de tests (Vitest)

Tous les types et gestionnaires sont exportés depuis `ecom-product-lib` (voir `src/index.ts`).

## Utilisation rapide (produits)

```typescript
import { ProductManager, type Product } from 'ecom-product-lib';

const productManager = new ProductManager();

const newProduct = productManager.createProduct({
  name: 'T-shirt',
  slug: 't-shirt',
  description: 'Un t-shirt confortable',
  sku: 'TS001',
  categories: [{ id: 'cat1', name: 'Vêtements', slug: 'vetements' }],
  price: { amount: 29.99, currency: 'EUR' },
  images: [],
  attributes: { size: 'M', color: 'Blue' },
  status: 'active',
});

productManager.updateProduct(newProduct.id, {
  price: { amount: 24.99, currency: 'EUR' },
});

const product = productManager.getProduct(newProduct.id);

const products = productManager.listProducts({
  category: 'cat1',
  status: 'active',
  minPrice: 20,
  maxPrice: 30,
});

productManager.updateStock(newProduct.id, -1);
const inStock = productManager.checkStock(newProduct.id, 1);
```

## Exemple complet (end‑to‑end)

```typescript
import {
  ProductManager,
  CartManager,
  OrderManager,
  DiscountManager,
  ReviewManager,
  CustomerManager,
  type ProductCategory,
  type ShippingAddress,
} from 'ecom-product-lib';

// Initialisation
const productManager = new ProductManager();
const cartManager = new CartManager(productManager);
const orderManager = new OrderManager(cartManager);
const discountManager = new DiscountManager();
const reviewManager = new ReviewManager();
const customerManager = new CustomerManager();

// 1) Catégorie et produit
const category: ProductCategory = { id: 'cat1', name: 'Vêtements', slug: 'vetements' };
const tshirt = productManager.createProduct({
  name: 'T-shirt Premium',
  slug: 't-shirt-premium',
  description: 'Coton bio de haute qualité',
  sku: 'TS001',
  categories: [category],
  price: { amount: 29.99, currency: 'EUR' },
  images: [{ id: 'img1', url: 'https://example.com/tshirt.jpg', alt: 'T-shirt Premium', position: 1 }],
  attributes: { color: 'Blanc', size: 'M' },
  status: 'active',
});

// 2) Client + adresse par défaut
const customer = customerManager.createCustomer('jean.dupont@example.com', 'Jean', 'Dupont', '+33612345678', {
  currency: 'EUR',
  language: 'fr',
  newsletter: true,
});
const address: Omit<ShippingAddress, 'id'> = {
  firstName: 'Jean', lastName: 'Dupont', address1: '123 Rue de la Paix',
  city: 'Paris', state: 'Île-de-France', country: 'France', postalCode: '75001', phone: '+33612345678',
};
const updatedCustomer = customerManager.addAddress(customer.id, address);
customerManager.setDefaultAddress(customer.id, updatedCustomer.addresses[0].id);

// 3) Panier + ajout d’articles
const cart = cartManager.createCart(customer.id);
cartManager.addItem(cart.id, tshirt.id, 2);

// 4) Remise
discountManager.createDiscount('BIENVENUE', 'percentage', 10, {
  minAmount: 50,
  startDate: new Date(),
  endDate: new Date(2025, 11, 31),
});
if (discountManager.validateDiscount('BIENVENUE', cart, customer.id)) {
  discountManager.applyDiscount('BIENVENUE', cart, customer.id);
}

// 5) Commande
const order = orderManager.createOrder(
  cart.id,
  customer.id,
  updatedCustomer.addresses[0],
  'standard',
  { amount: cart.total, currency: 'EUR', method: 'card' },
);
orderManager.updateOrderStatus(order.id, 'processing');
orderManager.updatePaymentStatus(order.id, 'completed');

// 6) Avis produit (+ vérification + approbation)
const review = reviewManager.createReview(
  tshirt.id,
  customer.id,
  5,
  'Excellent produit, très confortable et belle qualité !',
  'Parfait !',
  ['https://example.com/review.jpg'],
);
reviewManager.verifyReview(review.id);
reviewManager.updateReviewStatus(review.id, 'approved');
const rating = reviewManager.calculateProductRating(tshirt.id);

// Résumé
console.log({
  product: tshirt,
  customer: customerManager.getCustomer(customer.id),
  cart: cartManager.getCart(cart.id),
  order: orderManager.getOrder(order.id),
  review: reviewManager.getReview(review.id),
  productRating: rating,
});
```

## Démonstration CLI (main.ts)

Un script de démonstration complet est fourni dans `src/main.ts`. Il enchaîne: produits -> panier -> remise -> taxes -> livraison -> paiement -> events/webhooks -> mailing -> avis.

Exécuter en local:

```bash
npm run build
npm run start
```

Sortie attendue (extrait):

```
[DISCOUNT] BIENVENUE -> -X EUR
[EVENT] order.created { id: '...', total: ... }
[WEBHOOK] https://example.com/webhook order.created {...}
[MAIL] { ... }
[SUMMARY] { cart: ..., tax: ..., shipping: ..., payment: ..., order: ..., rating: ... }
```

## Mailing (exemples)

```typescript
import {
  MailManager,
  ConsoleMailTransport,
} from 'ecom-product-lib';

// 1) Transport par défaut (InMemory) et envoi simple
const mail = new MailManager();
await mail.send({
  to: ['user@example.com'],
  subject: 'Bienvenue',
  text: 'Merci pour votre inscription!',
});

// 2) Templates: rendu {{variable}} (non-strict -> variables manquantes remplacées par vide)
mail.registerTemplate({
  id: 'welcome',
  subject: 'Bonjour {{user.firstName}}',
  text: 'Nous sommes ravis de vous voir, {{user.lastName}}',
});
await mail.sendTemplate(
  'welcome',
  { user: { firstName: 'Jean' } }, // lastName manquant
  { to: ['user@example.com'], strict: false }
);
// Sujet: Bonjour Jean | Texte: "Nous sommes ravis de vous voir, "

// 3) Mode strict: lève une erreur si une variable est manquante
mail.registerTemplate({ id: 'reset', subject: 'Code: {{code}}', text: 'Votre code: {{code}}' });
try {
  await mail.sendTemplate('reset', {}, { to: ['user@example.com'], strict: true });
} catch (e) {
  // e.message contient "Variable de template manquante: code"
}

// 4) Changer de transport (Console) pour logger les mails
mail.setTransport(new ConsoleMailTransport());
await mail.send({
  to: ['user@example.com'],
  subject: 'Test',
  html: '<b>Hello</b>',
});
```

## Taxes (règles simples)

```typescript
import { InMemorySimpleTaxCalculator } from 'ecom-product-lib';

const tax = new InMemorySimpleTaxCalculator();
tax.setDefaultRule({ rate: 0.2, name: 'TVA' }); // 20%
const res = tax.calculate({ amount: 100, currency: 'EUR', country: 'FR', includeTax: false });
// res.total = 120, res.tax = 20
```

## Livraison (zones et paliers)

```typescript
import { InMemoryShippingRateProvider } from 'ecom-product-lib';

const shipping = new InMemoryShippingRateProvider();
shipping.addRule({ country: 'FR', service: 'standard', currency: 'EUR', tiers: [{ max: 1, amount: 5 }, { max: Infinity as any, amount: 10 }] });
const rates = shipping.getRates({ from: { country: 'FR' }, to: { country: 'FR', region: 'IDF', postalCode: '75001' }, itemsWeight: 0.8 });
```

## Paiement (in-memory)

```typescript
import { InMemoryPaymentGateway } from 'ecom-product-lib';

const gw = new InMemoryPaymentGateway();
const auth = await gw.authorize(42.5, 'EUR');
const captured = await gw.capture(auth.id);
```

## Events & Webhooks

```typescript
import { InMemoryEventBus, WebhookManager, ConsoleWebhookSender } from 'ecom-product-lib';

const bus = new InMemoryEventBus();
bus.on('order.created', (ev) => console.log('order.created', ev.payload));
await bus.emit('order.created', { id: 'o1' });

const webhooks = new WebhookManager(new ConsoleWebhookSender());
webhooks.register('https://example.com/hook', ['order.created']);
await webhooks.dispatch({ type: 'order.created', payload: { id: 'o1' }, createdAt: new Date() });
```


## Contribution

Les contributions sont bienvenues. Ouvrez une issue ou une PR.

## Licence

MIT
