import { describe, it, expect, beforeEach } from 'vitest';
import { ReviewManager } from '../../src/managers/review.manager';

describe('ReviewManager', () => {
  let rm: ReviewManager;

  beforeEach(() => {
    rm = new ReviewManager();
  });

  it('createReview crée un avis valide', () => {
    const r = rm.createReview('p1', 'u1', 5, 'Super', 'Titre', ['img1']);
    expect(r).toMatchObject({ productId: 'p1', customerId: 'u1', rating: 5, content: 'Super', title: 'Titre', images: ['img1'], status: 'pending', helpful: 0, verified: false });
    expect(typeof r.id).toBe('string');
    expect(r.createdAt).toBeInstanceOf(Date);
    expect(r.updatedAt).toBeInstanceOf(Date);
  });

  it('createReview rejette une note invalide (<1 ou >5)', () => {
    expect(() => rm.createReview('p1', 'u1', 0, 'bad')).toThrow('La note doit être comprise entre 1 et 5');
    expect(() => rm.createReview('p1', 'u1', 6, 'bad')).toThrow('La note doit être comprise entre 1 et 5');
  });

  it('updateReviewStatus met à jour le statut', () => {
    const r = rm.createReview('p1', 'u1', 4, 'ok');
    const updated = rm.updateReviewStatus(r.id, 'approved');
    expect(updated.status).toBe('approved');
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(updated.createdAt.getTime());
  });

  it('updateReviewStatus - erreur si ID inconnu', () => {
    expect(() => rm.updateReviewStatus('nope', 'approved')).toThrow("Avis avec l'ID nope non trouvé");
  });

  it('markReviewAsHelpful incrémente helpful', () => {
    const r = rm.createReview('p1', 'u1', 3, 'ok');
    rm.markReviewAsHelpful(r.id);
    expect(rm.getReview(r.id)!.helpful).toBe(1);
    rm.markReviewAsHelpful(r.id);
    expect(rm.getReview(r.id)!.helpful).toBe(2);
  });

  it('markReviewAsHelpful - erreur si ID inconnu', () => {
    expect(() => rm.markReviewAsHelpful('nope')).toThrow("Avis avec l'ID nope non trouvé");
  });

  it('verifyReview met verified à true', () => {
    const r = rm.createReview('p1', 'u1', 5, 'ok');
    const v = rm.verifyReview(r.id);
    expect(v.verified).toBe(true);
  });

  it('verifyReview - erreur si ID inconnu', () => {
    expect(() => rm.verifyReview('nope')).toThrow("Avis avec l'ID nope non trouvé");
  });

  it('getReview retourne undefined si absent et un objet si présent', () => {
    expect(rm.getReview('ghost')).toBeUndefined();
    const r = rm.createReview('p1', 'u1', 5, 'ok');
    expect(rm.getReview(r.id)).toBeDefined();
  });

  it('getProductReviews retourne tous les avis produit sans filtre', () => {
    rm.createReview('p1', 'u1', 5, 'a');
    rm.createReview('p1', 'u2', 4, 'b');
    rm.createReview('p2', 'u3', 3, 'c');
    const all = rm.getProductReviews('p1');
    expect(all).toHaveLength(2);
  });

  it('getProductReviews filtre par statut si fourni', () => {
    const r1 = rm.createReview('p1', 'u1', 5, 'a'); // pending
    const r2 = rm.createReview('p1', 'u2', 4, 'b');
    rm.updateReviewStatus(r2.id, 'approved');
    const onlyApproved = rm.getProductReviews('p1', 'approved');
    expect(onlyApproved).toHaveLength(1);
    expect(onlyApproved[0].id).toBe(r2.id);
  });

  it('getCustomerReviews retourne tous les avis d’un client', () => {
    rm.createReview('p1', 'u1', 5, 'a');
    rm.createReview('p2', 'u1', 3, 'b');
    rm.createReview('p2', 'u2', 4, 'c');
    const list = rm.getCustomerReviews('u1');
    expect(list).toHaveLength(2);
  });

  it('calculateProductRating retourne 0 si aucun approved', () => {
    rm.createReview('p1', 'u1', 5, 'a'); // pending par défaut
    const res = rm.calculateProductRating('p1');
    expect(res).toEqual({ average: 0, count: 0 });
  });

  it('calculateProductRating calcule la moyenne sur approved uniquement', () => {
    const r1 = rm.createReview('p1', 'u1', 5, 'a');
    const r2 = rm.createReview('p1', 'u2', 3, 'b');
    const r3 = rm.createReview('p1', 'u3', 4, 'c');
    rm.updateReviewStatus(r1.id, 'approved');
    rm.updateReviewStatus(r3.id, 'approved');
    const res = rm.calculateProductRating('p1');
    expect(res.count).toBe(2);
    expect(res.average).toBe(4.5);
  });
});
