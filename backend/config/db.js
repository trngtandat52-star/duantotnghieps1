const mysql = require('mysql2/promise');
const { DB_NAME, getMysqlConnectionOptions } = require('./mysqlConfig');

const pool = mysql.createPool(getMysqlConnectionOptions({
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
}));

// Kiểm tra kết nối ban đầu
pool.getConnection()
  .then(conn => {
    console.log(`[Database] Đã kết nối thành công tới MySQL database: ${DB_NAME}`);
    conn.release();
  })
  .catch(err => {
    console.error('[Database] Lỗi kết nối MySQL:');
    console.error(`- Mã lỗi: ${err.code}`);
    console.error(`- Chi tiết: ${err.message}`);
    console.error('Kiểm tra các biến DB_*, cài đặt SSL và quyền truy cập của máy chủ MySQL.');
  });

module.exports = pool;
