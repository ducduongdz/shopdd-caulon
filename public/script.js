// script.js - Đầy đủ đã fix slider

// Biến toàn cục
let allProducts = { rackets: [], shoes: [], bags: [] };
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentFilter = 'all';
let currentSearch = '';
let appliedCoupon = null;
let currentOrder = null;
let currentDetailProduct = null;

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

// Cập nhật UI đăng nhập
function updateAuthUI() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const authDiv = document.getElementById('authButtons');
    
    if (!authDiv) return;
    
    if (token && user) {
        authDiv.innerHTML = `
            <button class="icon-btn" onclick="location.href='profile.html'" title="${user.username}">
                <i class="fas fa-user-circle"></i>
            </button>
            <button class="icon-btn" onclick="logout()" title="Đăng xuất">
                <i class="fas fa-sign-out-alt"></i>
            </button>
        `;
    } else {
        authDiv.innerHTML = `
            <button class="icon-btn" onclick="location.href='login.html'" title="Đăng nhập">
                <i class="fas fa-user"></i>
            </button>
            <button class="icon-btn" onclick="location.href='register.html'" title="Đăng ký">
                <i class="fas fa-user-plus"></i>
            </button>
        `;
    }
}

// Đăng xuất
window.logout = function() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showNotification('Đã đăng xuất');
    setTimeout(() => location.reload(), 1000);
};

// Lấy dữ liệu sản phẩm
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        allProducts = await response.json();
        displayProducts();
    } catch (error) {
        console.error('Lỗi tải sản phẩm:', error);
        showNotification('Không thể tải sản phẩm', true);
    }
}

// Hiển thị sản phẩm
function displayProducts() {
    let products = [];
    
    if (currentFilter === 'all') {
        products = [...allProducts.rackets, ...allProducts.shoes, ...allProducts.bags];
    } else if (currentFilter === 'rackets') {
        products = allProducts.rackets || [];
    } else if (currentFilter === 'shoes') {
        products = allProducts.shoes || [];
    } else if (currentFilter === 'bags') {
        products = allProducts.bags || [];
    }
    
    if (currentSearch) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(currentSearch.toLowerCase()) ||
            p.brand.toLowerCase().includes(currentSearch.toLowerCase())
        );
    }
    
    const grid = document.getElementById('productGrid');
    if (!grid) return;
    
    if (products.length === 0) {
        grid.innerHTML = '<div style="text-align: center; padding: 50px;">🔍 Không tìm thấy sản phẩm nào</div>';
        return;
    }
    
    grid.innerHTML = products.map(product => `
        <div class="product-card" onclick="showProductDetail(${product.id}, '${product.category}')" style="cursor: pointer;">
            <div class="product-img">
                ${product.sold > 50 ? '<span style="position: absolute; top: 10px; left: 10px; background: #ff6b35; color: white; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; z-index: 5;"><i class="fas fa-crown"></i> Best Seller</span>' : ''}
                <img src="${product.image}" alt="${product.name}" onerror="this.src='https://placehold.co/200x200?text=No+Image'">
            </div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-price">
                    <span class="current-price">${formatPrice(product.price)}</span>
                    <span class="old-price">${formatPrice(product.oldPrice)}</span>
                </div>
                <div class="product-brand"><i class="fas fa-tag"></i> ${product.brand}</div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                    <div class="product-stock"><i class="fas fa-box"></i> Còn ${product.stock} sp</div>
                    <div style="font-size: 12px; color: #ff6b35;"><i class="fas fa-fire"></i> Đã bán ${product.sold || 0}</div>
                </div>
                <button class="add-to-cart" onclick="event.stopPropagation(); addToCart(${product.id}, '${product.category}')">
                    <i class="fas fa-shopping-cart"></i> Thêm vào giỏ
                </button>
            </div>
        </div>
    `).join('');
}

// Thêm vào giỏ hàng
window.addToCart = function(productId, category) {
    let product;
    if (category === 'rackets') product = allProducts.rackets.find(p => p.id === productId);
    else if (category === 'shoes') product = allProducts.shoes.find(p => p.id === productId);
    else product = allProducts.bags.find(p => p.id === productId);
    
    if (!product) return;
    
    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
    showNotification(`✅ Đã thêm ${product.name} vào giỏ hàng`);
};

