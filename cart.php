<?php
require_once 'config.php';
require_once 'products.php';

class CartManager {
    private $db;
    private $productManager;
    
    public function __construct($database) {
        $this->db = $database;
        $this->productManager = new ProductManager($database);
    }
    
    // Add item to cart
    public function addToCart($userId, $productId, $quantity = 1) {
        try {
            // Check product availability
            $availability = $this->productManager->checkAvailability($productId, $quantity);
            if (!$availability['available']) {
                return ['success' => false, 'error' => $availability['message']];
            }
            
            // Check if item already exists in cart
            $existingItem = $this->db->fetchOne(
                "SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?",
                [$userId, $productId]
            );
            
            if ($existingItem) {
                $newQuantity = $existingItem['quantity'] + $quantity;
                
                // Check availability for new quantity
                $newAvailability = $this->productManager->checkAvailability($productId, $newQuantity);
                if (!$newAvailability['available']) {
                    return ['success' => false, 'error' => $newAvailability['message']];
                }
                
                // Update existing item
                $this->db->update('cart_items',
                    ['quantity' => $newQuantity, 'updated_at' => date('Y-m-d H:i:s')],
                    'id = ?',
                    [$existingItem['id']]
                );
            } else {
                // Add new item
                $this->db->insert('cart_items', [
                    'user_id' => $userId,
                    'product_id' => $productId,
                    'quantity' => $quantity,
                    'created_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s')
                ]);
            }
            
            return ['success' => true, 'message' => 'Item added to cart'];
            
        } catch (Exception $e) {
            logError('Add to cart error: ' . $e->getMessage(), [
                'user_id' => $userId,
                'product_id' => $productId,
                'quantity' => $quantity
            ]);
            return ['success' => false, 'error' => 'Failed to add item to cart'];
        }
    }
    
    // Update cart item quantity
    public function updateCartItem($userId, $productId, $quantity) {
        try {
            if ($quantity <= 0) {
                return $this->removeFromCart($userId, $productId);
            }
            
            // Check availability
            $availability = $this->productManager->checkAvailability($productId, $quantity);
            if (!$availability['available']) {
                return ['success' => false, 'error' => $availability['message']];
            }
            
            $result = $this->db->update('cart_items',
                ['quantity' => $quantity, 'updated_at' => date('Y-m-d H:i:s')],
                'user_id = ? AND product_id = ?',
                [$userId, $productId]
            );
            
            if ($result->rowCount() === 0) {
                return ['success' => false, 'error' => 'Item not found in cart'];
            }
            
            return ['success' => true, 'message' => 'Cart updated'];
            
        } catch (Exception $e) {
            logError('Update cart error: ' . $e->getMessage(), [
                'user_id' => $userId,
                'product_id' => $productId,
                'quantity' => $quantity
            ]);
            return ['success' => false, 'error' => 'Failed to update cart'];
        }
    }
    
    // Remove item from cart
    public function removeFromCart($userId, $productId) {
        try {
            $result = $this->db->delete('cart_items',
                'user_id = ? AND product_id = ?',
                [$userId, $productId]
            );
            
            if ($result->rowCount() === 0) {
                return ['success' => false, 'error' => 'Item not found in cart'];
            }
            
            return ['success' => true, 'message' => 'Item removed from cart'];
            
        } catch (Exception $e) {
            logError('Remove from cart error: ' . $e->getMessage(), [
                'user_id' => $userId,
                'product_id' => $productId
            ]);
            return ['success' => false, 'error' => 'Failed to remove item from cart'];
        }
    }
    
    // Get cart items
    public function getCartItems($userId) {
        try {
            $sql = "
                SELECT ci.*, p.name, p.price, p.original_price, p.stock_quantity,
                       pi.image_url as primary_image
                FROM cart_items ci
                JOIN products p ON ci.product_id = p.id
                LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
                WHERE ci.user_id = ? AND p.status = 'active'
                ORDER BY ci.created_at DESC
            ";
            
            $items = $this->db->fetchAll($sql, [$userId]);
            
            $total = 0;
            $itemCount = 0;
            
            foreach ($items as &$item) {
                $item['subtotal'] = $item['price'] * $item['quantity'];
                $total += $item['subtotal'];
                $itemCount += $item['quantity'];
                
                // Check if item is still available
                $availability = $this->productManager->checkAvailability($item['product_id'], $item['quantity']);
                $item['available'] = $availability['available'];
                $item['availability_message'] = $availability['message'];
                
                // Calculate discount
                if ($item['original_price'] && $item['original_price'] > $item['price']) {
                    $item['discount_percentage'] = round(
                        (($item['original_price'] - $item['price']) / $item['original_price']) * 100
                    );
                } else {
                    $item['discount_percentage'] = 0;
                }
            }
            
            return [
                'success' => true,
                'items' => $items,
                'summary' => [
                    'total' => $total,
                    'item_count' => $itemCount,
                    'total_formatted' => '$' . number_format($total, 2)
                ]
            ];
            
        } catch (Exception $e) {
            logError('Get cart items error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to fetch cart items'];
        }
    }
    
    // Clear cart
    public function clearCart($userId) {
        try {
            $this->db->delete('cart_items', 'user_id = ?', [$userId]);
            return ['success' => true, 'message' => 'Cart cleared'];
            
        } catch (Exception $e) {
            logError('Clear cart error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to clear cart'];
        }
    }
    
    // Get cart count
    public function getCartCount($userId) {
        try {
            $result = $this->db->fetchOne(
                "SELECT SUM(quantity) as total_items FROM cart_items WHERE user_id = ?",
                [$userId]
            );
            
            return [
                'success' => true,
                'count' => intval($result['total_items'] ?? 0)
            ];
            
        } catch (Exception $e) {
            logError('Get cart count error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to get cart count'];
        }
    }
}

