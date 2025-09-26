<?php
require_once 'config.php';

class ProductManager {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    // Get all products with pagination and filters
    public function getProducts($filters = [], $page = 1, $limit = 12) {
        try {
            $offset = ($page - 1) * $limit;
            $whereConditions = ['p.status = "active"'];
            $params = [];
            
            // Build WHERE clause based on filters
            if (!empty($filters['category'])) {
                $whereConditions[] = 'p.category = ?';
                $params[] = $filters['category'];
            }
            
            if (!empty($filters['min_price'])) {
                $whereConditions[] = 'p.price >= ?';
                $params[] = $filters['min_price'];
            }
            
            if (!empty($filters['max_price'])) {
                $whereConditions[] = 'p.price <= ?';
                $params[] = $filters['max_price'];
            }
            
            if (!empty($filters['search'])) {
                $whereConditions[] = '(p.name LIKE ? OR p.description LIKE ? OR p.features LIKE ?)';
                $searchTerm = '%' . $filters['search'] . '%';
                $params[] = $searchTerm;
                $params[] = $searchTerm;
                $params[] = $searchTerm;
            }
            
            if (!empty($filters['in_stock'])) {
                $whereConditions[] = 'p.stock_quantity > 0';
            }
            
            $whereClause = implode(' AND ', $whereConditions);
            
            // Build ORDER BY clause
            $orderBy = 'p.created_at DESC';
            if (!empty($filters['sort'])) {
                switch ($filters['sort']) {
                    case 'price_low':
                        $orderBy = 'p.price ASC';
                        break;
                    case 'price_high':
                        $orderBy = 'p.price DESC';
                        break;
                    case 'rating':
                        $orderBy = 'p.average_rating DESC';
                        break;
                    case 'popularity':
                        $orderBy = 'p.view_count DESC';
                        break;
                    case 'newest':
                        $orderBy = 'p.created_at DESC';
                        break;
                    case 'name':
                        $orderBy = 'p.name ASC';
                        break;
                }
            }
            
            // Get products
            $sql = "
                SELECT p.*, 
                       pi.image_url as primary_image,
                       COUNT(pr.id) as review_count
                FROM products p
                LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
                LEFT JOIN product_reviews pr ON p.id = pr.product_id AND pr.status = 'approved'
                WHERE {$whereClause}
                GROUP BY p.id
                ORDER BY {$orderBy}
                LIMIT ? OFFSET ?
            ";
            
            $params[] = $limit;
            $params[] = $offset;
            
            $products = $this->db->fetchAll($sql, $params);
            
            // Get total count for pagination
            $countSql = "
                SELECT COUNT(DISTINCT p.id) as total
                FROM products p
                WHERE {$whereClause}
            ";
            $countParams = array_slice($params, 0, -2); // Remove limit and offset
            $totalResult = $this->db->fetchOne($countSql, $countParams);
            $total = $totalResult['total'];
            
            // Process products
            foreach ($products as &$product) {
                $product = $this->processProductData($product);
            }
            
            return [
                'success' => true,
                'products' => $products,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => ceil($total / $limit),
                    'total_items' => $total,
                    'items_per_page' => $limit
                ]
            ];
            
        } catch (Exception $e) {
            logError('Get products error: ' . $e->getMessage(), $filters);
            return ['success' => false, 'error' => 'Failed to fetch products'];
        }
    }
    
    // Get single product by ID
    public function getProduct($productId) {
        try {
            $sql = "
                SELECT p.*, 
                       COUNT(pr.id) as review_count
                FROM products p
                LEFT JOIN product_reviews pr ON p.id = pr.product_id AND pr.status = 'approved'
                WHERE p.id = ? AND p.status = 'active'
                GROUP BY p.id
            ";
            
            $product = $this->db->fetchOne($sql, [$productId]);
            
            if (!$product) {
                return ['success' => false, 'error' => 'Product not found'];
            }
            
            // Get product images
            $images = $this->db->fetchAll(
                "SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC",
                [$productId]
            );
            
            // Get product reviews
            $reviews = $this->getProductReviews($productId, 1, 5);
            
            // Process product data
            $product = $this->processProductData($product);
            $product['images'] = $images;
            $product['reviews'] = $reviews['reviews'];
            
            // Update view count
            $this->updateViewCount($productId);
            
            return ['success' => true, 'product' => $product];
            
        } catch (Exception $e) {
            logError('Get product error: ' . $e->getMessage(), ['product_id' => $productId]);
            return ['success' => false, 'error' => 'Failed to fetch product'];
        }
    }
    
    // Get featured products
    public function getFeaturedProducts($limit = 8) {
        try {
            $sql = "
                SELECT p.*, 
                       pi.image_url as primary_image,
                       COUNT(pr.id) as review_count
                FROM products p
                LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
                LEFT JOIN product_reviews pr ON p.id = pr.product_id AND pr.status = 'approved'
                WHERE p.status = 'active' AND p.is_featured = 1
                GROUP BY p.id
                ORDER BY p.average_rating DESC, p.view_count DESC
                LIMIT ?
            ";
            
            $products = $this->db->fetchAll($sql, [$limit]);
            
            foreach ($products as &$product) {
                $product = $this->processProductData($product);
            }
            
            return ['success' => true, 'products' => $products];
            
        } catch (Exception $e) {
            logError('Get featured products error: ' . $e->getMessage());
            return ['success' => false, 'error' => 'Failed to fetch featured products'];
        }
    }
    
    // Get products by category
    public function getProductsByCategory($category, $limit = 8) {
        return $this->getProducts(['category' => $category], 1, $limit);
    }
    
    // Search products
    public function searchProducts($query, $page = 1, $limit = 12) {
        return $this->getProducts(['search' => $query], $page, $limit);
    }
    
    // Get product categories
    public function getCategories() {
        try {
            $sql = "
                SELECT category, COUNT(*) as product_count
                FROM products 
                WHERE status = 'active'
                GROUP BY category
                ORDER BY category ASC
            ";
            
            $categories = $this->db->fetchAll($sql);
            
            return ['success' => true, 'categories' => $categories];
            
        } catch (Exception $e) {
            logError('Get categories error: ' . $e->getMessage());
            return ['success' => false, 'error' => 'Failed to fetch categories'];
        }
    }
    
    // Get product reviews
    public function getProductReviews($productId, $page = 1, $limit = 10) {
        try {
            $offset = ($page - 1) * $limit;
            
            $sql = "
                SELECT pr.*, u.first_name, u.last_name
                FROM product_reviews pr
                JOIN users u ON pr.user_id = u.id
                WHERE pr.product_id = ? AND pr.status = 'approved'
                ORDER BY pr.created_at DESC
                LIMIT ? OFFSET ?
            ";
            
            $reviews = $this->db->fetchAll($sql, [$productId, $limit, $offset]);
            
            // Get total count
            $totalResult = $this->db->fetchOne(
                "SELECT COUNT(*) as total FROM product_reviews WHERE product_id = ? AND status = 'approved'",
                [$productId]
            );
            $total = $totalResult['total'];
            
            // Process reviews
            foreach ($reviews as &$review) {
                $review['reviewer_name'] = $review['first_name'] . ' ' . substr($review['last_name'], 0, 1) . '.';
                $review['created_at_formatted'] = date('M j, Y', strtotime($review['created_at']));
                unset($review['first_name'], $review['last_name']);
            }
            
            return [
                'success' => true,
                'reviews' => $reviews,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => ceil($total / $limit),
                    'total_items' => $total
                ]
            ];
            
        } catch (Exception $e) {
            logError('Get product reviews error: ' . $e->getMessage(), ['product_id' => $productId]);
            return ['success' => false, 'error' => 'Failed to fetch reviews'];
        }
    }
    
    // Add product review
    public function addReview($productId, $userId, $rating, $comment) {
        try {
            // Check if user has already reviewed this product
            $existingReview = $this->db->fetchOne(
                "SELECT id FROM product_reviews WHERE product_id = ? AND user_id = ?",
                [$productId, $userId]
            );
            
            if ($existingReview) {
                return ['success' => false, 'error' => 'You have already reviewed this product'];
            }
            
            // Validate rating
            if ($rating < 1 || $rating > 5) {
                return ['success' => false, 'error' => 'Rating must be between 1 and 5'];
            }
            
            // Insert review
            $reviewId = $this->db->insert('product_reviews', [
                'product_id' => $productId,
                'user_id' => $userId,
                'rating' => $rating,
                'comment' => sanitizeInput($comment),
                'status' => 'pending', // Reviews need approval
                'created_at' => date('Y-m-d H:i:s')
            ]);
            
            // Update product average rating
            $this->updateProductRating($productId);
            
            return [
                'success' => true,
                'message' => 'Review submitted successfully. It will be published after approval.',
                'review_id' => $reviewId
            ];
            
        } catch (Exception $e) {
            logError('Add review error: ' . $e->getMessage(), [
                'product_id' => $productId,
                'user_id' => $userId
            ]);
            return ['success' => false, 'error' => 'Failed to submit review'];
        }
    }
    
    // Get related products
    public function getRelatedProducts($productId, $limit = 4) {
        try {
            // Get the current product's category
            $product = $this->db->fetchOne(
                "SELECT category, price FROM products WHERE id = ?",
                [$productId]
            );
            
            if (!$product) {
                return ['success' => false, 'error' => 'Product not found'];
            }
            
            // Get related products from same category
            $sql = "
                SELECT p.*, 
                       pi.image_url as primary_image,
                       COUNT(pr.id) as review_count
                FROM products p
                LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
                LEFT JOIN product_reviews pr ON p.id = pr.product_id AND pr.status = 'approved'
                WHERE p.category = ? AND p.id != ? AND p.status = 'active'
                GROUP BY p.id
                ORDER BY ABS(p.price - ?) ASC, p.average_rating DESC
                LIMIT ?
            ";
            
            $relatedProducts = $this->db->fetchAll($sql, [
                $product['category'],
                $productId,
                $product['price'],
                $limit
            ]);
            
            foreach ($relatedProducts as &$relatedProduct) {
                $relatedProduct = $this->processProductData($relatedProduct);
            }
            
            return ['success' => true, 'products' => $relatedProducts];
            
        } catch (Exception $e) {
            logError('Get related products error: ' . $e->getMessage(), ['product_id' => $productId]);
            return ['success' => false, 'error' => 'Failed to fetch related products'];
        }
    }
    
    // Check product availability
    public function checkAvailability($productId, $quantity = 1) {
        try {
            $product = $this->db->fetchOne(
                "SELECT stock_quantity, status FROM products WHERE id = ?",
                [$productId]
            );
            
            if (!$product) {
                return ['available' => false, 'message' => 'Product not found'];
            }
            
            if ($product['status'] !== 'active') {
                return ['available' => false, 'message' => 'Product is not available'];
            }
            
            if ($product['stock_quantity'] < $quantity) {
                return [
                    'available' => false,
                    'message' => "Only {$product['stock_quantity']} items available"
                ];
            }
            
            return ['available' => true, 'message' => 'Product is available'];
            
        } catch (Exception $e) {
            logError('Check availability error: ' . $e->getMessage(), [
                'product_id' => $productId,
                'quantity' => $quantity
            ]);
            return ['available' => false, 'message' => 'Unable to check availability'];
        }
    }
    
    // Update product stock
    public function updateStock($productId, $quantity, $operation = 'decrease') {
        try {
            $product = $this->db->fetchOne(
                "SELECT stock_quantity FROM products WHERE id = ?",
                [$productId]
            );
            
            if (!$product) {
                return ['success' => false, 'error' => 'Product not found'];
            }
            
            $newQuantity = $operation === 'decrease' 
                ? $product['stock_quantity'] - $quantity
                : $product['stock_quantity'] + $quantity;
            
            if ($newQuantity < 0) {
                return ['success' => false, 'error' => 'Insufficient stock'];
            }
            
            $this->db->update('products',
                ['stock_quantity' => $newQuantity, 'updated_at' => date('Y-m-d H:i:s')],
                'id = ?',
                [$productId]
            );
            
            return ['success' => true, 'new_quantity' => $newQuantity];
            
        } catch (Exception $e) {
            logError('Update stock error: ' . $e->getMessage(), [
                'product_id' => $productId,
                'quantity' => $quantity,
                'operation' => $operation
            ]);
            return ['success' => false, 'error' => 'Failed to update stock'];
        }
    }
    
    // Private helper methods
    private function processProductData($product) {
        // Calculate discount percentage
        $product['discount_percentage'] = 0;
        if ($product['original_price'] && $product['original_price'] > $product['price']) {
            $product['discount_percentage'] = round(
                (($product['original_price'] - $product['price']) / $product['original_price']) * 100
            );
        }
        
        // Check if on sale
        $product['is_on_sale'] = $product['discount_percentage'] > 0;
        
        // Format prices
        $product['price_formatted'] = '$' . number_format($product['price'], 2);
        if ($product['original_price']) {
            $product['original_price_formatted'] = '$' . number_format($product['original_price'], 2);
        }
        
        // Parse features JSON
        if ($product['features']) {
            $product['features_array'] = json_decode($product['features'], true) ?: [];
        } else {
            $product['features_array'] = [];
        }
        
        // Format dates
        $product['created_at_formatted'] = date('M j, Y', strtotime($product['created_at']));
        
        // Stock status
        $product['in_stock'] = $product['stock_quantity'] > 0;
        $product['stock_status'] = $product['stock_quantity'] > 10 ? 'in_stock' : 
                                  ($product['stock_quantity'] > 0 ? 'low_stock' : 'out_of_stock');
        
        return $product;
    }
    
    private function updateViewCount($productId) {
        try {
            $this->db->query(
                "UPDATE products SET view_count = view_count + 1 WHERE id = ?",
                [$productId]
            );
        } catch (Exception $e) {
            logError('Update view count error: ' . $e->getMessage(), ['product_id' => $productId]);
        }
    }
    
    private function updateProductRating($productId) {
        try {
            $result = $this->db->fetchOne(
                "SELECT AVG(rating) as avg_rating, COUNT(*) as review_count 
                 FROM product_reviews 
                 WHERE product_id = ? AND status = 'approved'",
                [$productId]
            );
            
            $avgRating = $result['avg_rating'] ? round($result['avg_rating'], 1) : 0;
            
            $this->db->update('products',
                [
                    'average_rating' => $avgRating,
                    'review_count' => $result['review_count'],
                    'updated_at' => date('Y-m-d H:i:s')
                ],
                'id = ?',
                [$productId]
            );
            
        } catch (Exception $e) {
            logError('Update product rating error: ' . $e->getMessage(), ['product_id' => $productId]);
        }
    }
}

