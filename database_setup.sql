-- Fashion Bloom Database Schema
-- Create database
CREATE DATABASE IF NOT EXISTS fashion_bloom CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fashion_bloom;

-- Users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender ENUM('male', 'female', 'other'),
    email_verified BOOLEAN DEFAULT FALSE,
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_status (status)
);

-- Email verifications table
CREATE TABLE email_verifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_expires (expires_at)
);

-- Password resets table
CREATE TABLE password_resets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_expires (expires_at)
);

-- Remember tokens table
CREATE TABLE remember_tokens (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_expires (expires_at)
);

-- User activities table
CREATE TABLE user_activities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_action (user_id, action),
    INDEX idx_created_at (created_at)
);

-- Products table
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2),
    sku VARCHAR(100) UNIQUE,
    stock_quantity INT DEFAULT 0,
    features JSON,
    specifications JSON,
    status ENUM('active', 'inactive', 'discontinued') DEFAULT 'active',
    is_featured BOOLEAN DEFAULT FALSE,
    average_rating DECIMAL(3, 2) DEFAULT 0,
    review_count INT DEFAULT 0,
    view_count INT DEFAULT 0,
    weight DECIMAL(8, 2),
    dimensions JSON,
    meta_title VARCHAR(255),
    meta_description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_status (status),
    INDEX idx_featured (is_featured),
    INDEX idx_price (price),
    INDEX idx_rating (average_rating),
    INDEX idx_sku (sku),
    FULLTEXT idx_search (name, description)
);

-- Product images table
CREATE TABLE product_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    alt_text VARCHAR(255),
    is_primary BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_primary (product_id, is_primary),
    INDEX idx_sort_order (sort_order)
);

-- Product reviews table
CREATE TABLE product_reviews (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    helpful_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product_review (user_id, product_id),
    INDEX idx_product_status (product_id, status),
    INDEX idx_rating (rating),
    INDEX idx_created_at (created_at)
);

-- Cart items table
CREATE TABLE cart_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product (user_id, product_id),
    INDEX idx_user_id (user_id)
);

-- Wishlist table
CREATE TABLE wishlist (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product (user_id, product_id),
    INDEX idx_user_id (user_id)
);

-- Orders table
CREATE TABLE orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') DEFAULT 'pending',
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    shipping_amount DECIMAL(10, 2) DEFAULT 0,
    discount_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    payment_transaction_id VARCHAR(255),
    shipping_address JSON,
    billing_address JSON,
    tracking_number VARCHAR(100),
    notes TEXT,
    shipped_at TIMESTAMP NULL,
    delivered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_order_number (order_number),
    INDEX idx_status (status),
    INDEX idx_payment_status (payment_status),
    INDEX idx_created_at (created_at)
);

-- Order items table
CREATE TABLE order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id),
    INDEX idx_product_id (product_id)
);

-- Coupons table
CREATE TABLE coupons (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(50) UNIQUE NOT NULL,
    type ENUM('percentage', 'fixed_amount') NOT NULL,
    value DECIMAL(10, 2) NOT NULL,
    minimum_amount DECIMAL(10, 2) DEFAULT 0,
    maximum_discount DECIMAL(10, 2),
    usage_limit INT,
    used_count INT DEFAULT 0,
    status ENUM('active', 'inactive', 'expired') DEFAULT 'active',
    starts_at TIMESTAMP NULL,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_status (status),
    INDEX idx_expires (expires_at)
);

-- User addresses table
CREATE TABLE user_addresses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('shipping', 'billing', 'both') DEFAULT 'both',
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    company VARCHAR(100),
    address_line_1 VARCHAR(255) NOT NULL,
    address_line_2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_type (type),
    INDEX idx_default (is_default)
);

-- Newsletter subscriptions table
CREATE TABLE newsletter_subscriptions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    status ENUM('active', 'unsubscribed') DEFAULT 'active',
    subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    unsubscribed_at TIMESTAMP NULL,
    INDEX idx_email (email),
    INDEX idx_status (status)
);

-- Contact messages table
CREATE TABLE contact_messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'read', 'replied', 'closed') DEFAULT 'new',
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Admin users table
CREATE TABLE admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    role ENUM('super_admin', 'admin', 'manager', 'staff') DEFAULT 'staff',
    status ENUM('active', 'inactive') DEFAULT 'active',
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_status (status)
);

-- Insert sample data

-- Sample admin user (password: admin123)
INSERT INTO admin_users (username, email, password, first_name, last_name, role) VALUES
('admin', 'admin@fashionbloom.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin', 'User', 'super_admin');

