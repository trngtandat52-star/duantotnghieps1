const passwordResetCodesTable = `
  CREATE TABLE IF NOT EXISTS password_reset_codes (
    email VARCHAR(255) NOT NULL PRIMARY KEY,
    code_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_password_reset_codes_expires_at (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

async function ensurePasswordResetCodesTable(pool) {
  await pool.query(passwordResetCodesTable);
  await pool.query('DELETE FROM password_reset_codes WHERE expires_at <= UTC_TIMESTAMP()');
}

module.exports = ensurePasswordResetCodesTable;
