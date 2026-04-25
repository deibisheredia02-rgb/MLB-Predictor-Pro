export default function ModuleSelector({ active, onSelect }) {
  const modules = [
    { id: 'hits', icon: '⚾', label: 'Hits', desc: 'Predicción de al menos 1 hit' },
    { id: 'wins', icon: '🏆', label: 'Ganados', desc: '¿Quién gana el juego?' },
    { id: 'hr', icon: '💥', label: 'Jonrones', desc: 'Probabilidad de Home Run' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
      {modules.map(m => (
        <button
          key={m.id}
          onClick={() => onSelect(m.id)}
          style={{
            padding: '16px 12px',
            background: active === m.id ? '#3b82f6' : '#1a2235',
            border: `2px solid ${active === m.id ? '#3b82f6' : '#1e293b'}`,
            borderRadius: '12px',
            color: '#f1f5f9',
            cursor: 'pointer',
            textAlign: 'center',
            transition: 'all 0.2s',
          }}
        >
          <div style={{ fontSize: '2rem', marginBottom: '4px' }}>{m.icon}</div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>{m.label}</div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>{m.desc}</div>
        </button>
      ))}
    </div>
  );
}
