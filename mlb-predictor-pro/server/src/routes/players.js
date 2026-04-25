const express = require('express');
const router = express.Router();
const mlbApiService = require('../services/mlbApiService');

// GET /api/players/:id/stats
router.get('/:id/stats', async (req, res) => {
  try {
    const data = await mlbApiService.getPlayerStats(req.params.id);
    if (!data) return res.status(404).json({ error: 'Player stats not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch player stats', details: err.message });
  }
});

// GET /api/players/leaders?season=2025&group=hitting&categories=battingAverage,homeRuns,rbi,onBasePlusSlugging
// Returns official MLB stat leaders (same data as mlb.com/stats)
router.get('/leaders', async (req, res) => {
  try {
    const season = req.query.season || (new Date().getFullYear() - 1); // default: last full season
    const group = req.query.group || 'hitting'; // hitting | pitching
    const categories = req.query.categories ||
      (group === 'pitching'
        ? 'earnedRunAverage,strikeouts,wins,whip'
        : 'battingAverage,homeRuns,rbi,onBasePlusSlugging');
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const data = await mlbApiService.getLeaders({ season, categories, limit, statGroup: group });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch leaders', details: err.message });
  }
});

module.exports = router;
