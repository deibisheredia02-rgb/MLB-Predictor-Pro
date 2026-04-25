import ProbabilityGauge from './ProbabilityGauge';
import RiskBadge from './RiskBadge';

export default function PredictionResult({ result, module }) {
  if (!result) return null;

  const prob = parseFloat(result.probabilidad) / 100 || parseFloat(result.probabilidad_local) / 100;

  return (
    <div style={{ background: '#1a2235', borderRadius: '16px', padding: '24px', marginTop: '24px' }}>
      <h3 style={{ color: '#f1f5f9', marginBottom: '16px', textAlign: 'center' }}>Resultado de Predicción</h3>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
        <ProbabilityGauge probability={prob} />
      </div>

      {result.riesgo && (
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <RiskBadge risk={result.riesgo} />
          {result.confianza && <span style={{ color: '#94a3b8', marginLeft: '12px', fontSize: '0.85rem' }}>Confianza: {result.confianza}</span>}
        </div>
      )}

      {result.factores_clave?.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Factores Clave</div>
          {result.factores_clave.map((f, i) => (
            <div key={i} style={{ color: '#f1f5f9', fontSize: '0.9rem', padding: '4px 0', borderBottom: '1px solid #1e293b' }}>• {f}</div>
          ))}
        </div>
      )}

      <div style={{ marginTop: '16px' }}>
        <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>JSON Output</div>
        <pre style={{ background: '#0a0e1a', borderRadius: '8px', padding: '12px', overflow: 'auto', fontSize: '0.75rem', color: '#10b981', maxHeight: '200px' }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>

      <div style={{ marginTop: '16px', padding: '12px', background: '#111827', borderRadius: '8px', fontSize: '0.75rem', color: '#64748b' }}>
        ⚠️ Predicciones basadas en datos históricos. BABIP, clima y factores intangibles no están incluidos. Máximo 85% de confianza — cualquier claim mayor es deshonesto.
      </div>
    </div>
  );
}
