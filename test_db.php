<?php
require_once 'php/config.php';

// Try to create a database connection
try {
    $db = new Database();
    $conn = $db->getConnection();
    echo '<h2 style="color:green;">Database connection successful!</h2>';
} catch (Exception $e) {
    echo '<h2 style="color:red;">Database connection failed: ' . htmlspecialchars($e->getMessage()) . '</h2>';
}
?>
