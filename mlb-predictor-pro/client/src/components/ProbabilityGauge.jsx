export default function ProbabilityGauge({ probability }) {
  const pct = Math.round((probability || 0) * 100);
  const angle = (pct / 100) * 180;
  const radius = 70;
  const cx = 100, cy = 100;

  function polarToXY(deg) {
    const rad = ((deg - 180) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  }

  const start = polarToXY(0);
  const end = polarToXY(angle);
  const large = angle > 90 ? 1 : 0;

  const color = pct > 70 ? '#10b981' : pct > 50 ? '#f59e0b' : '#ef4444';

  return (
    <svg viewBox="0 0 200 120" style={{ width: '200px', height: '120px' }}>
      <path
        d={`M ${polarToXY(0).x} ${polarToXY(0).y} A ${radius} ${radius} 0 1 1 ${polarToXY(180).x} ${polarToXY(180).y}`}
        fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round"
      />
      {pct > 0 && (
        <path
          d={`M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 1 ${end.x} ${end.y}`}
          fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
        />
      )}
      <text x={cx} y={cy - 4} textAnchor="middle" fill={color} fontSize="28" fontWeight="bold">{pct}%</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fill="#94a3b8" fontSize="11">probabilidad</text>
    </svg>
  );
}
