<?php
/**
 * Contact Form Handler
 * Fashion Bloom E-commerce Website
 */

require_once 'config.php';

// Set JSON response header
header('Content-Type: application/json');

// Enable CORS for frontend requests
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

try {
    // Get database connection
    $pdo = getDBConnection();
    
    // Sanitize and validate input data
    $firstName = sanitizeInput($_POST['firstName'] ?? '');
    $lastName = sanitizeInput($_POST['lastName'] ?? '');
    $email = sanitizeInput($_POST['email'] ?? '');
    $phone = sanitizeInput($_POST['phone'] ?? '');
    $subject = sanitizeInput($_POST['subject'] ?? '');
    $orderNumber = sanitizeInput($_POST['orderNumber'] ?? '');
    $message = sanitizeInput($_POST['message'] ?? '');
    $newsletter = isset($_POST['newsletter']) ? 1 : 0;
    $privacy = isset($_POST['privacy']) ? 1 : 0;
    
    // Validation
    $errors = [];
    
    if (empty($firstName)) {
        $errors[] = 'First name is required';
    }
    
    if (empty($lastName)) {
        $errors[] = 'Last name is required';
    }
    
    if (empty($email)) {
        $errors[] = 'Email is required';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Invalid email format';
    }
    
    if (empty($subject)) {
        $errors[] = 'Subject is required';
    }
    
    if (empty($message)) {
        $errors[] = 'Message is required';
    } elseif (strlen($message) < 10) {
        $errors[] = 'Message must be at least 10 characters long';
    }
    
    if (!$privacy) {
        $errors[] = 'You must agree to the privacy policy';
    }
    
    // Validate phone if provided
    if (!empty($phone) && !preg_match('/^[\+]?[0-9\s\-\(\)]{10,}$/', $phone)) {
        $errors[] = 'Invalid phone number format';
    }
    
    // Return validation errors
    if (!empty($errors)) {
        echo json_encode([
            'success' => false,
            'message' => 'Validation failed',
            'errors' => $errors
        ]);
        exit();
    }
    
    // Check for spam (simple rate limiting)
    if (isSpamSubmission($email, $pdo)) {
        echo json_encode([
            'success' => false,
            'message' => 'Too many submissions. Please try again later.'
        ]);
        exit();
    }
    
    // Insert contact message into database
    $stmt = $pdo->prepare("
        INSERT INTO contact_messages (
            first_name, last_name, email, phone, subject, 
            order_number, message, newsletter_subscription, 
            ip_address, user_agent, created_at
        ) VALUES (
            :first_name, :last_name, :email, :phone, :subject,
            :order_number, :message, :newsletter, 
            :ip_address, :user_agent, NOW()
        )
    ");
    
    $result = $stmt->execute([
        ':first_name' => $firstName,
        ':last_name' => $lastName,
        ':email' => $email,
        ':phone' => $phone,
        ':subject' => $subject,
        ':order_number' => $orderNumber,
        ':message' => $message,
        ':newsletter' => $newsletter,
        ':ip_address' => $_SERVER['REMOTE_ADDR'] ?? '',
        ':user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? ''
    ]);
    
    if (!$result) {
        throw new Exception('Failed to save contact message');
    }
    
    $contactId = $pdo->lastInsertId();
    
    // Subscribe to newsletter if requested
    if ($newsletter) {
        subscribeToNewsletter($email, $firstName . ' ' . $lastName, $pdo);
    }
    
    // Send email notifications
    $emailSent = sendContactNotifications($contactId, [
        'firstName' => $firstName,
        'lastName' => $lastName,
        'email' => $email,
        'phone' => $phone,
        'subject' => $subject,
        'orderNumber' => $orderNumber,
        'message' => $message
    ]);
    
    // Log the contact submission
    logContactSubmission($contactId, $email, $subject);
    
    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Thank you for your message! We will get back to you within 24 hours.',
        'contact_id' => $contactId,
        'email_sent' => $emailSent
    ]);
    
} catch (Exception $e) {
    error_log('Contact form error: ' . $e->getMessage());
    
    echo json_encode([
        'success' => false,
        'message' => 'An error occurred while processing your request. Please try again later.'
    ]);
}

/**
 * Sanitize input data
 */
function sanitizeInput($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data, ENT_QUOTES, 'UTF-8');
    return $data;
}

/**
 * Check for spam submissions
 */
