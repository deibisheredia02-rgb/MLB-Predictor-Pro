import { useState } from 'react';
import { MLB_TEAMS } from '../data/teams';

const selectStyle = {
  padding: '10px 12px',
  background: '#1a2235',
  border: '1px solid #1e293b',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '0.9rem',
  width: '100%',
};

export default function TeamSelector({ label, value, onChange }) {
  const [selectedLeague, setSelectedLeague] = useState('');
  const [selectedDiv, setSelectedDiv] = useState('');

  const leagues = Object.keys(MLB_TEAMS);
  const divisions = selectedLeague ? Object.keys(MLB_TEAMS[selectedLeague]) : [];
  const teams = selectedLeague && selectedDiv ? MLB_TEAMS[selectedLeague][selectedDiv] : [];

  function handleTeam(teamId) {
    onChange(Number(teamId));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{label}</label>
      <select
        value={selectedLeague}
        onChange={e => { setSelectedLeague(e.target.value); setSelectedDiv(''); onChange(null); }}
        style={selectStyle}
      >
        <option value="">— Liga —</option>
        {leagues.map(l => <option key={l} value={l}>{l}</option>)}
      </select>
      {selectedLeague && (
        <select
          value={selectedDiv}
          onChange={e => { setSelectedDiv(e.target.value); onChange(null); }}
          style={selectStyle}
        >
          <option value="">— División —</option>
          {divisions.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      )}
      {selectedDiv && (
        <select
          value={value || ''}
          onChange={e => handleTeam(e.target.value)}
          style={selectStyle}
        >
          <option value="">— Equipo —</option>
          {teams.map(t => <option key={t.id} value={t.id}>{t.abbr} — {t.name}</option>)}
        </select>
      )}
    </div>
  );
}
