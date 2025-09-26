// Admin Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize admin dashboard
    initAdminDashboard();
    initSidebar();
    initModals();
    loadDashboardData();
});

// Initialize Admin Dashboard
function initAdminDashboard() {
    // Navigation handling
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetSection = this.getAttribute('data-section');
            
            // Update active navigation
            navLinks.forEach(nav => nav.parentElement.classList.remove('active'));
            this.parentElement.classList.add('active');
            
            // Show target section
            contentSections.forEach(section => section.classList.remove('active'));
            document.getElementById(targetSection).classList.add('active');
            
            // Update page title
            const pageTitle = document.querySelector('.page-title');
            pageTitle.textContent = this.querySelector('span').textContent;
            
            // Load section-specific data
            loadSectionData(targetSection);
        });
    });
    
    // Search functionality
    const searchInput = document.querySelector('.header-search input');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.toLowerCase();
            performGlobalSearch(query);
        });
    }
    
    // Notification handling
    const notificationBtn = document.querySelector('.notification-btn');
    if (notificationBtn) {
        notificationBtn.addEventListener('click', function() {
            showNotifications();
        });
    }
}

// Sidebar functionality
function initSidebar() {
    const sidebarToggle = document.getElementById('sidebarToggle');
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.querySelector('.admin-sidebar');
    
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('collapsed');
        });
    }
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('open');
        });
    }
    
    // Close sidebar on mobile when clicking outside
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 768) {
            if (!sidebar.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        }
    });
}

// Modal functionality
function initModals() {
    const modals = document.querySelectorAll('.modal');
    
    modals.forEach(modal => {
        const closeBtn = modal.querySelector('.modal-close');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                closeModal(modal.id);
            });
        }
        
        // Close modal when clicking outside
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal[style*="block"]');
            if (openModal) {
                closeModal(openModal.id);
            }
        }
    });
}

// Load dashboard data
function loadDashboardData() {
    showLoading();
    
    // Simulate API calls
    Promise.all([
        fetchDashboardStats(),
        fetchRecentOrders(),
        fetchRecentMessages(),
        fetchTopProducts(),
        fetchSalesData()
    ]).then(([stats, orders, messages, products, salesData]) => {
        updateDashboardStats(stats);
        updateRecentOrders(orders);
        updateRecentMessages(messages);
        updateTopProducts(products);
        updateSalesChart(salesData);
        hideLoading();
    }).catch(error => {
        console.error('Error loading dashboard data:', error);
        hideLoading();
        showNotification('Error loading dashboard data', 'error');
    });
}

// Fetch dashboard statistics
async function fetchDashboardStats() {
    // Simulate API call
    return new Promise(resolve => {
        setTimeout(() => {
            resolve({
                totalProducts: 156,
                totalOrders: 1247,
                totalCustomers: 892,
                totalRevenue: 45678.90
            });
        }, 1000);
    });
}

// Update dashboard statistics
function updateDashboardStats(stats) {
    const elements = {
        totalProducts: document.getElementById('totalProducts'),
        totalOrders: document.getElementById('totalOrders'),
        totalCustomers: document.getElementById('totalCustomers'),
        totalRevenue: document.getElementById('totalRevenue')
    };
    
    // Animate counters
    Object.keys(elements).forEach(key => {
        if (elements[key]) {
            if (key === 'totalRevenue') {
                animateCounter(elements[key], 0, stats[key], '$', true);
            } else {
                animateCounter(elements[key], 0, stats[key]);
            }
        }
    });
}

// Animate counter
function animateCounter(element, start, end, prefix = '', isCurrency = false) {
    const duration = 2000;
    const increment = (end - start) / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= end) {
            current = end;
            clearInterval(timer);
        }
        
        let displayValue = Math.floor(current);
        if (isCurrency) {
            displayValue = displayValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        } else {
            displayValue = displayValue.toLocaleString();
        }
        
        element.textContent = prefix + displayValue;
    }, 16);
}

