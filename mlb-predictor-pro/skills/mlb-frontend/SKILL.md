---
name: mlb-frontend
description: "Skill para crear interfaces de usuario de la app MLB Predictor Pro. Usa esta skill cuando necesites crear o modificar componentes React del frontend: selectores de equipos por liga/división, paneles de roster con separación lanzadores/campo, gauges de probabilidad, tarjetas de resultado, selectores de lanzadores con probable del día destacado. Triggers: componente React MLB, interfaz predicción, selector equipos, panel roster, gauge probabilidad, diseño dashboard béisbol, UI deportiva."
---

# MLB Frontend — Design System

## Paleta de Colores (Dark Mode)
```css
--bg-primary: #0a0e1a
--bg-secondary: #111827
--bg-card: #1a2235
--accent-blue: #3b82f6
--accent-green: #10b981
--accent-yellow: #f59e0b
--accent-red: #ef4444
--text-primary: #f1f5f9
--text-secondary: #94a3b8
--border: #1e293b
```

## Estructura de Componentes

### ModuleSelector
- 3 botones: Hits / Juegos Ganados / Jonrones
- Estado activo con borde de color
- Iconos: ⚾ / 🏆 / 💥

### TeamSelector
Flujo: Liga → División → Equipo
- Dropdown jerárquico
- Mostrar abbr y nombre completo

### RosterPanel
- Separar pitchers (position.type === "Pitcher") de position players
- Mostrar conteo: "12 Lanzadores | 14 Jugadores de campo"
- Toggle para mostrar/ocultar roster completo

### PitcherSelector
- Cargar probable pitcher del día automáticamente con ⭐
- Permitir cambiar a cualquier otro del roster
- Mostrar nombre + posición

### BatterSelector
- Listar solo position players (no pitchers)
- Mostrar nombre + posición + número de camiseta

### ProbabilityGauge
- SVG circular (180° arco)
- Color: rojo (<50%), amarillo (50-70%), verde (>70%)
- Número grande en el centro

### RiskBadge
- Colores: rojo (bajo), amarillo (medio), naranja (moderado-alto), verde (alto)

## Flujo de Usuario
1. Seleccionar módulo
2. Seleccionar fecha (default: hoy)
3. Seleccionar equipos (Local + Visitante)
4. Rosters cargan automáticamente
5. Seleccionar lanzadores (auto-detecta probable del día)
6. Seleccionar bateador (si Hits o HR)
7. Ver predicción con gauge, factores, JSON output
8. Limpiar o Reiniciar Todo

## Responsive Breakpoints
- Mobile: < 640px — stack vertical
- Tablet: 640-1024px — 2 columnas
- Desktop: > 1024px — layout completo 3 columnas

## Formato JSON de Salida
```json
{
  "jugador": "Aaron Judge",
  "id_jugador": "592450",
  "partido": "SF vs NYY",
  "fecha": "2026-03-28",
  "probabilidad_hit": "78%",
  "confianza": "72%",
  "riesgo": "Moderado-Alto",
  "factores_clave": ["..."],
  "estadisticas_usadas": {
    "bateador": { "avg": ".310", "obp": ".425", "slg": ".650", "ops": ".920" },
    "lanzador": { "era": "4.44", "whip": "1.35", "k9": "9.5" }
  }
}
```
