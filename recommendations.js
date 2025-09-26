// AI-Powered Recommendations for Fashion Bloom

class RecommendationEngine {
    constructor() {
        this.userProfile = this.loadUserProfile();
        this.viewHistory = this.loadViewHistory();
        this.purchaseHistory = this.loadPurchaseHistory();
        this.init();
    }

    init() {
        this.updateRecommendations();
        this.trackPageViews();
    }

    // Load user profile from localStorage
    loadUserProfile() {
        const profile = localStorage.getItem('fashionBloomUserProfile');
        return profile ? JSON.parse(profile) : {
            preferences: {},
            demographics: {},
            behaviorScore: {}
        };
    }

    // Save user profile
    saveUserProfile() {
        localStorage.setItem('fashionBloomUserProfile', JSON.stringify(this.userProfile));
    }

    // Load view history
    loadViewHistory() {
        const history = localStorage.getItem('fashionBloomViewHistory');
        return history ? JSON.parse(history) : [];
    }

    // Save view history
    saveViewHistory() {
        localStorage.setItem('fashionBloomViewHistory', JSON.stringify(this.viewHistory));
    }

    // Load purchase history
    loadPurchaseHistory() {
        const history = localStorage.getItem('fashionBloomPurchaseHistory');
        return history ? JSON.parse(history) : [];
    }

    // Save purchase history
    savePurchaseHistory() {
        localStorage.setItem('fashionBloomPurchaseHistory', JSON.stringify(this.purchaseHistory));
    }

