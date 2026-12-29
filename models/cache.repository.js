const pool = require('../config/db');

async function find(key, maxAgeMs) {
  const { rows } = await pool.query(
    `SELECT payload, fetched_at AS "fetchedAt" FROM api_cache
     WHERE key = $1 AND fetched_at > now() - make_interval(secs => $2)`,
    [key, maxAgeMs / 1000],
  );
  return rows[0];
}

async function save(key, payload) {
  await pool.query(
    `INSERT INTO api_cache (key, payload) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET payload = EXCLUDED.payload, fetched_at = now()`,
    [key, payload],
  );
}

module.exports = { find, save };
