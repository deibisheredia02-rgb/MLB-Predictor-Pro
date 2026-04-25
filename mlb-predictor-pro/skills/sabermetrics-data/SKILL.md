---
name: sabermetrics-data
description: "Referencia completa de sabermetría y métricas avanzadas de béisbol. Usa esta skill cuando necesites entender métricas como WAR, OPS, FIP, BABIP, wRC+, Barrel%, Exit Velocity, Sprint Speed. Incluye definiciones, fórmulas, rangos de referencia y cómo se usan en modelos predictivos. Triggers: sabermetría, métricas béisbol, WAR, OPS, FIP, BABIP, exit velocity, barrel rate, wRC+, estadísticas avanzadas, explicar métrica."
---

# Sabermetrics Reference Guide

## Métricas Básicas

### AVG (Batting Average)
- **Fórmula**: H / AB
- **Elite**: .300+, **Promedio**: .250, **Bajo**: <.220
- **Peso en predicción de hits**: Alto (0.25)

### OBP (On-Base Percentage)
- **Fórmula**: (H + BB + HBP) / (AB + BB + HBP + SF)
- **Elite**: .370+, **Promedio**: .320, **Bajo**: <.290
- **Peso en predicción**: Medio (0.15)

### SLG (Slugging Percentage)
- **Fórmula**: (1B + 2×2B + 3×3B + 4×HR) / AB
- **Elite**: .500+, **Promedio**: .400, **Bajo**: <.350
- **Peso en predicción**: Medio (0.10)

### OPS (On-Base Plus Slugging)
- **Fórmula**: OBP + SLG
- **Elite**: .850+, **Promedio**: .720, **Bajo**: <.650

## Métricas Avanzadas

### WAR (Wins Above Replacement)
- Valor total del jugador en victorias sobre reemplazo
- **Elite**: 5+, **Bueno**: 2-4, **Promedio**: 1-2

### FIP (Fielding Independent Pitching)
- ERA independiente de la defensa
- **Fórmula**: (13×HR + 3×(BB+HBP) - 2×K) / IP + C_FIP
- **Elite**: <3.00, **Promedio**: 4.00, **Malo**: >5.00

### BABIP (Batting Average on Balls in Play)
- **Fórmula**: (H - HR) / (AB - K - HR + SF)
- **Liga promedio**: .300 — alta varianza, no predecible confiablemente

### wRC+ (Weighted Runs Created Plus)
- Producción ofensiva ajustada por parque y liga
- **Elite**: 130+, **Promedio**: 100, **Bajo**: <80

## Métricas Statcast

### Exit Velocity (Velocidad de Salida)
- Velocidad de la pelota al salir del bate
- **Elite**: 95+ mph, **Promedio**: 88 mph
- **Probabilidad de hit con 95+ mph**: 0.64

### Launch Angle (Ángulo de Salida)
- Ángulo óptimo para jonrón: 25-35 grados
- **Probabilidad ajustada por ángulo**: 0.28 factor

### Sprint Speed
- Velocidad del corredor en pies/segundo
- **Elite**: 28+ ft/s, **Promedio**: 27 ft/s
- **Probabilidad de infield hit**: 1.00 para velocidades > 29 ft/s

## Fuentes de Datos
- Baseball Savant: `baseballsavant.mlb.com`
- FanGraphs: `fangraphs.com`
- Baseball Reference: `baseball-reference.com`