    // Track page views for recommendations
    trackPageViews() {
        // Track product views
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const productCard = entry.target;
                    const productId = parseInt(productCard.dataset.productId);
                    if (productId) {
                        this.trackProductView(productId);
                    }
                }
            });
        }, { threshold: 0.5, rootMargin: '0px 0px -100px 0px' });

        // Observe all product cards
        document.querySelectorAll('.product-card').forEach(card => {
            observer.observe(card);
        });
    }

    // Track product view
    trackProductView(productId) {
        const product = window.ProductsAPI.getProductById(productId);
        if (!product) return;

        const viewData = {
            productId: productId,
            category: product.category,
            price: product.price,
            timestamp: new Date().toISOString(),
            duration: 0 // Will be updated when user leaves
        };

        // Add to view history
        this.viewHistory.unshift(viewData);
        
        // Keep only last 100 views
        if (this.viewHistory.length > 100) {
            this.viewHistory = this.viewHistory.slice(0, 100);
        }

        this.saveViewHistory();
        this.updateUserProfile(product);
        this.updateRecommendations();
    }

    // Track purchase
    trackPurchase(items) {
        const purchaseData = {
            items: items,
            total: items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
            timestamp: new Date().toISOString()
        };

        this.purchaseHistory.unshift(purchaseData);
        this.savePurchaseHistory();

        // Update user profile based on purchase
        items.forEach(item => {
            const product = window.ProductsAPI.getProductById(item.productId);
            if (product) {
                this.updateUserProfile(product, 'purchase');
            }
        });

        this.updateRecommendations();
    }

    // Update user profile based on behavior
    updateUserProfile(product, action = 'view') {
        const weight = action === 'purchase' ? 5 : action === 'cart' ? 3 : 1;

        // Update category preferences
        if (!this.userProfile.preferences.categories) {
            this.userProfile.preferences.categories = {};
        }
        
        const category = product.category;
        this.userProfile.preferences.categories[category] = 
            (this.userProfile.preferences.categories[category] || 0) + weight;

        // Update price range preferences
        if (!this.userProfile.preferences.priceRanges) {
            this.userProfile.preferences.priceRanges = {};
        }

        const priceRange = this.getPriceRange(product.price);
        this.userProfile.preferences.priceRanges[priceRange] = 
            (this.userProfile.preferences.priceRanges[priceRange] || 0) + weight;

        // Update brand preferences (if available)
        if (product.brand) {
            if (!this.userProfile.preferences.brands) {
                this.userProfile.preferences.brands = {};
            }
            this.userProfile.preferences.brands[product.brand] = 
                (this.userProfile.preferences.brands[product.brand] || 0) + weight;
        }

        this.saveUserProfile();
    }

    // Get price range category
    getPriceRange(price) {
        if (price < 100) return 'budget';
        if (price < 300) return 'mid-range';
        if (price < 500) return 'premium';
        return 'luxury';
    }

    // Generate personalized recommendations
    generateRecommendations(limit = 8) {
        const allProducts = window.ProductsAPI.getAllProducts();
        const viewedProductIds = this.viewHistory.map(view => view.productId);
        const purchasedProductIds = this.purchaseHistory.flatMap(purchase => 
            purchase.items.map(item => item.productId)
        );

        // Filter out already viewed/purchased products
        const candidateProducts = allProducts.filter(product => 
            !viewedProductIds.includes(product.id) && 
            !purchasedProductIds.includes(product.id)
        );

        // Score products based on user preferences
        const scoredProducts = candidateProducts.map(product => ({
            ...product,
            score: this.calculateRecommendationScore(product)
        }));

        // Sort by score and return top recommendations
        return scoredProducts
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }

    // Calculate recommendation score for a product
    calculateRecommendationScore(product) {
        let score = 0;

        // Base score from product rating and popularity
        score += product.rating * 10;
        score += Math.log(product.reviews + 1) * 5;

        // Category preference score
        const categoryPreference = this.userProfile.preferences.categories?.[product.category] || 0;
        score += categoryPreference * 20;

        // Price range preference score
        const priceRange = this.getPriceRange(product.price);
        const pricePreference = this.userProfile.preferences.priceRanges?.[priceRange] || 0;
        score += pricePreference * 15;

        // Brand preference score (if available)
        if (product.brand) {
            const brandPreference = this.userProfile.preferences.brands?.[product.brand] || 0;
            score += brandPreference * 10;
        }

        // Collaborative filtering score
        score += this.getCollaborativeFilteringScore(product);

        // Content-based filtering score
        score += this.getContentBasedScore(product);

        // Trending score (simulated)
        score += this.getTrendingScore(product);

        // Discount bonus
        if (window.ProductsAPI.isOnSale(product)) {
            score += 25;
        }

        return score;
    }

    // Collaborative filtering score (simplified)
    getCollaborativeFilteringScore(product) {
        // Find users with similar behavior patterns
        // In a real system, this would use a proper collaborative filtering algorithm
        
        let score = 0;
        const recentViews = this.viewHistory.slice(0, 20);
        const viewedCategories = [...new Set(recentViews.map(view => {
            const viewedProduct = window.ProductsAPI.getProductById(view.productId);
            return viewedProduct ? viewedProduct.category : null;
        }))].filter(Boolean);

        // Boost products from categories the user has shown interest in
        if (viewedCategories.includes(product.category)) {
            score += 30;
        }

        return score;
    }

    // Content-based filtering score
    getContentBasedScore(product) {
        let score = 0;
        
        // Find similar products based on features
        const recentViews = this.viewHistory.slice(0, 10);
        
        recentViews.forEach(view => {
            const viewedProduct = window.ProductsAPI.getProductById(view.productId);
            if (viewedProduct) {
                // Same category bonus
                if (viewedProduct.category === product.category) {
                    score += 20;
                }
                
                // Similar price range bonus
                const viewedPriceRange = this.getPriceRange(viewedProduct.price);
                const productPriceRange = this.getPriceRange(product.price);
                if (viewedPriceRange === productPriceRange) {
                    score += 15;
                }
                
                // Similar rating bonus
                const ratingDiff = Math.abs(viewedProduct.rating - product.rating);
                if (ratingDiff < 0.5) {
                    score += 10;
                }
            }
        });

        return score;
    }

    // Trending score (simulated)
    getTrendingScore(product) {
        // Simulate trending based on product ID and current time
        // In a real system, this would be based on actual trending data
        const trendingFactor = Math.sin(product.id + Date.now() / 86400000) * 20 + 20;
        return Math.max(0, trendingFactor);
    }

    // Get recommendations for specific category
    getCategoryRecommendations(category, limit = 4) {
        const categoryProducts = window.ProductsAPI.getProductsByCategory(category);
        const viewedProductIds = this.viewHistory.map(view => view.productId);
        
        const candidateProducts = categoryProducts.filter(product => 
            !viewedProductIds.includes(product.id)
        );

        const scoredProducts = candidateProducts.map(product => ({
            ...product,
            score: this.calculateRecommendationScore(product)
        }));

        return scoredProducts
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }

    // Get "Frequently Bought Together" recommendations
    getFrequentlyBoughtTogether(productId, limit = 3) {
        // Simulate frequently bought together based on category and price similarity
        const baseProduct = window.ProductsAPI.getProductById(productId);
        if (!baseProduct) return [];

        const allProducts = window.ProductsAPI.getAllProducts();
        const candidates = allProducts.filter(product => 
            product.id !== productId &&
            (product.category === baseProduct.category || 
             Math.abs(product.price - baseProduct.price) < 100)
        );

        return candidates
            .sort((a, b) => b.rating - a.rating)
            .slice(0, limit);
    }

    // Get "Customers Also Viewed" recommendations
    getCustomersAlsoViewed(productId, limit = 4) {
        const baseProduct = window.ProductsAPI.getProductById(productId);
        if (!baseProduct) return [];

        // Find products from the same category with similar ratings
        const categoryProducts = window.ProductsAPI.getProductsByCategory(baseProduct.category);
        const candidates = categoryProducts.filter(product => 
            product.id !== productId &&
            Math.abs(product.rating - baseProduct.rating) < 1
        );

        return candidates
            .sort((a, b) => b.reviews - a.reviews)
            .slice(0, limit);
    }

    // Update recommendations display
    updateRecommendations() {
        this.updatePersonalizedRecommendations();
        this.updateTrendingProducts();
        this.updateRecentlyViewed();
    }

    // Update personalized recommendations section
    updatePersonalizedRecommendations() {
        const recommendationsGrid = document.getElementById('recommendations-grid');
        if (!recommendationsGrid) return;

        const recommendations = this.generateRecommendations(4);
        
        if (recommendations.length === 0) {
            // Show popular products if no personalized recommendations
            const popularProducts = window.ProductsAPI.getFeaturedProducts(4);
            recommendationsGrid.innerHTML = popularProducts.map(product => 
                this.createProductCard(product)
            ).join('');
        } else {
            recommendationsGrid.innerHTML = recommendations.map(product => 
                this.createProductCard(product)
            ).join('');
        }
    }

    // Update trending products
    updateTrendingProducts() {
        // This could be a separate section for trending products
        const trendingSection = document.getElementById('trending-products');
        if (!trendingSection) return;

        const allProducts = window.ProductsAPI.getAllProducts();
        const trendingProducts = allProducts
            .map(product => ({
                ...product,
                trendingScore: this.getTrendingScore(product)
            }))
            .sort((a, b) => b.trendingScore - a.trendingScore)
            .slice(0, 4);

        trendingSection.innerHTML = trendingProducts.map(product => 
            this.createProductCard(product)
        ).join('');
    }

    // Update recently viewed products
    updateRecentlyViewed() {
        const recentlyViewedSection = document.getElementById('recently-viewed');
        if (!recentlyViewedSection) return;

        const recentViews = this.viewHistory.slice(0, 4);
        const recentProducts = recentViews.map(view => 
            window.ProductsAPI.getProductById(view.productId)
        ).filter(Boolean);

        if (recentProducts.length > 0) {
            recentlyViewedSection.innerHTML = `
                <div class="section-header">
                    <h3>Recently Viewed</h3>
                </div>
                <div class="products-grid">
                    ${recentProducts.map(product => this.createProductCard(product)).join('')}
                </div>
            `;
            recentlyViewedSection.style.display = 'block';
        } else {
            recentlyViewedSection.style.display = 'none';
        }
    }

    // Create product card HTML
    createProductCard(product) {
        const discountPercentage = window.ProductsAPI.getDiscountPercentage(product.originalPrice, product.price);
        
        return `
            <div class="product-card" data-product-id="${product.id}">
                <div class="product-image">
                    <img src="${product.image}" alt="${product.name}" loading="lazy">
                    ${window.ProductsAPI.isOnSale(product) ? `<div class="sale-badge">${discountPercentage}% OFF</div>` : ''}
                    <div class="product-actions">
                        <button class="action-btn wishlist-btn" onclick="toggleWishlist(${product.id})">
                            <i class="fas fa-heart"></i>
                        </button>
                        <button class="action-btn quick-view-btn" onclick="quickView(${product.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <div class="product-price">
                        <span class="current-price">$${product.price}</span>
                        ${product.originalPrice ? `<span class="original-price">$${product.originalPrice}</span>` : ''}
                    </div>
                    <div class="product-rating">
                        <div class="stars">
                            ${this.generateStars(product.rating)}
                        </div>
                        <span class="rating-text">(${product.reviews} reviews)</span>
                    </div>
                    <button class="add-to-cart" onclick="addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;
    }

    // Generate star rating HTML
    generateStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 !== 0;
        let starsHTML = '';

        for (let i = 0; i < fullStars; i++) {
            starsHTML += '<i class="fas fa-star"></i>';
        }

        if (hasHalfStar) {
            starsHTML += '<i class="fas fa-star-half-alt"></i>';
        }

        const emptyStars = 5 - Math.ceil(rating);
        for (let i = 0; i < emptyStars; i++) {
            starsHTML += '<i class="far fa-star"></i>';
        }

        return starsHTML;
    }

    // Get user insights for analytics
    getUserInsights() {
        const categoryPreferences = this.userProfile.preferences.categories || {};
        const pricePreferences = this.userProfile.preferences.priceRanges || {};
        
        return {
            topCategories: Object.entries(categoryPreferences)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 3)
                .map(([category, score]) => ({ category, score })),
            preferredPriceRange: Object.entries(pricePreferences)
                .sort(([,a], [,b]) => b - a)[0]?.[0] || 'unknown',
            totalViews: this.viewHistory.length,
            totalPurchases: this.purchaseHistory.length,
            averageSessionDuration: this.calculateAverageSessionDuration(),
            recommendationAccuracy: this.calculateRecommendationAccuracy()
        };
    }

    // Calculate average session duration
    calculateAverageSessionDuration() {
        if (this.viewHistory.length === 0) return 0;
        
        const totalDuration = this.viewHistory.reduce((sum, view) => sum + (view.duration || 0), 0);
        return totalDuration / this.viewHistory.length;
    }

    // Calculate recommendation accuracy (simulated)
    calculateRecommendationAccuracy() {
        // In a real system, this would track how often recommended products are clicked/purchased
        return Math.random() * 0.3 + 0.6; // Simulate 60-90% accuracy
    }

    // Clear user data (for privacy)
    clearUserData() {
        this.userProfile = { preferences: {}, demographics: {}, behaviorScore: {} };
        this.viewHistory = [];
        this.purchaseHistory = [];
        
        localStorage.removeItem('fashionBloomUserProfile');
        localStorage.removeItem('fashionBloomViewHistory');
        localStorage.removeItem('fashionBloomPurchaseHistory');
        
        this.updateRecommendations();
    }
}

// Add recommendation-specific CSS
const recommendationStyles = document.createElement('style');
recommendationStyles.textContent = `
    .sale-badge {
        position: absolute;
        top: 8px;
        left: 8px;
        background: #e74c3c;
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.8rem;
        font-weight: 600;
        z-index: 2;
    }

    .recently-viewed {
        margin: 4rem 0;
        padding: 2rem 0;
        background: #f8f9fa;
    }

    .recently-viewed .section-header {
        text-align: left;
        margin-bottom: 2rem;
    }

    .recently-viewed .section-header h3 {
        color: #333;
        font-size: 1.5rem;
        margin-bottom: 0.5rem;
    }

    .recommendation-badge {
        position: absolute;
        top: 8px;
        right: 8px;
        background: #d4af37;
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: 600;
        z-index: 2;
    }

    .trending-indicator {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        color: #e74c3c;
        font-size: 0.8rem;
        font-weight: 600;
        margin-top: 0.5rem;
    }

    .trending-indicator i {
        animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
    }
`;
document.head.appendChild(recommendationStyles);

// Initialize recommendation engine
const recommendationEngine = new RecommendationEngine();

// Global functions for recommendation tracking
window.trackProductView = function(productId) {
    recommendationEngine.trackProductView(productId);
};

window.trackPurchase = function(items) {
    recommendationEngine.trackPurchase(items);
};

window.getRecommendations = function(limit = 4) {
    return recommendationEngine.generateRecommendations(limit);
};

window.getCategoryRecommendations = function(category, limit = 4) {
    return recommendationEngine.getCategoryRecommendations(category, limit);
};

// Export recommendation engine
window.recommendationEngine = recommendationEngine;

