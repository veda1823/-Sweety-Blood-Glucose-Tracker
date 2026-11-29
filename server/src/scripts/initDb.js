const { query, getPool } = require('../config/db');

async function initializeDatabase() {
  console.log('Initializing Sweety PostgreSQL database schema...');

  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createReadingsTable = `
    CREATE TABLE IF NOT EXISTS readings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reading_date DATE NOT NULL,
      slot VARCHAR(50) NOT NULL CHECK (slot IN (
        'Morning (fasting)',
        'After breakfast',
        'After lunch',
        'After dinner'
      )),
      value INTEGER NOT NULL CHECK (value >= 40 AND value <= 600),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT unique_user_date_slot UNIQUE (user_id, reading_date, slot)
    );
  `;

  const createIndexes = `
    CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings (user_id, reading_date);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
  `;

  try {
    await query(createUsersTable);
    console.log('✓ Users table created/verified');

    await query(createReadingsTable);
    console.log('✓ Readings table created/verified');

    await query(createIndexes);
    console.log('✓ Database indexes created/verified');

    console.log('Database initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing database schema:', error);
    process.exit(1);
  } finally {
    const pool = getPool();
    await pool.end();
  }
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };
