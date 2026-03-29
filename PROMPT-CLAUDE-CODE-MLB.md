# ============================================================
# PROMPT MAESTRO PARA CLAUDE CODE
# Proyecto: MLB Predictor Pro — Aplicación de Análisis Predictivo
# Plataforma de Deploy: Antigravity
# ============================================================

## ROL Y CONTEXTO

Actúa como un equipo de desarrollo full-stack compuesto por:
1. **Arquitecto de Software Senior** — Diseña la estructura del proyecto, APIs, base de datos y deploy
2. **Científico de Datos** — Especialista en sabermetría y modelos predictivos de béisbol MLB
3. **Ingeniero Frontend** — Experto en React, UX/UI y diseño de dashboards deportivos
4. **Ingeniero Backend** — Node.js/Express, integración con APIs externas, manejo de CORS y caching

---

## OBJETIVO DEL PROYECTO

Construir **MLB Predictor Pro**, una aplicación web completa que prediga:
- **Hits**: Probabilidad de que un bateador específico conecte al menos 1 hit en un juego
- **Juegos Ganados**: Qué equipo tiene mayor probabilidad de ganar un enfrentamiento
- **Jonrones**: Probabilidad de que un bateador pegue un home run en un juego específico

La app se conecta a la **API oficial de la MLB** (`statsapi.mlb.com/api/v1`) para obtener datos en tiempo real.

---

## ARQUITECTURA REQUERIDA

```
mlb-predictor-pro/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── components/        # Componentes React reutilizables
│   │   │   ├── ModuleSelector.jsx
│   │   │   ├── TeamSelector.jsx
│   │   │   ├── RosterPanel.jsx
│   │   │   ├── PitcherSelector.jsx
│   │   │   ├── BatterSelector.jsx
│   │   │   ├── DatePicker.jsx
│   │   │   ├── PredictionResult.jsx
│   │   │   ├── ProbabilityGauge.jsx
│   │   │   └── RiskBadge.jsx
│   │   ├── services/
│   │   │   ├── mlbApi.js       # Llamadas al backend
│   │   │   └── predictions.js  # Motor de predicción client-side
│   │   ├── data/
│   │   │   └── teams.js        # Los 30 equipos MLB organizados
│   │   ├── hooks/
│   │   │   ├── useRoster.js
│   │   │   ├── usePlayerStats.js
│   │   │   └── usePrediction.js
│   │   ├── App.jsx
│   │   └── index.js
│   └── package.json
│
├── server/                    # Backend Node.js/Express
│   ├── src/
│   │   ├── routes/
│   │   │   ├── teams.js        # GET /api/teams, /api/teams/:id/roster
│   │   │   ├── schedule.js     # GET /api/schedule?date=YYYY-MM-DD
│   │   │   ├── players.js      # GET /api/players/:id/stats
│   │   │   └── predictions.js  # POST /api/predict
│   │   ├── services/
│   │   │   ├── mlbApiService.js    # Proxy a statsapi.mlb.com (elimina CORS)
│   │   │   ├── cacheService.js     # Cache de datos para no sobrecargar API
│   │   │   └── predictionEngine.js # Motor de predicción server-side
│   │   ├── models/
│   │   │   └── prediction.js   # Esquema de predicción
│   │   ├── middleware/
│   │   │   └── rateLimit.js
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
├── skills/                    # Skills de Claude Code (CREAR ESTOS)
│   ├── mlb-api-integration/
│   │   └── SKILL.md
│   ├── prediction-engine/
│   │   └── SKILL.md
│   ├── sabermetrics-data/
│   │   └── SKILL.md
│   └── mlb-frontend/
│       └── SKILL.md
│
├── .env
├── package.json
└── README.md
```

---

## API DE LA MLB — ENDPOINTS CONFIRMADOS Y FUNCIONALES

Base URL: `https://statsapi.mlb.com/api/v1`

### Equipos y Rosters
```
GET /teams?sportId=1&activeStatus=Yes          → Lista de los 30 equipos
GET /teams/{teamId}/roster?rosterType=active&season=2026  → Roster activo
GET /teams/{teamId}/roster?rosterType=40Man&season=2026   → Roster 40-man
GET /teams/{teamId}/roster?rosterType=fullSeason&season=2026 → Roster completo
```

