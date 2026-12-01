const bcrypt = require('bcryptjs');

async function createInMemoryPoolAndSeed() {
  const { newDb, DataType } = require('pg-mem');
  const db = newDb();

  db.public.registerFunction({
    name: 'to_char',
    args: [DataType.date, DataType.text],
    returns: DataType.text,
    implementation: (date) => {
      if (!date) return null;
      const d = new Date(date);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  });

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

  // Seed demo user and sample readings
  const hashedPassword = await bcrypt.hash('password123', 10);
  const userRes = await pool.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id`,
    ['Demo Patient', 'demo@sweety.com', hashedPassword]
  );
  const demoUserId = userRes.rows[0].id;

  const slots = [
    'Morning (fasting)',
    'After breakfast',
    'After lunch',
    'After dinner'
  ];

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const currentDate = today.getDate();

  const prevMonthDate = new Date(currentYear, currentMonth, 1);
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();
  const daysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();

  const readings = [];

  for (let day = 1; day <= daysInPrevMonth; day++) {
    const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const numReadings = day % 3 === 0 ? 3 : 4;
    for (let s = 0; s < numReadings; s++) {
      const slot = slots[s];
      let val;
      if (slot === 'Morning (fasting)') val = 85 + ((day * 7) % 28);
      else if (slot === 'After breakfast') val = 122 + ((day * 11) % 40);
      else if (slot === 'After lunch') val = 114 + ((day * 13) % 42);
      else val = 118 + ((day * 9) % 35);
      readings.push({ date: dateStr, slot, value: val });
    }
  }

  for (let day = 1; day < currentDate; day++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const numReadings = day % 4 === 0 ? 2 : 4;
    for (let s = 0; s < numReadings; s++) {
      const slot = slots[s];
      let val;
      if (slot === 'Morning (fasting)') val = 84 + ((day * 5) % 26);
      else if (slot === 'After breakfast') val = 126 + ((day * 9) % 36);
      else if (slot === 'After lunch') val = 116 + ((day * 11) % 38);
      else val = 120 + ((day * 7) % 32);
      readings.push({ date: dateStr, slot, value: val });
    }
  }

  const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(currentDate).padStart(2, '0')}`;
  readings.push(
    { date: todayStr, slot: 'Morning (fasting)', value: 92 },
    { date: todayStr, slot: 'After breakfast', value: 138 }
  );

  for (const r of readings) {
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)`,
      [demoUserId, r.date, r.slot, r.value]
    );
  }

  return { pool, seededCount: readings.length };
}

module.exports = { createInMemoryPoolAndSeed };