function isSpamSubmission($email, $pdo) {
    // Check if same email submitted in last 5 minutes
    $stmt = $pdo->prepare("
        SELECT COUNT(*) FROM contact_messages 
        WHERE email = :email 
        AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
    ");
    $stmt->execute([':email' => $email]);
    
    return $stmt->fetchColumn() > 2; // Allow max 2 submissions per 5 minutes
}

/**
 * Subscribe user to newsletter
 */
function subscribeToNewsletter($email, $name, $pdo) {
    try {
        // Check if already subscribed
        $stmt = $pdo->prepare("SELECT id FROM newsletter_subscriptions WHERE email = :email");
        $stmt->execute([':email' => $email]);
        
        if (!$stmt->fetch()) {
            // Add new subscription
            $stmt = $pdo->prepare("
                INSERT INTO newsletter_subscriptions (email, name, source, created_at) 
                VALUES (:email, :name, 'contact_form', NOW())
            ");
            $stmt->execute([
                ':email' => $email,
                ':name' => $name
            ]);
        }
    } catch (Exception $e) {
        error_log('Newsletter subscription error: ' . $e->getMessage());
    }
}

/**
 * Send email notifications
 */
function sendContactNotifications($contactId, $data) {
    try {
        // Email to admin
        $adminEmail = ADMIN_EMAIL;
        $subject = 'New Contact Form Submission - Fashion Bloom';
        
        $adminMessage = "
        <html>
        <head>
            <title>New Contact Form Submission</title>
        </head>
        <body>
            <h2>New Contact Form Submission</h2>
            <p><strong>Contact ID:</strong> {$contactId}</p>
            <p><strong>Name:</strong> {$data['firstName']} {$data['lastName']}</p>
            <p><strong>Email:</strong> {$data['email']}</p>
            <p><strong>Phone:</strong> {$data['phone']}</p>
            <p><strong>Subject:</strong> {$data['subject']}</p>
            <p><strong>Order Number:</strong> {$data['orderNumber']}</p>
            <p><strong>Message:</strong></p>
            <p>{$data['message']}</p>
            <p><strong>Submitted:</strong> " . date('Y-m-d H:i:s') . "</p>
        </body>
        </html>
        ";
        
        $headers = [
            'MIME-Version: 1.0',
            'Content-type: text/html; charset=UTF-8',
            'From: Fashion Bloom <noreply@fashionbloom.com>',
            'Reply-To: ' . $data['email']
        ];
        
        $adminEmailSent = mail($adminEmail, $subject, $adminMessage, implode("\r\n", $headers));
        
        // Auto-reply to customer
        $customerSubject = 'Thank you for contacting Fashion Bloom';
        $customerMessage = "
        <html>
        <head>
            <title>Thank you for contacting us</title>
        </head>
        <body>
            <h2>Thank you for contacting Fashion Bloom!</h2>
            <p>Dear {$data['firstName']},</p>
            <p>We have received your message and will get back to you within 24 hours.</p>
            <p><strong>Your message details:</strong></p>
            <p><strong>Subject:</strong> {$data['subject']}</p>
            <p><strong>Message:</strong> {$data['message']}</p>
            <p>If you have any urgent questions, please call us at +92 42 1234 5678.</p>
            <p>Best regards,<br>Fashion Bloom Customer Service Team</p>
        </body>
        </html>
        ";
        
        $customerHeaders = [
            'MIME-Version: 1.0',
            'Content-type: text/html; charset=UTF-8',
            'From: Fashion Bloom <support@fashionbloom.com>'
        ];
        
        $customerEmailSent = mail($data['email'], $customerSubject, $customerMessage, implode("\r\n", $customerHeaders));
        
        return $adminEmailSent && $customerEmailSent;
        
    } catch (Exception $e) {
        error_log('Email notification error: ' . $e->getMessage());
        return false;
    }
}

/**
 * Log contact submission for analytics
 */
function logContactSubmission($contactId, $email, $subject) {
    try {
        // Log to file for analytics
        $logData = [
            'timestamp' => date('Y-m-d H:i:s'),
            'contact_id' => $contactId,
            'email' => $email,
            'subject' => $subject,
            'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? ''
        ];
        
        $logFile = '../logs/contact_submissions.log';
        $logDir = dirname($logFile);
        
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }
        
        file_put_contents($logFile, json_encode($logData) . "\n", FILE_APPEND | LOCK_EX);
        
    } catch (Exception $e) {
        error_log('Contact logging error: ' . $e->getMessage());
    }
}

/**
 * Get contact statistics (for admin dashboard)
 */
function getContactStats($pdo) {
    try {
        $stats = [];
        
        // Total contacts
        $stmt = $pdo->query("SELECT COUNT(*) FROM contact_messages");
        $stats['total_contacts'] = $stmt->fetchColumn();
        
        // Contacts today
        $stmt = $pdo->query("SELECT COUNT(*) FROM contact_messages WHERE DATE(created_at) = CURDATE()");
        $stats['today_contacts'] = $stmt->fetchColumn();
        
        // Contacts this month
        $stmt = $pdo->query("SELECT COUNT(*) FROM contact_messages WHERE MONTH(created_at) = MONTH(CURDATE())");
        $stats['month_contacts'] = $stmt->fetchColumn();
        
        // Most common subjects
        $stmt = $pdo->query("
            SELECT subject, COUNT(*) as count 
            FROM contact_messages 
            GROUP BY subject 
            ORDER BY count DESC 
            LIMIT 5
        ");
        $stats['popular_subjects'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return $stats;
        
    } catch (Exception $e) {
        error_log('Contact stats error: ' . $e->getMessage());
        return [];
    }
}

// Handle GET requests for contact statistics (admin only)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'stats') {
    // Add authentication check here for admin users
    $pdo = getDBConnection();
    $stats = getContactStats($pdo);
    echo json_encode(['success' => true, 'data' => $stats]);
    exit();
}
?>

