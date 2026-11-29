const { query } = require('../config/db');

function calculateStats(readings) {
  if (!readings || readings.length === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0
    };
  }

  const values = readings.map((r) => r.value);
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const sum = values.reduce((acc, v) => acc + v, 0);
  const average = parseFloat((sum / values.length).toFixed(1));

  return {
    highest,
    lowest,
    average,
    count: values.length
  };
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  const dateObj = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
  return dateObj.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// GET /api/reports/daily?date=YYYY-MM-DD
async function getDailyReport(req, res) {
  try {
    const userId = req.user.id;
    const selectedDate = req.query.date || getTodayString();

    const result = await query(
      `SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY
         CASE slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
           ELSE 5
         END ASC`,
      [userId, selectedDate]
    );

    const readings = result.rows;
    const stats = calculateStats(readings);

    res.json({
      type: 'daily',
      selectedDate,
      dateRange: {
        from: selectedDate,
        to: selectedDate,
        display: formatDateDisplay(selectedDate)
      },
      stats,
      readings
    });
  } catch (error) {
    console.error('Error in getDailyReport:', error);
    res.status(500).json({ error: 'Server error while generating daily report.' });
  }
}

// GET /api/reports/month-to-date?date=YYYY-MM-DD
async function getMonthToDateReport(req, res) {
  try {
    const userId = req.user.id;
    const selectedDate = req.query.date || getTodayString();

    const [yearStr, monthStr] = selectedDate.split('-');
    const startDate = `${yearStr}-${monthStr}-01`;
    const endDate = selectedDate;

    const result = await query(
      `SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date ASC,
         CASE slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
           ELSE 5
         END ASC`,
      [userId, startDate, endDate]
    );

    const readings = result.rows;
    const stats = calculateStats(readings);

    // Group by day for chart visualizations
    const dailyMap = {};
    for (const r of readings) {
      if (!dailyMap[r.date]) {
        dailyMap[r.date] = { date: r.date, values: [], displayDate: formatDateDisplay(r.date) };
      }
      dailyMap[r.date].values.push(r.value);
    }

    const chartData = Object.values(dailyMap).map((d) => ({
      date: d.date,
      displayDate: d.displayDate,
      average: parseFloat((d.values.reduce((a, b) => a + b, 0) / d.values.length).toFixed(1)),
      highest: Math.max(...d.values),
      lowest: Math.min(...d.values),
      count: d.values.length
    }));

    res.json({
      type: 'month-to-date',
      selectedDate,
      dateRange: {
        from: startDate,
        to: endDate,
        display: `${formatDateDisplay(startDate)} – ${formatDateDisplay(endDate)}`
      },
      stats,
      readings,
      chartData
    });
  } catch (error) {
    console.error('Error in getMonthToDateReport:', error);
    res.status(500).json({ error: 'Server error while generating month-to-date report.' });
  }
}

// GET /api/reports/monthly?date=YYYY-MM-DD
// Reports the whole previous month relative to selectedDate (as defined in specs)
async function getMonthlyReport(req, res) {
  try {
    const userId = req.user.id;
    const selectedDate = req.query.date || getTodayString();

    const [yearStr, monthStr] = selectedDate.split('-');
    const currentYear = parseInt(yearStr, 10);
    const currentMonth = parseInt(monthStr, 10); // 1 - 12

    // Previous month calculation
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);

    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth() + 1; // 1 - 12
    const daysInPrevMonth = new Date(prevYear, prevMonth, 0).getDate();

    const startDate = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
    const endDate = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(daysInPrevMonth).padStart(2, '0')}`;

    const result = await query(
      `SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') as date, slot, value, created_at
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date ASC,
         CASE slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
           ELSE 5
         END ASC`,
      [userId, startDate, endDate]
    );

    const readings = result.rows;
    const stats = calculateStats(readings);

    // Group by day for chart visualizations
    const dailyMap = {};
    for (const r of readings) {
      if (!dailyMap[r.date]) {
        dailyMap[r.date] = { date: r.date, values: [], displayDate: formatDateDisplay(r.date) };
      }
      dailyMap[r.date].values.push(r.value);
    }

    const chartData = Object.values(dailyMap).map((d) => ({
      date: d.date,
      displayDate: d.displayDate,
      average: parseFloat((d.values.reduce((a, b) => a + b, 0) / d.values.length).toFixed(1)),
      highest: Math.max(...d.values),
      lowest: Math.min(...d.values),
      count: d.values.length
    }));

    res.json({
      type: 'monthly',
      selectedDate,
      dateRange: {
        from: startDate,
        to: endDate,
        display: `${formatDateDisplay(startDate)} – ${formatDateDisplay(endDate)}`
      },
      stats,
      readings,
      chartData
    });
  } catch (error) {
    console.error('Error in getMonthlyReport:', error);
    res.status(500).json({ error: 'Server error while generating monthly report.' });
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  calculateStats,
  formatDateDisplay
};
