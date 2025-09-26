// Main JavaScript for Fashion Bloom Website

// DOM Elements
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const cartIcon = document.getElementById('cart-icon');
const wishlistIcon = document.getElementById('wishlist-icon');
const cartSidebar = document.getElementById('cart-sidebar');
const wishlistSidebar = document.getElementById('wishlist-sidebar');
const closeCart = document.getElementById('close-cart');
const closeWishlist = document.getElementById('close-wishlist');
const overlay = document.getElementById('overlay');
const searchInput = document.querySelector('.search-input');
const searchIcon = document.querySelector('.search-icon');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeSidebars();
    initializeSearch();
    initializeScrollEffects();
    initializeNewsletterForm();
    loadFeaturedProducts();
    loadRecommendations();
    updateCartCount();
    updateWishlistCount();
});

// Navigation functionality
function initializeNavigation() {
    // Mobile menu toggle
    hamburger.addEventListener('click', function() {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        overlay.classList.toggle('active');
    });

    // Close mobile menu when clicking on overlay
    overlay.addEventListener('click', function() {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
        overlay.classList.remove('active');
        cartSidebar.classList.remove('active');
        wishlistSidebar.classList.remove('active');
    });

    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                // Close mobile menu if open
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                overlay.classList.remove('active');
            }
        });
    });

    // Header scroll effect
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        if (window.scrollY > 100) {
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
            header.style.backdropFilter = 'blur(10px)';
        } else {
            header.style.backgroundColor = '#ffffff';
            header.style.backdropFilter = 'none';
        }
    });
}

// Sidebar functionality
function initializeSidebars() {
    // Cart sidebar
    cartIcon.addEventListener('click', function(e) {
        e.preventDefault();
        cartSidebar.classList.add('active');
        overlay.classList.add('active');
        loadCartItems();
    });

    closeCart.addEventListener('click', function() {
        cartSidebar.classList.remove('active');
        overlay.classList.remove('active');
    });

    // Wishlist sidebar
    wishlistIcon.addEventListener('click', function(e) {
        e.preventDefault();
        wishlistSidebar.classList.add('active');
        overlay.classList.add('active');
        loadWishlistItems();
    });

    closeWishlist.addEventListener('click', function() {
        wishlistSidebar.classList.remove('active');
        overlay.classList.remove('active');
    });
}

// Search functionality
function initializeSearch() {
    searchIcon.addEventListener('click', function() {
        performSearch();
    });

    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });

    searchInput.addEventListener('input', function() {
        if (this.value.length > 2) {
            showSearchSuggestions(this.value);
        } else {
            hideSearchSuggestions();
        }
    });
}

function performSearch() {
    const query = searchInput.value.trim();
    if (query) {
        console.log('Searching for:', query);
        // Implement search functionality
        searchProducts(query);
    }
}

function searchProducts(query) {
    // This would typically make an API call to search products
    console.log('Searching products for:', query);
    // For now, we'll just filter the displayed products
    const products = document.querySelectorAll('.product-card');
    products.forEach(product => {
        const title = product.querySelector('.product-title').textContent.toLowerCase();
        if (title.includes(query.toLowerCase())) {
            product.style.display = 'block';
        } else {
            product.style.display = 'none';
        }
    });
}

function showSearchSuggestions(query) {
    // Implement search suggestions
    console.log('Showing suggestions for:', query);
}

function hideSearchSuggestions() {
    // Hide search suggestions
    console.log('Hiding search suggestions');
}

// Scroll effects
function initializeScrollEffects() {
    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe elements for animation
    document.querySelectorAll('.feature-card, .category-card, .product-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

// Newsletter form
function initializeNewsletterForm() {
    const newsletterForm = document.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = this.querySelector('input[type="email"]').value;
            subscribeToNewsletter(email);
        });
    }
}

function subscribeToNewsletter(email) {
    console.log('Subscribing email:', email);
    // Implement newsletter subscription
    showNotification('Thank you for subscribing to our newsletter!', 'success');
    document.querySelector('.newsletter-form input').value = '';
}

