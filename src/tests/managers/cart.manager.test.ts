import { describe, it, expect, beforeEach } from 'vitest';
import { CartManager } from '../../managers/cart.manager';
import { ProductManager } from '../../managers/product.manager';

describe('CartManager', () => {
  let productManager: ProductManager;
  let cartManager: CartManager;

  let productId: string;

  beforeEach(() => {
    productManager = new ProductManager();
    cartManager = new CartManager(productManager);

    const product = productManager.createProduct({
      name: 'T-shirt',
      slug: 't-shirt',
      description: 'A nice tee',
      sku: 'TS-1',
      categories: [{ id: 'c1', name: 'Clothes', slug: 'clothes' }],
      price: { amount: 20, currency: 'EUR' },
      images: [],
      attributes: {},
      status: 'active'
    });
    productId = product.id;
  });

  it('crée un panier', () => {
    const cart = cartManager.createCart('cust1');
    expect(cart.id).toBeDefined();
    expect(cart.customerId).toBe('cust1');
    expect(cart.items).toHaveLength(0);
    expect(cart.subtotal).toBe(0);
    expect(cart.total).toBe(0);
  });

  it('ajoute un article et met à jour les totaux', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2);
    const updated = cartManager.getCart(cart.id)!;

    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].quantity).toBe(2);
    expect(updated.subtotal).toBe(40);
    expect(updated.total).toBe(40);
  });

  it('incrémente la quantité si le même produit est ajouté', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 1);
    cartManager.addItem(cart.id, productId, 3);
    const updated = cartManager.getCart(cart.id)!;
    expect(updated.items[0].quantity).toBe(4);
    expect(updated.subtotal).toBe(80);
  });

  it('met à jour la quantité d\'un item', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2);
    const itemId = cartManager.getCart(cart.id)!.items[0].id;

    cartManager.updateItemQuantity(cart.id, itemId, 5);
    const updated = cartManager.getCart(cart.id)!;

    expect(updated.items[0].quantity).toBe(5);
    expect(updated.subtotal).toBe(100);
  });

  it('supprime un item', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2);
    const itemId = cartManager.getCart(cart.id)!.items[0].id;

    cartManager.removeItem(cart.id, itemId);
    const updated = cartManager.getCart(cart.id)!;

    expect(updated.items).toHaveLength(0);
    expect(updated.subtotal).toBe(0);
  });

  it('vide le panier', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2);

    cartManager.clearCart(cart.id);
    const updated = cartManager.getCart(cart.id)!;

    expect(updated.items).toHaveLength(0);
    expect(updated.total).toBe(0);
  });

  it('gère les erreurs de panier inexistant', () => {
    expect(() => cartManager.addItem('nope', productId, 1)).toThrow('Panier avec l\'ID nope non trouvé');
    const cart = cartManager.createCart();
    expect(() => cartManager.updateItemQuantity(cart.id, 'bad', 1)).toThrow('Article avec l\'ID bad non trouvé');
  });

  it('vérifie le stock avant ajout (échec)', () => {
    // Créer un produit avec variante et stock
    const product = productManager.createProduct({
      name: 'Shoes',
      slug: 'shoes',
      description: 'Shoes',
      sku: 'SH-1',
      categories: [{ id: 'c2', name: 'Shoes', slug: 'shoes' }],
      price: { amount: 50, currency: 'EUR' },
      images: [],
      attributes: {},
      status: 'active',
      variants: [{ id: 'v1', sku: 'SH-1-42', price: { amount: 55, currency: 'EUR' }, attributes: { size: '42' }, stockLevel: 1 }]
    });

    const cart = cartManager.createCart();
    expect(() => cartManager.addItem(cart.id, product.id, 2, 'v1')).toThrow('Stock insuffisant');
  });

  it('recalcule total avec discount et tax', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2); // 40
    const c = cartManager.getCart(cart.id)!;
    c.discount = 5;
    c.tax = 10;
    // Forcer recalcul
    // @ts-expect-error private method access for test
    cartManager.updateCartTotals(c);
    const updated = cartManager.getCart(cart.id)!;
    expect(updated.total).toBe(45);
  });

  it('recalcule total avec uniquement discount', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2); // 40
    const c = cartManager.getCart(cart.id)!;
    c.discount = 5;
    // @ts-expect-error force private
    cartManager.updateCartTotals(c);
    expect(cartManager.getCart(cart.id)!.total).toBe(35);
  });

  it('recalcule total avec uniquement tax', () => {
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, productId, 2); // 40
    const c = cartManager.getCart(cart.id)!;
    c.tax = 10;
    // @ts-expect-error force private
    cartManager.updateCartTotals(c);
    expect(cartManager.getCart(cart.id)!.total).toBe(50);
  });

  it('ignore variantId si le produit n\'a pas de variantes (utilise le prix du produit)', () => {
    const cart = cartManager.createCart();
    // Produit sans variantes
    const p = productManager.createProduct({
      name: 'Hat', slug: 'hat', description: 'd', sku: 'H-1',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 15, currency: 'EUR' }, images: [], attributes: {}, status: 'active'
    });
    // Passer un variantId malgré tout
    cartManager.addItem(cart.id, p.id, 2, 'ghost');
    const updated = cartManager.getCart(cart.id)!;
    expect(updated.subtotal).toBe(30);
    expect(updated.items[0].variant).toBeUndefined();
  });
});