### Calendario y Juegos
```
GET /schedule?sportId=1&date=2026-03-28&hydrate=probablePitcher  → Juegos del día con lanzadores probables
GET /schedule?sportId=1&startDate=2026-03-28&endDate=2026-03-30  → Rango de fechas
GET /game/{gamePk}/feed/live  → Datos en vivo de un juego
GET /game/{gamePk}/boxscore   → Boxscore
```

### Jugadores y Estadísticas
```
GET /people/{playerId}?hydrate=stats(group=[hitting,pitching],type=[season,career],season=2026)
GET /teams/{teamId}/stats?stats=season&group=hitting&season=2026
GET /teams/{teamId}/stats?stats=season&group=pitching&season=2026
```

### Notas importantes de la API:
- **No requiere API key** — es pública y gratuita
- **No tiene headers CORS** — NECESITAS un backend como proxy
- **season** debe ser el año actual (2026), con fallback a 2025
- Los rosters se cargan como `rosterType=active` primero, luego `fullSeason`, luego `40Man`
- El campo `position.type === "Pitcher"` diferencia lanzadores de jugadores de campo
- `hydrate=probablePitcher` en schedule devuelve el lanzador abridor confirmado del día

---

## LOS 30 EQUIPOS MLB — ESTRUCTURA DE DATOS

```javascript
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
```

---

## MOTOR DE PREDICCIÓN — VARIABLES Y PESOS

### Para predicción de HITS (P(≥1 hit en el juego)):

**Variables del bateador:**
| Variable | Peso | Fuente API |
|----------|------|------------|
| Batting Average (AVG) | 0.25 | `stats.avg` |
| On-Base Percentage (OBP) | 0.15 | `stats.obp` |
| Slugging (SLG) | 0.10 | `stats.slg` |
| OPS | 0.05 (bonus si > .850) | `stats.ops` |
| Strikeout Rate (K%) | -0.025 (penalidad si > 28%) | `stats.strikeOuts / stats.atBats` |
| Hits per Game | 0.03 (bonus si > 1.2) | `stats.hits / stats.gamesPlayed` |

**Variables del lanzador rival:**
| Variable | Peso | Fuente API |
|----------|------|------------|
| ERA | 0.005 por punto sobre 4.00 | `stats.era` |
| WHIP | 0.015 (bonus si > 1.40) | `stats.whip` |
| K/9 | -0.02 (penalidad si > 10) | `stats.strikeoutsPer9Inn` |
| Hits/9 IP | 0.015 (bonus si > 9) | `stats.hits / stats.inningsPitched * 9` |

**Factores contextuales:**
| Factor | Ajuste |
|--------|--------|
| Jugar como local | +1.2% |

**Fórmula final:**
```
P(hit por turno) = 0.245 + sum(ajustes)  [rango: 0.10 a 0.85]
P(≥1 hit en juego) = 1 - (1 - P_turno)^4  [asumiendo 4 turnos al bate]
```

### Para predicción de JUEGO GANADO:
- Base: 54% equipo local
- Ajustes por: carreras/juego, OPS del equipo, AVG del equipo
- Rango final: 30% a 75%

### Para predicción de JONRÓN:
- HR Rate = HR / AB
- P(HR en juego) = HR_Rate × 4 turnos esperados
- Ajuste por ERA del lanzador y HR/9 permitidos
- Rango máximo: 40%

### Niveles de riesgo:
- **Alto (Favorable)**: probabilidad > 80%
- **Moderado-Alto**: probabilidad > 70%
- **Medio**: probabilidad 50-70%
- **Bajo (Desfavorable)**: probabilidad < 50%

### Confianza:
- +15% si jugador tiene > 100 juegos
- +8% si > 50 juegos
- -10% si < 50 juegos
- Rango: 25% a 85%

---

## SKILLS QUE DEBES CREAR

### Skill 1: `mlb-api-integration`

