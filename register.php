<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - Fashion Bloom</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="css/about.css">
    <link rel="stylesheet" href="css/contact.css">
    <style>
        body { background: linear-gradient(135deg, #f8f8f8 60%, #e91e63 100%); }
        .auth-container {
            max-width: 400px;
            margin: 60px auto;
            background: #fff;
            border-radius: 16px;
            box-shadow: 0 8px 32px rgba(233,30,99,0.08);
            padding: 40px 28px;
            animation: fadeIn 0.7s;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(40px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .auth-title {
            text-align: center;
            font-size: 2.2rem;
            margin-bottom: 28px;
            color: #e91e63;
            font-weight: 700;
        }
        .auth-form label {
            display: block;
            margin-bottom: 8px;
            color: #555;
            font-weight: 500;
        }
        .auth-form input {
            width: 100%;
            padding: 12px;
            margin-bottom: 20px;
            border: 1px solid #e91e63;
            border-radius: 8px;
            font-size: 1rem;
            background: #f9f9f9;
            transition: border 0.2s;
        }
        .auth-form input:focus {
            border-color: #c2185b;
            outline: none;
        }
        .auth-form button {
            width: 100%;
            padding: 14px;
            background: linear-gradient(90deg, #e91e63 60%, #c2185b 100%);
            color: #fff;
            border: none;
            border-radius: 8px;
            font-size: 1.15rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(233,30,99,0.08);
            transition: background 0.2s;
        }
        .auth-form button:hover {
            background: linear-gradient(90deg, #c2185b 60%, #e91e63 100%);
        }
        .auth-link {
            text-align: center;
            margin-top: 18px;
        }
        .auth-link a {
            color: #e91e63;
            text-decoration: underline;
            font-weight: 500;
        }
        .auth-message {
            text-align: center;
            margin-bottom: 18px;
            font-size: 1rem;
            padding: 10px 0;
            border-radius: 6px;
        }
        .auth-message.error { color: #c2185b; background: #fde0dc; }
        .auth-message.success { color: #388e3c; background: #e8f5e9; }
        @media (max-width: 500px) {
            .auth-container { padding: 18px 8px; }
            .auth-title { font-size: 1.4rem; }
        }
    </style>
</head>
<body>
    <div class="auth-container">
        <div class="auth-title">Create Your Account</div>
            <?php
            // Show error messages if present
            if (isset($_GET['errors'])) {
                $errors = json_decode($_GET['errors'], true);
                if (is_array($errors)) {
                    echo '<div class="auth-message error">';
                    foreach ($errors as $field => $msg) {
                        echo htmlspecialchars($msg) . '<br>';
                    }
                    echo '</div>';
                }
            }
            if (isset($_GET['success'])) {
                echo '<div class="auth-message success">'.htmlspecialchars($_GET['success']).'</div>';
            }
            ?>
            <form class="auth-form" action="register.php" method="POST">
            <label for="first_name">First Name</label>
            <input type="text" id="first_name" name="first_name" required>
            <label for="last_name">Last Name</label>
            <input type="text" id="last_name" name="last_name" required>
            <label for="email">Email Address</label>
            <input type="email" id="email" name="email" required>
            <label for="password">Password</label>
            <input type="password" id="password" name="password" required>
                <button type="submit" name="action" value="register">Register</button>
            </form>
        <div class="auth-link">
            Already have an account? <a href="login.php">Login</a>
        </div>
        <?php
        // Handle registration POST request
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'register') {
            require_once 'php/config.php';
            require_once 'php/auth.php';
            $auth = new AuthManager($db);
            $userData = [
                'first_name' => $_POST['first_name'] ?? '',
                'last_name' => $_POST['last_name'] ?? '',
                'email' => $_POST['email'] ?? '',
                'password' => $_POST['password'] ?? ''
            ];
            $result = $auth->register($userData);
            if ($result['success']) {
                $success = urlencode($result['message'] ?? 'Registration successful.');
                header('Location: register.php?success=' . $success);
                exit;
            } else {
                $errors = isset($result['errors']) ? json_encode($result['errors']) : json_encode(['general' => 'Registration failed. Please try again.']);
                $errors = urlencode($errors);
                header('Location: register.php?errors=' . $errors);
                exit;
            }
        }
        ?>
    </div>
</body>
</html>
