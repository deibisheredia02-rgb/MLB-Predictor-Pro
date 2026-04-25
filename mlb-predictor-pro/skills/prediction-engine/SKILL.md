---
name: prediction-engine
description: "Motor de predicción sabermetrica para béisbol MLB. Usa esta skill cuando necesites calcular probabilidades de hits, jonrones o juegos ganados. Incluye todas las fórmulas, pesos, variables y factores de ajuste basados en sabermetría avanzada. Triggers: predicción MLB, probabilidad hit, modelo predictivo, sabermetría, calcular probabilidad, motor de análisis, factores de ajuste, machine learning béisbol."
---

# Prediction Engine — MLB Predictor Pro

## Predicción de HITS (P(≥1 hit en el juego))

### Variables del Bateador
| Variable | Peso | Fuente API |
|----------|------|------------|
| Batting Average (AVG) | 0.25 | `stats.avg` |
| On-Base Percentage (OBP) | 0.15 | `stats.obp` |
| Slugging (SLG) | 0.10 | `stats.slg` |
| OPS | 0.05 (bonus si > .850) | `stats.ops` |
| Strikeout Rate (K%) | -0.025 (penalidad si > 28%) | `strikeOuts / atBats` |
| Hits per Game | 0.03 (bonus si > 1.2) | `hits / gamesPlayed` |

### Variables del Lanzador Rival
| Variable | Peso | Fuente API |
|----------|------|------------|
| ERA | 0.005 por punto sobre 4.00 | `stats.era` |
| WHIP | 0.015 (bonus si > 1.40) | `stats.whip` |
| K/9 | -0.02 (penalidad si > 10) | `stats.strikeoutsPer9Inn` |
| Hits/9 IP | 0.015 (bonus si > 9) | `hits/inningsPitched*9` |

### Factores Contextuales
| Factor | Ajuste |
|--------|--------|
| Jugar como local | +1.2% |

### Fórmula Final
```
P(hit por turno) = 0.245 + sum(ajustes)  [rango: 0.10 a 0.85]
P(≥1 hit en juego) = 1 - (1 - P_turno)^4  [4 turnos al bate]
```

## Predicción de JUEGO GANADO
- Base: 54% equipo local
- Ajustes: carreras/juego, OPS del equipo, AVG del equipo
- Rango: 30% a 75%

## Predicción de JONRÓN
- HR_Rate = HR / AB
- P(HR en juego) = HR_Rate × 4 turnos esperados
- Ajuste por ERA del lanzador y HR/9 permitidos
- Rango máximo: 40%

## Niveles de Riesgo
- **Alto (Favorable)**: > 80%
- **Moderado-Alto**: > 70%
- **Medio**: 50-70%
- **Bajo (Desfavorable)**: < 50%

## Confianza del Modelo
- +15% si jugador tiene > 100 juegos
- +8% si > 50 juegos
- -10% si < 50 juegos
- Rango: 25% a 85%

## Limitaciones del Modelo
- BABIP introduce aleatoriedad no capturable
- Factores intangibles (liderazgo, presión, fatiga) no incluidos
- Clima y condiciones del estadio no considerados
- Equipos profesionales no superan 75% de acierto
- Confianza máxima: 85% — cualquier claim de 95% es deshonesto