class OrderManager {
    private $db;
    private $productManager;
    
    public function __construct($database) {
        $this->db = $database;
        $this->productManager = new ProductManager($database);
    }
    
    // Create order from cart
    public function createOrder($userId, $orderData) {
        try {
            $this->db->getConnection()->beginTransaction();
            
            // Get cart items
            $cartManager = new CartManager($this->db);
            $cartResult = $cartManager->getCartItems($userId);
            
            if (!$cartResult['success'] || empty($cartResult['items'])) {
                throw new Exception('Cart is empty');
            }
            
            $cartItems = $cartResult['items'];
            
            // Validate all items are available
            foreach ($cartItems as $item) {
                if (!$item['available']) {
                    throw new Exception("Item '{$item['name']}' is no longer available");
                }
            }
            
            // Calculate totals
            $subtotal = $cartResult['summary']['total'];
            $tax = $subtotal * 0.08; // 8% tax
            $shipping = $subtotal > 100 ? 0 : 10; // Free shipping over $100
            $total = $subtotal + $tax + $shipping;
            
            // Create order
            $orderId = $this->db->insert('orders', [
                'user_id' => $userId,
                'order_number' => $this->generateOrderNumber(),
                'status' => 'pending',
                'subtotal' => $subtotal,
                'tax_amount' => $tax,
                'shipping_amount' => $shipping,
                'total_amount' => $total,
                'currency' => 'USD',
                'payment_method' => $orderData['payment_method'] ?? 'credit_card',
                'payment_status' => 'pending',
                'shipping_address' => json_encode($orderData['shipping_address'] ?? []),
                'billing_address' => json_encode($orderData['billing_address'] ?? []),
                'notes' => $orderData['notes'] ?? '',
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ]);
            
            // Create order items and update stock
            foreach ($cartItems as $item) {
                // Add order item
                $this->db->insert('order_items', [
                    'order_id' => $orderId,
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'price' => $item['price'],
                    'total' => $item['subtotal'],
                    'created_at' => date('Y-m-d H:i:s')
                ]);
                
                // Update product stock
                $stockResult = $this->productManager->updateStock($item['product_id'], $item['quantity'], 'decrease');
                if (!$stockResult['success']) {
                    throw new Exception("Failed to update stock for product: {$item['name']}");
                }
            }
            
            // Clear cart
            $cartManager->clearCart($userId);
            
            // Process payment (simulated)
            $paymentResult = $this->processPayment($orderId, $orderData);
            if (!$paymentResult['success']) {
                throw new Exception($paymentResult['error']);
            }
            
            $this->db->getConnection()->commit();
            
            // Send order confirmation email (simulated)
            $this->sendOrderConfirmation($userId, $orderId);
            
            return [
                'success' => true,
                'message' => 'Order created successfully',
                'order_id' => $orderId,
                'order_number' => $this->getOrderNumber($orderId)
            ];
            
        } catch (Exception $e) {
            $this->db->getConnection()->rollBack();
            logError('Create order error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    // Get user orders
    public function getUserOrders($userId, $page = 1, $limit = 10) {
        try {
            $offset = ($page - 1) * $limit;
            
            $sql = "
                SELECT o.*, COUNT(oi.id) as item_count
                FROM orders o
                LEFT JOIN order_items oi ON o.id = oi.order_id
                WHERE o.user_id = ?
                GROUP BY o.id
                ORDER BY o.created_at DESC
                LIMIT ? OFFSET ?
            ";
            
            $orders = $this->db->fetchAll($sql, [$userId, $limit, $offset]);
            
            // Get total count
            $totalResult = $this->db->fetchOne(
                "SELECT COUNT(*) as total FROM orders WHERE user_id = ?",
                [$userId]
            );
            $total = $totalResult['total'];
            
            // Format orders
            foreach ($orders as &$order) {
                $order = $this->formatOrderData($order);
            }
            
            return [
                'success' => true,
                'orders' => $orders,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => ceil($total / $limit),
                    'total_items' => $total
                ]
            ];
            
        } catch (Exception $e) {
            logError('Get user orders error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to fetch orders'];
        }
    }
    
    // Get order details
    public function getOrder($orderId, $userId = null) {
        try {
            $whereClause = 'o.id = ?';
            $params = [$orderId];
            
            if ($userId) {
                $whereClause .= ' AND o.user_id = ?';
                $params[] = $userId;
            }
            
            $sql = "
                SELECT o.*, u.first_name, u.last_name, u.email
                FROM orders o
                JOIN users u ON o.user_id = u.id
                WHERE {$whereClause}
            ";
            
            $order = $this->db->fetchOne($sql, $params);
            
            if (!$order) {
                return ['success' => false, 'error' => 'Order not found'];
            }
            
            // Get order items
            $itemsSql = "
                SELECT oi.*, p.name, p.description, pi.image_url as primary_image
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
                WHERE oi.order_id = ?
                ORDER BY oi.created_at ASC
            ";
            
            $items = $this->db->fetchAll($itemsSql, [$orderId]);
            
            $order = $this->formatOrderData($order);
            $order['items'] = $items;
            $order['customer'] = [
                'name' => $order['first_name'] . ' ' . $order['last_name'],
                'email' => $order['email']
            ];
            
            unset($order['first_name'], $order['last_name'], $order['email']);
            
            return ['success' => true, 'order' => $order];
            
        } catch (Exception $e) {
            logError('Get order error: ' . $e->getMessage(), ['order_id' => $orderId]);
            return ['success' => false, 'error' => 'Failed to fetch order'];
        }
    }
    
    // Cancel order
    public function cancelOrder($orderId, $userId) {
        try {
            $order = $this->db->fetchOne(
                "SELECT * FROM orders WHERE id = ? AND user_id = ?",
                [$orderId, $userId]
            );
            
            if (!$order) {
                return ['success' => false, 'error' => 'Order not found'];
            }
            
            if (!in_array($order['status'], ['pending', 'confirmed'])) {
                return ['success' => false, 'error' => 'Order cannot be cancelled'];
            }
            
            $this->db->getConnection()->beginTransaction();
            
            // Update order status
            $this->db->update('orders',
                ['status' => 'cancelled', 'updated_at' => date('Y-m-d H:i:s')],
                'id = ?',
                [$orderId]
            );
            
            // Restore stock
            $orderItems = $this->db->fetchAll(
                "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
                [$orderId]
            );
            
            foreach ($orderItems as $item) {
                $this->productManager->updateStock($item['product_id'], $item['quantity'], 'increase');
            }
            
            $this->db->getConnection()->commit();
            
            return ['success' => true, 'message' => 'Order cancelled successfully'];
            
        } catch (Exception $e) {
            $this->db->getConnection()->rollBack();
            logError('Cancel order error: ' . $e->getMessage(), ['order_id' => $orderId]);
            return ['success' => false, 'error' => 'Failed to cancel order'];
        }
    }
    
    // Private helper methods
    private function generateOrderNumber() {
        return 'FB' . date('Ymd') . str_pad(mt_rand(1, 9999), 4, '0', STR_PAD_LEFT);
    }
    
    private function getOrderNumber($orderId) {
        $order = $this->db->fetchOne("SELECT order_number FROM orders WHERE id = ?", [$orderId]);
        return $order ? $order['order_number'] : null;
    }
    
    private function formatOrderData($order) {
        $order['total_formatted'] = '$' . number_format($order['total_amount'], 2);
        $order['subtotal_formatted'] = '$' . number_format($order['subtotal'], 2);
        $order['tax_formatted'] = '$' . number_format($order['tax_amount'], 2);
        $order['shipping_formatted'] = '$' . number_format($order['shipping_amount'], 2);
        $order['created_at_formatted'] = date('M j, Y g:i A', strtotime($order['created_at']));
        
        // Parse JSON fields
        $order['shipping_address'] = json_decode($order['shipping_address'], true) ?: [];
        $order['billing_address'] = json_decode($order['billing_address'], true) ?: [];
        
        return $order;
    }
    
    private function processPayment($orderId, $orderData) {
        // Simulate payment processing
        // In a real application, this would integrate with payment gateways
        
        $paymentMethod = $orderData['payment_method'] ?? 'credit_card';
        
        // Simulate payment success/failure
        $success = mt_rand(1, 100) <= 95; // 95% success rate
        
        if ($success) {
            $this->db->update('orders',
                [
                    'payment_status' => 'completed',
                    'status' => 'confirmed',
                    'updated_at' => date('Y-m-d H:i:s')
                ],
                'id = ?',
                [$orderId]
            );
            
            return ['success' => true, 'message' => 'Payment processed successfully'];
        } else {
            return ['success' => false, 'error' => 'Payment processing failed'];
        }
    }
    
    private function sendOrderConfirmation($userId, $orderId) {
        // In a real application, this would send an actual email
        logError("Order confirmation email would be sent for order: $orderId to user: $userId");
    }
}

// Handle API requests
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? '';
    
    // Check authentication for most actions
    if (!in_array($action, ['guest_cart']) && !isset($_SESSION['user_id'])) {
        sendJsonResponse(['success' => false, 'error' => 'Authentication required'], 401);
    }
    
    $userId = $_SESSION['user_id'] ?? null;
    
    switch ($action) {
        case 'add_to_cart':
            $cartManager = new CartManager($db);
            $result = $cartManager->addToCart(
                $userId,
                intval($input['product_id'] ?? 0),
                intval($input['quantity'] ?? 1)
            );
            sendJsonResponse($result);
            break;
            
        case 'update_cart':
            $cartManager = new CartManager($db);
            $result = $cartManager->updateCartItem(
                $userId,
                intval($input['product_id'] ?? 0),
                intval($input['quantity'] ?? 0)
            );
            sendJsonResponse($result);
            break;
            
        case 'remove_from_cart':
            $cartManager = new CartManager($db);
            $result = $cartManager->removeFromCart(
                $userId,
                intval($input['product_id'] ?? 0)
            );
            sendJsonResponse($result);
            break;
            
        case 'clear_cart':
            $cartManager = new CartManager($db);
            $result = $cartManager->clearCart($userId);
            sendJsonResponse($result);
            break;
            
        case 'create_order':
            $orderManager = new OrderManager($db);
            $result = $orderManager->createOrder($userId, $input);
            sendJsonResponse($result);
            break;
            
        case 'cancel_order':
            $orderManager = new OrderManager($db);
            $result = $orderManager->cancelOrder(
                intval($input['order_id'] ?? 0),
                $userId
            );
            sendJsonResponse($result);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $action = $_GET['action'] ?? '';
    
    // Check authentication
    if (!isset($_SESSION['user_id'])) {
        sendJsonResponse(['success' => false, 'error' => 'Authentication required'], 401);
    }
    
    $userId = $_SESSION['user_id'];
    
    switch ($action) {
        case 'cart_items':
            $cartManager = new CartManager($db);
            $result = $cartManager->getCartItems($userId);
            sendJsonResponse($result);
            break;
            
        case 'cart_count':
            $cartManager = new CartManager($db);
            $result = $cartManager->getCartCount($userId);
            sendJsonResponse($result);
            break;
            
        case 'orders':
            $orderManager = new OrderManager($db);
            $page = max(1, intval($_GET['page'] ?? 1));
            $limit = max(1, min(50, intval($_GET['limit'] ?? 10)));
            
            $result = $orderManager->getUserOrders($userId, $page, $limit);
            sendJsonResponse($result);
            break;
            
        case 'order':
            $orderManager = new OrderManager($db);
            $orderId = intval($_GET['order_id'] ?? 0);
            
            if (!$orderId) {
                sendJsonResponse(['success' => false, 'error' => 'Order ID required'], 400);
            }
            
            $result = $orderManager->getOrder($orderId, $userId);
            sendJsonResponse($result);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}
?>

