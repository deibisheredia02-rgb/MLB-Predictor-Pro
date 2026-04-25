import { useState, useEffect } from 'react';
import { fetchPlayerStats } from '../services/mlbApi';

export function usePlayerStats(playerId) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!playerId) { setStats(null); return; }
    setLoading(true);
    setError(null);
    fetchPlayerStats(playerId)
      .then(data => {
        const person = data?.people?.[0];
        const hittingStats = person?.stats?.find(s => s.group?.displayName === 'hitting')?.splits?.[0]?.stat;
        const pitchingStats = person?.stats?.find(s => s.group?.displayName === 'pitching')?.splits?.[0]?.stat;
        setStats({ person, hittingStats, pitchingStats });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playerId]);

  return { stats, loading, error };
}
