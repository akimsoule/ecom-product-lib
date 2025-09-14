import { describe, it, expect, beforeEach } from 'vitest';
import { DiscountManager } from '../../managers/discount.manager';
import { Cart } from '../../interfaces/cart.interface';

describe('DiscountManager', () => {
  let discountManager: DiscountManager;
  let cart: Cart;

  beforeEach(() => {
    discountManager = new DiscountManager();
    cart = {
      id: 'c1',
      items: [
        // @ts-ignore minimal product shape for test
        { id: 'i1', product: { id: 'p1', categories: [{ id: 'cat1', name: 'C1', slug: 'c1' }] }, quantity: 2, price: 10, totalPrice: 20 },
        // @ts-ignore
        { id: 'i2', product: { id: 'p2', categories: [{ id: 'cat2', name: 'C2', slug: 'c2' }] }, quantity: 1, price: 30, totalPrice: 30 }
      ],
      subtotal: 50,
      total: 50,
      createdAt: new Date(),
      updatedAt: new Date()
    } as Cart;
  });

  it('crée une remise et empêche les doublons de code', () => {
    const d = discountManager.createDiscount('WELCOME', 'percentage', 10, {});
    expect(d.code).toBe('WELCOME');
    expect(() => discountManager.createDiscount('WELCOME', 'fixed', 5, {})).toThrow();
  });

  it('valide les conditions simples', () => {
    const d = discountManager.createDiscount('MIN', 'fixed', 5, { minAmount: 40, minQuantity: 2 });
    expect(discountManager.validateDiscount('MIN', cart)).toBe(true);
  });

  it('refuse si en dehors de la fenêtre de dates', () => {
    const now = new Date();
    const future = new Date(now.getTime() + 100000);
    const past = new Date(now.getTime() - 100000);

    discountManager.createDiscount('EARLY', 'fixed', 5, { startDate: future });
    expect(discountManager.validateDiscount('EARLY', cart)).toBe(false);

    discountManager.createDiscount('LATE', 'fixed', 5, { endDate: past });
    expect(discountManager.validateDiscount('LATE', cart)).toBe(false);
  });

  it('valide par produits et catégories', () => {
    discountManager.createDiscount('PROD', 'fixed', 5, { productIds: ['p2'] });
    discountManager.createDiscount('CAT', 'fixed', 5, { categoryIds: ['cat1'] });

    expect(discountManager.validateDiscount('PROD', cart)).toBe(true);
    expect(discountManager.validateDiscount('CAT', cart)).toBe(true);
  });

  it('valide par client et usageLimit', () => {
    discountManager.createDiscount('CLIENT', 'fixed', 5, { customerIds: ['u1'] }, 1);
    expect(discountManager.validateDiscount('CLIENT', cart, 'u1')).toBe(true);
    const amount = discountManager.applyDiscount('CLIENT', cart, 'u1');
    expect(amount).toBe(5);
    // dépasse usage
    expect(discountManager.validateDiscount('CLIENT', cart, 'u1')).toBe(false);
  });

  it('calcule les montants pour chaque type', () => {
    discountManager.createDiscount('PCT', 'percentage', 10, {});
    discountManager.createDiscount('FIX', 'fixed', 7, {});
    discountManager.createDiscount('BXGY', 'buy_x_get_y', 0, {});

    expect(discountManager.calculateDiscount('PCT', cart)).toBe(5);
    expect(discountManager.calculateDiscount('FIX', cart)).toBe(7);
    expect(discountManager.calculateDiscount('BXGY', cart)).toBe(0); // logique non implémentée
  });

  it('get par code', () => {
    discountManager.createDiscount('UNIQUE', 'fixed', 1, {});
    expect(discountManager.getDiscountByCode('unique')?.code).toBe('UNIQUE');
  });

  it('rejette applyDiscount invalide', () => {
    expect(() => discountManager.applyDiscount('NOPE', cart)).toThrow('Code de réduction invalide');
  });

  it('considère une réduction inactive comme invalide', () => {
    const d = discountManager.createDiscount('OFF', 'fixed', 5, {});
    // Désactiver manuellement
    const found = discountManager.getDiscountByCode('OFF')!;
    (found as any).status = 'inactive';
    expect(discountManager.validateDiscount('OFF', cart)).toBe(false);
  });
});

describe('DiscountManager - branches négatives', () => {
  let dm: DiscountManager;
  let cart: Cart;
  beforeEach(() => {
    dm = new DiscountManager();
    cart = {
      id: 'c', items: [
        // @ts-ignore
        { id: 'i1', product: { id: 'p1', categories: [{ id: 'cat1', name: 'C1', slug: 'c1' }] }, quantity: 1, price: 10, totalPrice: 10 }
      ], subtotal: 10, total: 10, createdAt: new Date(), updatedAt: new Date()
    } as Cart;
  });

  it('minAmount non atteint -> false', () => {
    dm.createDiscount('MINF', 'fixed', 1, { minAmount: 20 });
    expect(dm.validateDiscount('MINF', cart)).toBe(false);
  });

  it('minQuantity non atteint -> false', () => {
    dm.createDiscount('QTYF', 'fixed', 1, { minQuantity: 2 });
    expect(dm.validateDiscount('QTYF', cart)).toBe(false);
  });

  it('productIds mismatch -> false', () => {
    dm.createDiscount('PRODF', 'fixed', 1, { productIds: ['other'] });
    expect(dm.validateDiscount('PRODF', cart)).toBe(false);
  });

  it('categoryIds mismatch -> false', () => {
    dm.createDiscount('CATF', 'fixed', 1, { categoryIds: ['other'] });
    expect(dm.validateDiscount('CATF', cart)).toBe(false);
  });

  it('customerIds présent mais customerId manquant -> false', () => {
    dm.createDiscount('CUSF', 'fixed', 1, { customerIds: ['u1'] });
    expect(dm.validateDiscount('CUSF', cart)).toBe(false);
  });

  it('customerIds mismatch -> false', () => {
    dm.createDiscount('CUSFM', 'fixed', 1, { customerIds: ['u1'] });
    expect(dm.validateDiscount('CUSFM', cart, 'u2')).toBe(false);
  });
});

describe('DiscountManager - apply valide', () => {
  let dm: DiscountManager; let cart: Cart;
  beforeEach(() => {
    dm = new DiscountManager();
    cart = { id: 'c', items: [], subtotal: 100, total: 100, createdAt: new Date(), updatedAt: new Date() } as any;
  });
  it('applique un pourcentage', () => {
    dm.createDiscount('TEN', 'percentage', 10, {});
    const amount = dm.applyDiscount('TEN', cart);
    expect(amount).toBe(10);
  });
});

describe('DiscountManager - coins manquants', () => {
  it('validateDiscount retourne false si code inconnu', () => {
    const dm = new DiscountManager();
    const cart = { id: 'c', items: [], subtotal: 0, total: 0, createdAt: new Date(), updatedAt: new Date() } as any;
    expect(dm.validateDiscount('UNKNOWN', cart)).toBe(false);
  });

  it('calculateDiscount retourne 0 si code inconnu', () => {
    const dm = new DiscountManager();
    const cart = { id: 'c', items: [], subtotal: 100, total: 100, createdAt: new Date(), updatedAt: new Date() } as any;
    expect(dm.calculateDiscount('UNKNOWN', cart)).toBe(0);
  });
});
