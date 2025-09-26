// Products Management JavaScript

let currentProducts = [];
let filteredProducts = [];
let currentPage = 1;
const itemsPerPage = 10;

document.addEventListener('DOMContentLoaded', function() {
    initProductsManagement();
});

function initProductsManagement() {
    // Add Product button
    const addProductBtn = document.getElementById('addProductBtn');
    if (addProductBtn) {
        addProductBtn.addEventListener('click', function() {
            openProductModal();
        });
    }
    
    // Product form submission
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveProduct();
        });
    }
    
    // Filters
    initProductFilters();
    
    // Image upload preview
    initImageUpload();
}

function loadProductsData() {
    showLoading();
    
    // Simulate API call
    fetchProducts().then(products => {
        currentProducts = products;
        filteredProducts = [...products];
        renderProductsTable();
        updatePagination();
        hideLoading();
    }).catch(error => {
        console.error('Error loading products:', error);
        hideLoading();
        showNotification('Error loading products', 'error');
    });
}

async function fetchProducts() {
    // Simulate API call
    return new Promise(resolve => {
        setTimeout(() => {
            resolve([
                {
                    id: 1,
                    name: 'Smart Watch Pro X1',
                    category: 'digital_watches',
                    price: 299.99,
                    stock: 45,
                    status: 'active',
                    image: '../assets/images/products/digital_watches/watch1.jpg',
                    description: 'Advanced smartwatch with health monitoring features',
                    featured: true,
                    created_at: '2025-01-15'
                },
                {
                    id: 2,
                    name: 'Classic Gold Chain',
                    category: 'gold_chains',
                    price: 189.50,
                    stock: 23,
                    status: 'active',
                    image: '../assets/images/products/gold_chains/chain1.jpg',
                    description: 'Elegant 18k gold plated chain necklace',
                    featured: false,
                    created_at: '2025-01-14'
                },
                {
                    id: 3,
                    name: 'Silver Bracelet Deluxe',
                    category: 'bracelets',
                    price: 79.99,
                    stock: 0,
                    status: 'out_of_stock',
                    image: '../assets/images/products/bracelets/bracelet1.jpg',
                    description: 'Premium silver bracelet with intricate design',
                    featured: false,
                    created_at: '2025-01-13'
                },
                {
                    id: 4,
                    name: 'Analog Watch Classic',
                    category: 'analog_watches',
                    price: 149.99,
                    stock: 67,
                    status: 'active',
                    image: '../assets/images/products/analog_watches/watch1.jpg',
                    description: 'Timeless analog watch with leather strap',
                    featured: true,
                    created_at: '2025-01-12'
                },
                {
                    id: 5,
                    name: 'Silver Chain Premium',
                    category: 'silver_chains',
                    price: 129.99,
                    stock: 34,
                    status: 'active',
                    image: '../assets/images/products/silver_chains/chain1.jpg',
                    description: 'High-quality sterling silver chain',
                    featured: false,
                    created_at: '2025-01-11'
                }
            ]);
        }, 1000);
    });
}