// Cập nhật số lượng giỏ
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = count);
}

// Hiển thị giỏ hàng
function renderCart() {
    const cartItemsDiv = document.getElementById('cartItems');
    const cartTotalSpan = document.getElementById('cartTotal');
    
    if (!cartItemsDiv) return;
    
    if (cart.length === 0) {
        cartItemsDiv.innerHTML = '<div style="text-align: center; padding: 40px;">🛒 Giỏ hàng trống</div>';
        if (cartTotalSpan) cartTotalSpan.textContent = formatPrice(0);
        return;
    }
    
    cartItemsDiv.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
            <div class="cart-item-img">
                <img src="${item.image}" onerror="this.src='https://placehold.co/60x60?text=No+Image'">
            </div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
                <div class="cart-item-quantity">
                    <button class="qty-btn" onclick="updateQuantity(${index}, ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${index}, ${item.quantity + 1})">+</button>
                    <button class="remove-item" onclick="removeFromCart(${index})"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('');
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (cartTotalSpan) cartTotalSpan.textContent = formatPrice(total);
}

// Cập nhật số lượng
window.updateQuantity = function(index, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(index);
        return;
    }
    cart[index].quantity = newQuantity;
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
    updateCartCount();
};

// Xóa khỏi giỏ
window.removeFromCart = function(index) {
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
    updateCartCount();
    showNotification('Đã xóa sản phẩm');
};

// Tìm kiếm
window.searchProducts = function() {
    currentSearch = document.getElementById('searchInput').value;
    displayProducts();
};

// Cuộn đến sản phẩm
window.scrollToProducts = function() {
    document.querySelector('.container').scrollIntoView({ behavior: 'smooth' });
};

// Cập nhật số lượng đã bán sau khi đặt hàng
async function updateSoldCount(orderItems) {
    try {
        const res = await fetch('/api/products');
        let products = await res.json();
        
        orderItems.forEach(item => {
            const category = item.category;
            const productIndex = products[category].findIndex(p => p.id === item.id);
            if (productIndex !== -1) {
                products[category][productIndex].sold = (products[category][productIndex].sold || 0) + item.quantity;
                products[category][productIndex].stock -= item.quantity;
            }
        });
        
        await fetch('/api/products/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(products)
        });
        
        allProducts = products;
        displayProducts();
    } catch(e) { console.error('Lỗi cập nhật sold:', e); }
}

