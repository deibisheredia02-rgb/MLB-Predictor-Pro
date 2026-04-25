import { useState } from 'react';
import { postPrediction } from '../services/mlbApi';

export function usePrediction() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const predict = async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await postPrediction(payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setResult(null); setError(null); };

  return { result, loading, error, predict, reset };
}
