import { useState, useEffect } from 'react';
import { fetchRoster } from '../services/mlbApi';

export function useRoster(teamId) {
  const [roster, setRoster] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!teamId) { setRoster(null); return; }
    setLoading(true);
    setError(null);
    fetchRoster(teamId)
      .then(data => {
        const rosterList = data?.roster || [];
        const pitchers = rosterList.filter(p => p.position?.type === 'Pitcher');
        const fielders = rosterList.filter(p => p.position?.type !== 'Pitcher');
        setRoster({ pitchers, fielders, all: rosterList });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [teamId]);

  return { roster, loading, error };
}
