function calculateHitProbability(batterStats, pitcherStats, contextFactors = {}) {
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
  if (slg > 0.500) factors.push(`Slugging potente: .${(slg * 1000).toFixed(0)}`);

  const hits = parseInt(batterStats.hits) || 0;
  const games = parseInt(batterStats.gamesPlayed) || 1;
  const hpg = hits / games;
  if (hpg > 1.2) { adjustments += 0.03; factors.push(`${hpg.toFixed(1)} hits/juego`); }

  if (pitcherStats) {
    const era = parseFloat(pitcherStats.era) || 4.00;
    adjustments += (era - 4.00) * 0.005;
    if (era > 4.50) factors.push(`ERA alta del lanzador: ${era.toFixed(2)}`);
    if (era < 3.00) factors.push(`Lanzador dominante ERA: ${era.toFixed(2)}`);

    const whip = parseFloat(pitcherStats.whip) || 1.30;
    if (whip > 1.40) { adjustments += 0.015; factors.push(`WHIP alto: ${whip.toFixed(2)}`); }
    if (whip < 1.00) { adjustments -= 0.02; factors.push(`WHIP bajo: ${whip.toFixed(2)}`); }

    const kPer9 = parseFloat(pitcherStats.strikeoutsPer9Inn) || 8.0;
    if (kPer9 > 10) { adjustments -= 0.02; factors.push(`Alto K/9: ${kPer9.toFixed(1)}`); }

    const ip = parseFloat(pitcherStats.inningsPitched) || 0;
    if (ip > 0) {
      const hitsAllowed = parseInt(pitcherStats.hits) || 0;
      const hPer9 = (hitsAllowed / ip) * 9;
      if (hPer9 > 9) { adjustments += 0.015; factors.push(`Permite ${hPer9.toFixed(1)} hits/9`); }
    }
  }

  if (contextFactors.isHome) { adjustments += 0.012; factors.push('Ventaja de local (+1.2%)'); }

  const so = parseInt(batterStats.strikeOuts) || 0;
  const ab = parseInt(batterStats.atBats) || 1;
  const kRate = so / ab;
  if (kRate > 0.28) { adjustments -= 0.025; factors.push(`K% alto: ${(kRate * 100).toFixed(1)}%`); }
  if (kRate < 0.15) { adjustments += 0.02; factors.push(`Excelente contacto K%: ${(kRate * 100).toFixed(1)}%`); }

  const ops = parseFloat(batterStats.ops) || 0.720;
  if (ops > 0.850) { adjustments += 0.02; factors.push(`OPS elite: ${ops.toFixed(3)}`); confidence += 5; }

  const probPerAB = Math.max(0.10, Math.min(0.85, baseProb + adjustments));
  const probability = 1 - Math.pow(1 - probPerAB, 4);

  if (games > 100) confidence += 15;
  else if (games > 50) confidence += 8;
  else confidence -= 10;
  confidence = Math.min(85, Math.max(25, confidence));

  let risk = 'Medio';
  if (probability > 0.80) risk = 'Alto (Favorable)';
  else if (probability > 0.70) risk = 'Moderado-Alto';
  else if (probability < 0.50) risk = 'Bajo (Desfavorable)';

  return {
    probability,
    probPerAB,
    confidence,
    risk,
    factors: factors.length > 0 ? factors : ['Datos insuficientes'],
    stats: { avg, obp, slg, ops, kRate, hpg, games }
  };
}

function calculateWinProbability(homeTeamStats, awayTeamStats) {
  if (!homeTeamStats || !awayTeamStats) return null;
  const factors = [];
  let homeProb = 0.54;

  const hG = parseInt(homeTeamStats.gamesPlayed) || 1;
  const aG = parseInt(awayTeamStats.gamesPlayed) || 1;
  const hRPG = (parseFloat(homeTeamStats.runs) || 0) / hG;
  const aRPG = (parseFloat(awayTeamStats.runs) || 0) / aG;

  if (hRPG > aRPG) {
    homeProb += Math.min(0.08, (hRPG - aRPG) * 0.015);
    factors.push(`Local anota más: ${hRPG.toFixed(1)} vs ${aRPG.toFixed(1)} C/J`);
  } else {
    homeProb -= Math.min(0.08, (aRPG - hRPG) * 0.015);
    factors.push(`Visitante anota más: ${aRPG.toFixed(1)} vs ${hRPG.toFixed(1)} C/J`);
  }

  const hOPS = parseFloat(homeTeamStats.ops) || 0.720;
  const aOPS = parseFloat(awayTeamStats.ops) || 0.720;
  if (hOPS > aOPS) {
    homeProb += (hOPS - aOPS) * 0.1;
    factors.push(`OPS local superior: ${hOPS.toFixed(3)} vs ${aOPS.toFixed(3)}`);
  } else {
    homeProb -= (aOPS - hOPS) * 0.1;
    factors.push(`OPS visitante superior: ${aOPS.toFixed(3)} vs ${hOPS.toFixed(3)}`);
  }

  homeProb = Math.max(0.30, Math.min(0.75, homeProb));
  return { homeWin: homeProb, awayWin: 1 - homeProb, factors };
}

function calculateHRProbability(batterStats, pitcherStats) {
  if (!batterStats) return { probability: 0, factors: [] };
  const factors = [];
  const hr = parseInt(batterStats.homeRuns) || 0;
  const ab = parseInt(batterStats.atBats) || 1;
  let prob = (hr / ab) * 4;

  if (pitcherStats) {
    const era = parseFloat(pitcherStats.era) || 4.0;
    if (era > 4.5) { prob *= 1.15; factors.push(`ERA alta del lanzador (${era.toFixed(2)})`); }
    const ip = parseFloat(pitcherStats.inningsPitched) || 1;
    const hrAllowed = parseInt(pitcherStats.homeRuns) || 0;
    const hrPer9 = (hrAllowed / ip) * 9;
    if (hrPer9 > 1.3) { prob *= 1.10; factors.push(`Permite ${hrPer9.toFixed(1)} HR/9`); }
  }

  if (hr > 20) factors.push(`${hr} HR en la temporada`);
  const slg = parseFloat(batterStats.slg) || 0.400;
  if (slg > 0.500) factors.push(`Slugging de poder: .${(slg * 1000).toFixed(0)}`);

  return {
    probability: Math.min(0.40, prob),
    factors: factors.length > 0 ? factors : ['Muestra limitada']
  };
}

module.exports = { calculateHitProbability, calculateWinProbability, calculateHRProbability };
