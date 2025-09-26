// Wishlist Management for Fashion Bloom

class Wishlist {
    constructor() {
        this.items = this.loadWishlist();
        this.init();
    }

    init() {
        this.updateWishlistDisplay();
        this.bindEvents();
    }

    // Load wishlist from localStorage
    loadWishlist() {
        const savedWishlist = localStorage.getItem('fashionBloomWishlist');
        return savedWishlist ? JSON.parse(savedWishlist) : [];
    }

    // Save wishlist to localStorage
    saveWishlist() {
        localStorage.setItem('fashionBloomWishlist', JSON.stringify(this.items));
    }

    // Add item to wishlist
    addItem(productId) {
        const product = window.ProductsAPI.getProductById(productId);
        if (!product) {
            this.showNotification('Product not found', 'error');
            return false;
        }

        // Check if item already exists
        const existingItem = this.items.find(item => item.productId === productId);
        if (existingItem) {
            this.showNotification('Item already in wishlist', 'info');
            return false;
        }

        this.items.push({
            productId: productId,
            addedAt: new Date().toISOString()
        });

        this.saveWishlist();
        this.updateWishlistDisplay();
        this.showNotification('Added to wishlist!', 'success');
        
        // Track user behavior
        window.ProductsAPI.trackUserBehavior('add_to_wishlist', productId, product.category);
        
        return true;
    }

    // Remove item from wishlist
    removeItem(productId) {
        const itemIndex = this.items.findIndex(item => item.productId === productId);
        
        if (itemIndex > -1) {
            this.items.splice(itemIndex, 1);
            this.saveWishlist();
            this.updateWishlistDisplay();
            this.showNotification('Removed from wishlist', 'info');
            return true;
        }
        
        return false;
    }

    // Toggle item in wishlist
    toggleItem(productId) {
        const existingItem = this.items.find(item => item.productId === productId);
        
        if (existingItem) {
            return this.removeItem(productId);
        } else {
            return this.addItem(productId);
        }
    }

    // Check if item is in wishlist
    isInWishlist(productId) {
        return this.items.some(item => item.productId === productId);
    }

    // Clear entire wishlist
    clearWishlist() {
        this.items = [];
        this.saveWishlist();
        this.updateWishlistDisplay();
        this.showNotification('Wishlist cleared', 'info');
    }

    // Get wishlist item count
    getItemCount() {
        return this.items.length;
    }

    // Get wishlist items with product details
    getWishlistItemsWithDetails() {
        return this.items.map(item => {
            const product = window.ProductsAPI.getProductById(item.productId);
            return {
                ...item,
                product: product
            };
        }).filter(item => item.product); // Filter out items where product wasn't found
    }

    // Update wishlist display
    updateWishlistDisplay() {
        this.updateWishlistCount();
        this.updateWishlistSidebar();
        this.updateWishlistButtons();
    }

    // Update wishlist count in header
    updateWishlistCount() {
        const wishlistCountElement = document.getElementById('wishlist-count');
        if (wishlistCountElement) {
            wishlistCountElement.textContent = this.getItemCount();
        }
    }

    // Update wishlist sidebar content
    updateWishlistSidebar() {
        const wishlistItemsContainer = document.getElementById('wishlist-items');
        
        if (!wishlistItemsContainer) return;

        const wishlistItems = this.getWishlistItemsWithDetails();
        
        if (wishlistItems.length === 0) {
            wishlistItemsContainer.innerHTML = `
                <div class="empty-wishlist">
                    <i class="fas fa-heart" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <p>Your wishlist is empty</p>
                    <a href="#products" class="btn btn-primary" onclick="wishlist.closeSidebar()">Start Shopping</a>
                </div>
            `;
            return;
        }

        wishlistItemsContainer.innerHTML = wishlistItems.map(item => this.createWishlistItemHTML(item)).join('');
    }

