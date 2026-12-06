const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      telegram_id BIGINT PRIMARY KEY,
      username TEXT,
      first_name TEXT,
      role TEXT NOT NULL DEFAULT 'trader',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS deals (
      id SERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(telegram_id),
      side TEXT NOT NULL CHECK (side IN ('buy', 'sell')),
      asset TEXT NOT NULL CHECK (asset IN ('USDT', 'TON')),
      amount NUMERIC(20,6) NOT NULL CHECK (amount > 0),
      price NUMERIC(20,6) NOT NULL CHECK (price > 0),
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS deals_user_created_idx
    ON deals (user_id, created_at)
  `);
}

module.exports = { pool, initDb };