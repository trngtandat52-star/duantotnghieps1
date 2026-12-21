const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');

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
const adminRoutes = require('./routes/adminRoutes');
const storeApiRoutes = require('./routes/legacyStoreRoutes');
const stripeController = require('./controllers/stripeController');
const pool = require('./config/db');
const storePool = require('./config/storeDb');
const ensurePasswordResetCodesTable = require('./utils/passwordResetCodes');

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

app.get('/api/health', async (req, res) => {
  const [adminResult, storeResult] = await Promise.allSettled([
    pool.query('SELECT 1'),
    storePool.query('SELECT 1')
  ]);
  const adminConnected = adminResult.status === 'fulfilled';
  const storeConnected = storeResult.status === 'fulfilled';
  const success = adminConnected && storeConnected;

  if (!adminConnected) console.error('[Health] Không kết nối được database quản trị:', adminResult.reason);
  if (!storeConnected) console.error('[Health] Không kết nối được database cửa hàng:', storeResult.reason);

  const health = {
    success,
    database: adminConnected ? 'connected' : 'disconnected',
    storeDatabase: storeConnected ? 'connected' : 'disconnected'
  };
  if (!success) {
    health.message = 'Không kết nối được một hoặc nhiều database MySQL. Kiểm tra cấu hình DB_NAME và STORE_DB_NAME.';
  }

  res.status(success ? 200 : 503).json(health);
});

// Phục vụ giao diện cửa hàng Frontend tĩnh
app.use(express.static(path.join(__dirname, '../frontend')));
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
      auth: 'http://localhost:5000/api/auth',
      storefront: 'http://localhost:5000/store-api'
    }
  });
};

app.get('/docs', getApiDocs);
app.get('/api', getApiDocs);

// Gắn các Routes API
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/posts', postRoutes);
app.use('/store-api', storeApiRoutes);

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

// Khởi chạy sau khi schema xác thực và đặt lại mật khẩu đã sẵn sàng.
async function startServer() {
  try {
    await storePool.query('SELECT 1');
    const [columns] = await storePool.query(
      "SHOW COLUMNS FROM xac_thuc_email LIKE 'so_lan_nhap_sai'"
    );
    if (!columns.length) {
      await storePool.query(
        'ALTER TABLE xac_thuc_email ADD COLUMN so_lan_nhap_sai TINYINT UNSIGNED NOT NULL DEFAULT 0'
      );
      console.log('[Database] Đã bổ sung cột so_lan_nhap_sai cho xac_thuc_email.');
    }
    await Promise.all([
      ensurePasswordResetCodesTable(pool),
      ensurePasswordResetCodesTable(storePool)
    ]);
  } catch (error) {
    console.error('[Server] Không thể chuẩn bị schema database:', error.code || error.message);
    process.exitCode = 1;
    return;
  }

  const server = app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 LuniHome đang chạy tại: http://localhost:${PORT}`);
    console.log(`🔗 API quản trị: http://localhost:${PORT}/api`);
    console.log(`🛍️ API cửa hàng: http://localhost:${PORT}/store-api`);
    console.log(`🌐 Website cửa hàng: http://localhost:${PORT}/`);
    console.log(`======================================================\n`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[Server] Cổng ${PORT} đang được sử dụng.`);
      console.error(`[Server] Dừng tiến trình backend đang chạy trước rồi mở lại bằng npm run dev.`);
      process.exitCode = 1;
      return;
    }

    throw error;
  });
}

startServer();