function renderProductsTable() {
    const tableBody = document.getElementById('productsTableBody');
    if (!tableBody) return;
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);
    
    if (pageProducts.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <div class="empty-state">
                        <i class="fas fa-box-open"></i>
                        <p>No products found</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = pageProducts.map(product => `
        <tr>
            <td>
                <img src="${product.image}" alt="${product.name}" class="product-image" 
                     onerror="this.src='../assets/images/placeholder.jpg'">
            </td>
            <td>
                <div class="product-name-cell">
                    <strong>${product.name}</strong>
                    ${product.featured ? '<span class="featured-badge">Featured</span>' : ''}
                </div>
            </td>
            <td>
                <span class="category-badge">${formatCategory(product.category)}</span>
            </td>
            <td>
                <strong>$${product.price.toFixed(2)}</strong>
            </td>
            <td>
                <span class="stock-indicator ${product.stock <= 10 ? 'low-stock' : ''}">${product.stock}</span>
            </td>
            <td>
                <span class="status-badge status-${product.status}">${formatStatus(product.status)}</span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" onclick="editProduct(${product.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn view" onclick="viewProduct(${product.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteProduct(${product.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function initProductFilters() {
    const categoryFilter = document.getElementById('categoryFilter');
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('productSearch');
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', applyFilters);
    }
    
    if (statusFilter) {
        statusFilter.addEventListener('change', applyFilters);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', debounce(applyFilters, 300));
    }
}

function applyFilters() {
    const categoryFilter = document.getElementById('categoryFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    const searchQuery = document.getElementById('productSearch').value.toLowerCase();
    
    filteredProducts = currentProducts.filter(product => {
        const matchesCategory = !categoryFilter || product.category === categoryFilter;
        const matchesStatus = !statusFilter || product.status === statusFilter;
        const matchesSearch = !searchQuery || 
            product.name.toLowerCase().includes(searchQuery) ||
            product.description.toLowerCase().includes(searchQuery);
        
        return matchesCategory && matchesStatus && matchesSearch;
    });
    
    currentPage = 1;
    renderProductsTable();
    updatePagination();
}

function updatePagination() {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const paginationInfo = document.getElementById('paginationInfo');
    const paginationControls = document.getElementById('paginationControls');
    
    if (paginationInfo) {
        const startIndex = (currentPage - 1) * itemsPerPage + 1;
        const endIndex = Math.min(currentPage * itemsPerPage, filteredProducts.length);
        paginationInfo.textContent = `${startIndex}-${endIndex} of ${filteredProducts.length}`;
    }
    
    if (paginationControls) {
        let paginationHTML = '';
        
        // Previous button
        paginationHTML += `
            <button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} 
                    onclick="changePage(${currentPage - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
        `;
        
        // Page numbers
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button class="pagination-btn ${i === currentPage ? 'active' : ''}" 
                        onclick="changePage(${i})">${i}</button>
            `;
        }
        
        // Next button
        paginationHTML += `
            <button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="changePage(${currentPage + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
        
        paginationControls.innerHTML = paginationHTML;
    }
}

function changePage(page) {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        renderProductsTable();
        updatePagination();
    }
}

function openProductModal(productId = null) {
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('productModalTitle');
    const form = document.getElementById('productForm');
    
    if (productId) {
        // Edit mode
        const product = currentProducts.find(p => p.id === productId);
        if (product) {
            modalTitle.textContent = 'Edit Product';
            populateProductForm(product);
        }
    } else {
        // Add mode
        modalTitle.textContent = 'Add Product';
        form.reset();
        document.getElementById('productId').value = '';
        clearImagePreview();
    }
    
    openModal('productModal');
}

function populateProductForm(product) {
    document.getElementById('productId').value = product.id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productStock').value = product.stock;
    document.getElementById('productDescription').value = product.description || '';
    document.getElementById('productStatus').value = product.status;
    document.getElementById('productFeatured').value = product.featured ? '1' : '0';
    
    // Show existing image
    if (product.image) {
        const preview = document.getElementById('imagePreview');
        preview.innerHTML = `
            <div class="existing-image">
                <img src="${product.image}" alt="${product.name}" class="preview-image">
                <span class="image-label">Current Image</span>
            </div>
        `;
    }
}

function initImageUpload() {
    const imageInput = document.getElementById('productImages');
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            handleImageUpload(e.target.files);
        });
    }
}

function handleImageUpload(files) {
    const preview = document.getElementById('imagePreview');
    preview.innerHTML = '';
    
    Array.from(files).forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const imageDiv = document.createElement('div');
                imageDiv.className = 'image-preview-item';
                imageDiv.innerHTML = `
                    <img src="${e.target.result}" alt="Preview" class="preview-image">
                    <button type="button" class="remove-image" onclick="removeImagePreview(this)">
                        <i class="fas fa-times"></i>
                    </button>
                `;
                preview.appendChild(imageDiv);
            };
            reader.readAsDataURL(file);
        }
    });
}

function removeImagePreview(button) {
    button.parentElement.remove();
}

function clearImagePreview() {
    const preview = document.getElementById('imagePreview');
    if (preview) {
        preview.innerHTML = '';
    }
}

function saveProduct() {
    const form = document.getElementById('productForm');
    const formData = new FormData(form);
    
    // Validate form
    if (!validateProductForm(formData)) {
        return;
    }
    
    showLoading();
    
    // Simulate API call
    const productId = formData.get('id');
    const isEdit = productId && productId !== '';
    
    setTimeout(() => {
        if (isEdit) {
            // Update existing product
            const productIndex = currentProducts.findIndex(p => p.id == productId);
            if (productIndex !== -1) {
                currentProducts[productIndex] = {
                    ...currentProducts[productIndex],
                    name: formData.get('name'),
                    category: formData.get('category'),
                    price: parseFloat(formData.get('price')),
                    stock: parseInt(formData.get('stock')),
                    description: formData.get('description'),
                    status: formData.get('status'),
                    featured: formData.get('featured') === '1'
                };
                showNotification('Product updated successfully', 'success');
            }
        } else {
            // Add new product
            const newProduct = {
                id: Date.now(), // Temporary ID
                name: formData.get('name'),
                category: formData.get('category'),
                price: parseFloat(formData.get('price')),
                stock: parseInt(formData.get('stock')),
                description: formData.get('description'),
                status: formData.get('status'),
                featured: formData.get('featured') === '1',
                image: '../assets/images/placeholder.jpg',
                created_at: new Date().toISOString().split('T')[0]
            };
            currentProducts.unshift(newProduct);
            showNotification('Product added successfully', 'success');
        }
        
        applyFilters();
        closeModal('productModal');
        hideLoading();
    }, 1000);
}

function validateProductForm(formData) {
    const errors = [];
    
    if (!formData.get('name').trim()) {
        errors.push('Product name is required');
    }
    
    if (!formData.get('category')) {
        errors.push('Category is required');
    }
    
    const price = parseFloat(formData.get('price'));
    if (isNaN(price) || price <= 0) {
        errors.push('Valid price is required');
    }
    
    const stock = parseInt(formData.get('stock'));
    if (isNaN(stock) || stock < 0) {
        errors.push('Valid stock quantity is required');
    }
    
    if (errors.length > 0) {
        showNotification(errors.join(', '), 'error');
        return false;
    }
    
    return true;
}

function editProduct(productId) {
    openProductModal(productId);
}

function viewProduct(productId) {
    const product = currentProducts.find(p => p.id === productId);
    if (!product) return;
    
    // Create product view modal
    const viewModal = document.createElement('div');
    viewModal.className = 'modal';
    viewModal.id = 'productViewModal';
    viewModal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Product Details</h3>
                <button class="modal-close" onclick="closeModal('productViewModal')">&times;</button>
            </div>
            <div class="modal-body">
                <div class="product-view">
                    <div class="product-image-section">
                        <img src="${product.image}" alt="${product.name}" class="product-view-image"
                             onerror="this.src='../assets/images/placeholder.jpg'">
                    </div>
                    <div class="product-details-section">
                        <h2>${product.name}</h2>
                        <div class="product-meta">
                            <span class="category-badge">${formatCategory(product.category)}</span>
                            <span class="status-badge status-${product.status}">${formatStatus(product.status)}</span>
                            ${product.featured ? '<span class="featured-badge">Featured</span>' : ''}
                        </div>
                        <div class="product-price">$${product.price.toFixed(2)}</div>
                        <div class="product-stock">Stock: ${product.stock} units</div>
                        <div class="product-description">
                            <h4>Description</h4>
                            <p>${product.description || 'No description available'}</p>
                        </div>
                        <div class="product-dates">
                            <small>Created: ${formatDate(product.created_at)}</small>
                        </div>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline" onclick="closeModal('productViewModal')">Close</button>
                <button class="btn btn-primary" onclick="editProduct(${product.id}); closeModal('productViewModal')">Edit Product</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(viewModal);
    openModal('productViewModal');
    
    // Remove modal when closed
    viewModal.addEventListener('hidden', function() {
        viewModal.remove();
    });
}

function deleteProduct(productId) {
    const product = currentProducts.find(p => p.id === productId);
    if (!product) return;
    
    if (confirm(`Are you sure you want to delete "${product.name}"? This action cannot be undone.`)) {
        showLoading();
        
        // Simulate API call
        setTimeout(() => {
            currentProducts = currentProducts.filter(p => p.id !== productId);
            applyFilters();
            showNotification('Product deleted successfully', 'success');
            hideLoading();
        }, 500);
    }
}

// Utility functions
function formatCategory(category) {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function formatStatus(status) {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Add CSS for product-specific styles
const productStyles = document.createElement('style');
productStyles.textContent = `
    .product-name-cell {
        display: flex;
        flex-direction: column;
        gap: 5px;
    }
    
    .featured-badge {
        background: #d4af37;
        color: white;
        font-size: 0.7rem;
        padding: 2px 8px;
        border-radius: 10px;
        font-weight: 500;
        width: fit-content;
    }
    
    .category-badge {
        background: #e9ecef;
        color: #495057;
        font-size: 0.8rem;
        padding: 4px 10px;
        border-radius: 15px;
        font-weight: 500;
        text-transform: capitalize;
    }
    
    .stock-indicator {
        font-weight: 600;
    }
    
    .stock-indicator.low-stock {
        color: #e74c3c;
    }
    
    .image-preview {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 10px;
    }
    
    .image-preview-item {
        position: relative;
        display: inline-block;
    }
    
    .preview-image {
        width: 80px;
        height: 80px;
        object-fit: cover;
        border-radius: 8px;
        border: 2px solid #e9ecef;
    }
    
    .remove-image {
        position: absolute;
        top: -5px;
        right: -5px;
        background: #e74c3c;
        color: white;
        border: none;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        font-size: 0.7rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .existing-image {
        text-align: center;
    }
    
    .image-label {
        display: block;
        font-size: 0.8rem;
        color: #666;
        margin-top: 5px;
    }
    
    .product-view {
        display: grid;
        grid-template-columns: 1fr 2fr;
        gap: 30px;
    }
    
    .product-view-image {
        width: 100%;
        max-width: 300px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    }
    
    .product-details-section h2 {
        color: #2c3e50;
        margin-bottom: 15px;
    }
    
    .product-meta {
        display: flex;
        gap: 10px;
        margin-bottom: 15px;
        flex-wrap: wrap;
    }
    
    .product-price {
        font-size: 1.5rem;
        font-weight: 700;
        color: #d4af37;
        margin-bottom: 10px;
    }
    
    .product-stock {
        color: #666;
        margin-bottom: 20px;
    }
    
    .product-description h4 {
        color: #2c3e50;
        margin-bottom: 10px;
    }
    
    .product-description p {
        color: #666;
        line-height: 1.6;
        margin-bottom: 20px;
    }
    
    .product-dates {
        color: #999;
        font-size: 0.9rem;
    }
    
    .empty-state {
        text-align: center;
        padding: 40px 20px;
        color: #666;
    }
    
    .empty-state i {
        font-size: 3rem;
        margin-bottom: 15px;
        opacity: 0.5;
    }
    
    @media (max-width: 768px) {
        .product-view {
            grid-template-columns: 1fr;
            gap: 20px;
        }
        
        .product-view-image {
            max-width: 100%;
        }
    }
`;
document.head.appendChild(productStyles);

