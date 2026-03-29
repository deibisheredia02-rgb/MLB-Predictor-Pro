# ⚾ MLB Predictor Pro

Aplicación web de análisis predictivo de béisbol MLB. Predice hits, jonrones y ganadores de partidos usando datos en tiempo real de la MLB Stats API oficial.

## 🚀 Usar la app

**[→ Abrir MLB Predictor Pro](https://TU-USUARIO.github.io/mlb-predictor-pro/)**

## ✨ Funcionalidades

- **⚾ Predicción de Hits** — Probabilidad de que un bateador conecte al menos 1 hit
- **🏆 Juegos Ganados** — Qué equipo tiene más probabilidad de ganar
- **💥 Jonrones** — Probabilidad de que un bateador pegue un home run
- **🔬 Análisis Completo del Partido** — Analiza TODOS los jugadores de ambos rosters automáticamente:
  - Ganador probable con porcentaje
  - Top candidatos a jonrón por equipo
  - Ranking completo de bateadores por equipo

## 📊 Fuente de datos

- **MLB Stats API oficial** (`statsapi.mlb.com`) — la misma fuente que `mlb.com/stats`
- Sin API key requerida
- Estadísticas temporada 2025 completa como referencia principal (temporada 2026 en curso)
- Auto-detección de lanzadores probables del día

## ⚠️ Limitaciones del modelo

- Basado exclusivamente en estadísticas históricas verificables
- BABIP, clima, fatiga y presión no están incluidos
- Confianza máxima: 85% — analistas profesionales no superan 75%

## 🛠️ Tecnología

- React 18 (CDN) + Babel Standalone
- Sin instalación requerida — abre directo en el navegador
- CORS proxies encadenados para acceso a MLB API
