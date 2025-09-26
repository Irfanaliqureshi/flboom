<?php
require_once 'config.php';

class AuthManager {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    // User registration
    public function register($userData) {
        try {
            // Validate input
            $errors = $this->validateRegistrationData($userData);
            if (!empty($errors)) {
                return ['success' => false, 'errors' => $errors];
            }
            
            // Check if user already exists
            if ($this->userExists($userData['email'])) {
                return ['success' => false, 'errors' => ['email' => 'Email already registered']];
            }
            
            // Hash password
            $hashedPassword = hashPassword($userData['password']);
            
            // Prepare user data
            $userInsertData = [
                'first_name' => sanitizeInput($userData['first_name']),
                'last_name' => sanitizeInput($userData['last_name']),
                'email' => strtolower(trim($userData['email'])),
                'password' => $hashedPassword,
                'phone' => sanitizeInput($userData['phone'] ?? ''),
                'date_of_birth' => $userData['date_of_birth'] ?? null,
                'gender' => $userData['gender'] ?? null,
                'email_verified' => 0,
                'status' => 'active',
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ];
            
            // Insert user
            $userId = $this->db->insert('users', $userInsertData);
            
            // Generate email verification token
            $verificationToken = generateToken();
            $this->db->insert('email_verifications', [
                'user_id' => $userId,
                'token' => $verificationToken,
                'expires_at' => date('Y-m-d H:i:s', strtotime('+24 hours')),
                'created_at' => date('Y-m-d H:i:s')
            ]);
            
            // Send verification email (simulated)
            $this->sendVerificationEmail($userData['email'], $verificationToken);
            
            return [
                'success' => true,
                'message' => 'Registration successful. Please check your email for verification.',
                'user_id' => $userId
            ];
            
        } catch (Exception $e) {
            logError('Registration error: ' . $e->getMessage(), $userData);
            return ['success' => false, 'errors' => ['general' => 'Registration failed. Please try again.']];
        }
    }
    
    // User login
    public function login($email, $password, $rememberMe = false) {
        try {
            $email = strtolower(trim($email));
            
            // Get user by email
            $user = $this->db->fetchOne(
                "SELECT * FROM users WHERE email = ? AND status = 'active'",
                [$email]
            );
            
            if (!$user || !verifyPassword($password, $user['password'])) {
                return ['success' => false, 'error' => 'Invalid email or password'];
            }
            
            // Check if email is verified
            if (!$user['email_verified']) {
                return ['success' => false, 'error' => 'Please verify your email before logging in'];
            }
            
            // Update last login
            $this->db->update('users', 
                ['last_login' => date('Y-m-d H:i:s')],
                'id = ?',
                [$user['id']]
            );
            
            // Create session
            $this->createUserSession($user, $rememberMe);
            
            // Log login activity
            $this->logActivity($user['id'], 'login', 'User logged in');
            
            return [
                'success' => true,
                'message' => 'Login successful',
                'user' => $this->getUserData($user)
            ];
            
        } catch (Exception $e) {
            logError('Login error: ' . $e->getMessage(), ['email' => $email]);
            return ['success' => false, 'error' => 'Login failed. Please try again.'];
        }
    }
    
    // User logout
    public function logout() {
        try {
            if (isset($_SESSION['user_id'])) {
                $this->logActivity($_SESSION['user_id'], 'logout', 'User logged out');
            }
            
            // Destroy session
            session_destroy();
            
            // Clear remember me cookie if exists
            if (isset($_COOKIE['remember_token'])) {
                setcookie('remember_token', '', time() - 3600, '/');
            }
            
            return ['success' => true, 'message' => 'Logged out successfully'];
            
        } catch (Exception $e) {
            logError('Logout error: ' . $e->getMessage());
            return ['success' => false, 'error' => 'Logout failed'];
        }
    }
    
    // Check if user is authenticated
    public function isAuthenticated() {
        return isset($_SESSION['user_id']) && isset($_SESSION['user_email']);
    }
    
    // Get current user
    public function getCurrentUser() {
        if (!$this->isAuthenticated()) {
            return null;
        }
        
        $user = $this->db->fetchOne(
            "SELECT * FROM users WHERE id = ? AND status = 'active'",
            [$_SESSION['user_id']]
        );
        
        return $user ? $this->getUserData($user) : null;
    }
    
