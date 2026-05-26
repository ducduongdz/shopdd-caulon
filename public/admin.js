// admin.js - Quản trị đầy đủ (thêm/sửa/xóa sản phẩm)

let currentStatusFilter = 'all';
let currentProductFilter = 'all';
let allProducts = { rackets: [], shoes: [], bags: [] };

// Format tiền
function formatPrice(price) {
    return price.toLocaleString('vi-VN') + 'đ';
}

// Hiển thị thông báo
function showNotification(message, isError = false) {
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.style.background = isError ? '#e74c3c' : '#27ae60';
    notif.innerHTML = message;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 2500);
}

// Tải sản phẩm từ server
async function loadProducts() {
    try {
        const res = await fetch('/api/products');
        allProducts = await res.json();
        displayProductsTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải sản phẩm:', error);
    }
}

// Hiển thị bảng sản phẩm
function displayProductsTable() {
    let products = [];
    
    if (currentProductFilter === 'all') {
        products = [...allProducts.rackets, ...allProducts.shoes, ...allProducts.bags];
    } else if (currentProductFilter === 'rackets') {
        products = allProducts.rackets || [];
    } else if (currentProductFilter === 'shoes') {
        products = allProducts.shoes || [];
    } else if (currentProductFilter === 'bags') {
        products = allProducts.bags || [];
    }
    
    const tbody = document.getElementById('productsList');
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Không có sản phẩm nào</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(p => `
        <tr>
            <td>${p.id}</td>
            <td><img src="${p.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;" onerror="this.src='https://placehold.co/50x50?text=No+Image'"></td>
            <td style="max-width: 250px;">${p.name}</td>
            <td>${p.category === 'rackets' ? '🏸 Vợt' : p.category === 'shoes' ? '👟 Giày' : '🎒 Túi/Balo'}</td>
            <td>${formatPrice(p.price)}</td>
            <td>${p.stock}</td>
            <td>${p.sold || 0}</td>
            <td>
                <button class="btn-small btn-edit" onclick="editProduct(${p.id}, '${p.category}')"><i class="fas fa-edit"></i> Sửa</button>
                <button class="btn-small btn-delete" onclick="deleteProduct(${p.id}, '${p.category}')"><i class="fas fa-trash"></i> Xóa</button>
            </td>
        </tr>
    `).join('');
}

// Mở modal thêm sản phẩm
function openAddProductModal() {
    document.getElementById('modalTitle').textContent = 'Thêm sản phẩm mới';
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productOldCategory').value = '';
    document.getElementById('productModal').classList.add('open');
}

// Đóng modal
function closeProductModal() {
    document.getElementById('productModal').classList.remove('open');
}

// Sửa sản phẩm
async function editProduct(id, category) {
    let product;
    if (category === 'rackets') product = allProducts.rackets.find(p => p.id === id);
    else if (category === 'shoes') product = allProducts.shoes.find(p => p.id === id);
    else product = allProducts.bags.find(p => p.id === id);
    
    if (!product) return;
    
    document.getElementById('modalTitle').textContent = 'Sửa sản phẩm';
    document.getElementById('productId').value = product.id;
    document.getElementById('productOldCategory').value = category;
    document.getElementById('prodName').value = product.name;
    document.getElementById('prodCategory').value = product.category;
    document.getElementById('prodPrice').value = product.price;
    document.getElementById('prodOldPrice').value = product.oldPrice || '';
    document.getElementById('prodBrand').value = product.brand;
    document.getElementById('prodStock').value = product.stock;
    document.getElementById('prodImage').value = product.image || '';
    document.getElementById('prodDescription').value = product.description || '';
    document.getElementById('productModal').classList.add('open');
}

// Xóa sản phẩm
async function deleteProduct(id, category) {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) return;
    
    try {
        // Cập nhật mảng products
        if (category === 'rackets') {
            allProducts.rackets = allProducts.rackets.filter(p => p.id !== id);
        } else if (category === 'shoes') {
            allProducts.shoes = allProducts.shoes.filter(p => p.id !== id);
        } else {
            allProducts.bags = allProducts.bags.filter(p => p.id !== id);
        }
        
        // Gửi lên server
        const response = await fetch('/api/products/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(allProducts)
        });
        
        if (response.ok) {
            showNotification('✅ Đã xóa sản phẩm thành công');
            displayProductsTable();
            updateStats();
        } else {
            showNotification('Lỗi khi xóa sản phẩm', true);
        }
    } catch (error) {
        console.error('Lỗi:', error);
        showNotification('Lỗi kết nối server', true);
    }
}

