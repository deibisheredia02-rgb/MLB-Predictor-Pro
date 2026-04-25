const express = require('express');
const router = express.Router();
const mlbApiService = require('../services/mlbApiService');

// GET /api/schedule?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  const { date } = req.query;
  if (!date) {
    const today = new Date().toISOString().split('T')[0];
    req.query.date = today;
  }
  try {
    const data = await mlbApiService.getSchedule(req.query.date);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch schedule', details: err.message });
  }
});

module.exports = router;
