const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'shopdd_secret_key_2026';

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

// ============ HÀM ĐỌC/GHI DỮ LIỆU ============
function readJSON(file) {
    const filePath = path.join(__dirname, 'data', file);
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify([]));
        return [];
    }
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
}

function writeJSON(file, data) {
    fs.writeFileSync(path.join(__dirname, 'data', file), JSON.stringify(data, null, 2));
}

// ============ MIDDLEWARE XÁC THỰC ============
function verifyToken(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
    }
    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ error: 'Token không hợp lệ' });
    }
}

function verifyAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Bạn không có quyền truy cập' });
    }
    next();
}

// ============ API AUTH ============
// Đăng ký
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password, phone } = req.body;
    const users = readJSON('users.json');
    
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'Email đã tồn tại' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
        id: Date.now(),
        username,
        email,
        password: hashedPassword,
        phone: phone || '',
        role: 'user',
        createdAt: new Date().toISOString(),
        avatar: `https://ui-avatars.com/api/?background=ff6b35&color=fff&name=${encodeURIComponent(username)}`
    };
    
    users.push(newUser);
    writeJSON('users.json', users);
    
    const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role, username: newUser.username }, SECRET_KEY, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true });
    res.json({ success: true, user: { id: newUser.id, username, email, role: 'user' }, token });
});

// Đăng nhập
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const users = readJSON('users.json');
    const user = users.find(u => u.email === email);
    
    if (!user) {
        return res.status(400).json({ error: 'Email không tồn tại' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        return res.status(400).json({ error: 'Mật khẩu không đúng' });
    }
    
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, username: user.username }, SECRET_KEY, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true });
    res.json({ success: true, user: { id: user.id, username: user.username, email: user.email, role: user.role }, token });
});

// Lấy thông tin user hiện tại
app.get('/api/auth/me', verifyToken, (req, res) => {
    const users = readJSON('users.json');
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy user' });
    }
    res.json({ id: user.id, username: user.username, email: user.email, phone: user.phone, role: user.role, avatar: user.avatar });
});

// Cập nhật thông tin user
app.put('/api/auth/me', verifyToken, async (req, res) => {
    const { username, phone, currentPassword, newPassword } = req.body;
    const users = readJSON('users.json');
    const userIndex = users.findIndex(u => u.id === req.user.id);
    
    if (userIndex === -1) return res.status(404).json({ error: 'Không tìm thấy user' });
    
    if (username) users[userIndex].username = username;
    if (phone) users[userIndex].phone = phone;
    
    if (currentPassword && newPassword) {
        const valid = await bcrypt.compare(currentPassword, users[userIndex].password);
        if (!valid) return res.status(400).json({ error: 'Mật khẩu cũ không đúng' });
        users[userIndex].password = await bcrypt.hash(newPassword, 10);
    }
    
    writeJSON('users.json', users);
    res.json({ success: true, user: users[userIndex] });
});

// Đăng xuất
app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ success: true });
});

// Lấy danh sách người dùng (cho admin)
app.get('/api/users', verifyToken, verifyAdmin, (req, res) => {
    const users = readJSON('users.json');
    const safeUsers = users.map(u => ({ id: u.id, username: u.username, email: u.email, phone: u.phone, role: u.role, createdAt: u.createdAt }));
    res.json(safeUsers);
});

// ============ API SẢN PHẨM ============
app.get('/api/products', (req, res) => {
    const products = readJSON('products.json');
    res.json(products);
});

app.get('/api/products/:category', (req, res) => {
    const products = readJSON('products.json');
    const category = req.params.category;
    if (category === 'all') {
        const all = [...products.rackets, ...products.shoes, ...products.bags];
        res.json(all);
    } else {
        res.json(products[category] || []);
    }
});

// ============ API ĐÁNH GIÁ SẢN PHẨM ============
app.get('/api/reviews/:productId', (req, res) => {
    const reviews = readJSON('reviews.json');
    const productReviews = reviews.filter(r => r.productId == req.params.productId);
    res.json(productReviews);
});

app.post('/api/reviews', verifyToken, (req, res) => {
    const { productId, rating, comment } = req.body;
    const reviews = readJSON('reviews.json');
    const newReview = {
        id: Date.now(),
        productId,
        userId: req.user.id,
        userName: req.user.username,
        rating: parseInt(rating),
        comment,
        createdAt: new Date().toISOString()
    };
    reviews.push(newReview);
    writeJSON('reviews.json', reviews);
    res.json({ success: true, review: newReview });
});

// ============ API YÊU THÍCH ============
app.get('/api/wishlist', verifyToken, (req, res) => {
    const wishlist = readJSON('wishlist.json');
    const userWishlist = wishlist.filter(w => w.userId === req.user.id);
    res.json(userWishlist);
});

app.post('/api/wishlist', verifyToken, (req, res) => {
    const { productId, product } = req.body;
    let wishlist = readJSON('wishlist.json');
    
    const exists = wishlist.find(w => w.userId === req.user.id && w.productId === productId);
    if (exists) {
        wishlist = wishlist.filter(w => !(w.userId === req.user.id && w.productId === productId));
        writeJSON('wishlist.json', wishlist);
        return res.json({ success: true, action: 'removed' });
    } else {
        wishlist.push({ userId: req.user.id, productId, product, addedAt: new Date().toISOString() });
        writeJSON('wishlist.json', wishlist);
        return res.json({ success: true, action: 'added' });
    }
});

// ============ API MÃ GIẢM GIÁ ============
// Lấy danh sách mã giảm giá
app.get('/api/coupons', (req, res) => {
    const coupons = readJSON('coupons.json');
    res.json(coupons);
});