    // Password reset request
    public function requestPasswordReset($email) {
        try {
            $email = strtolower(trim($email));
            
            $user = $this->db->fetchOne(
                "SELECT id, email FROM users WHERE email = ? AND status = 'active'",
                [$email]
            );
            
            if (!$user) {
                // Don't reveal if email exists or not
                return ['success' => true, 'message' => 'If the email exists, a reset link has been sent.'];
            }
            
            // Generate reset token
            $resetToken = generateToken();
            
            // Delete existing reset tokens for this user
            $this->db->delete('password_resets', 'user_id = ?', [$user['id']]);
            
            // Insert new reset token
            $this->db->insert('password_resets', [
                'user_id' => $user['id'],
                'token' => $resetToken,
                'expires_at' => date('Y-m-d H:i:s', strtotime('+1 hour')),
                'created_at' => date('Y-m-d H:i:s')
            ]);
            
            // Send reset email (simulated)
            $this->sendPasswordResetEmail($email, $resetToken);
            
            return ['success' => true, 'message' => 'If the email exists, a reset link has been sent.'];
            
        } catch (Exception $e) {
            logError('Password reset request error: ' . $e->getMessage(), ['email' => $email]);
            return ['success' => false, 'error' => 'Failed to process reset request'];
        }
    }
    
    // Reset password
    public function resetPassword($token, $newPassword) {
        try {
            // Validate token
            $resetRecord = $this->db->fetchOne(
                "SELECT * FROM password_resets WHERE token = ? AND expires_at > NOW()",
                [$token]
            );
            
            if (!$resetRecord) {
                return ['success' => false, 'error' => 'Invalid or expired reset token'];
            }
            
            // Validate password
            if (strlen($newPassword) < 8) {
                return ['success' => false, 'error' => 'Password must be at least 8 characters long'];
            }
            
            // Update password
            $hashedPassword = hashPassword($newPassword);
            $this->db->update('users',
                ['password' => $hashedPassword, 'updated_at' => date('Y-m-d H:i:s')],
                'id = ?',
                [$resetRecord['user_id']]
            );
            
            // Delete reset token
            $this->db->delete('password_resets', 'token = ?', [$token]);
            
            // Log activity
            $this->logActivity($resetRecord['user_id'], 'password_reset', 'Password reset successfully');
            
            return ['success' => true, 'message' => 'Password reset successfully'];
            
        } catch (Exception $e) {
            logError('Password reset error: ' . $e->getMessage(), ['token' => $token]);
            return ['success' => false, 'error' => 'Failed to reset password'];
        }
    }
    
    // Email verification
    public function verifyEmail($token) {
        try {
            $verification = $this->db->fetchOne(
                "SELECT * FROM email_verifications WHERE token = ? AND expires_at > NOW()",
                [$token]
            );
            
            if (!$verification) {
                return ['success' => false, 'error' => 'Invalid or expired verification token'];
            }
            
            // Update user email verification status
            $this->db->update('users',
                ['email_verified' => 1, 'updated_at' => date('Y-m-d H:i:s')],
                'id = ?',
                [$verification['user_id']]
            );
            
            // Delete verification token
            $this->db->delete('email_verifications', 'token = ?', [$token]);
            
            return ['success' => true, 'message' => 'Email verified successfully'];
            
        } catch (Exception $e) {
            logError('Email verification error: ' . $e->getMessage(), ['token' => $token]);
            return ['success' => false, 'error' => 'Failed to verify email'];
        }
    }
    
    // Update user profile
    public function updateProfile($userId, $profileData) {
        try {
            $allowedFields = ['first_name', 'last_name', 'phone', 'date_of_birth', 'gender'];
            $updateData = [];
            
            foreach ($allowedFields as $field) {
                if (isset($profileData[$field])) {
                    $updateData[$field] = sanitizeInput($profileData[$field]);
                }
            }
            
            if (empty($updateData)) {
                return ['success' => false, 'error' => 'No valid fields to update'];
            }
            
            $updateData['updated_at'] = date('Y-m-d H:i:s');
            
            $this->db->update('users', $updateData, 'id = ?', [$userId]);
            
            return ['success' => true, 'message' => 'Profile updated successfully'];
            
        } catch (Exception $e) {
            logError('Profile update error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to update profile'];
        }
    }
    
    // Change password
    public function changePassword($userId, $currentPassword, $newPassword) {
        try {
            // Get current user
            $user = $this->db->fetchOne("SELECT password FROM users WHERE id = ?", [$userId]);
            
            if (!$user || !verifyPassword($currentPassword, $user['password'])) {
                return ['success' => false, 'error' => 'Current password is incorrect'];
            }
            
            // Validate new password
            if (strlen($newPassword) < 8) {
                return ['success' => false, 'error' => 'New password must be at least 8 characters long'];
            }
            
            // Update password
            $hashedPassword = hashPassword($newPassword);
            $this->db->update('users',
                ['password' => $hashedPassword, 'updated_at' => date('Y-m-d H:i:s')],
                'id = ?',
                [$userId]
            );
            
            return ['success' => true, 'message' => 'Password changed successfully'];
            
        } catch (Exception $e) {
            logError('Password change error: ' . $e->getMessage(), ['user_id' => $userId]);
            return ['success' => false, 'error' => 'Failed to change password'];
        }
    }
    
