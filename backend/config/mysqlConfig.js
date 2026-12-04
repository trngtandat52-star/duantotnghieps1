const dotenv = require('dotenv');

dotenv.config();

const DB_NAME = process.env.DB_NAME || 'lunihome';

function getMysqlConnectionOptions(extraOptions = {}) {
  const options = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ...extraOptions
  };

  if (process.env.DB_SSL === 'true') {
    const ca = process.env.DB_SSL_CA;
    if (!ca) {
      throw new Error('DB_SSL_CA is required when DB_SSL=true.');
    }

    options.ssl = { ca, rejectUnauthorized: true };
  }

  return options;
}

module.exports = { DB_NAME, getMysqlConnectionOptions };