// Load featured products
function loadFeaturedProducts() {
    const featuredGrid = document.getElementById('featured-products-grid');
    if (!featuredGrid) return;

    // Sample featured products data
    const featuredProducts = [
        {
            id: 1,
            name: 'Premium Digital Watch',
            price: 299.99,
            image: 'assets/images/products/digital_watches/digital_watch_1.jpg',
            rating: 4.8,
            reviews: 124
        },
        {
            id: 2,
            name: 'Classic Analog Watch',
            price: 199.99,
            image: 'assets/images/products/normal_watches/normal_watch_1.jpg',
            rating: 4.6,
            reviews: 89
        },
        {
            id: 3,
            name: 'Elegant Bracelet',
            price: 149.99,
            image: 'assets/images/products/bracelets/bracelet_1.jpg',
            rating: 4.9,
            reviews: 156
        },
        {
            id: 4,
            name: 'Gold Chain Necklace',
            price: 399.99,
            image: 'assets/images/products/gold_chains/gold_chain_1.jpg',
            rating: 4.7,
            reviews: 78
        }
    ];

    featuredGrid.innerHTML = featuredProducts.map(product => createProductCard(product)).join('');
}

// Load recommendations
function loadRecommendations() {
    const recommendationsGrid = document.getElementById('recommendations-grid');
    if (!recommendationsGrid) return;

    // Sample recommendations data (would be AI-generated based on user behavior)
    const recommendations = [
        {
            id: 5,
            name: 'Smart Digital Watch',
            price: 249.99,
            image: 'assets/images/products/digital_watches/digital_watch_2.jpg',
            rating: 4.5,
            reviews: 67
        },
        {
            id: 6,
            name: 'Silver Chain Bracelet',
            price: 179.99,
            image: 'assets/images/products/silver_chains/silver_chain_1.jpg',
            rating: 4.8,
            reviews: 92
        },
        {
            id: 7,
            name: 'Luxury Timepiece',
            price: 599.99,
            image: 'assets/images/products/normal_watches/normal_watch_4.jpg',
            rating: 4.9,
            reviews: 134
        },
        {
            id: 8,
            name: 'Designer Bracelet',
            price: 229.99,
            image: 'assets/images/products/bracelets/bracelet_2.jpg',
            rating: 4.6,
            reviews: 45
        }
    ];

    recommendationsGrid.innerHTML = recommendations.map(product => createProductCard(product)).join('');
}

