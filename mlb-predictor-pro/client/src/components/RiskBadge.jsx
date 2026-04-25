export default function RiskBadge({ risk }) {
  const colors = {
    'Alto (Favorable)': { bg: '#064e3b', color: '#10b981', border: '#10b981' },
    'Moderado-Alto': { bg: '#451a03', color: '#f97316', border: '#f97316' },
    'Medio': { bg: '#1c1917', color: '#f59e0b', border: '#f59e0b' },
    'Bajo (Desfavorable)': { bg: '#450a0a', color: '#ef4444', border: '#ef4444' },
  };
  const style = colors[risk] || colors['Medio'];

  return (
    <span style={{
      display: 'inline-block',
      padding: '4px 12px',
      borderRadius: '999px',
      background: style.bg,
      color: style.color,
      border: `1px solid ${style.border}`,
      fontSize: '0.8rem',
      fontWeight: 600,
    }}>
      {risk}
    </span>
  );
}
