<?php include('includes/header.php'); ?>

<!-- Hero Section -->
<section class="hero" id="home">
    <div class="hero-content">
        <div class="hero-text">
            <h1 class="hero-title">Discover Your Perfect Style</h1>
            <p class="hero-subtitle">Premium fashion accessories crafted for the modern individual. Explore our curated collection of watches, bracelets, and chains.</p>
            <div class="hero-buttons">
                <a href="categories" class="btn btn-primary">Shop Now</a>
                <a href="about.php" class="btn btn-secondary">Learn More</a>
            </div>
        </div>
        <div class="hero-image">
            <img src="assets/images/hero-banner.png" alt="Fashion Accessories" class="hero-img">
        </div>
    </div>
</section>

<!-- Features Section -->
<section class="features">
    <div class="container">
        <div class="features-grid">
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="fas fa-robot"></i>
                </div>
                <h3>AI-Powered Recommendations</h3>
                <p>Get personalized product suggestions based on your browsing and purchase history.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="fas fa-shield-alt"></i>
                </div>
                <h3>Secure Payment</h3>
                <p>Multiple secure payment options including credit cards and digital wallets.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="fas fa-heart"></i>
                </div>
                <h3>Wishlist & Favorites</h3>
                <p>Save your favorite items and share them on social media platforms.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="fas fa-shipping-fast"></i>
                </div>
                <h3>Fast Delivery</h3>
                <p>Quick and reliable delivery to your doorstep across the country.</p>
            </div>
        </div>
    </div>
</section>

<!-- Product Categories -->
<section class="categories" id="products">
    <div class="container">
        <div class="section-header">
            <h2 class="section-title">Our Product Categories</h2>
            <p class="section-subtitle">Explore our premium collection of fashion accessories</p>
        </div>

        <div class="categories-grid">
            <div class="category-card" data-category="digital-watches">
                <div class="category-image">
                    <img src="assets/images/products/digital_watches/digital_watch_1.jpg" alt="Digital Watches">
                    <div class="category-overlay">
                        <h3>Digital Watches</h3>
                        <p>Modern technology meets style</p>
                        <a href="#" class="btn btn-outline">View Collection</a>
                    </div>
                </div>
            </div>

            <div class="category-card" data-category="normal-watches">
                <div class="category-image">
                    <img src="assets/images/products/normal_watches/normal_watch_1.jpg" alt="Normal Watches">
                    <div class="category-overlay">
                        <h3>Classic Watches</h3>
                        <p>Timeless elegance for every occasion</p>
                        <a href="#" class="btn btn-outline">View Collection</a>
                    </div>
                </div>
            </div>

            <div class="category-card" data-category="bracelets">
                <div class="category-image">
                    <img src="assets/images/products/bracelets/bracelet_1.jpg" alt="Bracelets">
                    <div class="category-overlay">
                        <h3>Bracelets</h3>
                        <p>Elegant accessories for your wrist</p>
                        <a href="#" class="btn btn-outline">View Collection</a>
                    </div>
                </div>
            </div>

            <div class="category-card" data-category="gold-chains">
                <div class="category-image">
                    <img src="assets/images/products/gold_chains/gold_chain_1.jpg" alt="Gold Chains">
                    <div class="category-overlay">
                        <h3>Gold Chains</h3>
                        <p>Luxurious gold-plated stainless steel</p>
                        <a href="#" class="btn btn-outline">View Collection</a>
                    </div>
                </div>
            </div>

            <div class="category-card" data-category="silver-chains">
                <div class="category-image">
                    <img src="assets/images/products/silver_chains/silver_chain_1.jpg" alt="Silver Chains">
                    <div class="category-overlay">
                        <h3>Silver Chains</h3>
                        <p>Sophisticated silver-toned accessories</p>
                        <a href="#" class="btn btn-outline">View Collection</a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Featured Products -->
<section class="featured-products">
    <div class="container">
        <div class="section-header">
            <h2 class="section-title">Featured Products</h2>
            <p class="section-subtitle">Handpicked items just for you</p>
        </div>

        <div class="products-grid" id="featured-products-grid">
            <!-- Featured products will be loaded dynamically -->
        </div>
    </div>
</section>

<!-- Recommendations Section -->
<section class="recommendations">
    <div class="container">
        <div class="section-header">
            <h2 class="section-title">Recommended for You</h2>
            <p class="section-subtitle">AI-powered suggestions based on your preferences</p>
        </div>

        <div class="products-grid" id="recommendations-grid">
            <!-- Recommendations will be loaded dynamically -->
        </div>
    </div>
</section>

<!-- Newsletter Section -->
<section class="newsletter">
    <div class="container">
        <div class="newsletter-content">
            <h2>Stay Updated</h2>
            <p>Subscribe to our newsletter for the latest fashion trends and exclusive offers</p>
            <form class="newsletter-form">
                <input type="email" placeholder="Enter your email address" required>
                <button type="submit" class="btn btn-primary">Subscribe</button>
            </form>
        </div>
    </div>
</section>

<?php include('./includes/footer.php'); ?>