// Handle API requests
$productManager = new ProductManager($db);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $action = $_GET['action'] ?? '';
    
    switch ($action) {
        case 'list':
            $filters = [
                'category' => $_GET['category'] ?? '',
                'min_price' => $_GET['min_price'] ?? '',
                'max_price' => $_GET['max_price'] ?? '',
                'search' => $_GET['search'] ?? '',
                'sort' => $_GET['sort'] ?? '',
                'in_stock' => isset($_GET['in_stock'])
            ];
            $page = max(1, intval($_GET['page'] ?? 1));
            $limit = max(1, min(50, intval($_GET['limit'] ?? 12)));
            
            $result = $productManager->getProducts($filters, $page, $limit);
            sendJsonResponse($result);
            break;
            
        case 'get':
            $productId = intval($_GET['id'] ?? 0);
            if (!$productId) {
                sendJsonResponse(['success' => false, 'error' => 'Product ID required'], 400);
            }
            
            $result = $productManager->getProduct($productId);
            sendJsonResponse($result);
            break;
            
        case 'featured':
            $limit = max(1, min(20, intval($_GET['limit'] ?? 8)));
            $result = $productManager->getFeaturedProducts($limit);
            sendJsonResponse($result);
            break;
            
        case 'categories':
            $result = $productManager->getCategories();
            sendJsonResponse($result);
            break;
            
        case 'reviews':
            $productId = intval($_GET['product_id'] ?? 0);
            if (!$productId) {
                sendJsonResponse(['success' => false, 'error' => 'Product ID required'], 400);
            }
            
            $page = max(1, intval($_GET['page'] ?? 1));
            $limit = max(1, min(50, intval($_GET['limit'] ?? 10)));
            
            $result = $productManager->getProductReviews($productId, $page, $limit);
            sendJsonResponse($result);
            break;
            
        case 'related':
            $productId = intval($_GET['product_id'] ?? 0);
            if (!$productId) {
                sendJsonResponse(['success' => false, 'error' => 'Product ID required'], 400);
            }
            
            $limit = max(1, min(20, intval($_GET['limit'] ?? 4)));
            $result = $productManager->getRelatedProducts($productId, $limit);
            sendJsonResponse($result);
            break;
            
        case 'check_availability':
            $productId = intval($_GET['product_id'] ?? 0);
            $quantity = max(1, intval($_GET['quantity'] ?? 1));
            
            if (!$productId) {
                sendJsonResponse(['success' => false, 'error' => 'Product ID required'], 400);
            }
            
            $result = $productManager->checkAvailability($productId, $quantity);
            sendJsonResponse(['success' => true, 'availability' => $result]);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? '';
    
    switch ($action) {
        case 'add_review':
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                sendJsonResponse(['success' => false, 'error' => 'Authentication required'], 401);
            }
            
            $productId = intval($input['product_id'] ?? 0);
            $rating = intval($input['rating'] ?? 0);
            $comment = $input['comment'] ?? '';
            
            if (!$productId || !$rating) {
                sendJsonResponse(['success' => false, 'error' => 'Product ID and rating required'], 400);
            }
            
            $result = $productManager->addReview($_SESSION['user_id'], $productId, $rating, $comment);
            sendJsonResponse($result);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}
?>

