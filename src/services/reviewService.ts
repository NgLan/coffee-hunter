// reviewService.ts - Firebase Firestore service for reviews
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { Review } from '@/types/review';
import { MOCK_REVIEWS } from '@/mocks/data/reviews';

const COLLECTION_NAME = 'reviews';

// Helper: Convert Firestore doc to Review type
const docToReview = (doc: any): Review => {
  const data = doc.data();
  return {
    id: parseInt(doc.id) || data.id,
    user_id: data.user_id,
    store_id: data.store_id,
    rating: data.rating,
    comment: data.comment,
    created_at: data.created_at instanceof Timestamp 
      ? data.created_at.toDate().toISOString() 
      : data.created_at,
    images: data.images || [],
    user_name: data.user_name,
    user_avatar: data.user_avatar,
  };
};

/**
 * Initialize Firestore with mock data if empty
 */
export const initializeFirestoreReviews = async (): Promise<void> => {
  try {
    const reviewsRef = collection(db, COLLECTION_NAME);
    const snapshot = await getDocs(reviewsRef);
    
    // If collection is empty, populate with mock data
    if (snapshot.empty) {
      console.log('Initializing Firestore with mock reviews...');
      for (const review of MOCK_REVIEWS) {
        await addDoc(reviewsRef, {
          ...review,
          created_at: new Date(review.created_at).toISOString(),
        });
      }
      console.log('Mock reviews loaded successfully');
    }
  } catch (error) {
    console.error('Error initializing Firestore reviews:', error);
    throw error;
  }
};

/**
 * Get all reviews from Firestore
 */
export const getAllReviews = async (): Promise<Review[]> => {
  try {
    const reviewsRef = collection(db, COLLECTION_NAME);
    const q = query(reviewsRef, orderBy('created_at', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(docToReview);
  } catch (error) {
    console.error('Error getting reviews:', error);
    // Fallback to mock data if Firebase fails
    return MOCK_REVIEWS;
  }
};

/**
 * Get reviews by store ID
 */
export const getReviewsByStoreId = async (storeId: number): Promise<Review[]> => {
  try {
    const reviewsRef = collection(db, COLLECTION_NAME);
    const q = query(
      reviewsRef, 
      where('store_id', '==', storeId),
      orderBy('created_at', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(docToReview);
  } catch (error) {
    console.error('Error getting reviews by store:', error);
    // Fallback to filtered mock data
    return MOCK_REVIEWS.filter(r => r.store_id === storeId);
  }
};

/**
 * Add a new review to Firestore
 */
export const addReview = async (
  newReview: Omit<Review, 'id' | 'created_at'>
): Promise<Review> => {
  try {
    const reviewsRef = collection(db, COLLECTION_NAME);
    const reviewData = {
      ...newReview,
      created_at: new Date().toISOString(),
      rating: typeof newReview.rating === 'number' ? newReview.rating : Number(newReview.rating) || 0,
      comment: newReview.comment || '',
      images: Array.isArray(newReview.images) ? newReview.images : [],
      user_name: newReview.user_name || '匿名',
      user_avatar: newReview.user_avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=random',
    };
    
    const docRef = await addDoc(reviewsRef, reviewData);
    
    return {
      ...reviewData,
      id: parseInt(docRef.id) || Date.now(),
    } as Review;
  } catch (error) {
    console.error('Error adding review:', error);
    throw error;
  }
};

/**
 * Update an existing review
 */
export const updateReview = async (
  reviewId: string | number,
  updates: Partial<Omit<Review, 'id' | 'created_at' | 'user_id' | 'store_id'>>
): Promise<void> => {
  try {
    const reviewRef = doc(db, COLLECTION_NAME, String(reviewId));
    await updateDoc(reviewRef, updates);
  } catch (error) {
    console.error('Error updating review:', error);
    throw error;
  }
};

/**
 * Delete a review
 */
export const deleteReview = async (reviewId: string | number): Promise<void> => {
  try {
    const reviewRef = doc(db, COLLECTION_NAME, String(reviewId));
    await deleteDoc(reviewRef);
  } catch (error) {
    console.error('Error deleting review:', error);
    throw error;
  }
};

/**
 * Get reviews by user ID
 */
export const getReviewsByUserId = async (userId: number): Promise<Review[]> => {
  try {
    const reviewsRef = collection(db, COLLECTION_NAME);
    const q = query(
      reviewsRef, 
      where('user_id', '==', userId),
      orderBy('created_at', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(docToReview);
  } catch (error) {
    console.error('Error getting reviews by user:', error);
    return MOCK_REVIEWS.filter(r => r.user_id === userId);
  }
};
