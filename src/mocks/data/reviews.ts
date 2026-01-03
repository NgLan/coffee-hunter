// reviews.ts
import type { Review } from "../../types/review";

// --- MOCK DATA ---
export const MOCK_REVIEWS: Review[] = generateMockReviews();

function generateMockReviews(): Review[] {
    const reviews: Review[] = [];
    let reviewId = 1;
    
    const users = [
        { id: 1, name: "田中太郎", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=tanaka" },
        { id: 2, name: "佐藤花子", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=sato" },
        { id: 3, name: "鈴木一郎", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=suzuki" },
        { id: 4, name: "タイン", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=thanh" },
    ];

    const comments = [
        { rating: 5, text: "本当に素晴らしいカフェです！雰囲気が最高で、コーヒーもとても美味しかったです。" },
        { rating: 5, text: "完璧な場所です！友達と素敵な時間を過ごせました。" },
        { rating: 5, text: "スタッフがとても親切で、料理も美味しかったです。また来ます！" },
        { rating: 5, text: "居心地が良くて、何時間でもいられます。コーヒーの質が素晴らしい。" },
        { rating: 5, text: "景色が最高です！写真を撮るのに最適な場所。" },
        { rating: 4, text: "コーヒーの味は素晴らしいです。少し混雑していましたが、また来たいです。" },
        { rating: 4, text: "良いカフェですが、週末は予約が必要かもしれません。" },
        { rating: 4, text: "雰囲気が良く、仕事をするのに適しています。" },
        { rating: 4, text: "美味しいコーヒーとデザート。価格は少し高めです。" },
        { rating: 4, text: "静かで落ち着いた空間。読書に最適です。" },
        { rating: 3, text: "普通のカフェです。特に印象的なものはありませんでした。" },
        { rating: 3, text: "コーヒーは良いですが、サービスは改善の余地があります。" },
        { rating: 3, text: "価格に対して期待していたほどではありませんでした。" },
        { rating: 2, text: "混雑していて、席を見つけるのが大変でした。" },
        { rating: 2, text: "サービスが遅く、待ち時間が長かったです。" },
    ];

    const images = [
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600",
        "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=600",
        "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=600",
        "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=600",
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600",
    ];

    // Store 6 (Rooftop View - highest rating 4.9) gets 50 reviews
    for (let i = 0; i < 50; i++) {
        const user = users[i % users.length];
        const comment = comments[i % comments.length];
        const hasImage = i % 3 === 0; // Every 3rd review has images
        const imageCount = hasImage ? (i % 2 === 0 ? 2 : 1) : 0;
        
        reviews.push({
            id: reviewId++,
            user_id: user.id,
            store_id: 6,
            rating: comment.rating,
            comment: comment.text,
            created_at: new Date(2024, 10, 15 - Math.floor(i / 2), 10 + (i % 12), 30).toISOString(),
            images: hasImage ? images.slice(0, imageCount) : [],
            user_name: user.name,
            user_avatar: user.avatar,
        });
    }

    // All other stores (1-5, 7-15) get 20 reviews each
    const otherStores = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    for (const storeId of otherStores) {
        for (let i = 0; i < 20; i++) {
            const user = users[i % users.length];
            const comment = comments[i % comments.length];
            const hasImage = i % 4 === 0; // Every 4th review has images
            const imageCount = hasImage ? (i % 2 === 0 ? 1 : 2) : 0;
            
            reviews.push({
                id: reviewId++,
                user_id: user.id,
                store_id: storeId,
                rating: comment.rating,
                comment: comment.text,
                created_at: new Date(2024, 10, 20 - i, 9 + (i % 10), 15).toISOString(),
                images: hasImage ? images.slice(0, imageCount) : [],
                user_name: user.name,
                user_avatar: user.avatar,
            });
        }
    }

    return reviews;
}

// ===================================================================
// 📌 STORAGE KEY
// ===================================================================
const STORAGE_KEY = "reviews_data";

// ===================================================================
// 📌 Init reviews: combine localStorage + MOCK
// ===================================================================
export function initReviews(): Review[] {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_REVIEWS));
        return MOCK_REVIEWS;
    }

    return JSON.parse(saved) as Review[];
}

// ===================================================================
// 📌 Get reviews by store ID
// ===================================================================
export function getReviewsByStoreId(storeId: number): Review[] {
    const all = initReviews();
    return all.filter((r) => r.store_id === storeId);
}

// ===================================================================
// 📌 Save new review
// ===================================================================
export function addReview(newReview: Omit<Review, "id" | "created_at">) {
    const all = initReviews();

    // Generate unique ID
    const maxId = all.length > 0 ? Math.max(...all.map(r => r.id)) : 0;

    // Ensure required fields and defaults
    const review: Review = {
        ...newReview,
        id: maxId + 1,
        created_at: new Date().toISOString(),
        rating: typeof newReview.rating === 'number' ? newReview.rating : 0,
        comment: newReview.comment || '',
        images: Array.isArray(newReview.images) ? newReview.images : [],
        user_name: newReview.user_name || '匿名',
        user_avatar: newReview.user_avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=random',
        store_id: newReview.store_id,
        user_id: newReview.user_id,
    };

    all.unshift(review); // hiển thị review mới ở đầu

    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));

    return review;
}

// ===================================================================
// 📌 Update review
// ===================================================================
export function updateReview(reviewId: number, updates: Partial<Omit<Review, "id" | "created_at" | "user_id" | "store_id">>) {
    const all = initReviews();
    const index = all.findIndex(r => r.id === reviewId);
    
    if (index === -1) {
        throw new Error(`Review with id ${reviewId} not found`);
    }

    all[index] = {
        ...all[index],
        ...updates,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return all[index];
}

// ===================================================================
// 📌 Delete review
// ===================================================================
export function deleteReview(reviewId: number) {
    const all = initReviews();
    const filtered = all.filter(r => r.id !== reviewId);
    
    if (filtered.length === all.length) {
        throw new Error(`Review with id ${reviewId} not found`);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
}