// Xử lý submit form thêm/sửa sản phẩm
document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const oldCategory = document.getElementById('productOldCategory').value;
    const newCategory = document.getElementById('prodCategory').value;
    
    const productData = {
        id: productId ? parseInt(productId) : Date.now(),
        name: document.getElementById('prodName').value,
        price: parseInt(document.getElementById('prodPrice').value),
        oldPrice: parseInt(document.getElementById('prodOldPrice').value) || 0,
        brand: document.getElementById('prodBrand').value,
        stock: parseInt(document.getElementById('prodStock').value),
        image: document.getElementById('prodImage').value || '/images/default.jpg',
        category: newCategory,
        description: document.getElementById('prodDescription').value || 'Sản phẩm chính hãng, chất lượng cao.',
        sold: 0
    };
    
    // Xóa sản phẩm cũ nếu có
    if (productId) {
        if (oldCategory === 'rackets') {
            allProducts.rackets = allProducts.rackets.filter(p => p.id !== parseInt(productId));
        } else if (oldCategory === 'shoes') {
            allProducts.shoes = allProducts.shoes.filter(p => p.id !== parseInt(productId));
        } else if (oldCategory === 'bags') {
            allProducts.bags = allProducts.bags.filter(p => p.id !== parseInt(productId));
        }
    }
    
    // Thêm sản phẩm mới vào đúng danh mục
    if (newCategory === 'rackets') {
        allProducts.rackets.push(productData);
    } else if (newCategory === 'shoes') {
        allProducts.shoes.push(productData);
    } else {
        allProducts.bags.push(productData);
    }
    
    // Sắp xếp theo id
    allProducts.rackets.sort((a, b) => a.id - b.id);
    allProducts.shoes.sort((a, b) => a.id - b.id);
    allProducts.bags.sort((a, b) => a.id - b.id);
    
    // Gửi lên server
    try {
        const response = await fetch('/api/products/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(allProducts)
        });
        
        if (response.ok) {
            showNotification(productId ? '✅ Đã cập nhật sản phẩm' : '✅ Đã thêm sản phẩm mới');
            closeProductModal();
            displayProductsTable();
            updateStats();
        } else {
            showNotification('Lỗi khi lưu sản phẩm', true);
        }
    } catch (error) {
        console.error('Lỗi:', error);
        showNotification('Lỗi kết nối server', true);
    }
});

// Tải thống kê
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();
        document.getElementById('totalOrders').textContent = stats.totalOrders;
        document.getElementById('totalRevenue').textContent = formatPrice(stats.totalRevenue);
        document.getElementById('pendingOrders').textContent = stats.pendingOrders;
    } catch (error) {
        console.error('Lỗi tải thống kê:', error);
    }
}

// Cập nhật thống kê
async function updateStats() {
    const totalProducts = allProducts.rackets.length + allProducts.shoes.length + allProducts.bags.length;
    document.getElementById('totalProducts').textContent = totalProducts;
    await loadStats();
}

// Tải danh sách đơn hàng
async function loadOrders() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/orders', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        let orders = await response.json();
        
        if (currentStatusFilter !== 'all') {
            orders = orders.filter(o => o.status === currentStatusFilter);
        }
        
        const tbody = document.getElementById('ordersList');
        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">📭 Chưa có đơn hàng nào</td></tr>';
            return;
        }
        
        tbody.innerHTML = orders.map(order => `
            <tr>
                <td><strong>${order.id}</strong></td>
                <td>${order.date}</td>
                <td style="max-width: 250px;">${order.items.map(i => `${i.name} x${i.quantity}`).join('<br>')}</td>
                <td><strong style="color: #ff6b35;">${formatPrice(order.finalTotal || order.total)}</strong></td>
                <td>
                    <select onchange="updateOrderStatus('${order.id}', this.value)" style="padding: 5px; border-radius: 5px;">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>⏳ Chờ xử lý</option>
                        <option value="paid" ${order.status === 'paid' ? 'selected' : ''}>✅ Đã thanh toán</option>
                        <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>🚚 Đang giao</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>🎉 Hoàn thành</option>
                    </select>
                </td>
                <td>
                    <button class="btn-small btn-delete" onclick="deleteOrder('${order.id}')"><i class="fas fa-trash"></i> Xóa</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Lỗi tải đơn hàng:', error);
    }
}

// Cập nhật trạng thái đơn hàng
async function updateOrderStatus(orderId, newStatus) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/orders/${orderId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (response.ok) {
            showNotification('✅ Đã cập nhật trạng thái');
            loadOrders();
            loadStats();
        }
    } catch (error) {
        showNotification('Lỗi cập nhật', true);
    }
}

// Xóa đơn hàng
async function deleteOrder(orderId) {
    if (!confirm('Bạn có chắc muốn xóa đơn hàng này?')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/orders/${orderId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            showNotification('🗑️ Đã xóa đơn hàng');
            loadOrders();
            loadStats();
        }
    } catch (error) {
        showNotification('Lỗi xóa đơn hàng', true);
    }
}

// Sự kiện khi load trang
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    loadOrders();
    loadStats();
    
    // Filter status buttons
    document.querySelectorAll('[data-status]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-status]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentStatusFilter = btn.dataset.status;
            loadOrders();
        });
    });
    
    // Filter product buttons
    document.querySelectorAll('[data-product-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-product-filter]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentProductFilter = btn.dataset.productFilter;
            displayProductsTable();
        });
    });
});

// Đóng modal khi click outside
window.onclick = (e) => {
    const modal = document.getElementById('productModal');
    if (e.target === modal) closeProductModal();
};