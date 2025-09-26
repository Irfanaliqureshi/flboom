<?php
/**
 * Admin Products Management API
 * Fashion Bloom E-commerce Website
 */

require_once 'config.php';

// Set JSON response header
header('Content-Type: application/json');

// Enable CORS for admin requests
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Get database connection
    $pdo = getDBConnection();
    
    // Route requests based on method and action
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';
    $productId = $_GET['id'] ?? null;
    
    switch ($method) {
        case 'GET':
            if ($productId) {
                getProduct($pdo, $productId);
            } elseif ($action === 'stats') {
                getProductStats($pdo);
            } else {
                getProducts($pdo);
            }
            break;
            
        case 'POST':
            createProduct($pdo);
            break;
            
        case 'PUT':
            updateProduct($pdo, $productId);
            break;
            
        case 'DELETE':
            deleteProduct($pdo, $productId);
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;
    }
    
} catch (Exception $e) {
    error_log('Admin Products API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Internal server error'
    ]);
}

/**
 * Get all products with filtering and pagination
 */
function getProducts($pdo) {
    try {
        // Get query parameters
        $page = max(1, intval($_GET['page'] ?? 1));
        $limit = max(1, min(100, intval($_GET['limit'] ?? 10)));
        $offset = ($page - 1) * $limit;
        
        $category = $_GET['category'] ?? '';
        $status = $_GET['status'] ?? '';
        $search = $_GET['search'] ?? '';
        $sortBy = $_GET['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($_GET['sort_order'] ?? 'DESC');
        
        // Validate sort parameters
        $allowedSortFields = ['id', 'name', 'category', 'price', 'stock', 'status', 'created_at'];
        if (!in_array($sortBy, $allowedSortFields)) {
            $sortBy = 'created_at';
        }
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        // Build WHERE clause
        $whereConditions = [];
        $params = [];
        
        if (!empty($category)) {
            $whereConditions[] = "category = :category";
            $params[':category'] = $category;
        }
        
        if (!empty($status)) {
            $whereConditions[] = "status = :status";
            $params[':status'] = $status;
        }
        
        if (!empty($search)) {
            $whereConditions[] = "(name LIKE :search OR description LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        // Get total count
        $countSql = "SELECT COUNT(*) FROM products $whereClause";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalCount = $countStmt->fetchColumn();
        
        // Get products
        $sql = "
            SELECT 
                id, name, category, price, stock, status, featured,
                image_url, description, created_at, updated_at
            FROM products 
            $whereClause 
            ORDER BY $sortBy $sortOrder 
            LIMIT :limit OFFSET :offset
        ";
        
        $stmt = $pdo->prepare($sql);
        
        // Bind pagination parameters
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        
        // Bind filter parameters
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        
        $stmt->execute();
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Format products data
        $formattedProducts = array_map('formatProductData', $products);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'products' => $formattedProducts,
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total_items' => intval($totalCount),
                    'total_pages' => ceil($totalCount / $limit)
                ]
            ]
        ]);
        
    } catch (Exception $e) {
        error_log('Get products error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Get single product by ID
 */
function getProduct($pdo, $productId) {
    try {
        $stmt = $pdo->prepare("
            SELECT 
                id, name, category, price, stock, status, featured,
                image_url, description, created_at, updated_at
            FROM products 
            WHERE id = :id
        ");
        
        $stmt->execute([':id' => $productId]);
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$product) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'Product not found'
            ]);
            return;
        }
        
        echo json_encode([
            'success' => true,
            'data' => formatProductData($product)
        ]);
        
    } catch (Exception $e) {
        error_log('Get product error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Create new product
 */
function createProduct($pdo) {
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        $requiredFields = ['name', 'category', 'price', 'stock'];
        foreach ($requiredFields as $field) {
            if (empty($input[$field])) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => "Field '$field' is required"
                ]);
                return;
            }
        }
        
        // Validate data types
        if (!is_numeric($input['price']) || $input['price'] <= 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Price must be a positive number'
            ]);
            return;
        }
        
        if (!is_numeric($input['stock']) || $input['stock'] < 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Stock must be a non-negative number'
            ]);
            return;
        }
        
        // Validate category
        $validCategories = ['digital_watches', 'analog_watches', 'bracelets', 'gold_chains', 'silver_chains'];
        if (!in_array($input['category'], $validCategories)) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid category'
            ]);
            return;
        }
        
        // Validate status
        $validStatuses = ['active', 'inactive', 'out_of_stock'];
        $status = $input['status'] ?? 'active';
        if (!in_array($status, $validStatuses)) {
            $status = 'active';
        }
        
        // Generate SKU
        $sku = generateProductSKU($input['category'], $input['name']);
        
        // Insert product
        $stmt = $pdo->prepare("
            INSERT INTO products (
                name, category, price, stock, status, featured,
                description, sku, image_url, created_at, updated_at
            ) VALUES (
                :name, :category, :price, :stock, :status, :featured,
                :description, :sku, :image_url, NOW(), NOW()
            )
        ");
        
        $result = $stmt->execute([
            ':name' => trim($input['name']),
            ':category' => $input['category'],
            ':price' => floatval($input['price']),
            ':stock' => intval($input['stock']),
            ':status' => $status,
            ':featured' => !empty($input['featured']) ? 1 : 0,
            ':description' => trim($input['description'] ?? ''),
            ':sku' => $sku,
            ':image_url' => $input['image_url'] ?? null
        ]);
        
        if (!$result) {
            throw new Exception('Failed to create product');
        }
        
        $productId = $pdo->lastInsertId();
        
        // Get the created product
        $stmt = $pdo->prepare("
            SELECT 
                id, name, category, price, stock, status, featured,
                image_url, description, sku, created_at, updated_at
            FROM products 
            WHERE id = :id
        ");
        $stmt->execute([':id' => $productId]);
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Log product creation
        logProductActivity($pdo, $productId, 'created', 'Product created');
        
        echo json_encode([
            'success' => true,
            'message' => 'Product created successfully',
            'data' => formatProductData($product)
        ]);
        
    } catch (Exception $e) {
        error_log('Create product error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Update existing product
 */
function updateProduct($pdo, $productId) {
    try {
        if (!$productId) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Product ID is required'
            ]);
            return;
        }
        
        // Check if product exists
        $stmt = $pdo->prepare("SELECT id FROM products WHERE id = :id");
        $stmt->execute([':id' => $productId]);
        if (!$stmt->fetch()) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'Product not found'
            ]);
            return;
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Build update query dynamically
        $updateFields = [];
        $params = [':id' => $productId];
        
        if (isset($input['name']) && !empty(trim($input['name']))) {
            $updateFields[] = "name = :name";
            $params[':name'] = trim($input['name']);
        }
        
        if (isset($input['category'])) {
            $validCategories = ['digital_watches', 'analog_watches', 'bracelets', 'gold_chains', 'silver_chains'];
            if (in_array($input['category'], $validCategories)) {
                $updateFields[] = "category = :category";
                $params[':category'] = $input['category'];
            }
        }
        
        if (isset($input['price'])) {
            if (is_numeric($input['price']) && $input['price'] > 0) {
                $updateFields[] = "price = :price";
                $params[':price'] = floatval($input['price']);
            }
        }
        
        if (isset($input['stock'])) {
            if (is_numeric($input['stock']) && $input['stock'] >= 0) {
                $updateFields[] = "stock = :stock";
                $params[':stock'] = intval($input['stock']);
                
                // Auto-update status based on stock
                if (intval($input['stock']) === 0) {
                    $updateFields[] = "status = :auto_status";
                    $params[':auto_status'] = 'out_of_stock';
                }
            }
        }
        
        if (isset($input['status'])) {
            $validStatuses = ['active', 'inactive', 'out_of_stock'];
            if (in_array($input['status'], $validStatuses)) {
                $updateFields[] = "status = :status";
                $params[':status'] = $input['status'];
            }
        }
        
        if (isset($input['featured'])) {
            $updateFields[] = "featured = :featured";
            $params[':featured'] = !empty($input['featured']) ? 1 : 0;
        }
        
        if (isset($input['description'])) {
            $updateFields[] = "description = :description";
            $params[':description'] = trim($input['description']);
        }
        
        if (isset($input['image_url'])) {
            $updateFields[] = "image_url = :image_url";
            $params[':image_url'] = $input['image_url'];
        }
        
        if (empty($updateFields)) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'No valid fields to update'
            ]);
            return;
        }
        
        // Add updated_at
        $updateFields[] = "updated_at = NOW()";
        
        $sql = "UPDATE products SET " . implode(', ', $updateFields) . " WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $result = $stmt->execute($params);
        
        if (!$result) {
            throw new Exception('Failed to update product');
        }
        
        // Get updated product
        $stmt = $pdo->prepare("
            SELECT 
                id, name, category, price, stock, status, featured,
                image_url, description, sku, created_at, updated_at
            FROM products 
            WHERE id = :id
        ");
        $stmt->execute([':id' => $productId]);
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Log product update
        logProductActivity($pdo, $productId, 'updated', 'Product updated');
        
        echo json_encode([
            'success' => true,
            'message' => 'Product updated successfully',
            'data' => formatProductData($product)
        ]);
        
    } catch (Exception $e) {
        error_log('Update product error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Delete product
 */
function deleteProduct($pdo, $productId) {
    try {
        if (!$productId) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Product ID is required'
            ]);
            return;
        }
        
        // Check if product exists
        $stmt = $pdo->prepare("SELECT name FROM products WHERE id = :id");
        $stmt->execute([':id' => $productId]);
        $product = $stmt->fetch();
        
        if (!$product) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'Product not found'
            ]);
            return;
        }
        
        // Check if product has orders (prevent deletion if it has orders)
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM order_items WHERE product_id = :id");
        $stmt->execute([':id' => $productId]);
        $orderCount = $stmt->fetchColumn();
        
        if ($orderCount > 0) {
            // Instead of deleting, mark as inactive
            $stmt = $pdo->prepare("UPDATE products SET status = 'inactive', updated_at = NOW() WHERE id = :id");
            $stmt->execute([':id' => $productId]);
            
            logProductActivity($pdo, $productId, 'deactivated', 'Product deactivated (has orders)');
            
            echo json_encode([
                'success' => true,
                'message' => 'Product has been deactivated (cannot delete products with orders)',
                'action' => 'deactivated'
            ]);
            return;
        }
        
        // Delete product
        $stmt = $pdo->prepare("DELETE FROM products WHERE id = :id");
        $result = $stmt->execute([':id' => $productId]);
        
        if (!$result) {
            throw new Exception('Failed to delete product');
        }
        
        // Log product deletion
        logProductActivity($pdo, $productId, 'deleted', "Product '{$product['name']}' deleted");
        
        echo json_encode([
            'success' => true,
            'message' => 'Product deleted successfully',
            'action' => 'deleted'
        ]);
        
    } catch (Exception $e) {
        error_log('Delete product error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Get product statistics
 */
function getProductStats($pdo) {
    try {
        $stats = [];
        
        // Total products
        $stmt = $pdo->query("SELECT COUNT(*) FROM products");
        $stats['total_products'] = intval($stmt->fetchColumn());
        
        // Products by status
        $stmt = $pdo->query("
            SELECT status, COUNT(*) as count 
            FROM products 
            GROUP BY status
        ");
        $statusCounts = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        $stats['by_status'] = $statusCounts;
        
        // Products by category
        $stmt = $pdo->query("
            SELECT category, COUNT(*) as count 
            FROM products 
            GROUP BY category 
            ORDER BY count DESC
        ");
        $categoryCounts = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $stats['by_category'] = $categoryCounts;
        
        // Low stock products
        $stmt = $pdo->query("SELECT COUNT(*) FROM products WHERE stock <= 10 AND status = 'active'");
        $stats['low_stock_count'] = intval($stmt->fetchColumn());
        
        // Featured products
        $stmt = $pdo->query("SELECT COUNT(*) FROM products WHERE featured = 1 AND status = 'active'");
        $stats['featured_count'] = intval($stmt->fetchColumn());
        
        // Recent products (last 30 days)
        $stmt = $pdo->query("SELECT COUNT(*) FROM products WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
        $stats['recent_count'] = intval($stmt->fetchColumn());
        
        // Average price
        $stmt = $pdo->query("SELECT AVG(price) FROM products WHERE status = 'active'");
        $stats['average_price'] = floatval($stmt->fetchColumn());
        
        // Total inventory value
        $stmt = $pdo->query("SELECT SUM(price * stock) FROM products WHERE status = 'active'");
        $stats['inventory_value'] = floatval($stmt->fetchColumn());
        
        echo json_encode([
            'success' => true,
            'data' => $stats
        ]);
        
    } catch (Exception $e) {
        error_log('Get product stats error: ' . $e->getMessage());
        throw $e;
    }
}

/**
 * Format product data for API response
 */
function formatProductData($product) {
    return [
        'id' => intval($product['id']),
        'name' => $product['name'],
        'category' => $product['category'],
        'price' => floatval($product['price']),
        'stock' => intval($product['stock']),
        'status' => $product['status'],
        'featured' => !empty($product['featured']),
        'image_url' => $product['image_url'],
        'description' => $product['description'],
        'sku' => $product['sku'] ?? null,
        'created_at' => $product['created_at'],
        'updated_at' => $product['updated_at']
    ];
}

/**
 * Generate product SKU
 */
function generateProductSKU($category, $name) {
    $categoryPrefix = [
        'digital_watches' => 'DW',
        'analog_watches' => 'AW',
        'bracelets' => 'BR',
        'gold_chains' => 'GC',
        'silver_chains' => 'SC'
    ][$category] ?? 'PR';
    
    $namePrefix = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $name), 0, 3));
    $timestamp = date('ymd');
    $random = str_pad(mt_rand(1, 999), 3, '0', STR_PAD_LEFT);
    
    return $categoryPrefix . '-' . $namePrefix . '-' . $timestamp . '-' . $random;
}

/**
 * Log product activity
 */
function logProductActivity($pdo, $productId, $action, $description) {
    try {
        $stmt = $pdo->prepare("
            INSERT INTO product_activity_log (
                product_id, action, description, created_at
            ) VALUES (
                :product_id, :action, :description, NOW()
            )
        ");
        
        $stmt->execute([
            ':product_id' => $productId,
            ':action' => $action,
            ':description' => $description
        ]);
        
    } catch (Exception $e) {
        // Log error but don't fail the main operation
        error_log('Product activity log error: ' . $e->getMessage());
    }
}
?>