// ============ XEM CHI TIẾT SẢN PHẨM ============
window.showProductDetail = async function(productId, category) {
    let product;
    if (category === 'rackets') product = allProducts.rackets.find(p => p.id === productId);
    else if (category === 'shoes') product = allProducts.shoes.find(p => p.id === productId);
    else product = allProducts.bags.find(p => p.id === productId);
    
    if (!product) {
        showNotification('Không tìm thấy sản phẩm', true);
        return;
    }
    
    currentDetailProduct = product;
    
    let reviews = [];
    try {
        const res = await fetch(`/api/reviews/${productId}`);
        reviews = await res.json();
    } catch(e) { console.error(e); }
    
    const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    const ratingCount = {
        5: reviews.filter(r => r.rating === 5).length,
        4: reviews.filter(r => r.rating === 4).length,
        3: reviews.filter(r => r.rating === 3).length,
        2: reviews.filter(r => r.rating === 2).length,
        1: reviews.filter(r => r.rating === 1).length
    };
    
    const detailHTML = `
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; color: white;">
            <h1 style="margin: 0; font-size: 28px;">${product.name}</h1>
            <p style="margin: 10px 0 0; opacity: 0.9;">Thương hiệu: ${product.brand}</p>
        </div>
        
        <div style="padding: 30px;">
            <div style="display: flex; flex-wrap: wrap; gap: 40px;">
                <div style="flex: 1; min-width: 280px;">
                    <div style="background: #f8f9fa; border-radius: 20px; padding: 20px; text-align: center; position: relative;">
                        ${product.sold > 50 ? '<span style="position: absolute; top: 10px; left: 10px; background: #ff6b35; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold;"><i class="fas fa-crown"></i> Best Seller</span>' : ''}
                        <img src="${product.image}" alt="${product.name}" 
                             style="max-width: 100%; max-height: 350px; object-fit: contain; border-radius: 10px;"
                             onerror="this.src='https://placehold.co/400x400?text=No+Image'">
                    </div>
                </div>
                
                <div style="flex: 1.5; min-width: 320px;">
                    <div style="margin-bottom: 20px;">
                        <span style="font-size: 32px; font-weight: bold; color: #ff6b35;">${formatPrice(product.price)}</span>
                        <span style="font-size: 20px; color: #999; text-decoration: line-through; margin-left: 10px;">${formatPrice(product.oldPrice)}</span>
                        <span style="background: #ff6b35; color: white; padding: 4px 12px; border-radius: 20px; font-size: 14px; margin-left: 10px;">
                            -${Math.round((1 - product.price/product.oldPrice) * 100)}%
                        </span>
                    </div>
                    
                    <div style="margin-bottom: 20px; display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
                        <div style="color: #f39c12; font-size: 22px;">
                            ${'★'.repeat(Math.floor(avgRating))}${'☆'.repeat(5 - Math.floor(avgRating))}
                        </div>
                        <span style="color: #666;">${avgRating.toFixed(1)}/5 (${reviews.length} đánh giá)</span>
                        <span style="color: #27ae60;"><i class="fas fa-check-circle"></i> Còn hàng</span>
                    </div>
                    
                    <div style="background: #f8f9fa; border-radius: 12px; padding: 15px; margin-bottom: 20px;">
                        <h3 style="margin: 0 0 10px 0; font-size: 16px;"><i class="fas fa-info-circle"></i> Thông số kỹ thuật</h3>
                        <table style="width: 100%; font-size: 14px;">
                            <tr><td style="padding: 6px 0; color: #666;">Thương hiệu</td><td style="font-weight: 500;">${product.brand}</td></tr>
                            <tr><td style="padding: 6px 0; color: #666;">Tình trạng</td><td style="color: #27ae60; font-weight: 500;">Còn ${product.stock} sản phẩm</td></tr>
                            <tr><td style="padding: 6px 0; color: #666;"><i class="fas fa-fire"></i> Đã bán</td><td style="font-weight: 500; color: #ff6b35;">${product.sold || 0} sản phẩm</td></tr>
                            <tr><td style="padding: 6px 0; color: #666;">Bảo hành</td><td>12 tháng chính hãng</td></tr>
                            <tr><td style="padding: 6px 0; color: #666;">Giao hàng</td><td>Miễn phí toàn quốc</td></tr>
                            ${product.sizes ? `<tr><td style="padding: 6px 0; color: #666;">Kích thước</td><td>${product.sizes.join(', ')}</td></tr>` : ''}
                        </table>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h3 style="font-size: 16px;"><i class="fas fa-align-left"></i> Mô tả sản phẩm</h3>
                        <p style="color: #555; line-height: 1.6;">${product.description}</p>
                    </div>
                    
                    <div style="display: flex; gap: 15px; margin-top: 25px;">
                        <button class="add-to-cart" onclick="addToCartFromDetail()" style="flex: 1; padding: 14px; font-size: 16px; border-radius: 40px;">
                            <i class="fas fa-shopping-cart"></i> Thêm vào giỏ
                        </button>
                        <button class="checkout-btn" onclick="buyNowFromDetail()" style="flex: 1; padding: 14px; font-size: 16px; border-radius: 40px; background: #ff6b35;">
                            <i class="fas fa-bolt"></i> Mua ngay
                        </button>
                    </div>
                    
                    <div style="display: flex; gap: 20px; margin-top: 20px; padding: 15px; background: #f0fdf4; border-radius: 12px;">
                        <div><i class="fas fa-truck" style="color: #27ae60;"></i> <span style="font-size: 12px;">Free Ship</span></div>
                        <div><i class="fas fa-shield-alt" style="color: #27ae60;"></i> <span style="font-size: 12px;">Bảo hành 12t</span></div>
                        <div><i class="fas fa-undo-alt" style="color: #27ae60;"></i> <span style="font-size: 12px;">Đổi trả 7 ngày</span></div>
                        <div><i class="fas fa-gem" style="color: #27ae60;"></i> <span style="font-size: 12px;">Chính hãng 100%</span></div>
                    </div>
                </div>
            </div>
            
            <div style="margin-top: 40px; border-top: 1px solid #eee; padding-top: 30px;">
                <h3 style="margin-bottom: 20px;"><i class="fas fa-star"></i> Đánh giá từ khách hàng</h3>
                
                <div style="display: flex; flex-wrap: wrap; gap: 30px; margin-bottom: 30px; background: #f8f9fa; padding: 20px; border-radius: 16px;">
                    <div style="text-align: center; min-width: 120px;">
                        <div style="font-size: 48px; font-weight: bold; color: #ff6b35;">${avgRating.toFixed(1)}</div>
                        <div style="color: #f39c12; font-size: 18px;">${'★'.repeat(Math.floor(avgRating))}${'☆'.repeat(5 - Math.floor(avgRating))}</div>
                        <div style="color: #666; font-size: 13px;">${reviews.length} đánh giá</div>
                    </div>
                    <div style="flex: 1;">
                        ${[5,4,3,2,1].map(star => `
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                                <span style="width: 30px;">${star}★</span>
                                <div style="flex: 1; height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
                                    <div style="width: ${reviews.length > 0 ? (ratingCount[star] / reviews.length * 100) : 0}%; height: 100%; background: #f39c12; border-radius: 4px;"></div>
                                </div>
                                <span style="width: 40px; font-size: 12px;">${ratingCount[star]}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div id="reviewsList" style="max-height: 400px; overflow-y: auto;">
                    ${reviews.length === 0 ? `
                        <div style="text-align: center; padding: 40px; color: #999;">
                            <i class="fas fa-comment-slash" style="font-size: 48px; margin-bottom: 10px;"></i>
                            <p>Chưa có đánh giá nào cho sản phẩm này.</p>
                            <p>Hãy là người đầu tiên đánh giá!</p>
                        </div>
                    ` : reviews.map(r => `
                        <div style="padding: 15px; border-bottom: 1px solid #eee; margin-bottom: 10px; background: white; border-radius: 12px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <div>
                                    <strong style="font-size: 15px;">${r.userName || 'Người dùng'}</strong>
                                    <div style="color: #f39c12; margin-top: 4px;">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                                </div>
                                <span style="font-size: 12px; color: #999;">${new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                            </div>
                            <p style="color: #555; margin: 8px 0 0; line-height: 1.5;">${r.comment}</p>
                        </div>
                    `).join('')}
                </div>
                
                <div style="margin-top: 30px; padding: 20px; background: #f8f9fa; border-radius: 16px;">
                    <h4 style="margin-bottom: 15px;"><i class="fas fa-edit"></i> Viết đánh giá của bạn</h4>
                    <div style="margin-bottom: 15px;">
                        <div style="display: flex; gap: 8px; margin-bottom: 10px;" id="ratingStars">
                            ${[1,2,3,4,5].map(star => `
                                <i class="far fa-star" style="font-size: 32px; cursor: pointer; color: #f39c12;" onclick="setRating(${star})"></i>
                            `).join('')}
                        </div>
                        <input type="hidden" id="selectedRating" value="0">
                    </div>
                    <textarea id="reviewComment" rows="3" placeholder="Chia sẻ cảm nhận của bạn về sản phẩm này..." 
                              style="width: 100%; padding: 12px; border-radius: 12px; border: 1px solid #ddd; font-family: inherit;"></textarea>
                    <button onclick="submitReview(${product.id})" 
                            style="margin-top: 15px; background: #ff6b35; color: white; border: none; padding: 12px 30px; border-radius: 40px; cursor: pointer; font-weight: bold;">
                        <i class="fas fa-paper-plane"></i> Gửi đánh giá
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('productDetailContent').innerHTML = detailHTML;
    document.getElementById('productDetailModal').classList.add('open');
};

