import { useState, useMemo, useEffect } from "react";
import { MOCK_STORES } from "@/mocks/data/stores";
import { MOCK_REVIEWS } from "@/mocks/data/reviews";
import { 
    getAllReviews, 
    addReview as firebaseAddReview,
    initializeFirestoreReviews 
} from "@/services/reviewService";
import { MOCK_FAVORITES } from "@/mocks/data/users";
import { useAuth } from "@/contexts/AuthContext";
import localDB from "@/services/localDB";

/**
 * Custom hook để quản lý dữ liệu stores
 * Bao gồm filter, sort và các thao tác liên quan
 * Favorites được lưu theo từng user trong localStorage
 * Reviews được lưu trong Firebase Firestore
 */
export const useStoreData = () => {
    const { currentUser, isAuthenticated } = useAuth();
    const [stores, setStores] = useState(MOCK_STORES);
    const [reviews, setReviews] = useState([]);
    const [isLoadingReviews, setIsLoadingReviews] = useState(true);
    
    // State để lưu danh sách favorites của user hiện tại
    // Lưu theo format: favorites_${userId} = [storeId1, storeId2, ...]
    const [favorites, setFavorites] = useState([]);

const [isHydrated, setIsHydrated] = useState(false);

    // Load reviews from Firebase on mount
    useEffect(() => {
        const loadReviews = async () => {
            try {
                setIsLoadingReviews(true);
                // Initialize Firestore with mock data if empty
                await initializeFirestoreReviews();
                // Get all reviews
                const firestoreReviews = await getAllReviews();
                setReviews(firestoreReviews);
            } catch (error) {
                console.error('Failed to load reviews from Firebase, using mock data:', error);
                setReviews(MOCK_REVIEWS);
            } finally {
                setIsLoadingReviews(false);
            }
        };
        
        loadReviews();
    }, []);

    // Load favorites khi user thay đổi (login/logout)
    useEffect(() => {
    if (!currentUser?.id) {
        setFavorites([]);
        setIsHydrated(false);
        return;
    }

    const saved = localDB.getFavoritesForUser(currentUser.id);
    setFavorites(Array.isArray(saved) ? saved : []);
    setIsHydrated(true);
}, [currentUser?.id]);

    // Sync favorites với localStorage mỗi khi thay đổi
    useEffect(() => {
    if (!currentUser?.id || !isHydrated) return;
    localDB.setFavoritesForUser(currentUser.id, favorites);
}, [favorites, currentUser?.id, isHydrated]);

    // Lấy reviews theo store ID
    const getReviewsByStoreId = (storeId) => {
        return reviews.filter((review) => review.store_id === storeId);
    };

    // Kiểm tra store có phải favorite không
    const isFavorite = (storeId) => {
        if (!isAuthenticated || !currentUser?.id) return false;
        const numericStoreId = typeof storeId === 'string' ? parseInt(storeId, 10) : storeId;
        return favorites.includes(numericStoreId);
    };

    // Toggle favorite
    const toggleFavorite = (storeId) => {
        if (!isAuthenticated || !currentUser?.id) {
            console.warn("User must be logged in to favorite stores");
            return;
        }

        const numericStoreId = typeof storeId === 'string' ? parseInt(storeId, 10) : storeId;
        const isCurrentlyFavorite = favorites.includes(numericStoreId);

        if (isCurrentlyFavorite) {
            // Xóa khỏi favorites
            setFavorites((prev) => prev.filter(id => id !== numericStoreId));
        } else {
            // Thêm vào favorites
            setFavorites(prev =>
    prev.includes(numericStoreId)
        ? prev.filter(id => id !== numericStoreId)
        : [...prev, numericStoreId]
);
        }
    };

    // Lấy favorite stores của user hiện tại
    const favoriteStores = useMemo(() => {
    if (!isAuthenticated || !currentUser?.id) return [];
    return stores.filter(store => favorites.includes(store.id));
}, [stores, favorites, isAuthenticated, currentUser?.id]);

    // Filter stores theo rating, services và space_type
    const filterStores = (minRating = 0, selectedServices = [], selectedSpaceTypes = []) => {
        return stores.filter((store) => {
            // Filter theo rating
            const ratingMatch = store.avg_rating >= minRating;

            // Filter theo services (nếu có chọn services)
            const servicesMatch =
                selectedServices.length === 0 ||
                selectedServices.every((service) => store.services.includes(service));

            // Filter theo space_type (indoor/outdoor)
            const spaceTypeMatch =
                selectedSpaceTypes.length === 0 ||
                selectedSpaceTypes.some(
                    (spaceType) =>
                        store.space_type === "both" || store.space_type === spaceType
                );

            return ratingMatch && servicesMatch && spaceTypeMatch;
        });
    };

    // Sort stores
    const sortStores = (storeList, sortBy = "rating") => {
        const sorted = [...storeList];

        switch (sortBy) {
            case "rating":
                return sorted.sort((a, b) => b.avg_rating - a.avg_rating);
            case "reviews":
                return sorted.sort((a, b) => b.review_count - a.review_count);
            case "name":
                return sorted.sort((a, b) => a.name_jp.localeCompare(b.name_jp));
            default:
                return sorted;
        }
    };

    // Search stores theo tên hoặc địa chỉ
    const searchStores = (query) => {
        if (!query) return stores;
        const lowercaseQuery = query.toLowerCase();
        return stores.filter(
            (store) =>
                store.name_jp.toLowerCase().includes(lowercaseQuery) ||
                store.address_jp.toLowerCase().includes(lowercaseQuery) ||
                store.description_jp.toLowerCase().includes(lowercaseQuery)
        );
    };

    // Lấy store theo ID
    const getStoreById = (storeId) => {
        return stores.find((store) => store.id === parseInt(storeId, 10));
    };

    // Thêm review mới vào danh sách và cập nhật store stats (avg_rating, review_count)
    const addReview = async (storeId, newReview) => {
        try {
            // Persist review to Firebase Firestore
            const payloadToPersist = {
                ...newReview,
                store_id: storeId,
                rating: typeof newReview.rating === 'number' ? newReview.rating : Number(newReview.rating) || 0,
                comment: newReview.comment || '',
                images: Array.isArray(newReview.images) ? newReview.images : [],
                user_name: newReview.user_name || newReview.author || '匿名',
                user_avatar: newReview.user_avatar || newReview.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=random',
            };
            
            const createdReview = await firebaseAddReview(payloadToPersist);
            console.log('[useStoreData] addReview persisted to Firebase:', createdReview);

            // Update local state with the newly persisted review
            setReviews((prevReviews) => [createdReview, ...prevReviews]);

            // Update stores stats
            setStores((prevStores) =>
                prevStores.map((s) => {
                    if (s.id === storeId) {
                        const oldCount = s.review_count ?? 0;
                        const oldAvg = s.avg_rating ?? 0;
                        const newCount = oldCount + 1;
                        const newAvg = (oldAvg * oldCount + createdReview.rating) / newCount;
                        return {
                            ...s,
                            review_count: newCount,
                            avg_rating: parseFloat(newAvg.toFixed(1)),
                        };
                    }
                    return s;
                })
            );

            return createdReview;
        } catch (error) {
            console.error('[useStoreData] Error adding review:', error);
            throw error;
        }
    };

    return {
        stores,
        reviews,
        favorites,
        favoriteStores,
        isLoadingReviews,
        getReviewsByStoreId,
        isFavorite,
        toggleFavorite,
        filterStores,
        sortStores,
        searchStores,
        getStoreById,
        addReview,
    };
};