```markdown
---
name: mlb-api-integration
description: "Skill para integración con la MLB Stats API (statsapi.mlb.com).
Usa esta skill siempre que necesites hacer llamadas a la API de la MLB, obtener
rosters de equipos, estadísticas de jugadores, calendario de juegos, lanzadores
probables, o cualquier dato relacionado con la MLB. Incluye manejo de CORS via
backend proxy, cache de respuestas, y fallback entre temporadas (2026 → 2025).
Triggers: MLB API, roster, estadísticas MLB, schedule, probable pitcher, boxscore,
statsapi, datos de béisbol."
---
```

**Contenido del skill:**
- Todos los endpoints documentados con ejemplos
- Función de proxy para evitar CORS
- Sistema de cache con TTL (rosters: 1 hora, stats: 30 min, schedule: 5 min)
- Manejo de errores y fallbacks entre temporadas
- Parseo de respuestas de la API (cómo extraer pitchers vs position players)
- Rate limiting para no sobrecargar la API

### Skill 2: `prediction-engine`

```markdown
---
name: prediction-engine
description: "Motor de predicción sabermetrica para béisbol MLB. Usa esta skill
cuando necesites calcular probabilidades de hits, jonrones o juegos ganados.
Incluye todas las fórmulas, pesos, variables y factores de ajuste basados en
sabermetría avanzada. Triggers: predicción MLB, probabilidad hit, modelo predictivo,
sabermetría, calcular probabilidad, motor de análisis, factores de ajuste,
machine learning béisbol."
---
```

**Contenido del skill:**
- Todas las fórmulas de predicción documentadas
- Pesos de cada variable con justificación sabermetrica
- Función calculateHitProbability() completa
- Función calculateWinProbability() completa
- Función calculateHRProbability() completa
- Cálculo de niveles de riesgo y confianza
- Limitaciones documentadas (BABIP, intangibles, clima)
- Guía para agregar nuevas variables en el futuro

### Skill 3: `sabermetrics-data`

```markdown
---
name: sabermetrics-data
description: "Referencia completa de sabermetría y métricas avanzadas de béisbol.
Usa esta skill cuando necesites entender métricas como WAR, OPS, FIP, BABIP,
wRC+, Barrel%, Exit Velocity, Sprint Speed. Incluye definiciones, fórmulas,
rangos de referencia y cómo se usan en modelos predictivos. Triggers: sabermetría,
métricas béisbol, WAR, OPS, FIP, BABIP, exit velocity, barrel rate, wRC+,
estadísticas avanzadas, explicar métrica."
---
```

**Contenido del skill:**
- Definición de cada métrica sabermetrica
- Rangos de referencia (ej: AVG .300+ = elite, .250 = promedio)
- Fórmulas de cálculo
- Correlación con predicción de hits (peso de cada métrica)
- Probabilidad de Hit por Capas (Velocidad Salida: 0.64, Ángulo: 0.28, Sprint: 1.00)
- Fuentes de datos: Baseball Savant, FanGraphs, Baseball Reference

### Skill 4: `mlb-frontend`

```markdown
---
name: mlb-frontend
description: "Skill para crear interfaces de usuario de la app MLB Predictor Pro.
Usa esta skill cuando necesites crear o modificar componentes React del frontend:
selectores de equipos por liga/división, paneles de roster con separación
lanzadores/campo, gauges de probabilidad, tarjetas de resultado, selectores de
lanzadores con probable del día destacado. Triggers: componente React MLB,
interfaz predicción, selector equipos, panel roster, gauge probabilidad,
diseño dashboard béisbol, UI deportiva."
---
```

**Contenido del skill:**
- Estructura de componentes React
- Paleta de colores y tipografía del proyecto
- Patrones de UX para selectores de equipos (Liga → División → Equipo)
- Cómo mostrar rosters separados (Lanzadores vs Campo)
- Diseño del gauge de probabilidad (SVG circular)
- Formato de salida JSON para predicciones
- Responsive design breakpoints

---

## FLUJO DE USUARIO EN LA APP

1. **Seleccionar módulo**: Hits / Juegos Ganados / Jonrones
2. **Seleccionar fecha**: Calendario con fecha actual por defecto
3. **Seleccionar equipos**:
   - Local: Liga → División → Equipo
   - Visitante: Liga → División → Equipo
