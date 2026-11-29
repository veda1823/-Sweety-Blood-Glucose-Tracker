const request = require('supertest');
const app = require('../src/app');
const { createTestDb } = require('./setupTestDb');

describe('Reports Endpoints (/api/reports)', () => {
  let pool;
  let token;

  beforeEach(async () => {
    const testDb = createTestDb();
    pool = testDb.pool;

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Report Test User',
        email: 'reports@example.com',
        password: 'password123'
      });
    token = res.body.token;
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  describe('Daily Report (/api/reports/daily)', () => {
    it('should return correct highest, lowest, average rounded to 1 decimal and list readings with slots', async () => {
      const date = '2026-10-15';
      const readingsData = [
        { slot: 'Morning (fasting)', value: 95 },
        { slot: 'After breakfast', value: 142 },
        { slot: 'After lunch', value: 118 },
        { slot: 'After dinner', value: 133 }
      ];

      for (const r of readingsData) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date, slot: r.slot, value: r.value });
      }

      const res = await request(app)
        .get(`/api/reports/daily?date=${date}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.stats.highest).toBe(142);
      expect(res.body.stats.lowest).toBe(95);
      // (95 + 142 + 118 + 133) / 4 = 488 / 4 = 122.0
      expect(res.body.stats.average).toBe(122.0);
      expect(res.body.stats.count).toBe(4);
      expect(res.body.readings.length).toBe(4);
      expect(res.body.readings[0]).toHaveProperty('slot');
      expect(res.body.readings[0]).toHaveProperty('value');
    });

    it('should return friendly empty state when no readings exist for the date', async () => {
      const res = await request(app)
        .get('/api/reports/daily?date=2026-10-01')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.stats.count).toBe(0);
      expect(res.body.stats.highest).toBeNull();
      expect(res.body.stats.lowest).toBeNull();
      expect(res.body.stats.average).toBeNull();
      expect(res.body.readings).toEqual([]);
    });
  });

  describe('Month-to-Date Report (/api/reports/month-to-date)', () => {
    it('should aggregate readings from 1st of the month to selected date', async () => {
      // 1 Oct reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-01', slot: 'Morning (fasting)', value: 90 });

      // 10 Oct reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-10', slot: 'After lunch', value: 130 });

      // 15 Oct reading (selected date)
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'After dinner', value: 110 });

      const res = await request(app)
        .get('/api/reports/month-to-date?date=2026-10-15')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.dateRange.from).toBe('2026-10-01');
      expect(res.body.dateRange.to).toBe('2026-10-15');
      expect(res.body.stats.count).toBe(3);
      expect(res.body.stats.highest).toBe(130);
      expect(res.body.stats.lowest).toBe(90);
      // (90 + 130 + 110) / 3 = 330 / 3 = 110.0
      expect(res.body.stats.average).toBe(110.0);
    });
  });

  describe('Monthly Report (/api/reports/monthly)', () => {
    it('should aggregate readings for the whole previous month relative to selected date', async () => {
      // Selected date: 15 Oct 2026 -> Previous month: 1 Sep 2026 - 30 Sep 2026
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-09-05', slot: 'Morning (fasting)', value: 85 });

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-09-20', slot: 'After lunch', value: 145 });

      const res = await request(app)
        .get('/api/reports/monthly?date=2026-10-15')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.dateRange.from).toBe('2026-09-01');
      expect(res.body.dateRange.to).toBe('2026-09-30');
      expect(res.body.stats.count).toBe(2);
      expect(res.body.stats.highest).toBe(145);
      expect(res.body.stats.lowest).toBe(85);
      expect(res.body.stats.average).toBe(115.0);
    });
  });
});