// Xác thực mã giảm giá
app.post('/api/validate-coupon', (req, res) => {
    const { code, total } = req.body;
    const coupons = readJSON('coupons.json');
    
    console.log('🔍 Kiểm tra mã giảm giá:', code);
    console.log('📋 Danh sách mã có sẵn:', coupons);
    
    // Tìm mã không phân biệt hoa thường
    const coupon = coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
    
    if (!coupon) {
        console.log('❌ Không tìm thấy mã:', code);
        return res.json({ valid: false, error: 'Mã giảm giá không tồn tại' });
    }
    
    console.log('✅ Tìm thấy mã:', coupon);
    
    // Kiểm tra hết hạn
    if (new Date(coupon.expires) < new Date()) {
        console.log('❌ Mã đã hết hạn');
        return res.json({ valid: false, error: 'Mã giảm giá đã hết hạn' });
    }
    
    // Kiểm tra điều kiện đơn hàng tối thiểu
    if (total < coupon.minOrder) {
        console.log(`❌ Đơn hàng ${total} < ${coupon.minOrder}`);
        return res.json({ valid: false, error: `Đơn hàng tối thiểu ${coupon.minOrder.toLocaleString()}đ để sử dụng mã này` });
    }
    
    // Tính số tiền giảm
    let discount = 0;
    if (coupon.type === 'percent') {
        discount = (total * coupon.discount) / 100;
    } else {
        discount = coupon.discount;
    }
    
    console.log(`💰 Giảm giá: ${discount}đ, Thành tiền: ${total - discount}đ`);
    
    res.json({ 
        valid: true, 
        discount: discount, 
        finalPrice: total - discount,
        coupon: coupon
    });
});

// Thêm mã giảm giá mới (Admin)
app.post('/api/coupons', verifyToken, verifyAdmin, (req, res) => {
    const coupons = readJSON('coupons.json');
    const newCoupon = { 
        ...req.body, 
        id: Date.now(),
        code: req.body.code.toUpperCase()
    };
    coupons.push(newCoupon);
    writeJSON('coupons.json', coupons);
    res.json({ success: true, coupon: newCoupon });
});

// Xóa mã giảm giá (Admin)
app.delete('/api/coupons/:code', verifyToken, verifyAdmin, (req, res) => {
    let coupons = readJSON('coupons.json');
    coupons = coupons.filter(c => c.code !== req.params.code.toUpperCase());
    writeJSON('coupons.json', coupons);
    res.json({ success: true });
});

// ============ API ĐƠN HÀNG ============
app.get('/api/orders', verifyToken, (req, res) => {
    const orders = readJSON('orders.json');
    if (req.user.role === 'admin') {
        res.json(orders);
    } else {
        const userOrders = orders.filter(o => o.userId === req.user.id);
        res.json(userOrders);
    }
});

app.post('/api/orders', verifyToken, (req, res) => {
    const { items, total, discount, orderCode } = req.body;
    const orders = readJSON('orders.json');
    const finalTotal = total - (discount || 0);
    
    const newOrder = {
        id: 'DD' + Date.now(),
        orderCode: orderCode || 'DD' + Date.now(),
        userId: req.user.id,
        userName: req.user.username,
        items,
        total: total,
        discount: discount || 0,
        finalTotal: finalTotal,
        date: new Date().toLocaleString('vi-VN'),
        status: 'pending'
    };
    orders.unshift(newOrder);
    writeJSON('orders.json', orders);
    res.json({ success: true, orderId: newOrder.id });
});

app.put('/api/orders/:id', verifyToken, verifyAdmin, (req, res) => {
    const orders = readJSON('orders.json');
    const index = orders.findIndex(o => o.id === req.params.id);
    if (index !== -1) {
        orders[index].status = req.body.status;
        writeJSON('orders.json', orders);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    }
});

app.delete('/api/orders/:id', verifyToken, verifyAdmin, (req, res) => {
    let orders = readJSON('orders.json');
    orders = orders.filter(o => o.id !== req.params.id);
    writeJSON('orders.json', orders);
    res.json({ success: true });
});

// ============ THỐNG KÊ ============
app.get('/api/stats', verifyToken, verifyAdmin, (req, res) => {
    const orders = readJSON('orders.json');
    const users = readJSON('users.json');
    const products = readJSON('products.json');
    
    const totalOrders = orders.length;
    const totalRevenue = orders
        .filter(o => o.status !== 'pending' && o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.finalTotal || o.total), 0);
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const totalUsers = users.length;
    const totalProducts = products.rackets.length + products.shoes.length + products.bags.length;
    
    res.json({ totalOrders, totalRevenue, pendingOrders, totalUsers, totalProducts });
});

// ============ KHỞI ĐỘNG SERVER ============
// Cập nhật sản phẩm (sold, stock)
app.put('/api/products/update', (req, res) => {
    const products = req.body;
    writeJSON('products.json', products);
    res.json({ success: true });
});
app.listen(PORT, () => {
    console.log(`\n🚀 ======================================`);
    console.log(`✅ ShopDD đã chạy thành công!`);
    console.log(`🌐 Trang chủ: http://localhost:${PORT}`);
    console.log(`🔐 Đăng nhập: http://localhost:${PORT}/login.html`);
    console.log(`📝 Đăng ký: http://localhost:${PORT}/register.html`);
    console.log(`👑 Admin: http://localhost:${PORT}/admin.html`);
    console.log(`🎫 Mã giảm giá: ducduongdz (5%), SHOPDD10 (10%)`);
    console.log(`======================================\n`);
});