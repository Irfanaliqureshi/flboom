// Shopping Cart Management for Fashion Bloom

class ShoppingCart {
    constructor() {
        this.items = this.loadCart();
        this.init();
    }

    init() {
        this.updateCartDisplay();
        this.bindEvents();
    }

    // Load cart from localStorage
    loadCart() {
        const savedCart = localStorage.getItem('fashionBloomCart');
        return savedCart ? JSON.parse(savedCart) : [];
    }

    // Save cart to localStorage
    saveCart() {
        localStorage.setItem('fashionBloomCart', JSON.stringify(this.items));
    }

    // Add item to cart
    addItem(productId, quantity = 1) {
        const product = window.ProductsAPI.getProductById(productId);
        if (!product) {
            this.showNotification('Product not found', 'error');
            return false;
        }

        // Check availability
        const availability = window.ProductsAPI.checkProductAvailability(productId, quantity);
        if (!availability.available) {
            this.showNotification(availability.message, 'error');
            return false;
        }

        // Check if item already exists in cart
        const existingItem = this.items.find(item => item.productId === productId);
        
        if (existingItem) {
            const newQuantity = existingItem.quantity + quantity;
            const newAvailability = window.ProductsAPI.checkProductAvailability(productId, newQuantity);
            
            if (!newAvailability.available) {
                this.showNotification(newAvailability.message, 'error');
                return false;
            }
            
            existingItem.quantity = newQuantity;
            existingItem.updatedAt = new Date().toISOString();
        } else {
            this.items.push({
                productId: productId,
                quantity: quantity,
                addedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        this.saveCart();
        this.updateCartDisplay();
        this.showNotification('Product added to cart!', 'success');
        
        // Track user behavior
        window.ProductsAPI.trackUserBehavior('add_to_cart', productId, product.category);
        
        return true;
    }

    // Remove item from cart
    removeItem(productId) {
        const itemIndex = this.items.findIndex(item => item.productId === productId);
        
        if (itemIndex > -1) {
            this.items.splice(itemIndex, 1);
            this.saveCart();
            this.updateCartDisplay();
            this.showNotification('Item removed from cart', 'info');
            return true;
        }
        
        return false;
    }

    // Update item quantity
    updateQuantity(productId, quantity) {
        if (quantity <= 0) {
            return this.removeItem(productId);
        }

        const availability = window.ProductsAPI.checkProductAvailability(productId, quantity);
        if (!availability.available) {
            this.showNotification(availability.message, 'error');
            return false;
        }

        const item = this.items.find(item => item.productId === productId);
        if (item) {
            item.quantity = quantity;
            item.updatedAt = new Date().toISOString();
            this.saveCart();
            this.updateCartDisplay();
            return true;
        }
        
        return false;
    }

    // Clear entire cart
    clearCart() {
        this.items = [];
        this.saveCart();
        this.updateCartDisplay();
        this.showNotification('Cart cleared', 'info');
    }

    // Get cart total
    getTotal() {
        return this.items.reduce((total, item) => {
            const product = window.ProductsAPI.getProductById(item.productId);
            return total + (product ? product.price * item.quantity : 0);
        }, 0);
    }

    // Get cart item count
    getItemCount() {
        return this.items.reduce((count, item) => count + item.quantity, 0);
    }

    // Get cart items with product details
    getCartItemsWithDetails() {
        return this.items.map(item => {
            const product = window.ProductsAPI.getProductById(item.productId);
            return {
                ...item,
                product: product,
                subtotal: product ? product.price * item.quantity : 0
            };
        }).filter(item => item.product); // Filter out items where product wasn't found
    }

    // Update cart display
    updateCartDisplay() {
        this.updateCartCount();
        this.updateCartSidebar();
    }

    // Update cart count in header
    updateCartCount() {
        const cartCountElement = document.getElementById('cart-count');
        if (cartCountElement) {
            cartCountElement.textContent = this.getItemCount();
        }
    }

    // Update cart sidebar content
    updateCartSidebar() {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartTotalElement = document.getElementById('cart-total');
        
        if (!cartItemsContainer || !cartTotalElement) return;

        const cartItems = this.getCartItemsWithDetails();
        
        if (cartItems.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-cart">
                    <i class="fas fa-shopping-cart" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <p>Your cart is empty</p>
                    <a href="#products" class="btn btn-primary" onclick="cart.closeSidebar()">Start Shopping</a>
                </div>
            `;
            cartTotalElement.textContent = '0.00';
            return;
        }

        cartItemsContainer.innerHTML = cartItems.map(item => this.createCartItemHTML(item)).join('');
        cartTotalElement.textContent = this.getTotal().toFixed(2);
    }

    // Create HTML for cart item
    createCartItemHTML(item) {
        const product = item.product;
        const discountPercentage = window.ProductsAPI.getDiscountPercentage(product.originalPrice, product.price);
        
        return `
            <div class="cart-item" data-product-id="${product.id}">
                <div class="cart-item-image">
                    <img src="${product.image}" alt="${product.name}" loading="lazy">
                </div>
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${product.name}</h4>
                    <div class="cart-item-price">
                        <span class="current-price">$${product.price}</span>
                        ${product.originalPrice ? `<span class="original-price">$${product.originalPrice}</span>` : ''}
                        ${discountPercentage > 0 ? `<span class="discount-badge">${discountPercentage}% OFF</span>` : ''}
                    </div>
                    <div class="quantity-controls">
                        <button class="quantity-btn" onclick="cart.updateQuantity(${product.id}, ${item.quantity - 1})">
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="quantity">${item.quantity}</span>
                        <button class="quantity-btn" onclick="cart.updateQuantity(${product.id}, ${item.quantity + 1})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <div class="cart-item-subtotal">
                        Subtotal: $${item.subtotal.toFixed(2)}
                    </div>
                </div>
                <button class="remove-item-btn" onclick="cart.removeItem(${product.id})" title="Remove item">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }

    // Bind events
    bindEvents() {
        // Checkout button
        const checkoutBtn = document.querySelector('.cart-footer .btn-primary');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.proceedToCheckout());
        }
    }

    // Open cart sidebar
    openSidebar() {
        const cartSidebar = document.getElementById('cart-sidebar');
        const overlay = document.getElementById('overlay');
        
        if (cartSidebar && overlay) {
            cartSidebar.classList.add('active');
            overlay.classList.add('active');
            this.updateCartSidebar();
        }
    }

    // Close cart sidebar
    closeSidebar() {
        const cartSidebar = document.getElementById('cart-sidebar');
        const overlay = document.getElementById('overlay');
        
        if (cartSidebar && overlay) {
            cartSidebar.classList.remove('active');
            overlay.classList.remove('active');
        }
    }

    // Proceed to checkout
    proceedToCheckout() {
        if (this.items.length === 0) {
            this.showNotification('Your cart is empty', 'error');
            return;
        }

        // Validate cart items availability
        const unavailableItems = [];
        for (const item of this.items) {
            const availability = window.ProductsAPI.checkProductAvailability(item.productId, item.quantity);
            if (!availability.available) {
                const product = window.ProductsAPI.getProductById(item.productId);
                unavailableItems.push(product ? product.name : `Product ${item.productId}`);
            }
        }

        if (unavailableItems.length > 0) {
            this.showNotification(`Some items are no longer available: ${unavailableItems.join(', ')}`, 'error');
            this.updateCartDisplay();
            return;
        }

        // In a real application, this would redirect to checkout page
        this.showNotification('Redirecting to checkout...', 'info');
        
        // Simulate checkout process
        setTimeout(() => {
            this.simulateCheckout();
        }, 1500);
    }

    // Simulate checkout process
    simulateCheckout() {
        // Track checkout event
        this.items.forEach(item => {
            const product = window.ProductsAPI.getProductById(item.productId);
            if (product) {
                window.ProductsAPI.trackUserBehavior('checkout', item.productId, product.category);
            }
        });

        // Show checkout modal or redirect
        this.showCheckoutModal();
    }

    // Show checkout modal
    showCheckoutModal() {
        const modal = document.createElement('div');
        modal.className = 'checkout-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Checkout</h3>
                    <button class="close-modal" onclick="this.closest('.checkout-modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="checkout-summary">
                        <h4>Order Summary</h4>
                        <div class="summary-items">
                            ${this.getCartItemsWithDetails().map(item => `
                                <div class="summary-item">
                                    <span>${item.product.name} x ${item.quantity}</span>
                                    <span>$${item.subtotal.toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="summary-total">
                            <strong>Total: $${this.getTotal().toFixed(2)}</strong>
                        </div>
                    </div>
                    <div class="payment-options">
                        <h4>Payment Options</h4>
                        <div class="payment-methods">
                            <button class="payment-btn" onclick="cart.processPayment('credit-card')">
                                <i class="fas fa-credit-card"></i> Credit Card
                            </button>
                            <button class="payment-btn" onclick="cart.processPayment('paypal')">
                                <i class="fab fa-paypal"></i> PayPal
                            </button>
                            <button class="payment-btn" onclick="cart.processPayment('digital-wallet')">
                                <i class="fas fa-wallet"></i> Digital Wallet
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Add modal styles
        modal.style.cssText = `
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

        document.body.appendChild(modal);
    }

    // Process payment
    processPayment(method) {
        this.showNotification(`Processing payment via ${method}...`, 'info');
        
        // Simulate payment processing
        setTimeout(() => {
            this.completeOrder();
        }, 2000);
    }

    // Complete order
    completeOrder() {
        // Update product stock
        this.items.forEach(item => {
            window.ProductsAPI.updateProductStock(item.productId, item.quantity);
        });

        // Clear cart
        this.clearCart();

        // Close modal
        const modal = document.querySelector('.checkout-modal');
        if (modal) modal.remove();

        // Close cart sidebar
        this.closeSidebar();

        // Show success message
        this.showNotification('Order placed successfully! Thank you for your purchase.', 'success');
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

    // Get cart data for analytics
    getCartAnalytics() {
        const items = this.getCartItemsWithDetails();
        return {
            itemCount: this.getItemCount(),
            totalValue: this.getTotal(),
            categories: [...new Set(items.map(item => item.product.category))],
            averageItemPrice: items.length > 0 ? this.getTotal() / this.getItemCount() : 0,
            items: items.map(item => ({
                productId: item.productId,
                name: item.product.name,
                category: item.product.category,
                price: item.product.price,
                quantity: item.quantity
            }))
        };
    }
}

// Add cart-specific CSS
const cartStyles = document.createElement('style');
cartStyles.textContent = `
    .cart-item {
        display: flex;
        align-items: center;
        padding: 1rem;
        border-bottom: 1px solid #eee;
        gap: 1rem;
    }

    .cart-item-image {
        width: 60px;
        height: 60px;
        border-radius: 8px;
        overflow: hidden;
        flex-shrink: 0;
    }

    .cart-item-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .cart-item-details {
        flex: 1;
    }

    .cart-item-title {
        font-size: 0.9rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: #333;
    }

    .cart-item-price {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }

    .current-price {
        font-weight: 600;
        color: #d4af37;
    }

    .original-price {
        text-decoration: line-through;
        color: #999;
        font-size: 0.9rem;
    }

    .discount-badge {
        background: #e74c3c;
        color: white;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: 600;
    }

    .quantity-controls {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }

    .quantity-btn {
        width: 24px;
        height: 24px;
        border: 1px solid #ddd;
        background: white;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 0.8rem;
    }

    .quantity-btn:hover {
        background: #f5f5f5;
    }

    .quantity {
        min-width: 30px;
        text-align: center;
        font-weight: 600;
    }

    .cart-item-subtotal {
        font-size: 0.9rem;
        color: #666;
    }

    .remove-item-btn {
        background: none;
        border: none;
        color: #e74c3c;
        cursor: pointer;
        padding: 0.5rem;
        border-radius: 4px;
        transition: background-color 0.3s ease;
    }

    .remove-item-btn:hover {
        background: #fee;
    }

    .empty-cart {
        text-align: center;
        padding: 2rem;
        color: #666;
    }

    .checkout-modal .modal-content {
        background: white;
        border-radius: 12px;
        padding: 2rem;
        max-width: 500px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid #eee;
    }

    .close-modal {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: #666;
    }

    .summary-item {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.5rem;
    }

    .summary-total {
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid #eee;
        text-align: right;
    }

    .payment-methods {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin-top: 1rem;
    }

    .payment-btn {
        padding: 1rem;
        border: 2px solid #ddd;
        background: white;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        transition: all 0.3s ease;
    }

    .payment-btn:hover {
        border-color: #d4af37;
        background: #fafafa;
    }
`;
document.head.appendChild(cartStyles);

// Initialize cart
const cart = new ShoppingCart();

// Global functions for cart operations
window.addToCart = function(productId, quantity = 1) {
    return cart.addItem(productId, quantity);
};

window.removeFromCart = function(productId) {
    return cart.removeItem(productId);
};

window.updateCartQuantity = function(productId, quantity) {
    return cart.updateQuantity(productId, quantity);
};

// Export cart instance
window.cart = cart;

