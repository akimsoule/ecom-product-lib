import { Discount, DiscountType, DiscountCondition } from '../interfaces/discount.interface';
import { IdGenerator } from '../utils/id-generator';
import { Cart } from '../interfaces/cart.interface';

export class DiscountManager {
  private discounts: Map<string, Discount>;

  constructor() {
    this.discounts = new Map();
  }

  createDiscount(
    code: string,
    type: DiscountType,
    value: number,
    conditions: DiscountCondition,
    usageLimit?: number
  ): Discount {
    if (this.getDiscountByCode(code)) {
      throw new Error(`Un code de réduction "${code}" existe déjà`);
    }

    const id = this.generateId();
    const now = new Date();

    const discount: Discount = {
      id,
      code: code.toUpperCase(),
      type,
      value,
      conditions,
      usageLimit,
      usageCount: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now
    };

    this.discounts.set(id, discount);
    return discount;
  }

  validateDiscount(code: string, cart: Cart, customerId?: string): boolean {
    const discount = this.getDiscountByCode(code);
    if (!discount || discount.status !== 'active') {
      return false;
    }

    // Vérifier la limite d'utilisation
    if (discount.usageLimit && discount.usageCount >= discount.usageLimit) {
      return false;
    }

    // Vérifier les dates de validité
    const now = new Date();
    if (discount.conditions.startDate && now < discount.conditions.startDate) {
      return false;
    }
    if (discount.conditions.endDate && now > discount.conditions.endDate) {
      return false;
    }

    // Vérifier le montant minimum
    if (discount.conditions.minAmount && cart.subtotal < discount.conditions.minAmount) {
      return false;
    }

    // Vérifier la quantité minimum
    const totalQuantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    if (discount.conditions.minQuantity && totalQuantity < discount.conditions.minQuantity) {
      return false;
    }

    // Vérifier les produits éligibles
    if (discount.conditions.productIds && discount.conditions.productIds.length > 0) {
      const hasEligibleProduct = cart.items.some(item => 
        discount.conditions.productIds!.includes(item.product.id)
      );
      if (!hasEligibleProduct) {
        return false;
      }
    }

    // Vérifier les catégories éligibles
    if (discount.conditions.categoryIds && discount.conditions.categoryIds.length > 0) {
      const hasEligibleCategory = cart.items.some(item =>
        item.product.categories.some(cat =>
          discount.conditions.categoryIds!.includes(cat.id)
        )
      );
      if (!hasEligibleCategory) {
        return false;
      }
    }

    // Vérifier le client
    if (discount.conditions.customerIds && 
        (!customerId || !discount.conditions.customerIds.includes(customerId))) {
      return false;
    }

    return true;
  }

  calculateDiscount(code: string, cart: Cart): number {
    const discount = this.getDiscountByCode(code);
    if (!discount) {
      return 0;
    }

    let amount = 0;

    switch (discount.type) {
      case 'percentage':
        amount = cart.subtotal * (discount.value / 100);
        break;
      case 'fixed':
        amount = discount.value;
        break;
      case 'buy_x_get_y':
        // Logique pour les promotions de type "achetez X, obtenez Y"
        break;
    }

    return amount;
  }

  applyDiscount(code: string, cart: Cart, customerId?: string): number {
    const isValid = this.validateDiscount(code, cart, customerId);
    if (!isValid) {
      throw new Error('Code de réduction invalide');
    }

    const amount = this.calculateDiscount(code, cart);
    const discount = this.getDiscountByCode(code)!;
    discount.usageCount++;
    discount.updatedAt = new Date();
    this.discounts.set(discount.id, discount);

    return amount;
  }

  getDiscountByCode(code: string): Discount | undefined {
    return Array.from(this.discounts.values()).find(
      discount => discount.code === code.toUpperCase()
    );
  }

  private generateId(): string {
    return IdGenerator.generate();
  }
}
