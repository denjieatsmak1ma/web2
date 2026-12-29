require('dotenv').config({ quiet: true });
const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../config/db');

async function setup() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set, create the .env file');
  for (const file of ['schema.sql', 'seed.sql']) {
    await pool.query(await fs.readFile(path.join(__dirname, file), 'utf8'));
    console.log(`Done: ${file}`);
  }
}

setup()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