// Set rating
window.setRating = function(rating) {
    document.getElementById('selectedRating').value = rating;
    for (let i = 1; i <= 5; i++) {
        const star = document.querySelector(`#ratingStars i:nth-child(${i})`);
        if (star) {
            if (i <= rating) star.className = 'fas fa-star';
            else star.className = 'far fa-star';
        }
    }
};

// Gửi đánh giá
window.submitReview = async function(productId) {
    const token = localStorage.getItem('token');
    if (!token) {
        showNotification('Vui lòng đăng nhập để đánh giá', true);
        setTimeout(() => { location.href = 'login.html'; }, 1500);
        return;
    }
    const rating = parseInt(document.getElementById('selectedRating').value);
    const comment = document.getElementById('reviewComment').value;
    if (rating === 0) { showNotification('Vui lòng chọn số sao', true); return; }
    if (!comment.trim()) { showNotification('Vui lòng nhập nhận xét', true); return; }
    
    try {
        const response = await fetch('/api/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ productId, rating, comment })
        });
        const data = await response.json();
        if (data.success) {
            showNotification('🎉 Cảm ơn bạn đã đánh giá!');
            document.getElementById('reviewComment').value = '';
            setRating(0);
            showProductDetail(productId, currentDetailProduct?.category);
        } else {
            showNotification('Có lỗi xảy ra', true);
        }
    } catch(e) { showNotification('Lỗi gửi đánh giá', true); }
};