    // Private helper methods
    private function validateRegistrationData($data) {
        $errors = [];
        
        if (empty($data['first_name'])) {
            $errors['first_name'] = 'First name is required';
        }
        
        if (empty($data['last_name'])) {
            $errors['last_name'] = 'Last name is required';
        }
        
        if (empty($data['email']) || !validateEmail($data['email'])) {
            $errors['email'] = 'Valid email is required';
        }
        
        if (empty($data['password']) || strlen($data['password']) < 8) {
            $errors['password'] = 'Password must be at least 8 characters long';
        }
        
        return $errors;
    }
    
    private function userExists($email) {
        $user = $this->db->fetchOne("SELECT id FROM users WHERE email = ?", [$email]);
        return $user !== false;
    }
    
    private function createUserSession($user, $rememberMe = false) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['user_email'] = $user['email'];
        $_SESSION['user_name'] = $user['first_name'] . ' ' . $user['last_name'];
        $_SESSION['login_time'] = time();
        
        if ($rememberMe) {
            $rememberToken = generateToken();
            setcookie('remember_token', $rememberToken, time() + (30 * 24 * 60 * 60), '/'); // 30 days
            
            // Store remember token in database
            $this->db->insert('remember_tokens', [
                'user_id' => $user['id'],
                'token' => $rememberToken,
                'expires_at' => date('Y-m-d H:i:s', strtotime('+30 days')),
                'created_at' => date('Y-m-d H:i:s')
            ]);
        }
    }
    
    private function getUserData($user) {
        return [
            'id' => $user['id'],
            'first_name' => $user['first_name'],
            'last_name' => $user['last_name'],
            'email' => $user['email'],
            'phone' => $user['phone'],
            'date_of_birth' => $user['date_of_birth'],
            'gender' => $user['gender'],
            'email_verified' => $user['email_verified'],
            'created_at' => $user['created_at']
        ];
    }
    
    private function logActivity($userId, $action, $description) {
        try {
            $this->db->insert('user_activities', [
                'user_id' => $userId,
                'action' => $action,
                'description' => $description,
                'ip_address' => $_SERVER['REMOTE_ADDR'] ?? 'unknown',
                'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'unknown',
                'created_at' => date('Y-m-d H:i:s')
            ]);
        } catch (Exception $e) {
            logError('Failed to log activity: ' . $e->getMessage());
        }
    }
    
    private function sendVerificationEmail($email, $token) {
        // In a real application, this would send an actual email
        // For demo purposes, we'll just log it
        $verificationLink = SITE_URL . "/verify-email.php?token=" . $token;
        logError("Verification email would be sent to: $email with link: $verificationLink");
    }
    
    private function sendPasswordResetEmail($email, $token) {
        // In a real application, this would send an actual email
        // For demo purposes, we'll just log it
        $resetLink = SITE_URL . "/reset-password.php?token=" . $token;
        logError("Password reset email would be sent to: $email with link: $resetLink");
    }
}

// Handle API requests
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? $_POST['action'] ?? '';
    
    $auth = new AuthManager($db);
    
    switch ($action) {
        case 'register':
            $result = $auth->register($input);
            sendJsonResponse($result);
            break;
            
        case 'login':
            $result = $auth->login(
                $input['email'] ?? '',
                $input['password'] ?? '',
                $input['remember_me'] ?? false
            );
            sendJsonResponse($result);
            break;
            
        case 'logout':
            $result = $auth->logout();
            sendJsonResponse($result);
            break;
            
        case 'request_password_reset':
            $result = $auth->requestPasswordReset($input['email'] ?? '');
            sendJsonResponse($result);
            break;
            
        case 'reset_password':
            $result = $auth->resetPassword(
                $input['token'] ?? '',
                $input['password'] ?? ''
            );
            sendJsonResponse($result);
            break;
            
        case 'verify_email':
            $result = $auth->verifyEmail($input['token'] ?? '');
            sendJsonResponse($result);
            break;
            
        case 'update_profile':
            if (!$auth->isAuthenticated()) {
                sendJsonResponse(['success' => false, 'error' => 'Not authenticated'], 401);
            }
            $result = $auth->updateProfile($_SESSION['user_id'], $input);
            sendJsonResponse($result);
            break;
            
        case 'change_password':
            if (!$auth->isAuthenticated()) {
                sendJsonResponse(['success' => false, 'error' => 'Not authenticated'], 401);
            }
            $result = $auth->changePassword(
                $_SESSION['user_id'],
                $input['current_password'] ?? '',
                $input['new_password'] ?? ''
            );
            sendJsonResponse($result);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}

// Handle GET requests
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $action = $_GET['action'] ?? '';
    $auth = new AuthManager($db);
    
    switch ($action) {
        case 'current_user':
            $user = $auth->getCurrentUser();
            sendJsonResponse(['success' => true, 'user' => $user]);
            break;
            
        case 'check_auth':
            $isAuth = $auth->isAuthenticated();
            sendJsonResponse(['success' => true, 'authenticated' => $isAuth]);
            break;
            
        default:
            sendJsonResponse(['success' => false, 'error' => 'Invalid action'], 400);
    }
}
?>