// Fetch recent orders
async function fetchRecentOrders() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve([
                {
                    id: 'FB-001234',
                    customer: 'John Doe',
                    total: 299.99,
                    status: 'processing',
                    time: '2 hours ago'
                },
                {
                    id: 'FB-001235',
                    customer: 'Jane Smith',
                    total: 149.50,
                    status: 'shipped',
                    time: '4 hours ago'
                },
                {
                    id: 'FB-001236',
                    customer: 'Mike Johnson',
                    total: 89.99,
                    status: 'delivered',
                    time: '6 hours ago'
                }
            ]);
        }, 800);
    });
}

// Update recent orders
function updateRecentOrders(orders) {
    const container = document.getElementById('recentOrdersList');
    if (!container) return;
    
    container.innerHTML = orders.map(order => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas fa-shopping-cart"></i>
            </div>
            <div class="activity-details">
                <div class="activity-title">
                    Order ${order.id} - ${order.customer}
                </div>
                <div class="activity-time">
                    $${order.total} • ${order.time}
                </div>
            </div>
            <span class="status-badge status-${order.status}">${order.status}</span>
        </div>
    `).join('');
}

// Fetch recent messages
async function fetchRecentMessages() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve([
                {
                    name: 'Sarah Wilson',
                    subject: 'Product Inquiry',
                    time: '1 hour ago',
                    unread: true
                },
                {
                    name: 'David Brown',
                    subject: 'Order Support',
                    time: '3 hours ago',
                    unread: false
                },
                {
                    name: 'Lisa Garcia',
                    subject: 'Return Request',
                    time: '5 hours ago',
                    unread: true
                }
            ]);
        }, 600);
    });
}

// Update recent messages
function updateRecentMessages(messages) {
    const container = document.getElementById('recentMessagesList');
    if (!container) return;
    
    container.innerHTML = messages.map(message => `
        <div class="activity-item ${message.unread ? 'unread' : ''}">
            <div class="activity-icon">
                <i class="fas fa-envelope"></i>
            </div>
            <div class="activity-details">
                <div class="activity-title">
                    ${message.name} - ${message.subject}
                </div>
                <div class="activity-time">
                    ${message.time}
                </div>
            </div>
            ${message.unread ? '<span class="unread-indicator"></span>' : ''}
        </div>
    `).join('');
}

// Fetch top products
async function fetchTopProducts() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve([
                { name: 'Smart Watch Pro', sales: 145 },
                { name: 'Gold Chain Necklace', sales: 128 },
                { name: 'Silver Bracelet', sales: 112 },
                { name: 'Digital Watch X1', sales: 98 },
                { name: 'Classic Analog Watch', sales: 87 }
            ]);
        }, 700);
    });
}

// Update top products
function updateTopProducts(products) {
    const container = document.getElementById('topProductsList');
    if (!container) return;
    
    container.innerHTML = products.map((product, index) => `
        <div class="top-product-item">
            <div class="product-rank">${index + 1}</div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-sales">${product.sales} sales</div>
            </div>
        </div>
    `).join('');
}

// Fetch sales data
async function fetchSalesData() {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve({
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                data: [1200, 1900, 3000, 5000, 2000, 3000, 4500]
            });
        }, 900);
    });
}

// Update sales chart
function updateSalesChart(salesData) {
    const canvas = document.getElementById('salesChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: salesData.labels,
            datasets: [{
                label: 'Sales',
                data: salesData.data,
                borderColor: '#d4af37',
                backgroundColor: 'rgba(212, 175, 55, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#d4af37',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0,0,0,0.1)'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            },
            elements: {
                point: {
                    hoverRadius: 8
                }
            }
        }
    });
}

// Load section-specific data
function loadSectionData(section) {
    switch (section) {
        case 'products':
            loadProductsData();
            break;
        case 'orders':
            loadOrdersData();
            break;
        case 'customers':
            loadCustomersData();
            break;
        case 'analytics':
            loadAnalyticsData();
            break;
        case 'contacts':
            loadContactsData();
            break;
        default:
            break;
    }
}

// Global search functionality
function performGlobalSearch(query) {
    if (query.length < 2) return;
    
    // Implement search across all sections
    console.log('Searching for:', query);
    
    // This would typically make an API call to search across products, orders, customers, etc.
    // For now, we'll just log the search query
}

// Show notifications
function showNotifications() {
    // Create notification dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'notification-dropdown';
    dropdown.innerHTML = `
        <div class="notification-header">
            <h4>Notifications</h4>
            <button class="mark-all-read">Mark all read</button>
        </div>
        <div class="notification-list">
            <div class="notification-item unread">
                <div class="notification-icon">
                    <i class="fas fa-shopping-cart"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">New Order Received</div>
                    <div class="notification-time">5 minutes ago</div>
                </div>
            </div>
            <div class="notification-item unread">
                <div class="notification-icon">
                    <i class="fas fa-envelope"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">New Contact Message</div>
                    <div class="notification-time">15 minutes ago</div>
                </div>
            </div>
            <div class="notification-item">
                <div class="notification-icon">
                    <i class="fas fa-user"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">New Customer Registration</div>
                    <div class="notification-time">1 hour ago</div>
                </div>
            </div>
        </div>
        <div class="notification-footer">
            <a href="#" class="view-all-notifications">View all notifications</a>
        </div>
    `;
    
    // Position and show dropdown
    const notificationBtn = document.querySelector('.notification-btn');
    const rect = notificationBtn.getBoundingClientRect();
    
    dropdown.style.position = 'fixed';
    dropdown.style.top = (rect.bottom + 10) + 'px';
    dropdown.style.right = '20px';
    dropdown.style.zIndex = '2000';
    
    document.body.appendChild(dropdown);
    
    // Remove dropdown when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function removeDropdown(e) {
            if (!dropdown.contains(e.target) && !notificationBtn.contains(e.target)) {
                dropdown.remove();
                document.removeEventListener('click', removeDropdown);
            }
        });
    }, 100);
}

// Modal functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Loading functions
function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'block';
    }
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Notification system
function showNotification(message, type = 'info', duration = 5000) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icon = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    }[type] || 'fa-info-circle';
    
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 15px;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
        border-left: 4px solid ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : type === 'warning' ? '#f39c12' : '#3498db'};
    `;
    
    document.body.appendChild(notification);
    
    // Close button functionality
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.remove();
    });
    
    // Auto remove after duration
    if (duration > 0) {
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, duration);
    }
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .notification-dropdown {
        background: white;
        border-radius: 10px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        width: 350px;
        max-height: 400px;
        overflow-y: auto;
    }
    
    .notification-header {
        padding: 15px 20px;
        border-bottom: 1px solid #e9ecef;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .notification-header h4 {
        margin: 0;
        font-size: 1.1rem;
        color: #2c3e50;
    }
    
    .mark-all-read {
        background: none;
        border: none;
        color: #d4af37;
        font-size: 0.9rem;
        cursor: pointer;
    }
    
    .notification-item {
        padding: 15px 20px;
        border-bottom: 1px solid #f1f2f6;
        display: flex;
        gap: 15px;
        transition: all 0.3s ease;
    }
    
    .notification-item:hover {
        background: #f8f9fa;
    }
    
    .notification-item.unread {
        background: rgba(212, 175, 55, 0.05);
        border-left: 3px solid #d4af37;
    }
    
    .notification-icon {
        width: 35px;
        height: 35px;
        border-radius: 50%;
        background: #d4af37;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.9rem;
    }
    
    .notification-content {
        flex: 1;
    }
    
    .notification-title {
        font-weight: 500;
        color: #2c3e50;
        margin-bottom: 3px;
        font-size: 0.9rem;
    }
    
    .notification-time {
        font-size: 0.8rem;
        color: #666;
    }
    
    .notification-footer {
        padding: 15px 20px;
        text-align: center;
        border-top: 1px solid #e9ecef;
    }
    
    .view-all-notifications {
        color: #d4af37;
        text-decoration: none;
        font-size: 0.9rem;
        font-weight: 500;
    }
    
    .view-all-notifications:hover {
        text-decoration: underline;
    }
`;
document.head.appendChild(notificationStyles);

// Export functions for use in other modules
window.adminDashboard = {
    openModal,
    closeModal,
    showLoading,
    hideLoading,
    showNotification,
    loadSectionData
};

