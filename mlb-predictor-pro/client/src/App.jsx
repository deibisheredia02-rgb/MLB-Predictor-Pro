import { useState, useEffect } from 'react';
import ModuleSelector from './components/ModuleSelector';
import TeamSelector from './components/TeamSelector';
import RosterPanel from './components/RosterPanel';
import PitcherSelector from './components/PitcherSelector';
import BatterSelector from './components/BatterSelector';
import PredictionResult from './components/PredictionResult';
import { useRoster } from './hooks/useRoster';
import { usePrediction } from './hooks/usePrediction';
import { fetchSchedule } from './services/mlbApi';

export default function App() {
  const [module, setModule] = useState('hits');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [homeTeamId, setHomeTeamId] = useState(null);
  const [awayTeamId, setAwayTeamId] = useState(null);
  const [homePitcherId, setHomePitcherId] = useState(null);
  const [awayPitcherId, setAwayPitcherId] = useState(null);
  const [batterId, setBatterId] = useState(null);
  const [batterTeam, setBatterTeam] = useState('home');
  const [probablePitchers, setProbablePitchers] = useState({});

  const homeRoster = useRoster(homeTeamId);
  const awayRoster = useRoster(awayTeamId);
  const { result, loading: predLoading, error: predError, predict, reset } = usePrediction();

  // Auto-detect probable pitcher from schedule
  useEffect(() => {
    if (!homeTeamId || !awayTeamId) return;
    fetchSchedule(date).then(data => {
      const games = data?.dates?.[0]?.games || [];
      const game = games.find(g => {
        const h = g.teams?.home?.team?.id;
        const a = g.teams?.away?.team?.id;
        return (h === homeTeamId && a === awayTeamId) || (h === awayTeamId && a === homeTeamId);
      });
      if (game) {
        const pp = {};
        if (game.teams?.home?.probablePitcher?.id) pp[game.teams.home.team.id] = game.teams.home.probablePitcher.id;
        if (game.teams?.away?.probablePitcher?.id) pp[game.teams.away.team.id] = game.teams.away.probablePitcher.id;
        setProbablePitchers(pp);
        if (pp[homeTeamId]) setHomePitcherId(pp[homeTeamId]);
        if (pp[awayTeamId]) setAwayPitcherId(pp[awayTeamId]);
      }
    }).catch(console.error);
  }, [date, homeTeamId, awayTeamId]);

  async function handlePredict() {
    const pitcherId = batterTeam === 'home' ? awayPitcherId : homePitcherId;
    const payload = {
      type: module,
      batterId: module !== 'wins' ? batterId : undefined,
      pitcherId: module !== 'wins' ? pitcherId : undefined,
      homeTeamId,
      awayTeamId,
      isHome: batterTeam === 'home',
      date,
    };
    await predict(payload);
  }

  function handleReset() {
    setHomeTeamId(null);
    setAwayTeamId(null);
    setHomePitcherId(null);
    setAwayPitcherId(null);
    setBatterId(null);
    setProbablePitchers({});
    reset();
  }

  const canPredict = module === 'wins'
    ? homeTeamId && awayTeamId
    : homeTeamId && awayTeamId && batterId && (homePitcherId || awayPitcherId);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0e1a', color: '#f1f5f9', fontFamily: 'system-ui, sans-serif', padding: '24px 16px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#3b82f6', margin: 0 }}>⚾ MLB Predictor Pro</h1>
          <p style={{ color: '#94a3b8', marginTop: '8px' }}>Análisis Predictivo con Datos en Tiempo Real</p>
        </div>

        {/* Module selector */}
        <ModuleSelector active={module} onSelect={(m) => { setModule(m); reset(); }} />

        {/* Date */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'block', marginBottom: '6px' }}>Fecha del Juego</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={{ padding: '10px 12px', background: '#1a2235', border: '1px solid #1e293b', borderRadius: '8px', color: '#f1f5f9', fontSize: '0.9rem' }}
          />
        </div>

        {/* Team selectors */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
          <div style={{ background: '#111827', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ color: '#10b981', marginBottom: '12px', fontSize: '1rem' }}>🏠 Equipo Local</h3>
            <TeamSelector label="Equipo Local" value={homeTeamId} onChange={id => { setHomeTeamId(id); setHomePitcherId(null); setBatterId(null); reset(); }} />
            <RosterPanel roster={homeRoster.roster} loading={homeRoster.loading} />
            {homeRoster.roster && (
              <PitcherSelector
                roster={homeRoster.roster}
                probablePitcherId={probablePitchers[homeTeamId]}
                value={homePitcherId}
                onChange={setHomePitcherId}
              />
            )}
          </div>
          <div style={{ background: '#111827', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ color: '#f59e0b', marginBottom: '12px', fontSize: '1rem' }}>✈️ Equipo Visitante</h3>
            <TeamSelector label="Equipo Visitante" value={awayTeamId} onChange={id => { setAwayTeamId(id); setAwayPitcherId(null); setBatterId(null); reset(); }} />
            <RosterPanel roster={awayRoster.roster} loading={awayRoster.loading} />
            {awayRoster.roster && (
              <PitcherSelector
                roster={awayRoster.roster}
                probablePitcherId={probablePitchers[awayTeamId]}
                value={awayPitcherId}
                onChange={setAwayPitcherId}
              />
            )}
          </div>
        </div>

        {/* Batter selection (hits/hr modules) */}
        {(module === 'hits' || module === 'hr') && (homeRoster.roster || awayRoster.roster) && (
          <div style={{ background: '#111827', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
            <h3 style={{ color: '#f1f5f9', marginBottom: '12px' }}>Seleccionar Bateador</h3>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
              {['home', 'away'].map(t => (
                <button
                  key={t}
                  onClick={() => { setBatterTeam(t); setBatterId(null); }}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '6px',
                    border: `1px solid ${batterTeam === t ? '#3b82f6' : '#1e293b'}`,
                    background: batterTeam === t ? '#1e3a5f' : '#1a2235',
                    color: batterTeam === t ? '#3b82f6' : '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  {t === 'home' ? '🏠 Local' : '✈️ Visitante'}
                </button>
              ))}
            </div>
            <BatterSelector
              roster={batterTeam === 'home' ? homeRoster.roster : awayRoster.roster}
              value={batterId}
              onChange={setBatterId}
            />
          </div>
        )}

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <button
            onClick={handlePredict}
            disabled={!canPredict || predLoading}
            style={{
              flex: 1,
              padding: '14px',
              background: canPredict && !predLoading ? '#3b82f6' : '#1e293b',
              color: canPredict && !predLoading ? '#fff' : '#475569',
              border: 'none',
              borderRadius: '10px',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: canPredict && !predLoading ? 'pointer' : 'not-allowed',
            }}
          >
            {predLoading ? '⏳ Analizando...' : '🔮 Ver Predicción'}
          </button>
          {result && (
            <button onClick={reset} style={{ padding: '14px 20px', background: '#1a2235', border: '1px solid #1e293b', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer' }}>
              Limpiar
            </button>
          )}
          <button onClick={handleReset} style={{ padding: '14px 20px', background: '#1a2235', border: '1px solid #1e293b', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer' }}>
            Reiniciar Todo
          </button>
        </div>

        {predError && (
          <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: '8px', padding: '12px', color: '#ef4444', marginBottom: '16px' }}>
            Error: {predError}
          </div>
        )}

        <PredictionResult result={result} module={module} />
      </div>
    </div>
  );
}
