<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - Fashion Bloom</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="css/about.css">
    <link rel="stylesheet" href="css/contact.css">
    <style>
        body { 
            background: linear-gradient(135deg, #f8f8f8 60%, #e91e63 100%);
            font-family: 'Inter', sans-serif;
        }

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

        /* Mobile Responsiveness */
        @media (max-width: 500px) {
            .auth-container { padding: 18px 8px; }
            .auth-title { font-size: 1.4rem; }
            .auth-form input {
                padding: 10px;
                font-size: 0.9rem;
            }
            .auth-form button {
                padding: 12px;
                font-size: 1rem;
            }
        }

        /* For Extra Small Devices (up to 320px) */
        @media (max-width: 320px) {
            .auth-container {
                padding: 16px 6px;
            }

            .auth-title {
                font-size: 1.2rem;
                margin-bottom: 20px;
            }

            .auth-form input {
                padding: 8px;
                font-size: 0.85rem;
            }

            .auth-form button {
                padding: 12px;
                font-size: 1rem;
            }

            .auth-link a {
                font-size: 0.9rem;
            }
        }
    </style>
</head>
<body>
    <div class="auth-container">
        <?php
        // Show error or success message in styled box
        if (isset($_GET['error']) && !empty($_GET['error'])) {
            echo '<div class="auth-message error">' . htmlspecialchars($_GET['error']) . '</div>';
        }
        if (isset($_GET['success']) && !empty($_GET['success'])) {
            echo '<div class="auth-message success">' . htmlspecialchars($_GET['success']) . '</div>';
        }
        ?>
        <div class="auth-title">Login to Fashion Bloom</div>
        <form class="auth-form" action="login.php" method="POST">
            <label for="email">Email Address</label>
            <input type="email" id="email" name="email" required>
            <label for="password">Password</label>
            <input type="password" id="password" name="password" required>
            <button type="submit" name="action" value="login">Login</button>
        </form>
        <div class="auth-link">
            Don't have an account? <a href="register.php">Register</a>
        </div>

        <?php
        // Handle login POST request
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
            require_once 'php/config.php';
            require_once 'php/auth.php';
            $auth = new AuthManager($db);
            $result = $auth->login($_POST['email'], $_POST['password']);
            if ($result['success']) {
                // Redirect to homepage or dashboard
                header('Location: index.php');
                exit;
            } else {
                // Redirect back with error message
                $error = urlencode($result['error'] ?? 'Login failed. Please try again.');
                header('Location: login.php?error=' . $error);
                exit;
            }
        }
        ?>
    </div>
</body>
</html>
