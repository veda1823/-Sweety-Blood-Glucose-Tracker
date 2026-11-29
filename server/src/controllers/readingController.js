const { query } = require('../config/db');

const ALLOWED_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner'
];

function isDateInFuture(dateStr) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  return dateStr > todayStr;
}

function getDuplicateSlotErrorMessage(slot) {
  const startsWithVowel = /^[aeiou]/i.test(slot);
  const article = startsWithVowel ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

function validateReadingInput(body) {
  const { date, slot, value } = body;

  // 1. Value is required
  if (value === undefined || value === null || value === '') {
    return { error: 'Please enter a glucose value.' };
  }

  // 2. Value must be a whole number between 40 and 600
  const numericValue = Number(value);
  if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  // Date validation
  if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Please select a valid date in YYYY-MM-DD format.' };
  }

  // 5. Date cannot be in the future
  if (isDateInFuture(date)) {
    return { error: 'Date cannot be in the future.' };
  }

  // Slot validation
  if (!slot || !ALLOWED_SLOTS.includes(slot)) {
    return {
      error: `Invalid time slot. Allowed slots are: ${ALLOWED_SLOTS.join(', ')}.`
    };
  }

  return { numericValue, cleanDate: date, cleanSlot: slot };
}

// POST /api/readings
async function createReading(req, res) {
  try {
    const userId = req.user.id;
    const validation = validateReadingInput(req.body);

    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const { cleanDate, cleanSlot, numericValue } = validation;

    // Check how many readings exist for this date
    const countResult = await query(
      'SELECT COUNT(*)::int as count FROM readings WHERE user_id = $1 AND reading_date = $2',
      [userId, cleanDate]
    );

    const existingCount = countResult.rows[0].count;

    // 4. Maximum 4 readings per day
    if (existingCount >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    // 3. Only one reading per slot per day
    const slotCheck = await query(
      'SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3',
      [userId, cleanDate, cleanSlot]
    );

    if (slotCheck.rows.length > 0) {
      return res.status(400).json({ error: getDuplicateSlotErrorMessage(cleanSlot) });
    }

    // Insert reading
    const insertResult = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at, updated_at`,
      [userId, cleanDate, cleanSlot, numericValue]
    );

    res.status(201).json({
      message: 'Reading added successfully.',
      reading: insertResult.rows[0]
    });
  } catch (error) {
    console.error('Error creating reading:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'A reading for this date and time slot already exists.' });
    }
    res.status(500).json({ error: 'Server error while saving reading.' });
  }
}

// GET /api/readings
// Supports ?page=1&limit=20, ?date=YYYY-MM-DD, ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
async function getReadings(req, res) {
  try {
    const userId = req.user.id;
    const { page, limit, date, startDate, endDate, slot } = req.query;

    let queryText = `
      SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at, updated_at
      FROM readings
      WHERE user_id = $1
    `;
    const queryParams = [userId];

    if (date) {
      queryParams.push(date);
      queryText += ` AND reading_date = $${queryParams.length}`;
    } else {
      if (startDate) {
        queryParams.push(startDate);
        queryText += ` AND reading_date >= $${queryParams.length}`;
      }
      if (endDate) {
        queryParams.push(endDate);
        queryText += ` AND reading_date <= $${queryParams.length}`;
      }
    }

    if (slot && ALLOWED_SLOTS.includes(slot)) {
      queryParams.push(slot);
      queryText += ` AND slot = $${queryParams.length}`;
    }

    // Default sorting by date descending, slot sequence
    queryText += `
      ORDER BY reading_date DESC,
      CASE slot
        WHEN 'Morning (fasting)' THEN 1
        WHEN 'After breakfast' THEN 2
        WHEN 'After lunch' THEN 3
        WHEN 'After dinner' THEN 4
        ELSE 5
      END ASC
    `;

    // Pagination bonus support
    if (page || limit) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, parseInt(limit, 10) || 20);
      const offset = (pageNum - 1) * limitNum;

      // Count total matching
      let countText = `
        SELECT COUNT(*)::int as total
        FROM readings
        WHERE user_id = $1
      `;
      const countParams = [userId];

      if (date) {
        countParams.push(date);
        countText += ` AND reading_date = $${countParams.length}`;
      } else {
        if (startDate) {
          countParams.push(startDate);
          countText += ` AND reading_date >= $${countParams.length}`;
        }
        if (endDate) {
          countParams.push(endDate);
          countText += ` AND reading_date <= $${countParams.length}`;
        }
      }

      const totalResult = await query(countText, countParams);
      const total = totalResult.rows[0].total;

      queryParams.push(limitNum, offset);
      queryText += ` LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`;

      const result = await query(queryText, queryParams);

      return res.json({
        readings: result.rows,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum)
        }
      });
    }

    const result = await query(queryText, queryParams);
    res.json({ readings: result.rows });
  } catch (error) {
    console.error('Error fetching readings:', error);
    res.status(500).json({ error: 'Server error while fetching readings.' });
  }
}

// GET /api/readings/:id
async function getReadingById(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await query(
      `SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at, updated_at
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    res.json({ reading: result.rows[0] });
  } catch (error) {
    console.error('Error fetching reading by id:', error);
    res.status(500).json({ error: 'Server error while fetching reading.' });
  }
}

// PUT /api/readings/:id
async function updateReading(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Check reading exists and belongs to user
    const existing = await query(
      'SELECT id, TO_CHAR(reading_date, ' + "'YYYY-MM-DD'" + ') as date, slot, value FROM readings WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const currentReading = existing.rows[0];
    const validation = validateReadingInput({
      date: req.body.date || currentReading.date,
      slot: req.body.slot || currentReading.slot,
      value: req.body.value !== undefined ? req.body.value : currentReading.value
    });

    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const { cleanDate, cleanSlot, numericValue } = validation;

    // If date changed, check 4 readings per day limit on target date
    if (cleanDate !== currentReading.date) {
      const targetCountResult = await query(
        'SELECT COUNT(*)::int as count FROM readings WHERE user_id = $1 AND reading_date = $2',
        [userId, cleanDate]
      );
      if (targetCountResult.rows[0].count >= 4) {
        return res.status(400).json({ error: 'You can add only 4 readings per day.' });
      }
    }

    // Check slot duplicate on target date (excluding current reading)
    const slotCheck = await query(
      'SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id != $4',
      [userId, cleanDate, cleanSlot, id]
    );

    if (slotCheck.rows.length > 0) {
      return res.status(400).json({ error: getDuplicateSlotErrorMessage(cleanSlot) });
    }

    const updateResult = await query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at, updated_at`,
      [cleanDate, cleanSlot, numericValue, id, userId]
    );

    res.json({
      message: 'Reading updated successfully.',
      reading: updateResult.rows[0]
    });
  } catch (error) {
    console.error('Error updating reading:', error);
    res.status(500).json({ error: 'Server error while updating reading.' });
  }
}

// DELETE /api/readings/:id
async function deleteReading(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    res.json({ message: 'Reading deleted successfully.', id });
  } catch (error) {
    console.error('Error deleting reading:', error);
    res.status(500).json({ error: 'Server error while deleting reading.' });
  }
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
  ALLOWED_SLOTS,
  validateReadingInput,
  getDuplicateSlotErrorMessage
};