// Thêm vào giỏ từ chi tiết
window.addToCartFromDetail = function() {
    if (currentDetailProduct) {
        addToCart(currentDetailProduct.id, currentDetailProduct.category);
        document.getElementById('productDetailModal').classList.remove('open');
    }
};

// Mua ngay từ chi tiết
window.buyNowFromDetail = function() {
    if (currentDetailProduct) {
        addToCart(currentDetailProduct.id, currentDetailProduct.category);
        document.getElementById('productDetailModal').classList.remove('open');
        openPaymentModal();
    }
};

// ============ MÃ GIẢM GIÁ ============
window.applyCoupon = async function() {
    const couponCode = document.getElementById('couponCode')?.value;
    if (!couponCode) { showNotification('Nhập mã giảm giá', true); return; }
    const total = cart.reduce((s, i) => s + (i.price * i.quantity), 0);
    try {
        const res = await fetch('/api/validate-coupon', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: couponCode, total })
        });
        const data = await res.json();
        if (data.valid) {
            appliedCoupon = { code: couponCode, discount: data.discount };
            document.getElementById('couponDiscount').innerHTML = `-${formatPrice(data.discount)}`;
            document.getElementById('finalTotal').innerHTML = formatPrice(data.finalPrice);
            document.getElementById('subTotal').innerHTML = formatPrice(total);
            showNotification(`✅ Giảm ${formatPrice(data.discount)}`);
        } else {
            showNotification(data.error, true);
            appliedCoupon = null;
            document.getElementById('couponDiscount').innerHTML = '0đ';
            document.getElementById('finalTotal').innerHTML = formatPrice(total);
        }
    } catch(e) { showNotification('Lỗi áp dụng mã', true); }
};

// Mở modal thanh toán
window.openPaymentModal = function() {
    if (cart.length === 0) { showNotification('Giỏ hàng trống!', true); return; }
    const total = cart.reduce((s, i) => s + (i.price * i.quantity), 0);
    const finalTotal = appliedCoupon ? total - appliedCoupon.discount : total;
    const orderId = 'DD' + Date.now();
    const transferContent = `SHOPDD-${orderId}`;
    document.getElementById('transferContent').textContent = transferContent;
    document.getElementById('totalAmount').textContent = formatPrice(finalTotal);
    document.getElementById('subTotal').textContent = formatPrice(total);
    document.getElementById('finalTotal').textContent = formatPrice(finalTotal);
    if (appliedCoupon) document.getElementById('couponDiscount').innerHTML = `-${formatPrice(appliedCoupon.discount)}`;
    else document.getElementById('couponDiscount').innerHTML = '0đ';
    
    const qrData = `https://img.vietqr.io/image/LPB-8887567979-compact2.png?amount=${finalTotal}&addInfo=${encodeURIComponent(transferContent)}`;
    document.getElementById('qrImage').src = qrData;
    currentOrder = { id: orderId, items: [...cart], total: total, discount: appliedCoupon ? appliedCoupon.discount : 0, finalTotal: finalTotal };
    document.getElementById('paymentModal').classList.add('open');
};

