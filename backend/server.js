const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const pool = require('./config/db');

dotenv.config();

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const brandRoutes = require('./routes/brandRoutes');
const orderRoutes = require('./routes/orderRoutes');
const couponRoutes = require('./routes/couponRoutes');
const postRoutes = require('./routes/postRoutes');
const bannerRoutes = require('./routes/bannerRoutes');
const storeRoutes = require('./routes/storeRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const addressRoutes = require('./routes/addressRoutes');
const adminRoutes = require('./routes/adminRoutes');
const stripeController = require('./controllers/stripeController');

const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: '*' }));
app.use(morgan('dev'));

// Stripe needs the unparsed request body to verify webhook signatures.
app.post('/api/orders/stripe/webhook', express.raw({ type: 'application/json' }), stripeController.webhook);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Phục vụ giao diện cửa hàng Frontend tĩnh
app.use('/shop', express.static(path.join(__dirname, '../frontend')));
app.use('/frontend', express.static(path.join(__dirname, '../frontend')));

// Route trang chủ API & /api: Trả về danh sách endpoints JSON
const getApiDocs = (req, res) => {
  res.json({
    success: true,
    message: 'LuniHome RESTful API Server đang hoạt động',
    endpoints: {
      admin: 'http://localhost:5000/api/admin',
      products: 'http://localhost:5000/api/products',
      categories: 'http://localhost:5000/api/categories',
      brands: 'http://localhost:5000/api/brands',
      banners: 'http://localhost:5000/api/banners',
      stores: 'http://localhost:5000/api/stores',
      cart: 'http://localhost:5000/api/cart',
      wishlist: 'http://localhost:5000/api/wishlist',
      posts: 'http://localhost:5000/api/posts',
      orders: 'http://localhost:5000/api/orders',
      coupons: 'http://localhost:5000/api/coupons',
      auth: 'http://localhost:5000/api/auth'
    }
  });
};

app.get('/', getApiDocs);
app.get('/api', getApiDocs);
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ success: true, database: 'connected', storeDatabase: 'connected' });
  } catch (error) {
    return res.status(500).json({ success: false, database: 'disconnected', storeDatabase: 'disconnected', message: error.message });
  }
});

// Gắn các Routes API (hỗ trợ cả /api và /store-api để tránh lỗi khi frontend gọi /store-api)
for (const prefix of ['/api', '/store-api']) {
  app.use(`${prefix}/admin`, adminRoutes);
  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/categories`, categoryRoutes);
  app.use(`${prefix}/brands`, brandRoutes);
  app.use(`${prefix}/banners`, bannerRoutes);
  app.use(`${prefix}/stores`, storeRoutes);
  app.use(`${prefix}/cart`, cartRoutes);
  app.use(`${prefix}/wishlist`, wishlistRoutes);
  app.use(`${prefix}/addresses`, addressRoutes);
  app.use(`${prefix}/orders`, orderRoutes);
  app.use(`${prefix}/coupons`, couponRoutes);
  app.use(`${prefix}/posts`, postRoutes);
}

// Xử lý route không tồn tại (404)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy tài nguyên: ${req.method} ${req.originalUrl}`
  });
});

// Xử lý lỗi hệ thống
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi máy chủ nội bộ',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Khởi chạy máy chủ
app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 LuniHome API Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🛍️ Frontend Cửa hàng: http://localhost:${PORT}/shop`);
  console.log(`======================================================\n`);
});
