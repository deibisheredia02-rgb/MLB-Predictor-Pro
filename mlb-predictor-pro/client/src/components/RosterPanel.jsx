import { useState } from 'react';

export default function RosterPanel({ roster, loading }) {
  const [showFull, setShowFull] = useState(false);

  if (loading) return <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Cargando roster...</div>;
  if (!roster) return null;

  const { pitchers, fielders } = roster;

  return (
    <div style={{ marginTop: '8px' }}>
      <button
        onClick={() => setShowFull(!showFull)}
        style={{ background: 'none', border: '1px solid #1e293b', color: '#94a3b8', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
      >
        {showFull ? 'Ocultar' : 'Ver'} Roster — {pitchers.length} Lanzadores | {fielders.length} Posición
      </button>
      {showFull && (
        <div style={{ marginTop: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem' }}>
          <div>
            <div style={{ color: '#f59e0b', fontWeight: 600, marginBottom: '4px' }}>⚾ Lanzadores ({pitchers.length})</div>
            {pitchers.map(p => (
              <div key={p.person.id} style={{ color: '#94a3b8', padding: '2px 0' }}>
                #{p.jerseyNumber || '—'} {p.person.fullName}
              </div>
            ))}
          </div>
          <div>
            <div style={{ color: '#10b981', fontWeight: 600, marginBottom: '4px' }}>🏃 Posición ({fielders.length})</div>
            {fielders.map(p => (
              <div key={p.person.id} style={{ color: '#94a3b8', padding: '2px 0' }}>
                #{p.jerseyNumber || '—'} {p.person.fullName} ({p.position?.abbreviation})
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
