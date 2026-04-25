const express = require('express');
const router = express.Router();
const mlbApiService = require('../services/mlbApiService');
const { calculateHitProbability, calculateWinProbability, calculateHRProbability } = require('../services/predictionEngine');

// POST /api/predict
router.post('/', async (req, res) => {
  const { type, batterId, pitcherId, homeTeamId, awayTeamId, isHome, date } = req.body;

  try {
    if (type === 'hits' || type === 'hr') {
      if (!batterId || !pitcherId) {
        return res.status(400).json({ error: 'batterId and pitcherId required' });
      }

      const [batterData, pitcherData] = await Promise.all([
        mlbApiService.getPlayerStats(batterId),
        mlbApiService.getPlayerStats(pitcherId),
      ]);

      // Use enriched best-available stats (2026 if >= 20G, otherwise 2025, then career)
      const batterStats = batterData?._enriched?.hitting?.stats;
      const batterSource = batterData?._enriched?.hitting?.source || 'sin datos';
      const pitcherStats = pitcherData?._enriched?.pitching?.stats;
      const pitcherSource = pitcherData?._enriched?.pitching?.source || 'sin datos';

      const batterInfo = batterData?.people?.[0];
      const pitcherInfo = pitcherData?.people?.[0];

      let result;
      if (type === 'hits') {
        result = calculateHitProbability(batterStats, pitcherStats, { isHome });
      } else {
        result = calculateHRProbability(batterStats, pitcherStats);
      }

      return res.json({
        type,
        jugador: batterInfo?.fullName,
        id_jugador: String(batterId),
        lanzador: pitcherInfo?.fullName,
        fecha: date || new Date().toISOString().split('T')[0],
        probabilidad: `${Math.round(result.probability * 100)}%`,
        confianza: result.confidence ? `${result.confidence}%` : null,
        riesgo: result.risk || null,
        factores_clave: result.factors,
        fuente_datos: {
          bateador: batterSource,
          lanzador: pitcherSource,
        },
        estadisticas_usadas: {
          bateador: batterStats ? {
            avg: batterStats.avg, obp: batterStats.obp,
            slg: batterStats.slg, ops: batterStats.ops,
            hr: batterStats.homeRuns, ab: batterStats.atBats,
            juegos: batterStats.gamesPlayed,
          } : null,
          lanzador: pitcherStats ? {
            era: pitcherStats.era, whip: pitcherStats.whip,
            k9: pitcherStats.strikeoutsPer9Inn,
            juegos: pitcherStats.gamesPlayed || pitcherStats.gamesStarted,
          } : null
        }
      });
    }

    if (type === 'wins') {
      if (!homeTeamId || !awayTeamId) {
        return res.status(400).json({ error: 'homeTeamId and awayTeamId required' });
      }

      const [homeData, awayData] = await Promise.all([
        mlbApiService.getTeamStats(homeTeamId),
        mlbApiService.getTeamStats(awayTeamId),
      ]);

      const homeStats = homeData?.stats?.[0]?.splits?.[0]?.stat;
      const awayStats = awayData?.stats?.[0]?.splits?.[0]?.stat;

      const result = calculateWinProbability(homeStats, awayStats);
      if (!result) return res.status(422).json({ error: 'Insufficient data for win prediction' });

      return res.json({
        type,
        fecha: date || new Date().toISOString().split('T')[0],
        probabilidad_local: `${Math.round(result.homeWin * 100)}%`,
        probabilidad_visitante: `${Math.round(result.awayWin * 100)}%`,
        factores_clave: result.factors,
      });
    }

    return res.status(400).json({ error: 'Invalid prediction type. Use: hits, hr, wins' });
  } catch (err) {
    res.status(500).json({ error: 'Prediction failed', details: err.message });
  }
});

module.exports = router;
