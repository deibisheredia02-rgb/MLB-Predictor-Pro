import { useState, useEffect, useCallback, useRef } from "react";

// ============================================
// MLB PREDICTIVE ANALYTICS APP v2
// Full roster: Pitchers + Position Players
// ============================================

const MLB_API = "https://statsapi.mlb.com/api/v1";
const CURRENT_YEAR = new Date().getFullYear(); // 2026

const MLB_TEAMS = {
  "Liga Americana": {
    "Este": [
      { id: 147, name: "New York Yankees", abbr: "NYY" },
      { id: 139, name: "Tampa Bay Rays", abbr: "TB" },
      { id: 141, name: "Toronto Blue Jays", abbr: "TOR" },
      { id: 110, name: "Baltimore Orioles", abbr: "BAL" },
      { id: 111, name: "Boston Red Sox", abbr: "BOS" },
    ],
    "Central": [
      { id: 114, name: "Cleveland Guardians", abbr: "CLE" },
      { id: 142, name: "Minnesota Twins", abbr: "MIN" },
      { id: 118, name: "Kansas City Royals", abbr: "KC" },
      { id: 116, name: "Detroit Tigers", abbr: "DET" },
      { id: 145, name: "Chicago White Sox", abbr: "CWS" },
    ],
    "Oeste": [
      { id: 117, name: "Houston Astros", abbr: "HOU" },
      { id: 133, name: "Oakland Athletics", abbr: "OAK" },
      { id: 136, name: "Seattle Mariners", abbr: "SEA" },
      { id: 108, name: "Los Angeles Angels", abbr: "LAA" },
      { id: 140, name: "Texas Rangers", abbr: "TEX" },
    ],
  },
  "Liga Nacional": {
    "Este": [
      { id: 121, name: "New York Mets", abbr: "NYM" },
      { id: 143, name: "Philadelphia Phillies", abbr: "PHI" },
      { id: 144, name: "Atlanta Braves", abbr: "ATL" },
      { id: 146, name: "Miami Marlins", abbr: "MIA" },
      { id: 120, name: "Washington Nationals", abbr: "WSH" },
    ],
    "Central": [
      { id: 158, name: "Milwaukee Brewers", abbr: "MIL" },
      { id: 112, name: "Chicago Cubs", abbr: "CHC" },
      { id: 113, name: "Cincinnati Reds", abbr: "CIN" },
      { id: 134, name: "Pittsburgh Pirates", abbr: "PIT" },
      { id: 138, name: "St. Louis Cardinals", abbr: "STL" },
    ],
    "Oeste": [
      { id: 119, name: "Los Angeles Dodgers", abbr: "LAD" },
      { id: 135, name: "San Diego Padres", abbr: "SD" },
      { id: 109, name: "Arizona Diamondbacks", abbr: "ARI" },
      { id: 137, name: "San Francisco Giants", abbr: "SF" },
      { id: 115, name: "Colorado Rockies", abbr: "COL" },
    ],
  },
};

const ALL_TEAMS = Object.values(MLB_TEAMS).flatMap(league =>
  Object.values(league).flatMap(div => div)
);

function getTeamById(id) {
  return ALL_TEAMS.find(t => t.id === id);
}

// ============================================
// API — with CORS proxy fallback
// ============================================
const CORS_PROXIES = [
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
];

async function fetchMLB(endpoint) {
  const fullUrl = `${MLB_API}${endpoint}`;
  
  // Try direct first
  try {
    const res = await fetch(fullUrl);
    if (res.ok) {
      const data = await res.json();
      if (data) return data;
    }
  } catch (e) {
    // CORS blocked — try proxies
  }
  
  // Try each CORS proxy
  for (const proxy of CORS_PROXIES) {
    try {
      const proxyUrl = proxy(fullUrl);
      const res = await fetch(proxyUrl);
      if (res.ok) {
        const text = await res.text();
        if (text && text.startsWith('{') || text.startsWith('[')) {
          return JSON.parse(text);
        }
      }
    } catch (e) {
      continue; // Try next proxy
    }
  }
  
  console.error("All fetch attempts failed for:", endpoint);
  return null;
}

// Get FULL roster — try current season, fallback to previous
async function fetchFullRoster(teamId) {
  const seasons = [CURRENT_YEAR, CURRENT_YEAR - 1];
  const rosterTypes = ['active', 'fullSeason', '40Man'];
  
  for (const season of seasons) {
    for (const rType of rosterTypes) {
      const data = await fetchMLB(`/teams/${teamId}/roster?rosterType=${rType}&season=${season}`);
      if (data?.roster?.length) {
        console.log(`Roster loaded: ${rType} season=${season}, ${data.roster.length} players`);
        return data;
      }
    }
  }
  
  // Last resort: no season parameter
  const data = await fetchMLB(`/teams/${teamId}/roster`);
  if (data?.roster?.length) {
    console.log(`Roster loaded: default, ${data.roster.length} players`);
    return data;
  }
  
  return null;
}

// Get schedule for a date to find probable pitchers
async function fetchScheduleForTeams(date, homeTeamId, awayTeamId) {
  const data = await fetchMLB(`/schedule?sportId=1&date=${date}&hydrate=probablePitcher`);
  if (!data?.dates?.length) return null;
  const games = data.dates[0]?.games || [];
  return games.find(g => {
    const hId = g.teams?.home?.team?.id;
    const aId = g.teams?.away?.team?.id;
    return (hId === homeTeamId && aId === awayTeamId) ||
           (hId === awayTeamId && aId === homeTeamId);
  });
}

