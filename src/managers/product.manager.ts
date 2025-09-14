import { Product } from '../interfaces/product.interface';
import { IdGenerator } from '../utils/id-generator';

export class ProductManager {
  private products: Map<string, Product>;

  constructor() {
    this.products = new Map();
  }

  /**
   * Crée un nouveau produit
   * @param productData Les données du produit
   * @returns Le produit créé
   */
  createProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Product {
    const id = this.generateId();
    const now = new Date();
    
    const product: Product = {
      ...productData,
      id,
      createdAt: now,
      updatedAt: now,
    };

    this.products.set(id, product);
    return product;
  }

  /**
   * Met à jour un produit existant
   * @param id L'ID du produit
   * @param updates Les modifications à appliquer
   * @returns Le produit mis à jour
   */
  updateProduct(id: string, updates: Partial<Omit<Product, 'id' | 'createdAt'>>): Product {
    const product = this.getProduct(id);
    if (!product) {
      throw new Error(`Produit avec l'ID ${id} non trouvé`);
    }

    // Garantir que updatedAt est strictement postérieur, même dans la même milliseconde
    const now = new Date();
    const nextUpdatedAt = product.updatedAt && now <= product.updatedAt
      ? new Date(product.updatedAt.getTime() + 1)
      : now;

    const updatedProduct: Product = {
      ...product,
      ...updates,
      updatedAt: nextUpdatedAt,
    };

    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  /**
   * Récupère un produit par son ID
   * @param id L'ID du produit
   * @returns Le produit ou undefined s'il n'existe pas
   */
  getProduct(id: string): Product | undefined {
    return this.products.get(id);
  }

  /**
   * Supprime un produit
   * @param id L'ID du produit
   * @returns true si le produit a été supprimé, false sinon
   */
  deleteProduct(id: string): boolean {
    return this.products.delete(id);
  }

  /**
   * Liste tous les produits avec filtres optionnels
   * @param filters Filtres à appliquer
   * @returns Liste des produits filtrés
   */
  listProducts(filters?: {
    category?: string;
    status?: Product['status'];
    minPrice?: number;
    maxPrice?: number;
  }): Product[] {
    let filteredProducts = Array.from(this.products.values());

    if (filters) {
      if (filters.category) {
        filteredProducts = filteredProducts.filter(product =>
          product.categories.some(cat => cat.id === filters.category)
        );
      }

      if (filters.status) {
        filteredProducts = filteredProducts.filter(product => 
          product.status === filters.status
        );
      }

      if (filters.minPrice !== undefined) {
        filteredProducts = filteredProducts.filter(product =>
          product.price.amount >= filters.minPrice!
        );
      }

      if (filters.maxPrice !== undefined) {
        filteredProducts = filteredProducts.filter(product =>
          product.price.amount <= filters.maxPrice!
        );
      }
    }

    return filteredProducts;
  }

  /**
   * Met à jour le stock d'un produit ou d'une variante
   * @param productId L'ID du produit
   * @param quantity La quantité à ajouter (ou soustraire si négative)
   * @param variantId L'ID de la variante (optionnel)
   */
  updateStock(productId: string, quantity: number, variantId?: string): void {
    const product = this.getProduct(productId);
    if (!product) {
      throw new Error(`Produit avec l'ID ${productId} non trouvé`);
    }

    if (variantId && product.variants) {
      const variant = product.variants.find(v => v.id === variantId);
      if (!variant) {
        throw new Error(`Variante avec l'ID ${variantId} non trouvée`);
      }
      variant.stockLevel += quantity;
    } else if (product.variants) {
      throw new Error('ID de variante requis pour les produits avec variantes');
    }
  }

  /**
   * Vérifie si un produit est en stock
   * @param productId L'ID du produit
   * @param variantId L'ID de la variante (optionnel)
   * @param quantity La quantité demandée
   * @returns true si le stock est suffisant
   */
  checkStock(productId: string, quantity: number, variantId?: string): boolean {
    const product = this.getProduct(productId);
    if (!product) {
      return false;
    }

    if (variantId && product.variants) {
      const variant = product.variants.find(v => v.id === variantId);
      return variant ? variant.stockLevel >= quantity : false;
    }

    return true;
  }

  /**
   * Génère un ID unique
   * @returns Un ID unique
   */
  private generateId(): string {
    return IdGenerator.generate();
  }
}
 