-- Sample products
INSERT INTO products (name, description, category, price, original_price, sku, stock_quantity, features, is_featured, average_rating, review_count) VALUES
('Premium Digital Watch', 'Advanced digital watch with smart features, water resistance, and long battery life.', 'digital-watches', 299.99, 399.99, 'DW001', 15, '["Water Resistant", "Smart Notifications", "30-day Battery", "GPS Tracking"]', 1, 4.8, 124),
('Sport Digital Watch', 'Rugged digital watch perfect for sports and outdoor activities.', 'digital-watches', 199.99, 249.99, 'DW002', 23, '["Shock Resistant", "Stopwatch", "Alarm", "Backlight"]', 0, 4.6, 89),
('Classic Analog Watch', 'Elegant analog watch with premium materials and timeless design.', 'normal-watches', 399.99, 499.99, 'NW001', 8, '["Stainless Steel", "Sapphire Crystal", "Water Resistant", "Swiss Movement"]', 1, 4.9, 156),
('Luxury Timepiece', 'Premium luxury watch with exceptional craftsmanship and attention to detail.', 'normal-watches', 599.99, 799.99, 'NW002', 3, '["18K Gold Plated", "Automatic Movement", "Leather Strap", "Limited Edition"]', 1, 4.9, 134),
('Elegant Crystal Bracelet', 'Beautiful crystal bracelet with healing properties and elegant design.', 'bracelets', 149.99, 199.99, 'BR001', 12, '["Natural Crystals", "Adjustable Size", "Healing Properties", "Gift Box Included"]', 0, 4.7, 78),
('Designer Bracelet', 'Sophisticated designer bracelet with intricate metalwork and premium finish.', 'bracelets', 229.99, 299.99, 'BR002', 7, '["Designer Collection", "Premium Materials", "Handcrafted", "Lifetime Warranty"]', 0, 4.6, 45),
('Gold Chain Necklace', 'Luxurious gold-plated stainless steel chain with superior durability.', 'gold-chains', 399.99, 499.99, 'GC001', 18, '["18K Gold Plated", "Stainless Steel Core", "Tarnish Resistant", "Multiple Lengths"]', 1, 4.8, 92),
('Cuban Link Gold Chain', 'Bold Cuban link chain with premium gold plating and modern style.', 'gold-chains', 299.99, 399.99, 'GC002', 11, '["Cuban Link Design", "Heavy Weight", "Secure Clasp", "Hip-Hop Style"]', 0, 4.5, 67),
('Silver Chain Bracelet', 'Elegant silver-toned chain bracelet with sophisticated appeal.', 'silver-chains', 179.99, 229.99, 'SC001', 14, '["Sterling Silver Plated", "Adjustable Length", "Hypoallergenic", "Gift Ready"]', 0, 4.7, 103),
('Minimalist Silver Chain', 'Clean and minimalist silver chain perfect for everyday wear.', 'silver-chains', 129.99, 169.99, 'SC002', 20, '["Minimalist Design", "Lightweight", "Durable", "Versatile Style"]', 0, 4.4, 56);

-- Sample product images
INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES
(1, 'assets/images/products/digital_watches/digital_watch_1.jpg', 'Premium Digital Watch', 1, 1),
(1, 'assets/images/products/digital_watches/digital_watch_2.jpg', 'Premium Digital Watch Side View', 0, 2),
(2, 'assets/images/products/digital_watches/digital_watch_3.jpg', 'Sport Digital Watch', 1, 1),
(2, 'assets/images/products/digital_watches/digital_watch_4.jpg', 'Sport Digital Watch Features', 0, 2),
(3, 'assets/images/products/normal_watches/normal_watch_1.jpg', 'Classic Analog Watch', 1, 1),
(3, 'assets/images/products/normal_watches/normal_watch_2.jpg', 'Classic Analog Watch Detail', 0, 2),
(4, 'assets/images/products/normal_watches/normal_watch_4.jpg', 'Luxury Timepiece', 1, 1),
(4, 'assets/images/products/normal_watches/normal_watch_6.webp', 'Luxury Timepiece Close-up', 0, 2),
(5, 'assets/images/products/bracelets/bracelet_1.jpg', 'Elegant Crystal Bracelet', 1, 1),
(5, 'assets/images/products/bracelets/bracelet_2.jpg', 'Crystal Bracelet Detail', 0, 2),
(6, 'assets/images/products/bracelets/bracelet_8.jpg', 'Designer Bracelet', 1, 1),
(6, 'assets/images/products/bracelets/bracelet_6.jpg', 'Designer Bracelet Style', 0, 2),
(7, 'assets/images/products/gold_chains/gold_chain_1.jpg', 'Gold Chain Necklace', 1, 1),
(7, 'assets/images/products/gold_chains/gold_chain_2.jpg', 'Gold Chain Detail', 0, 2),
(8, 'assets/images/products/gold_chains/gold_chain_3.jpg', 'Cuban Link Gold Chain', 1, 1),
(8, 'assets/images/products/gold_chains/gold_chain_4.jpg', 'Cuban Link Chain Style', 0, 2),
(9, 'assets/images/products/silver_chains/silver_chain_1.jpg', 'Silver Chain Bracelet', 1, 1),
(9, 'assets/images/products/silver_chains/silver_chain_2.jpg', 'Silver Bracelet Detail', 0, 2),
(10, 'assets/images/products/silver_chains/silver_chain_3.jpg', 'Minimalist Silver Chain', 1, 1),
(10, 'assets/images/products/silver_chains/silver_chain_4.jpg', 'Silver Chain Style', 0, 2);

