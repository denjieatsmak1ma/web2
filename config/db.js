const { Pool, types } = require('pg');

types.setTypeParser(1082, (value) => value);

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on('error', (err) => console.error('Database pool error:', err.message));

module.exports = pool;