4. **Rosters se cargan automáticamente** al seleccionar equipo
5. **Ver rosters completos** (toggle): Lanzadores + Jugadores de campo con conteo
6. **Seleccionar lanzadores**: Auto-detecta probable del día con ⭐, permite cambiar a cualquier otro
7. **Seleccionar bateador** (si módulo es Hits o HR): Elegir del roster del equipo local o visitante
8. **Ver Predicción**: Ejecuta análisis y muestra resultado con:
   - Gauge circular de probabilidad
   - Factores clave que influyen
   - Nivel de riesgo y confianza
   - Estadísticas usadas
   - Salida JSON estructurada
9. **Limpiar**: Resetea solo la predicción
10. **Reiniciar Todo**: Limpia todo y empieza de cero

---

## FORMATO DE SALIDA JSON ESPERADO

```json
{
  "jugador": "Aaron Judge",
  "id_jugador": "592450",
  "partido": "SF vs NYY",
  "fecha": "2026-03-28",
  "probabilidad_hit": "78%",
  "confianza": "72%",
  "riesgo": "Moderado-Alto",
  "factores_clave": [
    "Promedio de bateo alto: .310",
    "OPS elite: .920",
    "Lanzador con ERA alta: 4.44",
    "Ventaja de visitante en Oracle Park"
  ],
  "estadisticas_usadas": {
    "bateador": { "avg": ".310", "obp": ".425", "slg": ".650", "ops": ".920" },
    "lanzador": { "era": "4.44", "whip": "1.35", "k9": "9.5" }
  }
}
```

---

## LIMITACIONES QUE DEBE MOSTRAR LA APP

La app SIEMPRE debe ser transparente con estas limitaciones:
- El BABIP introduce aleatoriedad que ningún modelo puede capturar
- Factores intangibles (liderazgo, presión, fatiga de viaje) no están incluidos
- El clima y las condiciones del estadio no están considerados
- Equipos enteros de analistas profesionales no superan el 75% de acierto
- Las predicciones se basan EXCLUSIVAMENTE en datos históricos verificables
- La confianza nunca debe superar el 85% — cualquier claim de 95% es deshonesto

---

## INSTRUCCIONES DE EJECUCIÓN PARA CLAUDE CODE

### Paso 1: Crear la estructura del proyecto
```bash
mkdir mlb-predictor-pro && cd mlb-predictor-pro
npx create-react-app client
mkdir -p server/src/{routes,services,middleware,models}
mkdir -p skills/{mlb-api-integration,prediction-engine,sabermetrics-data,mlb-frontend}
```

### Paso 2: Crear los 4 Skills primero
Crea los archivos SKILL.md para cada skill siguiendo la estructura descrita arriba.
Los skills servirán como documentación viva y referencia para todo el desarrollo.

### Paso 3: Backend (Express + Proxy MLB API)
- Express server en puerto 3001
- Proxy a statsapi.mlb.com para eliminar CORS
- Cache con node-cache (TTL configurable por tipo de dato)
- Rate limiting para proteger la API
- Endpoints RESTful para roster, schedule, stats, predicciones

### Paso 4: Frontend (React)
- Componentes modulares siguiendo la estructura de componentes descrita
- Custom hooks para lógica reutilizable
- Estado global con Context API o zustand
- Diseño dark mode por defecto con la paleta de colores definida
- Responsive para móvil y desktop

### Paso 5: Motor de predicción
- Implementar las 3 funciones de predicción (hits, wins, HR)
- Validar con datos reales de la API
- Documentar cada variable y su peso

### Paso 6: Testing y Deploy
- Tests unitarios para el motor de predicción
- Tests de integración para los endpoints de la API
- Deploy a Antigravity

---

## NOTAS FINALES

- La temporada MLB 2026 ya empezó (Opening Day fue 25 de marzo 2026)
- Usa SIEMPRE `new Date().getFullYear()` para detectar el año — NUNCA hardcodear
- Si la API no tiene datos de 2026, hacer fallback a 2025
- El roster `active` es el más confiable para jugadores del día
- El lanzador probable viene del endpoint `/schedule` con `hydrate=probablePitcher`
- Los lanzadores se identifican con `position.type === "Pitcher"`
- Aaron Judge (ID: 592450) y Shohei Ohtani son buenos casos de prueba
