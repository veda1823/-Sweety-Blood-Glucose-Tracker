const { newDb, DataType } = require('pg-mem');
const { setPool } = require('../src/config/db');

function createTestDb() {
  const db = newDb();

  // Register TO_CHAR function which PostgreSQL uses
  db.public.registerFunction({
    name: 'to_char',
    args: [DataType.date, DataType.text],
    returns: DataType.text,
    implementation: (date, format) => {
      if (!date) return null;
      const d = new Date(date);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  });

  // Schema for testing
  db.public.none(`
    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE readings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reading_date DATE NOT NULL,
      slot VARCHAR(50) NOT NULL,
      value INTEGER NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT unique_user_date_slot UNIQUE (user_id, reading_date, slot)
    );
  `);

  const pg = db.adapters.createPg();
  const pool = new pg.Pool();
  setPool(pool);

  return { db, pool };
}

module.exports = { createTestDb };
