import { Review } from '../interfaces/review.interface';
import { IdGenerator } from '../utils/id-generator';

export class ReviewManager {
  private reviews: Map<string, Review>;

  constructor() {
    this.reviews = new Map();
  }

  createReview(
    productId: string,
    customerId: string,
    rating: number,
    content: string,
    title?: string,
    images?: string[]
  ): Review {
    if (rating < 1 || rating > 5) {
      throw new Error('La note doit être comprise entre 1 et 5');
    }

    const id = this.generateId();
    const now = new Date();

    const review: Review = {
      id,
      productId,
      customerId,
      rating,
      title,
      content,
      images,
      status: 'pending',
      helpful: 0,
      verified: false, // À mettre à jour après vérification de l'achat
      createdAt: now,
      updatedAt: now
    };

    this.reviews.set(id, review);
    return review;
  }

  updateReviewStatus(reviewId: string, status: Review['status']): Review {
    const review = this.getReview(reviewId);
    if (!review) {
      throw new Error(`Avis avec l'ID ${reviewId} non trouvé`);
    }

    review.status = status;
    review.updatedAt = new Date();
    this.reviews.set(reviewId, review);
    return review;
  }

  markReviewAsHelpful(reviewId: string): Review {
    const review = this.getReview(reviewId);
    if (!review) {
      throw new Error(`Avis avec l'ID ${reviewId} non trouvé`);
    }

    review.helpful += 1;
    review.updatedAt = new Date();
    this.reviews.set(reviewId, review);
    return review;
  }

  verifyReview(reviewId: string): Review {
    const review = this.getReview(reviewId);
    if (!review) {
      throw new Error(`Avis avec l'ID ${reviewId} non trouvé`);
    }

    review.verified = true;
    review.updatedAt = new Date();
    this.reviews.set(reviewId, review);
    return review;
  }

  getReview(reviewId: string): Review | undefined {
    return this.reviews.get(reviewId);
  }

  getProductReviews(productId: string, status?: Review['status']): Review[] {
    return Array.from(this.reviews.values())
      .filter(review => 
        review.productId === productId &&
        (!status || review.status === status)
      );
  }

  getCustomerReviews(customerId: string): Review[] {
    return Array.from(this.reviews.values())
      .filter(review => review.customerId === customerId);
  }

  calculateProductRating(productId: string): { average: number; count: number } {
    const reviews = this.getProductReviews(productId, 'approved');
    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }

    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    return {
      average: sum / reviews.length,
      count: reviews.length
    };
  }

  private generateId(): string {
  return IdGenerator.generate();
  }
}
