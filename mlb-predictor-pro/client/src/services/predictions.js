// Client-side prediction engine (mirrors server logic for offline use)
export function calculateHitProbability(batterStats, pitcherStats, contextFactors = {}) {
  if (!batterStats) return { probability: 0, confidence: 0, factors: [], risk: 'N/A' };

  const factors = [];
  let baseProb = 0.245;
  let adjustments = 0;
  let confidence = 50;

  const avg = parseFloat(batterStats.avg) || 0.245;
  adjustments += (avg - 0.245) * 0.25;
  if (avg > 0.280) factors.push(`Promedio alto: .${(avg * 1000).toFixed(0)}`);
  if (avg < 0.220) factors.push(`Promedio bajo: .${(avg * 1000).toFixed(0)}`);

  const obp = parseFloat(batterStats.obp) || 0.320;
  adjustments += (obp - 0.320) * 0.15;
  if (obp > 0.370) factors.push(`OBP elite: .${(obp * 1000).toFixed(0)}`);

  const slg = parseFloat(batterStats.slg) || 0.400;
  adjustments += (slg - 0.400) * 0.10;

  const ops = parseFloat(batterStats.ops) || 0.720;
  if (ops > 0.850) { adjustments += 0.02; confidence += 5; factors.push(`OPS elite: ${ops.toFixed(3)}`); }

  if (pitcherStats) {
    const era = parseFloat(pitcherStats.era) || 4.0;
    adjustments += (era - 4.0) * 0.005;
    if (era > 4.5) factors.push(`ERA alta del lanzador: ${era.toFixed(2)}`);
    const whip = parseFloat(pitcherStats.whip) || 1.3;
    if (whip > 1.4) { adjustments += 0.015; factors.push(`WHIP alto: ${whip.toFixed(2)}`); }
  }

  if (contextFactors.isHome) { adjustments += 0.012; factors.push('Ventaja de local'); }

  const so = parseInt(batterStats.strikeOuts) || 0;
  const ab = parseInt(batterStats.atBats) || 1;
  const kRate = so / ab;
  if (kRate > 0.28) { adjustments -= 0.025; factors.push(`K% alto: ${(kRate * 100).toFixed(1)}%`); }

  const games = parseInt(batterStats.gamesPlayed) || 1;
  if (games > 100) confidence += 15;
  else if (games > 50) confidence += 8;
  else confidence -= 10;
  confidence = Math.min(85, Math.max(25, confidence));

  const probPerAB = Math.max(0.10, Math.min(0.85, baseProb + adjustments));
  const probability = 1 - Math.pow(1 - probPerAB, 4);

  let risk = 'Medio';
  if (probability > 0.80) risk = 'Alto (Favorable)';
  else if (probability > 0.70) risk = 'Moderado-Alto';
  else if (probability < 0.50) risk = 'Bajo (Desfavorable)';

  return { probability, confidence, risk, factors: factors.length > 0 ? factors : ['Datos insuficientes'] };
}
