const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');

dotenv.config();

const pool = require('./config/storeDb');
const storeRoutes = require('./routes/legacyStoreRoutes');
const ensurePasswordResetCodesTable = require('./utils/passwordResetCodes');

const app = express();
const PORT = Number(process.env.STORE_PORT) || 5001;

app.use(cors({ origin: '*' }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT DATABASE() AS database_name');
    res.json({
      success: true,
      database: 'connected',
      databaseName: rows[0].database_name
    });
  } catch (error) {
    console.error('Lỗi kiểm tra kết nối database cửa hàng:', error);
    res.status(503).json({
      success: false,
      database: 'disconnected',
      message: 'Không thể kết nối database Lunihome của giao diện.'
    });
  }
});

app.use('/api', storeRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy tài nguyên: ${req.method} ${req.originalUrl}`
  });
});

app.use((error, req, res, next) => {
  console.error('[Store API Error]', error);
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Lỗi máy chủ cửa hàng.'
  });
});

async function start() {
  try {
    await pool.query('SELECT 1');
    const [columns] = await pool.query("SHOW COLUMNS FROM xac_thuc_email LIKE 'so_lan_nhap_sai'");
    if (!columns.length) {
      await pool.query(
        'ALTER TABLE xac_thuc_email ADD COLUMN so_lan_nhap_sai TINYINT UNSIGNED NOT NULL DEFAULT 0'
      );
    }
    await ensurePasswordResetCodesTable(pool);

    app.listen(PORT, () => {
      console.log(`[Store API] Lunihome legacy database đang chạy tại http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Store API] Không khởi động được:', error.code || error.message);
    process.exitCode = 1;
  }
}

start();
