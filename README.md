# makefun-best-arcade-game-20261202
[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Kiowayyy2109/makefun-best-arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Kiowayyy2109/makefun-best-arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Voidforge Arena.** A neon arena survival shooter in the browser, played
with keyboard and mouse. You pilot the last forge-ship inside a sealed void
arena while waves of geometric husks pour in from the edges to tear it apart.

Five husk kinds, each with its own way of hunting: **darts** (fast triangles
that fly straight at you), **weavers** (diamonds that swerve as they close),
**splitters** (hexagons that burst into two mites when destroyed), **mites**
(tiny, quick, fragile) and **bulwarks** (armoured octagons that soak cannon
fire and arrive every fourth wave). Aim with the mouse, hold click (or F) to
fire, and dash through gaps with Shift or Space — a clean dash passes through
husks unharmed. Fallen husks drop stars (+150) and, rarely, hearts that repair
one hull. Score at the top, wave number in the centre, hull pips in the
corner; the run ends when the hull does, and the game-over screen shows the
final score, waves survived and husks scrapped.

- Wave system with intermissions, escalating mixes and a bulwark every 4th wave
- Particles, screen shake, score popups, a dash-readiness ring and a pulsing
  arena ring between waves; starfield and grid backdrop
- Synthesized WebAudio sound effects (cannon, explosions, dash, pickups, wave
  horn, ship lost) — no audio files
- Title, pause and game-over screens; best score kept between visits
- Deterministic seeded runs (`?seed=N`); screenshot scenes via
  `?shot=start|play|end` — the play and end scenes are flown by an autopilot
  playing the real rules

## Run it

```
node main.ts          # hands the game in: writes the dossier to /output
node serve.ts         # plays it locally at http://localhost:8080
```

<sub>Entered on [make.fun](https://make.fun/?ref=8b9bbsfs&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
