const request = require('supertest');
const app = require('../src/app');
const { createTestDb } = require('./setupTestDb');

describe('Readings Endpoints (/api/readings)', () => {
  let pool;
  let userAToken;
  let userBToken;

  const validDate = '2026-10-15'; // within allowed past/present date

  beforeEach(async () => {
    const testDb = createTestDb();
    pool = testDb.pool;

    // Register User A
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User A',
        email: 'userA@example.com',
        password: 'password123'
      });
    userAToken = resA.body.token;

    // Register User B
    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User B',
        email: 'userB@example.com',
        password: 'password123'
      });
    userBToken = resB.body.token;
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  describe('Validation Rules when Adding Readings', () => {
    it('Rule 1: should reject when value is missing with "Please enter a glucose value."', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Please enter a glucose value.');
    });

    it('Rule 2: should reject values less than 40 with "Value must be between 40 and 600 mg/dl."', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 39
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('Rule 2: should reject values greater than 600 with "Value must be between 40 and 600 mg/dl."', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 601
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('Rule 2: should reject non-integer decimal values with "Value must be between 40 and 600 mg/dl."', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 120.5
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('Rule 3: should reject duplicate slot on the same day with slot error message', async () => {
      // Add first reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'After lunch',
          value: 135
        });

      // Try adding duplicate slot on same day
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'After lunch',
          value: 140
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('You already have an After lunch reading for this date.');
    });

    it('Rule 4: should reject when attempting to add more than 4 readings in a day with "You can add only 4 readings per day."', async () => {
      const slots = [
        'Morning (fasting)',
        'After breakfast',
        'After lunch',
        'After dinner'
      ];

      for (const slot of slots) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${userAToken}`)
          .send({
            date: validDate,
            slot,
            value: 110
          });
        expect(res.status).toBe(201);
      }

      // Attempt 5th reading on same date
      const res5th = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 120
        });

      expect(res5th.status).toBe(400);
      expect(res5th.body.error).toBe('You can add only 4 readings per day.');
    });

    it('Rule 5: should reject dates in the future with "Date cannot be in the future."', async () => {
      const futureDate = '2099-12-31';

      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: futureDate,
          slot: 'Morning (fasting)',
          value: 100
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Date cannot be in the future.');
    });
  });

  describe('User Isolation and Multi-tenancy', () => {
    it('user should only see their own readings', async () => {
      // User A adds a reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 95
        });

      // User B adds a reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userBToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 150
        });

      // User A fetches readings
      const resA = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(resA.status).toBe(200);
      expect(resA.body.readings.length).toBe(1);
      expect(resA.body.readings[0].value).toBe(95);

      // User B fetches readings
      const resB = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${userBToken}`);

      expect(resB.status).toBe(200);
      expect(resB.body.readings.length).toBe(1);
      expect(resB.body.readings[0].value).toBe(150);
    });

    it('user cannot edit or delete another user reading', async () => {
      const createRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 95
        });

      const readingId = createRes.body.reading.id;

      // User B attempts to edit User A's reading
      const editRes = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ value: 200 });

      expect(editRes.status).toBe(404);

      // User B attempts to delete User A's reading
      const deleteRes = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userBToken}`);

      expect(deleteRes.status).toBe(404);
    });
  });

  describe('Edit and Delete Reading', () => {
    it('should update reading value successfully', async () => {
      const createRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 95
        });

      const readingId = createRes.body.reading.id;

      const updateRes = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          value: 105
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.reading.value).toBe(105);
    });

    it('should delete reading successfully', async () => {
      const createRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          date: validDate,
          slot: 'Morning (fasting)',
          value: 95
        });

      const readingId = createRes.body.reading.id;

      const deleteRes = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(deleteRes.status).toBe(200);

      const fetchRes = await request(app)
        .get(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(fetchRes.status).toBe(404);
    });
  });

  describe('Pagination (Bonus Task)', () => {
    it('should paginate readings with ?page=1&limit=2', async () => {
      const slots = ['Morning (fasting)', 'After breakfast', 'After lunch'];
      for (const s of slots) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${userAToken}`)
          .send({
            date: validDate,
            slot: s,
            value: 100
          });
      }

      const res = await request(app)
        .get('/api/readings?page=1&limit=2')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.readings.length).toBe(2);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBe(3);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(2);
      expect(res.body.pagination.totalPages).toBe(2);
    });
  });
});
