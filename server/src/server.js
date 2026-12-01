const app = require('./app');
const { query, setPool, getPool } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function bootstrapDatabase() {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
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
    `);

    await query(`
      CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings (user_id, reading_date);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
    `);

    console.log('✓ PostgreSQL tables and indexes verified successfully.');
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      try {
        const previousPool = getPool();
        await previousPool.end().catch(() => {});
        const { createInMemoryPoolAndSeed } = require('./config/inMemoryDb');
        const { pool, seededCount } = await createInMemoryPoolAndSeed();
        setPool(pool);
        console.warn('⚠️ Local PostgreSQL not reachable. Started in-memory PostgreSQL (pg-mem) for development.');
        console.log(`✓ Seeded demo user (demo@sweety.com / password123) with ${seededCount} sample readings.`);
        return;
      } catch (memErr) {
        console.warn('⚠️ Failed to start in-memory PostgreSQL fallback:', memErr.message);
      }
    }
    console.warn('⚠️ Warning: Database auto-bootstrap deferred (PostgreSQL may not be started yet):', err.message);
  }
}

async function startServer() {
  await bootstrapDatabase();
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🍬 Sweety API Server is running on port ${PORT}`);
    console.log(`🚀 Health check: http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
  });
}

startServer();
