import { describe, it, expect, beforeEach } from 'vitest';
import { ReviewManager } from '../../managers/review.manager';

describe('ReviewManager', () => {
  let reviewManager: ReviewManager;

  beforeEach(() => {
    reviewManager = new ReviewManager();
  });

  it('crée un avis et gère la modération', () => {
    const r = reviewManager.createReview('p1', 'u1', 5, 'Great', 'Title');
    expect(r.status).toBe('pending');

    const approved = reviewManager.updateReviewStatus(r.id, 'approved');
    expect(approved.status).toBe('approved');

    const helpful = reviewManager.markReviewAsHelpful(r.id);
    expect(helpful.helpful).toBe(1);

    const verified = reviewManager.verifyReview(r.id);
    expect(verified.verified).toBe(true);
  });

  it('valide la note entre 1 et 5', () => {
    expect(() => reviewManager.createReview('p1', 'u1', 0, 'bad')).toThrow('La note doit être comprise entre 1 et 5');
  });

  it('récupère les avis par produit et client, et calcule la note', () => {
    reviewManager.createReview('p1', 'u1', 5, 'ok');
    const r2 = reviewManager.createReview('p1', 'u2', 3, 'ok2');
    reviewManager.updateReviewStatus(r2.id, 'approved');

    const byProduct = reviewManager.getProductReviews('p1');
    expect(byProduct.length).toBe(2);

    const byCustomer = reviewManager.getCustomerReviews('u2');
    expect(byCustomer.length).toBe(1);

    const rating = reviewManager.calculateProductRating('p1');
    expect(rating.count).toBe(1);
    expect(rating.average).toBe(3);
  });
});

describe('ReviewManager - erreurs', () => {
  let rm: ReviewManager;
  beforeEach(() => { rm = new ReviewManager(); });

  it('updateReviewStatus review inconnue', () => {
    expect(() => rm.updateReviewStatus('nope', 'approved')).toThrow('Avis avec l\'ID nope non trouvé');
  });
  it('markReviewAsHelpful review inconnue', () => {
    expect(() => rm.markReviewAsHelpful('nope')).toThrow('Avis avec l\'ID nope non trouvé');
  });
  it('verifyReview review inconnue', () => {
    expect(() => rm.verifyReview('nope')).toThrow('Avis avec l\'ID nope non trouvé');
  });
});

describe('ReviewManager - rating vide', () => {
  it('retourne 0,0 s\'il n\'y a pas d\'avis approuvé', () => {
    const rm = new ReviewManager();
    const r = rm.calculateProductRating('unknown');
    expect(r).toEqual({ average: 0, count: 0 });
  });
});