    // Create HTML for wishlist item
    createWishlistItemHTML(item) {
        const product = item.product;
        const discountPercentage = window.ProductsAPI.getDiscountPercentage(product.originalPrice, product.price);
        const isOnSale = window.ProductsAPI.isOnSale(product);
        
        return `
            <div class="wishlist-item" data-product-id="${product.id}">
                <div class="wishlist-item-image">
                    <img src="${product.image}" alt="${product.name}" loading="lazy">
                    ${isOnSale ? `<div class="sale-badge">${discountPercentage}% OFF</div>` : ''}
                </div>
                <div class="wishlist-item-details">
                    <h4 class="wishlist-item-title">${product.name}</h4>
                    <div class="wishlist-item-price">
                        <span class="current-price">$${product.price}</span>
                        ${product.originalPrice ? `<span class="original-price">$${product.originalPrice}</span>` : ''}
                    </div>
                    <div class="wishlist-item-rating">
                        <div class="stars">
                            ${this.generateStars(product.rating)}
                        </div>
                        <span class="rating-text">(${product.reviews})</span>
                    </div>
                    <div class="wishlist-item-actions">
                        <button class="btn btn-primary btn-sm" onclick="wishlist.addToCartFromWishlist(${product.id})">
                            <i class="fas fa-shopping-cart"></i> Add to Cart
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="wishlist.shareProduct(${product.id})">
                            <i class="fas fa-share"></i> Share
                        </button>
                    </div>
                    <div class="wishlist-item-date">
                        Added on ${new Date(item.addedAt).toLocaleDateString()}
                    </div>
                </div>
                <button class="remove-wishlist-btn" onclick="wishlist.removeItem(${product.id})" title="Remove from wishlist">
                    <i class="fas fa-times"></i>
                </button>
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

    // Update wishlist buttons on product cards
    updateWishlistButtons() {
        document.querySelectorAll('.wishlist-btn').forEach(btn => {
            const productCard = btn.closest('.product-card');
            if (!productCard) return;
            
            const productId = parseInt(productCard.dataset.productId);
            const isInWishlist = this.isInWishlist(productId);
            
            if (isInWishlist) {
                btn.classList.add('active');
                btn.style.backgroundColor = '#d4af37';
                btn.style.color = '#ffffff';
                btn.innerHTML = '<i class="fas fa-heart"></i>';
            } else {
                btn.classList.remove('active');
                btn.style.backgroundColor = '#ffffff';
                btn.style.color = '#333333';
                btn.innerHTML = '<i class="far fa-heart"></i>';
            }
        });
    }

    // Bind events
    bindEvents() {
        // Add event listeners for wishlist functionality
        document.addEventListener('click', (e) => {
            if (e.target.closest('.wishlist-btn')) {
                e.preventDefault();
                const productCard = e.target.closest('.product-card');
                if (productCard) {
                    const productId = parseInt(productCard.dataset.productId);
                    this.toggleItem(productId);
                }
            }
        });
    }

    // Open wishlist sidebar
    openSidebar() {
        const wishlistSidebar = document.getElementById('wishlist-sidebar');
        const overlay = document.getElementById('overlay');
        
        if (wishlistSidebar && overlay) {
            wishlistSidebar.classList.add('active');
            overlay.classList.add('active');
            this.updateWishlistSidebar();
        }
    }

    // Close wishlist sidebar
    closeSidebar() {
        const wishlistSidebar = document.getElementById('wishlist-sidebar');
        const overlay = document.getElementById('overlay');
        
        if (wishlistSidebar && overlay) {
            wishlistSidebar.classList.remove('active');
            overlay.classList.remove('active');
        }
    }

    // Add to cart from wishlist
    addToCartFromWishlist(productId) {
        if (window.cart && window.cart.addItem) {
            const success = window.cart.addItem(productId);
            if (success) {
                // Optionally remove from wishlist after adding to cart
                // this.removeItem(productId);
            }
        } else {
            this.showNotification('Cart functionality not available', 'error');
        }
    }

    // Share product
    shareProduct(productId) {
        const product = window.ProductsAPI.getProductById(productId);
        if (!product) return;

        // Check if Web Share API is supported
        if (navigator.share) {
            navigator.share({
                title: product.name,
                text: `Check out this amazing ${product.name} from Fashion Bloom!`,
                url: window.location.href + `#product-${productId}`
            }).catch(err => {
                console.log('Error sharing:', err);
                this.fallbackShare(product);
            });
        } else {
            this.fallbackShare(product);
        }
    }

    // Fallback share method
    fallbackShare(product) {
        const shareModal = document.createElement('div');
        shareModal.className = 'share-modal';
        shareModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Share ${product.name}</h3>
                    <button class="close-modal" onclick="this.closest('.share-modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="share-options">
                        <button class="share-btn facebook" onclick="wishlist.shareToSocial('facebook', ${product.id})">
                            <i class="fab fa-facebook"></i> Facebook
                        </button>
                        <button class="share-btn twitter" onclick="wishlist.shareToSocial('twitter', ${product.id})">
                            <i class="fab fa-twitter"></i> Twitter
                        </button>
                        <button class="share-btn whatsapp" onclick="wishlist.shareToSocial('whatsapp', ${product.id})">
                            <i class="fab fa-whatsapp"></i> WhatsApp
                        </button>
                        <button class="share-btn copy" onclick="wishlist.copyProductLink(${product.id})">
                            <i class="fas fa-copy"></i> Copy Link
                        </button>
                    </div>
                </div>
            </div>
        `;

        shareModal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        document.body.appendChild(shareModal);
    }

    // Share to social media
    shareToSocial(platform, productId) {
        const product = window.ProductsAPI.getProductById(productId);
        if (!product) return;

        const url = encodeURIComponent(window.location.href + `#product-${productId}`);
        const text = encodeURIComponent(`Check out this amazing ${product.name} from Fashion Bloom!`);
        
        let shareUrl;
        
        switch(platform) {
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
                break;
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${text}%20${url}`;
                break;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
        
        // Close share modal
        const modal = document.querySelector('.share-modal');
        if (modal) modal.remove();
    }

    // Copy product link
    copyProductLink(productId) {
        const link = window.location.href + `#product-${productId}`;
        
        if (navigator.clipboard) {
            navigator.clipboard.writeText(link).then(() => {
                this.showNotification('Link copied to clipboard!', 'success');
            }).catch(() => {
                this.fallbackCopyLink(link);
            });
        } else {
            this.fallbackCopyLink(link);
        }
        
        // Close share modal
        const modal = document.querySelector('.share-modal');
        if (modal) modal.remove();
    }

    // Fallback copy method
    fallbackCopyLink(link) {
        const textArea = document.createElement('textarea');
        textArea.value = link;
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            this.showNotification('Link copied to clipboard!', 'success');
        } catch (err) {
            this.showNotification('Failed to copy link', 'error');
        }
        
        document.body.removeChild(textArea);
    }

    // Show notification
    showNotification(message, type = 'info') {
        // Use the global notification function if available
        if (typeof showNotification === 'function') {
            showNotification(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Get wishlist analytics
    getWishlistAnalytics() {
        const items = this.getWishlistItemsWithDetails();
        return {
            itemCount: this.getItemCount(),
            categories: [...new Set(items.map(item => item.product.category))],
            averagePrice: items.length > 0 ? items.reduce((sum, item) => sum + item.product.price, 0) / items.length : 0,
            items: items.map(item => ({
                productId: item.productId,
                name: item.product.name,
                category: item.product.category,
                price: item.product.price,
                addedAt: item.addedAt
            }))
        };
    }

    // Export wishlist data
    exportWishlist() {
        const items = this.getWishlistItemsWithDetails();
        const exportData = {
            exportDate: new Date().toISOString(),
            itemCount: this.getItemCount(),
            items: items.map(item => ({
                name: item.product.name,
                price: item.product.price,
                category: item.product.category,
                addedDate: item.addedAt,
                productUrl: window.location.href + `#product-${item.productId}`
            }))
        };

        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = 'fashion-bloom-wishlist.json';
        link.click();
        
        this.showNotification('Wishlist exported successfully!', 'success');
    }
}

// Add wishlist-specific CSS
const wishlistStyles = document.createElement('style');
wishlistStyles.textContent = `
    .wishlist-item {
        display: flex;
        padding: 1rem;
        border-bottom: 1px solid #eee;
        gap: 1rem;
        position: relative;
    }

    .wishlist-item-image {
        width: 80px;
        height: 80px;
        border-radius: 8px;
        overflow: hidden;
        flex-shrink: 0;
        position: relative;
    }

    .wishlist-item-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .sale-badge {
        position: absolute;
        top: 4px;
        left: 4px;
        background: #e74c3c;
        color: white;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: 600;
    }

    .wishlist-item-details {
        flex: 1;
    }

    .wishlist-item-title {
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: #333;
    }

    .wishlist-item-price {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }

    .current-price {
        font-weight: 600;
        color: #d4af37;
        font-size: 1.1rem;
    }

    .original-price {
        text-decoration: line-through;
        color: #999;
        font-size: 0.9rem;
    }

    .wishlist-item-rating {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.75rem;
    }

    .stars {
        color: #d4af37;
        font-size: 0.9rem;
    }

    .rating-text {
        font-size: 0.8rem;
        color: #666;
    }

    .wishlist-item-actions {
        display: flex;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }

    .btn-sm {
        padding: 6px 12px;
        font-size: 0.8rem;
    }

    .wishlist-item-date {
        font-size: 0.8rem;
        color: #999;
    }

    .remove-wishlist-btn {
        position: absolute;
        top: 0.5rem;
        right: 0.5rem;
        background: none;
        border: none;
        color: #e74c3c;
        cursor: pointer;
        padding: 0.25rem;
        border-radius: 4px;
        transition: background-color 0.3s ease;
    }

    .remove-wishlist-btn:hover {
        background: #fee;
    }

    .empty-wishlist {
        text-align: center;
        padding: 2rem;
        color: #666;
    }

    .wishlist-btn.active {
        background-color: #d4af37 !important;
        color: #ffffff !important;
    }

    .share-modal .modal-content {
        background: white;
        border-radius: 12px;
        padding: 2rem;
        max-width: 400px;
        width: 90%;
    }

    .share-options {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
    }

    .share-btn {
        padding: 1rem;
        border: 2px solid #ddd;
        background: white;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        transition: all 0.3s ease;
        font-weight: 500;
    }

    .share-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }

    .share-btn.facebook:hover {
        border-color: #1877f2;
        color: #1877f2;
    }

    .share-btn.twitter:hover {
        border-color: #1da1f2;
        color: #1da1f2;
    }

    .share-btn.whatsapp:hover {
        border-color: #25d366;
        color: #25d366;
    }

    .share-btn.copy:hover {
        border-color: #666;
        color: #666;
    }
`;
document.head.appendChild(wishlistStyles);

// Initialize wishlist
const wishlist = new Wishlist();

// Global functions for wishlist operations
window.toggleWishlist = function(productId) {
    return wishlist.toggleItem(productId);
};

window.addToWishlist = function(productId) {
    return wishlist.addItem(productId);
};

window.removeFromWishlist = function(productId) {
    return wishlist.removeItem(productId);
};

// Export wishlist instance
window.wishlist = wishlist;

