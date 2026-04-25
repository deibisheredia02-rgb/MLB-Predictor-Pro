export default function BatterSelector({ roster, value, onChange }) {
  if (!roster) return null;

  return (
    <div>
      <label style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'block', marginBottom: '6px' }}>
        Bateador
      </label>
      <select
        value={value || ''}
        onChange={e => onChange(Number(e.target.value))}
        style={{
          padding: '10px 12px',
          background: '#1a2235',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          color: '#f1f5f9',
          fontSize: '0.9rem',
          width: '100%',
        }}
      >
        <option value="">— Seleccionar bateador —</option>
        {roster.fielders.map(p => (
          <option key={p.person.id} value={p.person.id}>
            #{p.jerseyNumber || '—'} {p.person.fullName} ({p.position?.abbreviation})
          </option>
        ))}
      </select>
    </div>
  );
}
