import { Cart, CartItem } from '../interfaces/cart.interface';
import { ProductVariant } from '../interfaces/product.interface';
import { ProductManager } from './product.manager';
import { IdGenerator } from '../utils/id-generator';

export class CartManager {
  private carts: Map<string, Cart>;
  private productManager: ProductManager;

  constructor(productManager: ProductManager) {
    this.carts = new Map();
    this.productManager = productManager;
  }

  createCart(customerId?: string): Cart {
    const id = this.generateId();
    const now = new Date();

    const cart: Cart = {
      id,
      customerId,
      items: [],
      subtotal: 0,
      total: 0,
      createdAt: now,
      updatedAt: now
    };

    this.carts.set(id, cart);
    return cart;
  }

  addItem(cartId: string, productId: string, quantity: number, variantId?: string): Cart {
    const cart = this.getCart(cartId);
    if (!cart) {
      throw new Error(`Panier avec l'ID ${cartId} non trouvé`);
    }

    const product = this.productManager.getProduct(productId);
    if (!product) {
      throw new Error(`Produit avec l'ID ${productId} non trouvé`);
    }

    let variant: ProductVariant | undefined;
    if (variantId && product.variants) {
      variant = product.variants.find(v => v.id === variantId);
      if (!variant) {
        throw new Error(`Variante avec l'ID ${variantId} non trouvée`);
      }
    }

    // Vérifier le stock
    if (!this.productManager.checkStock(productId, quantity, variantId)) {
      throw new Error('Stock insuffisant');
    }

    const price = variant ? variant.price.amount : product.price.amount;
    const existingItemIndex = cart.items.findIndex(
      item => item.product.id === productId && item.variant?.id === variantId
    );

    if (existingItemIndex !== -1) {
      cart.items[existingItemIndex].quantity += quantity;
      cart.items[existingItemIndex].totalPrice = cart.items[existingItemIndex].quantity * price;
    } else {
      const cartItem: CartItem = {
        id: this.generateId(),
        product,
        variant,
        quantity,
        price,
        totalPrice: quantity * price
      };
      cart.items.push(cartItem);
    }

    this.updateCartTotals(cart);
    this.carts.set(cartId, cart);
    return cart;
  }

  updateItemQuantity(cartId: string, itemId: string, quantity: number): Cart {
    const cart = this.getCart(cartId);
    if (!cart) {
      throw new Error(`Panier avec l'ID ${cartId} non trouvé`);
    }

    const item = cart.items.find(i => i.id === itemId);
    if (!item) {
      throw new Error(`Article avec l'ID ${itemId} non trouvé`);
    }

    if (!this.productManager.checkStock(item.product.id, quantity, item.variant?.id)) {
      throw new Error('Stock insuffisant');
    }

    item.quantity = quantity;
    item.totalPrice = quantity * item.price;

    this.updateCartTotals(cart);
    this.carts.set(cartId, cart);
    return cart;
  }

  removeItem(cartId: string, itemId: string): Cart {
    const cart = this.getCart(cartId);
    if (!cart) {
      throw new Error(`Panier avec l'ID ${cartId} non trouvé`);
    }

    cart.items = cart.items.filter(item => item.id !== itemId);
    this.updateCartTotals(cart);
    this.carts.set(cartId, cart);
    return cart;
  }

  getCart(cartId: string): Cart | undefined {
    return this.carts.get(cartId);
  }

  clearCart(cartId: string): Cart {
    const cart = this.getCart(cartId);
    if (!cart) {
      throw new Error(`Panier avec l'ID ${cartId} non trouvé`);
    }

    cart.items = [];
    this.updateCartTotals(cart);
    this.carts.set(cartId, cart);
    return cart;
  }

  private updateCartTotals(cart: Cart): void {
  cart.subtotal = cart.items.reduce((sum, item) => sum + item.totalPrice, 0);
  // Calcul sans branches: total = subtotal - discount + tax
  const discount = cart.discount ?? 0;
  const tax = cart.tax ?? 0;
  cart.total = cart.subtotal - discount + tax;
  cart.updatedAt = new Date();
  }

  private generateId(): string {
    return IdGenerator.generate();
  }
}