async function fetchPlayerStats(playerId) {
  // Try current season first, then previous
  let data = await fetchMLB(`/people/${playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=${CURRENT_YEAR})`);
  if (data?.people?.[0]?.stats?.length) return data;
  
  data = await fetchMLB(`/people/${playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=${CURRENT_YEAR - 1})`);
  return data;
}

async function fetchTeamStats(teamId) {
  let data = await fetchMLB(`/teams/${teamId}/stats?stats=season&group=hitting&season=${CURRENT_YEAR}`);
  if (data?.stats?.[0]?.splits?.length) return data;
  
  data = await fetchMLB(`/teams/${teamId}/stats?stats=season&group=hitting&season=${CURRENT_YEAR - 1}`);
  return data;
}

// ============================================
// PREDICTION ENGINE
// ============================================
function calculateHitProbability(batterStats, pitcherStats, contextFactors) {
  if (!batterStats) return { probability: 0, confidence: 0, factors: [] };

  const factors = [];
  let baseProb = 0.245;
  let adjustments = 0;
  let confidence = 50;

  const avg = parseFloat(batterStats.avg) || 0.245;
  adjustments += (avg - 0.245) * 0.25;
  if (avg > 0.280) factors.push(`Promedio de bateo alto: .${(avg * 1000).toFixed(0)}`);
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
  if (hpg > 1.2) { adjustments += 0.03; factors.push(`${hpg.toFixed(1)} hits por juego`); }

  if (pitcherStats) {
    const era = parseFloat(pitcherStats.era) || 4.00;
    adjustments += (era - 4.00) * 0.005;
    if (era > 4.50) factors.push(`Lanzador con ERA alta: ${era.toFixed(2)}`);
    if (era < 3.00) factors.push(`Lanzador dominante, ERA: ${era.toFixed(2)}`);
    const whip = parseFloat(pitcherStats.whip) || 1.30;
    if (whip > 1.40) { adjustments += 0.015; factors.push(`WHIP alto: ${whip.toFixed(2)}`); }
    if (whip < 1.00) { adjustments -= 0.02; factors.push(`WHIP bajo: ${whip.toFixed(2)}`); }
    const kPer9 = parseFloat(pitcherStats.strikeoutsPer9Inn) || 8.0;
    if (kPer9 > 10) { adjustments -= 0.02; factors.push(`Alto K/9: ${kPer9.toFixed(1)}`); }
    const ip = parseFloat(pitcherStats.inningsPitched) || 0;
    if (ip > 0) {
      const hA = parseInt(pitcherStats.hits) || 0;
      const hPer9 = (hA / ip) * 9;
      if (hPer9 > 9) { adjustments += 0.015; factors.push(`Permite ${hPer9.toFixed(1)} hits/9 IP`); }
    }
  }

  if (contextFactors?.isHome) { adjustments += 0.012; factors.push("Ventaja de local (+1.2%)"); }

  const so = parseInt(batterStats.strikeOuts) || 0;
  const ab = parseInt(batterStats.atBats) || 1;
  const kRate = so / ab;
  if (kRate > 0.28) { adjustments -= 0.025; factors.push(`K% alto: ${(kRate * 100).toFixed(1)}%`); }
  if (kRate < 0.15) { adjustments += 0.02; factors.push(`Excelente contacto, K%: ${(kRate * 100).toFixed(1)}%`); }

  const ops = parseFloat(batterStats.ops) || 0.720;
  if (ops > 0.850) { adjustments += 0.02; factors.push(`OPS elite: .${(ops * 1000).toFixed(0)}`); confidence += 5; }

  let probability = Math.max(0.10, Math.min(0.85, baseProb + adjustments));
  const probAtLeast1Hit = 1 - Math.pow(1 - probability, 4);

  if (games > 100) confidence += 15; else if (games > 50) confidence += 8; else confidence -= 10;
  confidence = Math.min(85, Math.max(25, confidence));

  let risk = "Medio";
  if (probAtLeast1Hit > 0.80) risk = "Alto (Favorable)";
  else if (probAtLeast1Hit > 0.70) risk = "Moderado-Alto";
  else if (probAtLeast1Hit < 0.50) risk = "Bajo (Desfavorable)";

  return {
    probability: probAtLeast1Hit, avgPerAB: probability, confidence, risk,
    factors: factors.length > 0 ? factors : ["Datos insuficientes"],
    stats: { avg, obp, slg, ops, kRate, hpg, games, hits, pitcherEra: pitcherStats ? parseFloat(pitcherStats.era) : null }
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
  if (hRPG > aRPG) { homeProb += Math.min(0.08, (hRPG - aRPG) * 0.015); factors.push(`Local anota mas: ${hRPG.toFixed(1)} vs ${aRPG.toFixed(1)} C/J`); }
  else { homeProb -= Math.min(0.08, (aRPG - hRPG) * 0.015); factors.push(`Visitante anota mas: ${aRPG.toFixed(1)} vs ${hRPG.toFixed(1)} C/J`); }
  const hOPS = parseFloat(homeTeamStats.ops) || 0.720;
  const aOPS = parseFloat(awayTeamStats.ops) || 0.720;
  if (hOPS > aOPS) { homeProb += (hOPS - aOPS) * 0.1; factors.push(`OPS local: ${hOPS.toFixed(3)} vs ${aOPS.toFixed(3)}`); }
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
    const hrA = parseInt(pitcherStats.homeRuns) || 0;
    if ((hrA / ip) * 9 > 1.3) { prob *= 1.10; factors.push(`Permite ${((hrA / ip) * 9).toFixed(1)} HR/9`); }
  }
  if (hr > 20) factors.push(`${hr} HR en la temporada`);
  const slg = parseFloat(batterStats.slg) || 0.400;
  if (slg > 0.500) factors.push(`Slugging de poder: .${(slg * 1000).toFixed(0)}`);
  return { probability: Math.min(0.40, prob), factors: factors.length > 0 ? factors : ["Muestra limitada"] };
}

