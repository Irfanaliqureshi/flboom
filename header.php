<!-- header.php -->
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fashion Bloom - Premium Fashion Accessories</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
</head>
<body>
    <!-- Navigation -->
    <header class="header">
        <nav class="navbar">
            <div class="nav-container">
                <div class="nav-logo">
                    <img src="assets/images/logo.png" alt="Fashion Bloom" class="logo-img">
                </div>
                
                <ul class="nav-menu">
                    <li class="nav-item"><a href="index.php" class="nav-link">Home</a></li>
                    <li class="nav-item dropdown">
                        <a href="categories" class="nav-link">Products <i class="fas fa-chevron-down"></i></a>
                        <div class="dropdown-content">
                            <a href="categories#digital-watches">Digital Watches</a>
                            <a href="categories#normal-watches">Normal Watches</a>
                            <a href="categories#bracelets">Bracelets</a>
                            <a href="categories#gold-chains">Gold Chains</a>
                            <a href="categories#silver-chains">Silver Chains</a>
                        </div>
                    </li>
                    <li class="nav-item"><a href="about.php" class="nav-link">About</a></li>
                    <li class="nav-item"><a href="contact.php" class="nav-link">Contact</a></li>
                </ul>
                
                <div class="nav-icons">
                    <div class="search-container">
                        <input type="text" placeholder="Search products..." class="search-input">
                        <i class="fas fa-search search-icon"></i>
                    </div>
                    <a href="wishlist.html" class="nav-icon" id="wishlist-icon">
                        <i class="fas fa-heart"></i>
                        <span class="icon-badge" id="wishlist-count">0</span>
                    </a>
                    <a href="cart.html" class="nav-icon" id="cart-icon">
                        <i class="fas fa-shopping-cart"></i>
                        <span class="icon-badge" id="cart-count">0</span>
                    </a>
                    <a href="login.php" class="nav-icon" id="user-icon">
                        <i class="fas fa-user"></i>
                    </a>
                </div>
                
                <div class="hamburger">
                    <span class="bar"></span>
                    <span class="bar"></span>
                    <span class="bar"></span>
                </div>
            </div>
        </nav>
    </header>

    <!-- Mobile Navigation Toggle Script -->
    <script>
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    </script>
</body>
</html>
