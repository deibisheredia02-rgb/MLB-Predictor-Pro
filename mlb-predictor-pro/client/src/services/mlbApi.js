const API_BASE = '/api';

export async function fetchRoster(teamId) {
  const res = await fetch(`${API_BASE}/teams/${teamId}/roster`);
  if (!res.ok) throw new Error('Failed to fetch roster');
  return res.json();
}

export async function fetchSchedule(date) {
  const res = await fetch(`${API_BASE}/schedule?date=${date}`);
  if (!res.ok) throw new Error('Failed to fetch schedule');
  return res.json();
}

export async function fetchPlayerStats(playerId) {
  const res = await fetch(`${API_BASE}/players/${playerId}/stats`);
  if (!res.ok) throw new Error('Failed to fetch player stats');
  return res.json();
}

export async function fetchTeamStats(teamId) {
  const res = await fetch(`${API_BASE}/teams/${teamId}/stats`);
  if (!res.ok) throw new Error('Failed to fetch team stats');
  return res.json();
}

export async function postPrediction(payload) {
  const res = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to get prediction');
  return res.json();
}