// Create product card HTML
function createProductCard(product) {
    return `
        <div class="product-card" data-product-id="${product.id}">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" loading="lazy">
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
                <div class="product-price">$${product.price}</div>
                <div class="product-rating">
                    <div class="stars">
                        ${generateStars(product.rating)}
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
function generateStars(rating) {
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

// Cart functionality
function addToCart(productId) {
    console.log('Adding product to cart:', productId);
    
    // Get existing cart from localStorage
    let cart = JSON.parse(localStorage.getItem('fashionBloomCart')) || [];
    
    // Check if product already exists in cart
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        // Add new item to cart
        cart.push({
            id: productId,
            quantity: 1,
            addedAt: new Date().toISOString()
        });
    }
    
    // Save updated cart
    localStorage.setItem('fashionBloomCart', JSON.stringify(cart));
    
    // Update cart count
    updateCartCount();
    
    // Show notification
    showNotification('Product added to cart!', 'success');
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('fashionBloomCart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').textContent = totalItems;
}

function loadCartItems() {
    const cartItemsContainer = document.getElementById('cart-items');
    const cart = JSON.parse(localStorage.getItem('fashionBloomCart')) || [];
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p>Your cart is empty</p>';
        document.getElementById('cart-total').textContent = '0.00';
        return;
    }
    
    // This would typically fetch product details from an API
    // For now, we'll use sample data
    let total = 0;
    cartItemsContainer.innerHTML = cart.map(item => {
        const price = 199.99; // Sample price
        total += price * item.quantity;
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>Product ${item.id}</h4>
                    <p>$${price} x ${item.quantity}</p>
                </div>
                <button onclick="removeFromCart(${item.id})" class="remove-btn">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
    
    document.getElementById('cart-total').textContent = total.toFixed(2);
}

function removeFromCart(productId) {
    let cart = JSON.parse(localStorage.getItem('fashionBloomCart')) || [];
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('fashionBloomCart', JSON.stringify(cart));
    updateCartCount();
    loadCartItems();
    showNotification('Product removed from cart', 'info');
}

// Wishlist functionality
function toggleWishlist(productId) {
    console.log('Toggling wishlist for product:', productId);
    
    let wishlist = JSON.parse(localStorage.getItem('fashionBloomWishlist')) || [];
    const existingIndex = wishlist.findIndex(item => item.id === productId);
    
    if (existingIndex > -1) {
        wishlist.splice(existingIndex, 1);
        showNotification('Removed from wishlist', 'info');
    } else {
        wishlist.push({
            id: productId,
            addedAt: new Date().toISOString()
        });
        showNotification('Added to wishlist!', 'success');
    }
    
    localStorage.setItem('fashionBloomWishlist', JSON.stringify(wishlist));
    updateWishlistCount();
    updateWishlistButtons();
}

function updateWishlistCount() {
    const wishlist = JSON.parse(localStorage.getItem('fashionBloomWishlist')) || [];
    document.getElementById('wishlist-count').textContent = wishlist.length;
}

function updateWishlistButtons() {
    const wishlist = JSON.parse(localStorage.getItem('fashionBloomWishlist')) || [];
    document.querySelectorAll('.wishlist-btn').forEach(btn => {
        const productCard = btn.closest('.product-card');
        const productId = parseInt(productCard.dataset.productId);
        const isInWishlist = wishlist.some(item => item.id === productId);
        
        if (isInWishlist) {
            btn.classList.add('active');
            btn.style.backgroundColor = '#d4af37';
            btn.style.color = '#ffffff';
        } else {
            btn.classList.remove('active');
            btn.style.backgroundColor = '#ffffff';
            btn.style.color = '#333333';
        }
    });
}

function loadWishlistItems() {
    const wishlistItemsContainer = document.getElementById('wishlist-items');
    const wishlist = JSON.parse(localStorage.getItem('fashionBloomWishlist')) || [];
    
    if (wishlist.length === 0) {
        wishlistItemsContainer.innerHTML = '<p>Your wishlist is empty</p>';
        return;
    }
    
    wishlistItemsContainer.innerHTML = wishlist.map(item => {
        return `
            <div class="wishlist-item">
                <div class="wishlist-item-info">
                    <h4>Product ${item.id}</h4>
                    <p>Added on ${new Date(item.addedAt).toLocaleDateString()}</p>
                </div>
                <button onclick="removeFromWishlist(${item.id})" class="remove-btn">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
}

function removeFromWishlist(productId) {
    let wishlist = JSON.parse(localStorage.getItem('fashionBloomWishlist')) || [];
    wishlist = wishlist.filter(item => item.id !== productId);
    localStorage.setItem('fashionBloomWishlist', JSON.stringify(wishlist));
    updateWishlistCount();
    loadWishlistItems();
    updateWishlistButtons();
    showNotification('Removed from wishlist', 'info');
}

// Quick view functionality
function quickView(productId) {
    console.log('Quick view for product:', productId);
    // Implement quick view modal
    showNotification('Quick view feature coming soon!', 'info');
}

// Notification system
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 1rem;
        animation: slideIn 0.3s ease;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

// Add CSS for notification animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification button {
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        font-size: 1rem;
    }
`;
document.head.appendChild(style);

// Category navigation
document.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', function() {
        const category = this.dataset.category;
        console.log('Navigating to category:', category);
        // Implement category navigation
        showNotification(`Viewing ${category.replace('-', ' ')} collection`, 'info');
    });
});

// Initialize wishlist buttons on page load
setTimeout(() => {
    updateWishlistButtons();
}, 100);

