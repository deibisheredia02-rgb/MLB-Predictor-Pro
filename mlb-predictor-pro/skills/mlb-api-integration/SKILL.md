---
name: mlb-api-integration
description: "Skill para integración con la MLB Stats API (statsapi.mlb.com). Usa esta skill siempre que necesites hacer llamadas a la API de la MLB, obtener rosters de equipos, estadísticas de jugadores, calendario de juegos, lanzadores probables, o cualquier dato relacionado con la MLB. Incluye manejo de CORS via backend proxy, cache de respuestas, y fallback entre temporadas (2026 → 2025). Triggers: MLB API, roster, estadísticas MLB, schedule, probable pitcher, boxscore, statsapi, datos de béisbol."
---

# MLB Stats API Integration

Base URL: `https://statsapi.mlb.com/api/v1`

## Endpoints Principales

### Equipos y Rosters
- `GET /teams?sportId=1&activeStatus=Yes` → Lista de los 30 equipos
- `GET /teams/{teamId}/roster?rosterType=active&season=2026` → Roster activo
- `GET /teams/{teamId}/roster?rosterType=40Man&season=2026` → Roster 40-man
- `GET /teams/{teamId}/roster?rosterType=fullSeason&season=2026` → Roster completo

### Calendario y Juegos
- `GET /schedule?sportId=1&date=YYYY-MM-DD&hydrate=probablePitcher` → Juegos del día con lanzadores probables
- `GET /schedule?sportId=1&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` → Rango de fechas
- `GET /game/{gamePk}/feed/live` → Datos en vivo de un juego
- `GET /game/{gamePk}/boxscore` → Boxscore

### Jugadores y Estadísticas
- `GET /people/{playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=2026)`
- `GET /teams/{teamId}/stats?stats=season&group=hitting&season=2026`
- `GET /teams/{teamId}/stats?stats=season&group=pitching&season=2026`

## Notas Importantes
- **No requiere API key** — pública y gratuita
- **No tiene headers CORS** — usar backend como proxy
- `season` debe ser el año actual (`new Date().getFullYear()`), con fallback a año anterior
- Rosters: `active` > `fullSeason` > `40Man`
- `position.type === "Pitcher"` diferencia lanzadores de jugadores de campo
- `hydrate=probablePitcher` en schedule devuelve el lanzador abridor confirmado

## Cache TTL Recomendado
- Rosters: 1 hora (3600s)
- Stats de jugadores: 30 minutos (1800s)
- Schedule: 5 minutos (300s)

## Rate Limiting
- Máximo 10 requests/segundo
- Usar node-cache para evitar duplicados

## Función Proxy (Backend)
```javascript
const axios = require('axios');
const BASE_URL = 'https://statsapi.mlb.com/api/v1';

async function proxyMLBRequest(endpoint) {
  const response = await axios.get(`${BASE_URL}${endpoint}`, {
    headers: { 'User-Agent': 'MLB-Predictor-Pro/1.0' },
    timeout: 10000
  });
  return response.data;
}
```

## Parseo de Roster
```javascript
function separateRoster(roster) {
  const pitchers = roster.filter(p => p.position?.type === 'Pitcher');
  const fielders = roster.filter(p => p.position?.type !== 'Pitcher');
  return { pitchers, fielders };
}
```

## Casos de Prueba
- Aaron Judge: ID 592450 (NYY)
- Shohei Ohtani: ID 660271 (LAD)