window.copyContent = function() {
    const content = document.getElementById('transferContent').textContent;
    navigator.clipboard.writeText(content);
    showNotification('Đã sao chép');
};

window.confirmPayment = async function() {
    const token = localStorage.getItem('token');
    if (!currentOrder) return;
    if (!token) { showNotification('Vui lòng đăng nhập', true); location.href = 'login.html'; return; }
    try {
        await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ items: currentOrder.items, total: currentOrder.total, discount: currentOrder.discount })
        });
        
        await updateSoldCount(currentOrder.items);
        
        cart = []; appliedCoupon = null;
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount(); renderCart();
        document.getElementById('paymentModal').classList.remove('open');
        showNotification('🎉 Đặt hàng thành công!');
    } catch(e) { showNotification('Lỗi đặt hàng', true); }
};

// ============ SLIDER BANNER ============
let currentSlide = 0;
let slides = [];
let totalSlides = 0;
let autoSlideInterval;

function initSlider() {
    slides = document.querySelectorAll('.slide');
    totalSlides = slides.length;
    
    if (totalSlides === 0) return;
    
    const dotsContainer = document.getElementById('dotsContainer');
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < totalSlides; i++) {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            if (i === currentSlide) dot.classList.add('active');
            dot.onclick = () => goToSlide(i);
            dotsContainer.appendChild(dot);
        }
    }
    
    const slider = document.getElementById('slider');
    if (slider) {
        slider.style.transform = 'translateX(0px)';
    }
    
    startAutoSlide();
    
    const sliderContainer = document.querySelector('.slider-container');
    if (sliderContainer) {
        sliderContainer.addEventListener('mouseenter', () => {
            clearInterval(autoSlideInterval);
        });
        sliderContainer.addEventListener('mouseleave', () => {
            startAutoSlide();
        });
    }
}

function updateDots() {
    const dots = document.querySelectorAll('.dot');
    dots.forEach((dot, index) => {
        if (index === currentSlide) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
}

function goToSlide(index) {
    if (index < 0) index = 0;
    if (index >= totalSlides) index = totalSlides - 1;
    if (index === currentSlide) return;
    
    currentSlide = index;
    const slider = document.getElementById('slider');
    if (slider) {
        slider.style.transform = `translateX(-${currentSlide * 100}%)`;
    }
    updateDots();
    resetAutoSlide();
}

window.nextSlide = function() {
    if (currentSlide + 1 < totalSlides) {
        goToSlide(currentSlide + 1);
    } else {
        goToSlide(0);
    }
};

window.prevSlide = function() {
    if (currentSlide - 1 >= 0) {
        goToSlide(currentSlide - 1);
    } else {
        goToSlide(totalSlides - 1);
    }
};

function startAutoSlide() {
    if (autoSlideInterval) clearInterval(autoSlideInterval);
    autoSlideInterval = setInterval(() => {
        if (currentSlide + 1 < totalSlides) {
            goToSlide(currentSlide + 1);
        } else {
            goToSlide(0);
        }
    }, 5000);
}

function resetAutoSlide() {
    clearInterval(autoSlideInterval);
    startAutoSlide();
}

// ============ SỰ KIỆN KHI TRANG LOAD ============
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    updateCartCount();
    renderCart();
    updateAuthUI();
    initSlider();
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            displayProducts();
        });
    });
    
    document.querySelectorAll('.menu a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.menu a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            currentFilter = link.dataset.category;
            displayProducts();
        });
    });
    
    document.getElementById('cartBtn')?.addEventListener('click', () => {
        document.getElementById('cartSidebar').classList.add('open');
        renderCart();
    });
    document.getElementById('closeCartBtn')?.addEventListener('click', () => {
        document.getElementById('cartSidebar').classList.remove('open');
    });
    document.getElementById('checkoutBtn')?.addEventListener('click', openPaymentModal);
    document.getElementById('applyCouponBtn')?.addEventListener('click', applyCoupon);
    document.getElementById('closeModalBtn')?.addEventListener('click', () => {
        document.getElementById('paymentModal').classList.remove('open');
    });
    document.getElementById('closeDetailModalBtn')?.addEventListener('click', () => {
        document.getElementById('productDetailModal').classList.remove('open');
    });
    document.getElementById('searchInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchProducts();
    });
});