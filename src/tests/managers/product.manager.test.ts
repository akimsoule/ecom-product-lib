import { ProductManager } from '../../managers/product.manager';
import { Product, ProductCategory, ProductVariant } from '../../interfaces/product.interface';

import { describe, it, expect, beforeEach } from 'vitest';

describe('ProductManager', () => {
  let productManager: ProductManager;
  let testCategory: ProductCategory;
  let testProductData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

  beforeEach(() => {
    productManager = new ProductManager();
    testCategory = {
      id: 'cat1',
      name: 'Test Category',
      slug: 'test-category'
    };

    testProductData = {
      name: 'Test Product',
      slug: 'test-product',
      description: 'Test Description',
      sku: 'TEST001',
      categories: [testCategory],
      price: { amount: 29.99, currency: 'EUR' },
      images: [{
        id: 'img1',
        url: 'https://example.com/test.jpg',
        alt: 'Test Image',
        position: 1
      }],
      attributes: { color: 'Black', size: 'M' },
      status: 'active'
    };
  });

  describe('createProduct', () => {
    it('should create a product with all required fields', () => {
      const product = productManager.createProduct(testProductData);

      expect(product).toMatchObject(testProductData);
      expect(product.id).toBeDefined();
      expect(product.createdAt).toBeInstanceOf(Date);
      expect(product.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a product with variants', () => {
      const variant: ProductVariant = {
        id: 'var1',
        sku: 'TEST001-VAR1',
        price: { amount: 34.99, currency: 'EUR' },
        attributes: { size: 'L', color: 'Red' },
        stockLevel: 10
      };

      const productWithVariant = productManager.createProduct({
        ...testProductData,
        variants: [variant]
      });

      expect(productWithVariant.variants).toHaveLength(1);
      expect(productWithVariant.variants![0]).toMatchObject(variant);
    });
  });

  describe('updateProduct', () => {
    it('should update an existing product', () => {
      const product = productManager.createProduct(testProductData);
      const updates = {
        name: 'Updated Name',
        price: { amount: 39.99, currency: 'EUR' }
      };

      const updatedProduct = productManager.updateProduct(product.id, updates);

      expect(updatedProduct.name).toBe(updates.name);
      expect(updatedProduct.price).toEqual(updates.price);
      expect(updatedProduct.updatedAt).not.toEqual(product.updatedAt);
    });

    it('should throw error when updating non-existent product', () => {
      expect(() => {
        productManager.updateProduct('non-existent', { name: 'Test' });
      }).toThrow('Produit avec l\'ID non-existent non trouvé');
    });

    it('ensures updatedAt is strictly increased when now <= previous updatedAt', () => {
      const product = productManager.createProduct(testProductData);
      // Forcer un updatedAt futur pour couvrir la branche now <= updatedAt
      const future = new Date(Date.now() + 1000);
      // Muter l'objet référencé dans la map
      (product as any).updatedAt = future;
      const updated = productManager.updateProduct(product.id, { name: 'Bumped' });
      expect(updated.updatedAt.getTime()).toBeGreaterThan(future.getTime());
    });

    it('uses current now when previous updatedAt is in the past', () => {
      const product = productManager.createProduct(testProductData);
      const past = new Date(Date.now() - 2000);
      (product as any).updatedAt = past;
      const updated = productManager.updateProduct(product.id, { name: 'NowUsed' });
      expect(updated.updatedAt.getTime()).toBeGreaterThan(past.getTime());
      expect(updated.updatedAt.getTime()).not.toBe(past.getTime() + 1);
    });
  });

  describe('getProduct', () => {
    it('should return product by id', () => {
      const product = productManager.createProduct(testProductData);
      const retrieved = productManager.getProduct(product.id);

      expect(retrieved).toEqual(product);
    });

    it('should return undefined for non-existent product', () => {
      const retrieved = productManager.getProduct('non-existent');
      expect(retrieved).toBeUndefined();
    });
  });

  describe('deleteProduct', () => {
    it('should delete an existing product', () => {
      const product = productManager.createProduct(testProductData);
      const result = productManager.deleteProduct(product.id);

      expect(result).toBe(true);
      expect(productManager.getProduct(product.id)).toBeUndefined();
    });

    it('should return false when deleting non-existent product', () => {
      const result = productManager.deleteProduct('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('listProducts', () => {
    beforeEach(() => {
      // Create multiple products for testing filters
      productManager.createProduct(testProductData);
      productManager.createProduct({
        ...testProductData,
        name: 'Expensive Product',
        price: { amount: 199.99, currency: 'EUR' },
        status: 'draft'
      });
      productManager.createProduct({
        ...testProductData,
        name: 'Another Category Product',
        categories: [{ id: 'cat2', name: 'Another Category', slug: 'another' }]
      });
    });

    it('should return all products without filters', () => {
      const products = productManager.listProducts();
      expect(products).toHaveLength(3);
    });

    it('should filter products by category', () => {
      const products = productManager.listProducts({ category: 'cat1' });
      expect(products).toHaveLength(2);
      products.forEach(product => {
        expect(product.categories).toContainEqual(testCategory);
      });
    });

    it('should filter products by status', () => {
      const products = productManager.listProducts({ status: 'draft' });
      expect(products).toHaveLength(1);
      expect(products[0].status).toBe('draft');
    });

    it('should filter products by price range', () => {
      const products = productManager.listProducts({
        minPrice: 30,
        maxPrice: 200
      });
      expect(products).toHaveLength(1);
      expect(products[0].price.amount).toBe(199.99);
    });

    it('should return empty array when no products match filters', () => {
      const products = productManager.listProducts({
        category: 'non-existent',
        status: 'active'
      });
      expect(products).toHaveLength(0);
    });
  });

  describe('updateStock', () => {
    it('should throw error when updating stock for non-existent product', () => {
      expect(() => {
        productManager.updateStock('non-existent', 1);
      }).toThrow('Produit avec l\'ID non-existent non trouvé');
    });

    it('should throw error when updating stock without variant ID for product with variants', () => {
      const product = productManager.createProduct({
        ...testProductData,
        variants: [{
          id: 'var1',
          sku: 'TEST001-VAR1',
          price: { amount: 34.99, currency: 'EUR' },
          attributes: { size: 'L' },
          stockLevel: 10
        }]
      });

      expect(() => {
        productManager.updateStock(product.id, 1);
      }).toThrow('ID de variante requis pour les produits avec variantes');
    });

    it('should throw error when updating stock for non-existent variant', () => {
      const product = productManager.createProduct({
        ...testProductData,
        variants: [{
          id: 'var1',
          sku: 'TEST001-VAR1',
          price: { amount: 34.99, currency: 'EUR' },
          attributes: { size: 'L' },
          stockLevel: 10
        }]
      });

      expect(() => {
        productManager.updateStock(product.id, 1, 'non-existent');
      }).toThrow('Variante avec l\'ID non-existent non trouvée');
    });

    it('should not throw when variantId is provided but product has no variants (no-op)', () => {
      const product = productManager.createProduct(testProductData);
      expect(() => productManager.updateStock(product.id, 1, 'any')).not.toThrow();
      const updated = productManager.getProduct(product.id)!;
      expect(updated.variants).toBeUndefined();
    });

    it('should update variant stock level', () => {
      const variant: ProductVariant = {
        id: 'var1',
        sku: 'TEST001-VAR1',
        price: { amount: 34.99, currency: 'EUR' },
        attributes: { size: 'L' },
        stockLevel: 10
      };

      const product = productManager.createProduct({
        ...testProductData,
        variants: [variant]
      });

      productManager.updateStock(product.id, -3, variant.id);
      const updated = productManager.getProduct(product.id);
      expect(updated?.variants![0].stockLevel).toBe(7);
    });
  });

  describe('checkStock', () => {
    it('should return false for non-existent product', () => {
      expect(productManager.checkStock('non-existent', 1)).toBe(false);
    });

    it('should return true for product without variants', () => {
      const product = productManager.createProduct(testProductData);
      expect(productManager.checkStock(product.id, 1)).toBe(true);
    });

    it('should check variant stock level', () => {
      const variant: ProductVariant = {
        id: 'var1',
        sku: 'TEST001-VAR1',
        price: { amount: 34.99, currency: 'EUR' },
        attributes: { size: 'L' },
        stockLevel: 10
      };

      const product = productManager.createProduct({
        ...testProductData,
        variants: [variant]
      });

      expect(productManager.checkStock(product.id, 5, variant.id)).toBe(true);
      expect(productManager.checkStock(product.id, 15, variant.id)).toBe(false);
    });

    it('should return false for non-existent variant', () => {
      const product = productManager.createProduct({
        ...testProductData,
        variants: [{
          id: 'var1',
          sku: 'TEST001-VAR1',
          price: { amount: 34.99, currency: 'EUR' },
          attributes: { size: 'L' },
          stockLevel: 10
        }]
      });

      expect(productManager.checkStock(product.id, 1, 'non-existent')).toBe(false);
    });
  });
});
