const express = require('express');
const router = express.Router();
const mlbApiService = require('../services/mlbApiService');

// GET /api/teams
router.get('/', async (req, res) => {
  try {
    const data = await mlbApiService.getTeams();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teams', details: err.message });
  }
});

// GET /api/teams/:id/roster
router.get('/:id/roster', async (req, res) => {
  try {
    const data = await mlbApiService.getRoster(req.params.id);
    if (!data) return res.status(404).json({ error: 'Roster not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch roster', details: err.message });
  }
});

// GET /api/teams/:id/stats
router.get('/:id/stats', async (req, res) => {
  try {
    const data = await mlbApiService.getTeamStats(req.params.id);
    if (!data) return res.status(404).json({ error: 'Team stats not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch team stats', details: err.message });
  }
});

module.exports = router;
