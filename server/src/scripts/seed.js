const bcrypt = require('bcryptjs');
const { query, getPool } = require('../config/db');

async function seed() {
  console.log('Seeding database with demo user and realistic sample readings...');

  try {
    // 1. Create tables if not already created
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

    const demoEmail = 'demo@sweety.com';
    const demoPassword = 'password123';
    const hashedPassword = await bcrypt.hash(demoPassword, 10);

    // Upsert demo user
    let userResult = await query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password = $3, name = $1
       RETURNING id, name, email`,
      ['Demo Patient', demoEmail, hashedPassword]
    );

    const demoUser = userResult.rows[0];
    console.log(`✓ Demo user ready: ${demoUser.email} (Password: ${demoPassword})`);

    // Clean existing readings for this demo user to have clean, predictable seed data
    await query(`DELETE FROM readings WHERE user_id = $1`, [demoUser.id]);

    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner'
    ];

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-indexed
    const currentDate = today.getDate();

    const readingsToInsert = [];

    // 1. Previous month readings (daily entries across whole previous month)
    const prevMonthDate = new Date(currentYear, currentMonth, 1);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();
    const daysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();

    for (let day = 1; day <= daysInPrevMonth; day++) {
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      // Add 2-4 readings per day
      const numReadings = (day % 3 === 0) ? 3 : 4;
      for (let s = 0; s < numReadings; s++) {
        const slot = slots[s];
        let val;
        if (slot === 'Morning (fasting)') {
          val = Math.floor(80 + Math.random() * 35); // 80 - 115
        } else if (slot === 'After breakfast') {
          val = Math.floor(120 + Math.random() * 45); // 120 - 165
        } else if (slot === 'After lunch') {
          val = Math.floor(110 + Math.random() * 50); // 110 - 160
        } else {
          val = Math.floor(115 + Math.random() * 40); // 115 - 155
        }
        readingsToInsert.push({ date: dateStr, slot, value: val });
      }
    }

    // 2. Current month readings (from 1st to yesterday, with 3-4 readings per day)
    for (let day = 1; day < currentDate; day++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const numReadings = (day % 4 === 0) ? 2 : 4;
      for (let s = 0; s < numReadings; s++) {
        const slot = slots[s];
        let val;
        if (slot === 'Morning (fasting)') {
          val = Math.floor(82 + Math.random() * 30);
        } else if (slot === 'After breakfast') {
          val = Math.floor(125 + Math.random() * 40);
        } else if (slot === 'After lunch') {
          val = Math.floor(115 + Math.random() * 45);
        } else {
          val = Math.floor(120 + Math.random() * 35);
        }
        readingsToInsert.push({ date: dateStr, slot, value: val });
      }
    }

    // 3. Today's readings (leave slots open so user can test adding readings!)
    const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(currentDate).padStart(2, '0')}`;
    readingsToInsert.push(
      { date: todayStr, slot: 'Morning (fasting)', value: 92 },
      { date: todayStr, slot: 'After breakfast', value: 138 }
    );

    // Insert all readings in batch or sequential
    for (const r of readingsToInsert) {
      await query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
        [demoUser.id, r.date, r.slot, r.value]
      );
    }

    console.log(`✓ Inserted ${readingsToInsert.length} sample readings for ${demoUser.email}`);
    console.log('Seed completed successfully!');
  } catch (error) {
    console.error('Error during database seeding:', error);
    process.exit(1);
  } finally {
    const pool = getPool();
    await pool.end();
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