// ============================================
// COMPONENTS
// ============================================
function Spinner({ text = "Cargando..." }) {
  return <div className="spinner-wrap"><div className="spin-dot" /><span>{text}</span></div>;
}

function ModuleSelector({ active, onSelect }) {
  const mods = [
    { id: "hits", icon: "\u26BE", label: "Hits", desc: "Prediccion de al menos 1 hit" },
    { id: "wins", icon: "\uD83C\uDFC6", label: "Ganados", desc: "Quien gana el juego?" },
    { id: "hr", icon: "\uD83D\uDCA5", label: "Jonrones", desc: "Probabilidad de Home Run" },
  ];
  return (
    <div className="mod-grid">
      {mods.map(m => (
        <button key={m.id} className={`mod-btn ${active === m.id ? "on" : ""}`} onClick={() => onSelect(m.id)}>
          <span className="mod-ico">{m.icon}</span>
          <span className="mod-name">{m.label}</span>
          <span className="mod-desc">{m.desc}</span>
        </button>
      ))}
    </div>
  );
}

function TeamSelector({ label, icon, league, division, teamId, onLeagueChange, onDivisionChange, onTeamChange }) {
  const leagues = Object.keys(MLB_TEAMS);
  const divisions = league ? Object.keys(MLB_TEAMS[league]) : [];
  const teams = league && division ? MLB_TEAMS[league][division] : [];
  return (
    <div className="card">
      <div className="card-head">{icon} {label}</div>
      <div className="grid3">
        <div className="fg">
          <label className="fl">Liga</label>
          <select value={league} onChange={e => onLeagueChange(e.target.value)} className="sel">
            <option value="">Seleccionar</option>
            {leagues.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="fg">
          <label className="fl">Division</label>
          <select value={division} onChange={e => onDivisionChange(e.target.value)} className="sel" disabled={!league}>
            <option value="">Seleccionar</option>
            {divisions.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="fg">
          <label className="fl">Equipo</label>
          <select value={teamId || ""} onChange={e => onTeamChange(parseInt(e.target.value))} className="sel" disabled={!division}>
            <option value="">Seleccionar</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

function RosterPanel({ roster, loading, teamAbbr, probablePitcher, side }) {
  if (loading) return <div className="card"><Spinner text={`Cargando roster ${teamAbbr || ""}...`} /></div>;
  if (!roster.length) return null;
  const pitchers = roster.filter(p => p.isPitcher).sort((a, b) => a.name.localeCompare(b.name));
  const posPlayers = roster.filter(p => !p.isPitcher).sort((a, b) => a.name.localeCompare(b.name));
  const sideIcon = side === "home" ? "\uD83C\uDFE0" : "\u2708\uFE0F";

  return (
    <div className="card roster-card">
      <div className="card-head">{sideIcon} Roster {teamAbbr || ""} <span className="roster-count">({roster.length} jugadores)</span></div>
      {probablePitcher && (
        <div className="probable-badge">
          \uD83C\uDFAF Lanzador Probable del Dia: <strong>{probablePitcher.fullName}</strong>
        </div>
      )}
      <div className="roster-sections">
        <div className="roster-section">
          <div className="roster-section-head">
            <span>\uD83C\uDFAF</span> Lanzadores ({pitchers.length})
          </div>
          <div className="roster-list">
            {pitchers.map(p => (
              <div key={p.id} className={`roster-item ${probablePitcher?.id === p.id ? "probable" : ""}`}>
                <span className="roster-num">#{p.jerseyNumber || "-"}</span>
                <span className="roster-name">{p.name}</span>
                <span className="roster-pos">{p.position}</span>
                {probablePitcher?.id === p.id && <span className="roster-tag">PROBABLE</span>}
              </div>
            ))}
          </div>
        </div>
        <div className="roster-section">
          <div className="roster-section-head">
            <span>\uD83C\uDFCF</span> Jugadores de Campo ({posPlayers.length})
          </div>
          <div className="roster-list">
            {posPlayers.map(p => (
              <div key={p.id} className="roster-item">
                <span className="roster-num">#{p.jerseyNumber || "-"}</span>
                <span className="roster-name">{p.name}</span>
                <span className="roster-pos">{p.position}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PitcherSelect({ label, roster, selectedId, onChange, probablePitcherId, teamAbbr }) {
  const pitchers = roster.filter(p => p.isPitcher).sort((a, b) => {
    if (a.id === probablePitcherId) return -1;
    if (b.id === probablePitcherId) return 1;
    return a.name.localeCompare(b.name);
  });
  return (
    <div className="fg">
      <label className="fl">\uD83C\uDFAF {label} {teamAbbr ? `(${teamAbbr})` : ""}</label>
      <select value={selectedId || ""} onChange={e => onChange(parseInt(e.target.value))} className="sel">
        <option value="">Seleccionar lanzador</option>
        {pitchers.map(p => (
          <option key={p.id} value={p.id}>
            {p.id === probablePitcherId ? "\u2B50 " : ""}#{p.jerseyNumber || "?"} {p.name}
            {p.id === probablePitcherId ? " \u2014 PROBABLE" : ""}
          </option>
        ))}
      </select>
      {probablePitcherId && !selectedId && <div className="hint">\u2B50 Lanzador probable del dia marcado</div>}
    </div>
  );
}

function BatterSelect({ roster, selectedId, onChange }) {
  const batters = roster.filter(p => !p.isPitcher).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="fg">
      <label className="fl">\uD83C\uDFCF Bateador a Analizar</label>
      <select value={selectedId || ""} onChange={e => onChange(parseInt(e.target.value))} className="sel">
        <option value="">Seleccionar bateador</option>
        {batters.map(p => (
          <option key={p.id} value={p.id}>#{p.jerseyNumber || "?"} {p.name} ({p.position})</option>
        ))}
      </select>
    </div>
  );
}

function Gauge({ value, label, size = 140 }) {
  const pct = Math.round(value * 100);
  const circ = 2 * Math.PI * 54;
  const off = circ - (value * circ);
  let color = "#ef4444";
  if (pct >= 70) color = "#22c55e"; else if (pct >= 50) color = "#eab308"; else if (pct >= 35) color = "#f97316";
  return (
    <div style={{ textAlign: "center" }}>
      <svg width={size} height={size} viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="var(--bdr)" strokeWidth="8" />
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
          transform="rotate(-90 60 60)" style={{ transition: "stroke-dashoffset 1s ease" }} />
        <text x="60" y="55" textAnchor="middle" fill="var(--t1)" fontSize="28" fontWeight="700">{pct}%</text>
        <text x="60" y="75" textAnchor="middle" fill="var(--t2)" fontSize="10">{label}</text>
      </svg>
    </div>
  );
}

function RiskBadge({ level }) {
  const m = { "Alto (Favorable)": "#22c55e", "Moderado-Alto": "#eab308", "Medio": "#f97316", "Bajo (Desfavorable)": "#ef4444" };
  const c = m[level] || "#f97316";
  return <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, background: c + "22", color: c, border: `1px solid ${c}44`, fontSize: 11, fontWeight: 700 }}>{level}</span>;
}

function ResultCard({ prediction, module, homeTeam, awayTeam, batter, pitcher, date }) {
  if (!prediction) return null;
  if (module === "wins") {
    return (
      <div className="result-card fadeIn">
        <div className="rh"><h3>\uD83C\uDFC6 Prediccion de Juego</h3><span className="rd">{date}</span></div>
        <div className="matchup-row">
          <span className="tn">{homeTeam?.name}</span><span className="vs">VS</span><span className="tn">{awayTeam?.name}</span>
        </div>
        <div className="gauge-row">
          <Gauge value={prediction.homeWin} label={homeTeam?.abbr || "LOCAL"} />
          <Gauge value={prediction.awayWin} label={awayTeam?.abbr || "VISIT"} />
        </div>
        <div className="factors">{prediction.factors.map((f, i) => <div key={i} className="factor">{f}</div>)}</div>
        <div className="warn">Basado en estadisticas historicas. Clima, bullpen, BABIP y fatiga no incluidos.</div>
      </div>
    );
  }
  if (module === "hr") {
    return (
      <div className="result-card fadeIn">
        <div className="rh"><h3>\uD83D\uDCA5 Prediccion de Jonron</h3><span className="rd">{date}</span></div>
        <div className="rp">{batter?.name}</div>
        <div className="rsub">{homeTeam?.abbr} vs {awayTeam?.abbr} — vs {pitcher?.name || "—"}</div>
        <div className="gauge-row"><Gauge value={prediction.probability} label="JONRON" size={160} /></div>
        <div className="factors">{prediction.factors.map((f, i) => <div key={i} className="factor">{f}</div>)}</div>
        <div className="warn">HR ocurre ~3-4% por turno. 15-25% por juego es alto para bateadores de poder.</div>
      </div>
    );
  }
  return (
    <div className="result-card fadeIn">
      <div className="rh"><h3>\u26BE Prediccion de Hit</h3><span className="rd">{date}</span></div>
      <div className="rp">{batter?.name}</div>
      <div className="rsub">{homeTeam?.abbr} vs {awayTeam?.abbr} — vs {pitcher?.name || "—"}</div>
      <div className="gauge-row">
        <Gauge value={prediction.probability} label=">=1 HIT" size={160} />
        <div className="stats-col">
          <div className="sr"><span>AVG/turno</span><span>.{(prediction.avgPerAB * 1000).toFixed(0)}</span></div>
          <div className="sr"><span>Confianza</span><span>{prediction.confidence}%</span></div>
          <div className="sr"><span>Riesgo</span><RiskBadge level={prediction.risk} /></div>
          {prediction.stats.pitcherEra && <div className="sr"><span>ERA Lanz.</span><span>{prediction.stats.pitcherEra.toFixed(2)}</span></div>}
          <div className="sr"><span>K Rate</span><span>{(prediction.stats.kRate * 100).toFixed(1)}%</span></div>
          <div className="sr"><span>Juegos</span><span>{prediction.stats.games}</span></div>
        </div>
      </div>
      <div className="factors">{prediction.factors.map((f, i) => <div key={i} className="factor">{f}</div>)}</div>
      <div className="json-box">
        <div className="json-head">Salida JSON</div>
        <pre>{JSON.stringify({
          jugador: batter?.name, id_jugador: String(batter?.id),
          partido: `${homeTeam?.abbr} vs ${awayTeam?.abbr}`, fecha: date,
          probabilidad_hit: `${Math.round(prediction.probability * 100)}%`,
          confianza: `${prediction.confidence}%`, riesgo: prediction.risk,
          factores_clave: prediction.factors
        }, null, 2)}</pre>
      </div>
      <div className="warn">Basado en MLB Stats API. BABIP, clima, fatiga y presion no incluidos. Analistas profesionales no superan 75%.</div>
    </div>
  );
}

// ============================================
// MAIN APP
// ============================================
export default function App() {
  const [module, setModule] = useState("hits");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [showRosters, setShowRosters] = useState(false);

  const [hLeague, setHLeague] = useState("");
  const [hDiv, setHDiv] = useState("");
  const [hTeamId, setHTeamId] = useState(null);
  const [hRoster, setHRoster] = useState([]);
  const [hLoading, setHLoading] = useState(false);
  const [hProbPitcher, setHProbPitcher] = useState(null);

  const [aLeague, setALeague] = useState("");
  const [aDiv, setADiv] = useState("");
  const [aTeamId, setATeamId] = useState(null);
  const [aRoster, setARoster] = useState([]);
  const [aLoading, setALoading] = useState(false);
  const [aProbPitcher, setAProbPitcher] = useState(null);

  const [hPitcherId, setHPitcherId] = useState(null);
  const [aPitcherId, setAPitcherId] = useState(null);
  const [batterId, setBatterId] = useState(null);
  const [batterSide, setBatterSide] = useState("home");

  const [prediction, setPrediction] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  function parseRoster(data) {
    if (!data?.roster) return [];
    return data.roster.map(r => ({
      id: r.person.id,
      name: r.person.fullName,
      position: r.position.abbreviation,
      positionName: r.position.name,
      positionType: r.position.type,
      jerseyNumber: r.jerseyNumber,
      isPitcher: r.position.type === "Pitcher" || r.position.abbreviation === "P" || r.position.abbreviation === "TWP",
      status: r.status?.description || "Active"
    }));
  }

  const [rosterError, setRosterError] = useState("");

  useEffect(() => {
    if (!hTeamId) { setHRoster([]); setHProbPitcher(null); setRosterError(""); return; }
    setHLoading(true); setHPitcherId(null); setRosterError("");
    fetchFullRoster(hTeamId).then(data => {
      const parsed = parseRoster(data);
      setHRoster(parsed);
      setHLoading(false);
      if (!parsed.length) setRosterError(`No se pudo cargar el roster del equipo local. Verifica tu conexion.`);
    }).catch(() => { setHLoading(false); setRosterError("Error de conexion con MLB API"); });
  }, [hTeamId]);

  useEffect(() => {
    if (!aTeamId) { setARoster([]); setAProbPitcher(null); setRosterError(""); return; }
    setALoading(true); setAPitcherId(null); setRosterError("");
    fetchFullRoster(aTeamId).then(data => {
      const parsed = parseRoster(data);
      setARoster(parsed);
      setALoading(false);
      if (!parsed.length) setRosterError(`No se pudo cargar el roster del equipo visitante. Verifica tu conexion.`);
    }).catch(() => { setALoading(false); setRosterError("Error de conexion con MLB API"); });
  }, [aTeamId]);

  useEffect(() => {
    if (!hTeamId || !aTeamId || !date) return;
    setHProbPitcher(null); setAProbPitcher(null);
    fetchScheduleForTeams(date, hTeamId, aTeamId).then(game => {
      if (game) {
        const hp = game.teams?.home?.probablePitcher;
        const ap = game.teams?.away?.probablePitcher;
        if (hp) { setHProbPitcher(hp); setHPitcherId(hp.id); }
        if (ap) { setAProbPitcher(ap); setAPitcherId(ap.id); }
      }
    });
  }, [hTeamId, aTeamId, date]);

  const homeTeam = hTeamId ? getTeamById(hTeamId) : null;
  const awayTeam = aTeamId ? getTeamById(aTeamId) : null;
  const bRoster = batterSide === "home" ? hRoster : aRoster;
  const selectedBatter = bRoster.find(p => p.id === batterId);
  const opponentPitcherId = batterSide === "home" ? aPitcherId : hPitcherId;
  const opponentPitcher = (batterSide === "home" ? aRoster : hRoster).find(p => p.id === opponentPitcherId);

  const handleClear = () => { setPrediction(null); setError(null); };
  const handleFullClear = () => {
    handleClear();
    setHLeague(""); setHDiv(""); setHTeamId(null); setHRoster([]); setHProbPitcher(null);
    setALeague(""); setADiv(""); setATeamId(null); setARoster([]); setAProbPitcher(null);
    setHPitcherId(null); setAPitcherId(null); setBatterId(null);
  };

  const handleAnalyze = async () => {
    setAnalyzing(true); setError(null); setPrediction(null);
    try {
      if (module === "wins") {
        if (!hTeamId || !aTeamId) throw new Error("Selecciona ambos equipos");
        const [hs, as] = await Promise.all([fetchTeamStats(hTeamId), fetchTeamStats(aTeamId)]);
        const hS = hs?.stats?.[0]?.splits?.[0]?.stat;
        const aS = as?.stats?.[0]?.splits?.[0]?.stat;
        if (!hS || !aS) throw new Error("No se obtuvieron estadisticas de equipo");
        setPrediction(calculateWinProbability(hS, aS));
      } else {
        if (!batterId) throw new Error("Selecciona un bateador");
        const promises = [fetchPlayerStats(batterId)];
        if (opponentPitcherId) promises.push(fetchPlayerStats(opponentPitcherId));
        const res = await Promise.all(promises);
        const bStats = res[0]?.people?.[0]?.stats?.find(s => s.group?.displayName === "hitting" && s.type?.displayName === "season")?.splits?.[0]?.stat;
        const pStats = res.length > 1 ? res[1]?.people?.[0]?.stats?.find(s => s.group?.displayName === "pitching" && s.type?.displayName === "season")?.splits?.[0]?.stat : null;
        if (!bStats) throw new Error("No se encontraron estadisticas del bateador esta temporada");
        if (module === "hits") setPrediction(calculateHitProbability(bStats, pStats, { isHome: batterSide === "home" }));
        else setPrediction(calculateHRProbability(bStats, pStats));
      }
    } catch (e) { setError(e.message); }
    setAnalyzing(false);
  };

  return (
    <div className="app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;600&display=swap');
        :root{--bg0:#070b14;--bg1:#0f1629;--bg2:#182038;--bg3:#1e2a4a;--bdr:#253262;--bdra:#3b7dff;--t1:#eef2ff;--t2:#8b9cc7;--t3:#5a6a96;--acc:#3b7dff;--accg:rgba(59,125,255,0.12);}
        *{box-sizing:border-box;margin:0;padding:0;}
        .app{font-family:'Space Grotesk',sans-serif;background:var(--bg0);color:var(--t1);min-height:100vh;}
        .hero{background:linear-gradient(140deg,#0f1f3d 0%,#070b14 40%,#130f25 100%);padding:36px 20px 28px;text-align:center;border-bottom:1px solid var(--bdr);position:relative;}
        .hero::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0%,rgba(59,125,255,0.07),transparent 70%);pointer-events:none;}
        .hero h1{font-size:26px;font-weight:700;letter-spacing:-0.5px;position:relative;}.hero h1 span{color:var(--acc);}
        .hero p{font-size:13px;color:var(--t2);position:relative;margin-top:4px;}
        .main{max-width:920px;margin:0 auto;padding:20px 14px 60px;}
        .sec{margin-bottom:20px;}.sec-t{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:var(--t3);margin-bottom:10px;padding-left:2px;}
        .card{background:var(--bg2);border:1px solid var(--bdr);border-radius:14px;padding:16px;margin-bottom:10px;}
        .card-head{font-size:14px;font-weight:700;margin-bottom:12px;}
        .roster-count{font-weight:400;color:var(--t3);font-size:12px;}
        .grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;}
        .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
        @media(max-width:640px){.grid3,.grid2{grid-template-columns:1fr;}.gauge-row{flex-direction:column;align-items:center;}}
        .fg{display:flex;flex-direction:column;gap:4px;}.fl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:var(--t3);}
        .sel{background:var(--bg1);border:1px solid var(--bdr);border-radius:8px;padding:10px 12px;color:var(--t1);font-family:inherit;font-size:13px;outline:none;transition:border .2s;width:100%;appearance:auto;}
        .sel:focus{border-color:var(--acc);}.sel:disabled{opacity:0.35;cursor:not-allowed;}
        .hint{font-size:11px;color:var(--acc);margin-top:4px;}
        .mod-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}
        .mod-btn{background:var(--bg2);border:2px solid var(--bdr);border-radius:12px;padding:14px 8px;cursor:pointer;text-align:center;color:var(--t1);transition:all .2s;font-family:inherit;}
        .mod-btn:hover{background:var(--bg3);border-color:var(--t3);}
        .mod-btn.on{border-color:var(--acc);background:var(--accg);box-shadow:0 0 24px rgba(59,125,255,0.08);}
        .mod-ico{display:block;font-size:24px;margin-bottom:4px;}.mod-name{display:block;font-size:14px;font-weight:700;}.mod-desc{display:block;font-size:10px;color:var(--t3);margin-top:2px;}
        .probable-badge{background:rgba(59,125,255,0.12);border:1px solid rgba(59,125,255,0.3);border-radius:8px;padding:8px 12px;font-size:13px;color:var(--acc);margin-bottom:12px;}
        .probable-badge strong{color:var(--t1);}
        .roster-sections{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
        @media(max-width:640px){.roster-sections{grid-template-columns:1fr;}}
        .roster-section{background:var(--bg1);border-radius:10px;padding:10px;border:1px solid var(--bdr);}
        .roster-section-head{font-size:12px;font-weight:700;color:var(--t2);margin-bottom:8px;display:flex;align-items:center;gap:6px;padding-bottom:6px;border-bottom:1px solid var(--bdr);}
        .roster-list{max-height:300px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--bdr) transparent;}
        .roster-item{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;font-size:12px;transition:background .15s;}
        .roster-item:hover{background:var(--bg2);}
        .roster-item.probable{background:rgba(59,125,255,0.1);border:1px solid rgba(59,125,255,0.25);}
        .roster-num{font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--t3);min-width:28px;}
        .roster-name{flex:1;font-weight:500;color:var(--t1);}.roster-pos{font-size:10px;font-weight:700;color:var(--t3);background:var(--bg2);padding:2px 6px;border-radius:4px;}
        .roster-tag{font-size:9px;font-weight:700;color:var(--acc);background:var(--accg);padding:2px 6px;border-radius:4px;letter-spacing:0.5px;}
        .toggle-row{display:flex;gap:6px;margin-bottom:10px;}
        .tbtn{flex:1;padding:8px;border-radius:8px;border:1px solid var(--bdr);background:var(--bg1);color:var(--t2);cursor:pointer;font-size:12px;font-weight:600;font-family:inherit;transition:all .2s;}
        .tbtn.on{background:var(--accg);border-color:var(--acc);color:var(--acc);}
        .btns{display:flex;gap:8px;flex-wrap:wrap;}
        .btn1{flex:1;min-width:150px;padding:13px 20px;background:linear-gradient(135deg,#3b7dff,#2558d9);color:#fff;border:none;border-radius:10px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:all .2s;}
        .btn1:hover{transform:translateY(-1px);box-shadow:0 4px 20px rgba(59,125,255,0.25);}
        .btn1:disabled{opacity:0.4;cursor:not-allowed;transform:none;}
        .btn2{padding:13px 16px;background:var(--bg2);color:var(--t2);border:1px solid var(--bdr);border-radius:10px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s;}.btn2:hover{background:var(--bg3);}
        .btn3{padding:13px 16px;background:rgba(239,68,68,0.08);color:#ef4444;border:1px solid rgba(239,68,68,0.25);border-radius:10px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;}
        .result-card{background:var(--bg2);border:1px solid var(--bdr);border-radius:16px;padding:22px;}
        .fadeIn{animation:fi .4s ease;}@keyframes fi{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
        .rh{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;}.rh h3{font-size:17px;}
        .rd{font-size:12px;color:var(--t3);background:var(--bg1);padding:3px 8px;border-radius:5px;}
        .rp{font-size:20px;font-weight:700;color:var(--acc);margin-bottom:2px;}
        .rsub{font-size:12px;color:var(--t2);margin-bottom:16px;}
        .matchup-row{display:flex;align-items:center;justify-content:center;gap:14px;margin:16px 0;}
        .tn{font-size:15px;font-weight:700;}.vs{background:var(--acc);color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:5px;}
        .gauge-row{display:flex;align-items:flex-start;justify-content:center;gap:24px;margin:16px 0;}
        .stats-col{display:flex;flex-direction:column;gap:6px;min-width:180px;}
        .sr{display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:5px 0;border-bottom:1px solid var(--bdr);}.sr span:first-child{color:var(--t2);}.sr span:last-child{font-weight:600;}
        .factors{margin:16px 0 12px;}.factor{padding:7px 10px;background:var(--bg1);border-radius:7px;font-size:12px;margin-bottom:5px;border-left:3px solid var(--acc);}
        .json-box{margin-top:16px;background:var(--bg1);border-radius:10px;padding:14px;border:1px solid var(--bdr);}
        .json-head{font-size:12px;color:var(--t3);margin-bottom:8px;font-weight:700;}
        .json-box pre{font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--t2);white-space:pre-wrap;line-height:1.6;}
        .warn{margin-top:14px;padding:10px 14px;background:rgba(234,179,8,0.07);border:1px solid rgba(234,179,8,0.18);border-radius:8px;font-size:11px;color:#fbbf24;line-height:1.5;}
        .err{background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);border-radius:10px;padding:10px 14px;color:#fca5a5;font-size:13px;}
        .info{background:var(--bg2);border:1px solid var(--bdr);border-radius:12px;padding:14px;font-size:12px;color:var(--t2);line-height:1.6;}.info strong{color:var(--t1);}
        .spinner-wrap{display:flex;align-items:center;gap:10px;padding:12px 0;color:var(--t2);font-size:13px;}
        .spin-dot{width:16px;height:16px;border:2px solid var(--bdr);border-top-color:var(--acc);border-radius:50%;animation:sp .6s linear infinite;}
        @keyframes sp{to{transform:rotate(360deg);}}
        .roster-toggle{margin-bottom:8px;}
        .roster-toggle button{background:none;border:1px solid var(--bdr);color:var(--acc);font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;padding:8px 16px;border-radius:8px;transition:all .2s;}
        .roster-toggle button:hover{background:var(--accg);}
      `}</style>

      <div className="hero">
        <h1>{"\u26BE"} MLB <span>Predictor</span> Pro</h1>
        <p>Analisis predictivo con datos en tiempo real de MLB Stats API</p>
      </div>

      <div className="main">
        <div className="sec">
          <div className="sec-t">Modulo de Analisis</div>
          <ModuleSelector active={module} onSelect={m => { setModule(m); setPrediction(null); setError(null); }} />
        </div>

        <div className="sec">
          <div className="sec-t">Fecha del Juego</div>
          <div className="card">
            <div className="fg">
              <label className="fl">{"\uD83D\uDCC5"} Seleccionar Fecha</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="sel" />
            </div>
          </div>
        </div>

        <div className="sec">
          <div className="sec-t">Enfrentamiento</div>
          <TeamSelector label="Equipo Local" icon={"\uD83C\uDFE0"} league={hLeague} division={hDiv} teamId={hTeamId}
            onLeagueChange={v => { setHLeague(v); setHDiv(""); setHTeamId(null); }}
            onDivisionChange={v => { setHDiv(v); setHTeamId(null); }}
            onTeamChange={setHTeamId} />
          <TeamSelector label="Equipo Visitante" icon={"\u2708\uFE0F"} league={aLeague} division={aDiv} teamId={aTeamId}
            onLeagueChange={v => { setALeague(v); setADiv(""); setATeamId(null); }}
            onDivisionChange={v => { setADiv(v); setATeamId(null); }}
            onTeamChange={setATeamId} />
        </div>

        {/* Loading indicators */}
        {(hLoading || aLoading) && (
          <div className="sec">
            <Spinner text={`Cargando roster${hLoading && aLoading ? 's' : ''} desde MLB API (temporada ${CURRENT_YEAR})...`} />
          </div>
        )}

        {/* Roster error */}
        {rosterError && (
          <div className="sec">
            <div className="err">{"\u274C"} {rosterError}</div>
          </div>
        )}

        {/* Roster count badges */}
        {!hLoading && !aLoading && (hRoster.length > 0 || aRoster.length > 0) && (
          <div className="sec">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              {hRoster.length > 0 && (
                <span style={{ fontSize: 12, color: "var(--grn)", background: "rgba(34,197,94,0.1)", padding: "4px 10px", borderRadius: 6, border: "1px solid rgba(34,197,94,0.2)" }}>
                  {"\u2705"} {homeTeam?.abbr}: {hRoster.filter(p => p.isPitcher).length} lanzadores + {hRoster.filter(p => !p.isPitcher).length} campo
                </span>
              )}
              {aRoster.length > 0 && (
                <span style={{ fontSize: 12, color: "var(--grn)", background: "rgba(34,197,94,0.1)", padding: "4px 10px", borderRadius: 6, border: "1px solid rgba(34,197,94,0.2)" }}>
                  {"\u2705"} {awayTeam?.abbr}: {aRoster.filter(p => p.isPitcher).length} lanzadores + {aRoster.filter(p => !p.isPitcher).length} campo
                </span>
              )}
            </div>
            <div className="roster-toggle">
              <button onClick={() => setShowRosters(!showRosters)}>
                {showRosters ? "\u25B2 Ocultar Rosters" : "\u25BC Ver Rosters Completos (Lanzadores + Campo)"}
              </button>
            </div>
            {showRosters && (
              <>
                {hRoster.length > 0 && <RosterPanel roster={hRoster} loading={hLoading} teamAbbr={homeTeam?.abbr} probablePitcher={hProbPitcher} side="home" />}
                {aRoster.length > 0 && <RosterPanel roster={aRoster} loading={aLoading} teamAbbr={awayTeam?.abbr} probablePitcher={aProbPitcher} side="away" />}
              </>
            )}
          </div>
        )}

        <div className="sec">
          <div className="sec-t">Lanzadores</div>
          <div className="card">
            {(hProbPitcher || aProbPitcher) && (
              <div className="probable-badge" style={{ marginBottom: 12 }}>
                {"\uD83C\uDFAF"} Lanzadores probables detectados
                {hProbPitcher && <> {"\u00B7"} <strong>{homeTeam?.abbr}: {hProbPitcher.fullName}</strong></>}
                {aProbPitcher && <> {"\u00B7"} <strong>{awayTeam?.abbr}: {aProbPitcher.fullName}</strong></>}
              </div>
            )}
            <div className="grid2">
              <PitcherSelect label="Lanzador Local" roster={hRoster} selectedId={hPitcherId}
                onChange={setHPitcherId} probablePitcherId={hProbPitcher?.id} teamAbbr={homeTeam?.abbr} />
              <PitcherSelect label="Lanzador Visitante" roster={aRoster} selectedId={aPitcherId}
                onChange={setAPitcherId} probablePitcherId={aProbPitcher?.id} teamAbbr={awayTeam?.abbr} />
            </div>
          </div>
        </div>

        {(module === "hits" || module === "hr") && (
          <div className="sec">
            <div className="sec-t">Bateador</div>
            <div className="card">
              <div className="toggle-row">
                <button className={`tbtn ${batterSide === "home" ? "on" : ""}`}
                  onClick={() => { setBatterSide("home"); setBatterId(null); }}>
                  {"\uD83C\uDFE0"} Local {homeTeam ? `(${homeTeam.abbr})` : ""}
                </button>
                <button className={`tbtn ${batterSide === "away" ? "on" : ""}`}
                  onClick={() => { setBatterSide("away"); setBatterId(null); }}>
                  {"\u2708\uFE0F"} Visitante {awayTeam ? `(${awayTeam.abbr})` : ""}
                </button>
              </div>
              <BatterSelect roster={bRoster} selectedId={batterId} onChange={setBatterId} />
            </div>
          </div>
        )}

        <div className="sec">
          <div className="btns">
            <button className="btn1" onClick={handleAnalyze} disabled={analyzing}>
              {analyzing ? "\u23F3 Analizando..." : "\uD83D\uDD0D Ver Prediccion"}
            </button>
            <button className="btn2" onClick={handleClear}>{"\uD83E\uDDF9"} Limpiar</button>
            <button className="btn3" onClick={handleFullClear}>{"\uD83D\uDDD1\uFE0F"} Reiniciar</button>
          </div>
        </div>

        {analyzing && <Spinner text="Consultando MLB Stats API..." />}
        {error && <div className="sec"><div className="err">{"\u274C"} {error}</div></div>}

        {prediction && (
          <div className="sec">
            <div className="sec-t">Resultado del Analisis</div>
            <ResultCard prediction={prediction} module={module}
              homeTeam={homeTeam} awayTeam={awayTeam}
              batter={selectedBatter} pitcher={opponentPitcher} date={date} />
          </div>
        )}

        <div className="sec">
          <div className="info">
            <strong>{"\u2139\uFE0F"} Rosters en tiempo real:</strong> La app consulta la MLB Stats API con temporada {CURRENT_YEAR}.
            Intenta cargar roster <strong>active</strong> primero, luego <strong>fullSeason</strong> y <strong>40Man</strong>.
            Si la temporada actual no tiene datos, usa {CURRENT_YEAR - 1} como respaldo.
            <br/><br/>
            <strong>{"\uD83C\uDFAF"} Lanzadores:</strong> Si hay juego programado para la fecha seleccionada, el lanzador probable se detecta
            automaticamente y aparece con {"\u2B50"} en el selector. Puedes elegir cualquier otro lanzador del roster completo.
            <br/><br/>
            <strong>{"\u26A0\uFE0F"} Consejo:</strong> Si los rosters no cargan, verifica que tengas conexion a internet.
            La API de la MLB es publica y gratuita (statsapi.mlb.com).
          </div>
        </div>
      </div>
    </div>
  );
}
