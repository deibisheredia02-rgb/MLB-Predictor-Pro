const axios = require('axios');
const cacheService = require('./cacheService');

const BASE_URL = 'https://statsapi.mlb.com/api/v1';
const CURRENT_YEAR = new Date().getFullYear();
const PREV_YEAR = CURRENT_YEAR - 1;

// Minimum games needed to trust current season stats
const MIN_SEASON_GAMES = 20;

async function mlbGet(endpoint, ttl = 1800) {
  const cacheKey = `mlb:${endpoint}`;
  const cached = cacheService.get(cacheKey);
  if (cached) return cached;

  const response = await axios.get(`${BASE_URL}${endpoint}`, {
    headers: { 'User-Agent': 'MLB-Predictor-Pro/1.0' },
    timeout: 15000,
  });

  cacheService.set(cacheKey, response.data, ttl);
  return response.data;
}

async function getTeams() {
  return mlbGet('/teams?sportId=1&activeStatus=Yes', 3600);
}

async function getRoster(teamId) {
  const seasons = [CURRENT_YEAR, PREV_YEAR];
  const rosterTypes = ['active', 'fullSeason', '40Man'];

  for (const season of seasons) {
    for (const rType of rosterTypes) {
      try {
        const data = await mlbGet(`/teams/${teamId}/roster?rosterType=${rType}&season=${season}`, 3600);
        if (data?.roster?.length) return data;
      } catch (e) {
        continue;
      }
    }
  }

  return mlbGet(`/teams/${teamId}/roster`, 3600);
}

async function getSchedule(date) {
  return mlbGet(`/schedule?sportId=1&date=${date}&hydrate=probablePitcher`, 300);
}

/**
 * Fetch enriched player stats:
 * - Current season (2026) stats
 * - Previous season (2025) full stats
 * - Career stats
 * Returns the raw API response from whichever season has reliable data,
 * augmented with a `bestStats` field for the prediction engine.
 */
async function getPlayerStats(playerId) {
  // Fetch current season (includes career in same call)
  let currentData = null;
  let prevData = null;

  try {
    currentData = await mlbGet(
      `/people/${playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=${CURRENT_YEAR})`,
      1800
    );
  } catch (e) { /* continue */ }

  // Always fetch 2025 full season for enrichment
  try {
    prevData = await mlbGet(
      `/people/${playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=${PREV_YEAR})`,
      3600
    );
  } catch (e) { /* continue */ }

  if (!currentData && !prevData) return null;

  // Pick the base response (prefer current so player name/info is fresh)
  const base = currentData || prevData;

  // Extract stat groups from both years
  const currentStats = extractStatGroups(currentData);
  const prevStats = extractStatGroups(prevData);

  // Attach enriched best stats to the response object
  base._enriched = {
    hitting: pickBestStats(currentStats.hitting, prevStats.hitting),
    pitching: pickBestStats(currentStats.pitching, prevStats.pitching, true),
    career: {
      hitting: currentStats.careerHitting || prevStats.careerHitting,
      pitching: currentStats.careerPitching || prevStats.careerPitching,
    },
    sourceSeason: null, // filled by pickBestStats below
  };

  return base;
}

function extractStatGroups(data) {
  if (!data) return {};
  const stats = data?.people?.[0]?.stats || [];

  return {
    hitting: stats.find(s => s.group?.displayName === 'hitting' && s.type?.displayName === 'season')?.splits?.[0]?.stat || null,
    pitching: stats.find(s => s.group?.displayName === 'pitching' && s.type?.displayName === 'season')?.splits?.[0]?.stat || null,
    careerHitting: stats.find(s => s.group?.displayName === 'hitting' && s.type?.displayName === 'career')?.splits?.[0]?.stat || null,
    careerPitching: stats.find(s => s.group?.displayName === 'pitching' && s.type?.displayName === 'career')?.splits?.[0]?.stat || null,
  };
}

/**
 * Pick the most reliable stats available.
 * Priority: 2026 (if >= MIN_SEASON_GAMES) > 2025 > career
 */
function pickBestStats(currentSeason, prevSeason, isPitcher = false) {
  const currentGames = parseInt(currentSeason?.gamesPlayed || currentSeason?.gamesStarted || 0);
  const prevGames = parseInt(prevSeason?.gamesPlayed || prevSeason?.gamesStarted || 0);

  if (currentGames >= MIN_SEASON_GAMES) {
    return { stats: currentSeason, source: `${CURRENT_YEAR} season (${currentGames} G)` };
  }

  if (prevGames >= MIN_SEASON_GAMES) {
    return { stats: prevSeason, source: `${PREV_YEAR} season (${prevGames} G)` };
  }

  // Last resort: use whatever has more games
  if (currentGames > 0 || prevGames > 0) {
    return currentGames >= prevGames
      ? { stats: currentSeason, source: `${CURRENT_YEAR} season (limited: ${currentGames} G)` }
      : { stats: prevSeason, source: `${PREV_YEAR} season (${prevGames} G)` };
  }

  return { stats: null, source: 'no stats available' };
}

async function getTeamStats(teamId) {
  for (const season of [CURRENT_YEAR, PREV_YEAR]) {
    try {
      const data = await mlbGet(
        `/teams/${teamId}/stats?stats=season&group=hitting&season=${season}`,
        1800
      );
      if (data?.stats?.[0]?.splits?.length) return data;
    } catch (e) {
      continue;
    }
  }
  return null;
}

/**
 * Fetch official MLB stat leaders — same data shown on mlb.com/stats
 * @param {object} opts - { season, categories (comma-separated), limit }
 */
async function getLeaders({ season, categories, limit = 10, statGroup = 'hitting' }) {
  // playerPool=Qualified ensures minimum plate appearances (same as mlb.com/stats filter)
  const endpoint = `/stats/leaders?leaderCategories=${categories}&season=${season}&sportId=1&limit=${limit}&statGroup=${statGroup}&playerPool=Qualified`;
  const data = await mlbGet(endpoint, 1800);

  if (!data?.leagueLeaders) return { leaders: [] };

  // Normalize into a clean structure grouped by category
  const result = {};
  for (const cat of data.leagueLeaders) {
    const key = cat.leaderCategory;
    result[key] = (cat.leaders || []).map(l => ({
      rank: l.rank,
      playerId: l.person?.id,
      playerName: l.person?.fullName,
      team: l.team?.name,
      teamId: l.team?.id,
      value: l.value,
    }));
  }

  return { season, categories, leaders: result };
}

module.exports = { getTeams, getRoster, getSchedule, getPlayerStats, getTeamStats, getLeaders };