describe('CartManager - branches supplémentaires', () => {
  let productManager: ProductManager;
  let cartManager: CartManager;

  beforeEach(() => {
    productManager = new ProductManager();
    cartManager = new CartManager(productManager);
  });

  it('lance une erreur si produit inconnu', () => {
    const cart = cartManager.createCart();
    expect(() => cartManager.addItem(cart.id, 'no-product', 1)).toThrow('Produit avec l\'ID no-product non trouvé');
  });

  it('lance une erreur si variante inconnue', () => {
    const p = productManager.createProduct({
      name: 'P', slug: 'p', description: 'd', sku: 's',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 10, currency: 'EUR' }, images: [], attributes: {}, status: 'active',
      variants: [{ id: 'v1', sku: 's-v1', price: { amount: 11, currency: 'EUR' }, attributes: {}, stockLevel: 5 }]
    });
    const cart = cartManager.createCart();
    expect(() => cartManager.addItem(cart.id, p.id, 1, 'bad')).toThrow('Variante avec l\'ID bad non trouvée');
  });

  it('updateItemQuantity - panier inconnu', () => {
    expect(() => cartManager.updateItemQuantity('nope', 'x', 1)).toThrow('Panier avec l\'ID nope non trouvé');
  });

  it('updateItemQuantity - stock insuffisant', () => {
    const p = productManager.createProduct({
      name: 'P', slug: 'p', description: 'd', sku: 's',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 10, currency: 'EUR' }, images: [], attributes: {}, status: 'active',
      variants: [{ id: 'v1', sku: 's-v1', price: { amount: 11, currency: 'EUR' }, attributes: {}, stockLevel: 1 }]
    });
    const cart = cartManager.createCart();
    cartManager.addItem(cart.id, p.id, 1, 'v1');
    const itemId = cartManager.getCart(cart.id)!.items[0].id;
    expect(() => cartManager.updateItemQuantity(cart.id, itemId, 2)).toThrow('Stock insuffisant');
  });

  it('removeItem - panier inconnu', () => {
    expect(() => cartManager.removeItem('nope', 'x')).toThrow('Panier avec l\'ID nope non trouvé');
  });

  it('clearCart - panier inconnu', () => {
    expect(() => cartManager.clearCart('nope')).toThrow('Panier avec l\'ID nope non trouvé');
  });
});

describe('CartManager - variantes et cas particuliers', () => {
  let pm: ProductManager;
  let cm: CartManager;
  beforeEach(() => { pm = new ProductManager(); cm = new CartManager(pm); });

  it('ajoute avec variante (succès) et utilise le prix de la variante', () => {
    const p = pm.createProduct({
      name: 'Shoes', slug: 'sh', description: 'd', sku: 's',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 50, currency: 'EUR' }, images: [], attributes: {}, status: 'active',
      variants: [{ id: 'v1', sku: 's-42', price: { amount: 55, currency: 'EUR' }, attributes: { size: '42' }, stockLevel: 10 }]
    });
    const cart = cm.createCart();
    cm.addItem(cart.id, p.id, 2, 'v1');
    const updated = cm.getCart(cart.id)!;
    expect(updated.items[0].price).toBe(55);
    expect(updated.subtotal).toBe(110);
  });

  it('fusionne les quantités pour la même variante', () => {
    const p = pm.createProduct({
      name: 'ItemV', slug: 'iv', description: 'd', sku: 'sv',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 10, currency: 'EUR' }, images: [], attributes: {}, status: 'active',
      variants: [{ id: 'v1', sku: 'sv-1', price: { amount: 12, currency: 'EUR' }, attributes: {}, stockLevel: 10 }]
    });
    const cart = cm.createCart();
    cm.addItem(cart.id, p.id, 1, 'v1');
    cm.addItem(cart.id, p.id, 2, 'v1');
    const updated = cm.getCart(cart.id)!;
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].quantity).toBe(3);
    expect(updated.items[0].totalPrice).toBe(36);
  });

  it('produit avec variantes sans variantId -> utilise prix du produit', () => {
    const p = pm.createProduct({
      name: 'Item', slug: 'it', description: 'd', sku: 's',
      categories: [{ id: 'c', name: 'C', slug: 'c' }],
      price: { amount: 10, currency: 'EUR' }, images: [], attributes: {}, status: 'active',
      variants: [{ id: 'v1', sku: 's-v1', price: { amount: 12, currency: 'EUR' }, attributes: {}, stockLevel: 5 }]
    });
    const cart = cm.createCart();
    cm.addItem(cart.id, p.id, 3);
    expect(cm.getCart(cart.id)!.subtotal).toBe(30);
  });
});