-- Sample users
INSERT INTO users (first_name, last_name, email, password, email_verified) VALUES
('John', 'Doe', 'john@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1),
('Jane', 'Smith', 'jane@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1),
('Mike', 'Johnson', 'mike@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1);

-- Sample product reviews
INSERT INTO product_reviews (product_id, user_id, rating, comment, status) VALUES
(1, 1, 5, 'Excellent quality and fast shipping! The watch exceeded my expectations.', 'approved'),
(1, 2, 4, 'Great product, exactly as described. Very satisfied with the purchase.', 'approved'),
(3, 1, 5, 'Beautiful watch with amazing craftsmanship. Highly recommended!', 'approved'),
(3, 3, 5, 'Perfect for formal occasions. The quality is outstanding.', 'approved'),
(7, 2, 5, 'Gorgeous gold chain! The quality is amazing and it looks very elegant.', 'approved'),
(7, 3, 4, 'Good value for money. The chain is well-made and durable.', 'approved');

-- Create indexes for better performance
CREATE INDEX idx_products_category_status ON products(category, status);
CREATE INDEX idx_products_featured_status ON products(is_featured, status);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
CREATE INDEX idx_cart_items_user ON cart_items(user_id);
CREATE INDEX idx_wishlist_user ON wishlist(user_id);

-- Create views for common queries
CREATE VIEW product_summary AS
SELECT 
    p.id,
    p.name,
    p.category,
    p.price,
    p.original_price,
    p.stock_quantity,
    p.average_rating,
    p.review_count,
    p.is_featured,
    p.status,
    pi.image_url as primary_image
FROM products p
LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
WHERE p.status = 'active';

CREATE VIEW order_summary AS
SELECT 
    o.id,
    o.order_number,
    o.user_id,
    o.status,
    o.total_amount,
    o.created_at,
    u.first_name,
    u.last_name,
    u.email,
    COUNT(oi.id) as item_count
FROM orders o
JOIN users u ON o.user_id = u.id
LEFT JOIN order_items oi ON o.id = oi.order_id
GROUP BY o.id;

-- Set up triggers for automatic updates
DELIMITER //

CREATE TRIGGER update_product_rating_after_review_insert
AFTER INSERT ON product_reviews
FOR EACH ROW
BEGIN
    IF NEW.status = 'approved' THEN
        UPDATE products 
        SET 
            average_rating = (
                SELECT AVG(rating) 
                FROM product_reviews 
                WHERE product_id = NEW.product_id AND status = 'approved'
            ),
            review_count = (
                SELECT COUNT(*) 
                FROM product_reviews 
                WHERE product_id = NEW.product_id AND status = 'approved'
            )
        WHERE id = NEW.product_id;
    END IF;
END//

CREATE TRIGGER update_product_rating_after_review_update
AFTER UPDATE ON product_reviews
FOR EACH ROW
BEGIN
    IF OLD.status != NEW.status THEN
        UPDATE products 
        SET 
            average_rating = (
                SELECT COALESCE(AVG(rating), 0)
                FROM product_reviews 
                WHERE product_id = NEW.product_id AND status = 'approved'
            ),
            review_count = (
                SELECT COUNT(*) 
                FROM product_reviews 
                WHERE product_id = NEW.product_id AND status = 'approved'
            )
        WHERE id = NEW.product_id;
    END IF;
END//

DELIMITER ;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON fashion_bloom.* TO 'fashion_bloom_user'@'localhost' IDENTIFIED BY 'your_password';
-- FLUSH PRIVILEGES;

