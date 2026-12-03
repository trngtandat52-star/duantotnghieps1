const test = require('node:test');
const assert = require('node:assert/strict');
const { getMysqlConnectionOptions } = require('./mysqlConfig');

function withEnv(values, callback) {
  const previous = {};
  for (const key of Object.keys(values)) {
    previous[key] = process.env[key];
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }

  try {
    callback();
  } finally {
    for (const key of Object.keys(values)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test('uses the provider CA when SSL is enabled', () => {
  withEnv({
    DB_SSL: 'true',
    DB_SSL_CA: 'test CA',
    DB_HOST: 'mysql.example.com',
    DB_PORT: '20497',
    DB_USER: 'test-user',
    DB_PASSWORD: 'test-password'
  }, () => {
    const options = getMysqlConnectionOptions({ database: 'defaultdb' });

    assert.equal(options.host, 'mysql.example.com');
    assert.equal(options.port, 20497);
    assert.equal(options.user, 'test-user');
    assert.equal(options.database, 'defaultdb');
    assert.deepEqual(options.ssl, { ca: 'test CA', rejectUnauthorized: true });
  });
});

test('requires a CA certificate when SSL is enabled', () => {
  withEnv({ DB_SSL: 'true', DB_SSL_CA: undefined }, () => {
    assert.throws(
      () => getMysqlConnectionOptions(),
      /DB_SSL_CA is required when DB_SSL=true/
    );
  });
});

test('does not enable SSL by default', () => {
  withEnv({ DB_SSL: undefined, DB_SSL_CA: undefined }, () => {
    const options = getMysqlConnectionOptions();
    assert.equal(Object.prototype.hasOwnProperty.call(options, 'ssl'), false);
  });
});
