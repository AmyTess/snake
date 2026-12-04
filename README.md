# Snake

Snake im Browser – und ein Lernprojekt für Agentic Coding. Die Spiellogik ist
DOM-frei, vollständig getestet und in kleine Pakete zerlegt. Der Code ist
bewusst anfängerfreundlich: einfache Struktur, sprechende Namen, keine
spekulativen Abstraktionen.

## Schnellstart

```bash
npm.cmd install
npm.cmd run dev
```

Dann die angezeigte URL öffnen (standardmäßig <http://localhost:5173>).

> Windows/PowerShell: `npm.ps1` ist oft durch die Execution Policy blockiert.
> Deshalb `npm.cmd`. In cmd oder bash genügt `npm`.

Aktueller Stand: P0–P7, die Roadmap ist abgeschlossen. Das Spiel ist
vollständig spielbar: Leertaste oder P startet, pausiert und startet nach Game
over neu, Pfeiltasten/WASD steuern die Schlange. Futter, Punktestand und
Highscore werden direkt im Canvas angezeigt, Overlays führen durch Start,
Pause, Game over und Sieg. Der Highscore liegt im `localStorage`, überlebt
einen Reload und lässt sich mit einer Schaltfläche zurücksetzen. Alle
Konstanten stehen in `src/config.ts`.

## Scripts

```bash
npm.cmd run dev         # Dev-Server mit Hot Reload
npm.cmd test            # Tests einmalig
npm.cmd run test:watch  # Tests im Watch-Modus
npm.cmd run typecheck   # TypeScript prüfen
npm.cmd run build       # Typecheck + Produktions-Build nach dist/
npm.cmd run preview     # Build lokal ansehen
```

## Struktur

| Pfad                   | Zweck                                                |
| ---------------------- | ---------------------------------------------------- |
| `src/config.ts`        | zentrale Konstanten: Feldgröße, Tick, Farben, Maße   |
| `src/game/types.ts`    | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`    | reine Spiellogik: `createGame`, `step`, `turn`, Statusübergänge |
| `src/game/timing.ts`   | Tick-Intervall abhängig vom Score                     |
| `src/input/keyboard.ts` | Tastatur-Mapping und `bindKeyboard`                 |
| `src/render/canvas.ts` | Board, Futter, Snake, HUD und Overlays; Maße und DPR |
| `src/highscore.ts`     | Highscore laden, speichern und zurücksetzen          |
| `src/main.ts`          | Canvas, State und rAF-Loop                            |
| `tests/`               | Vitest-Tests für Spiellogik, Eingabe, Rendering und Highscore |
| `index.html`           | Seite mit Canvas und Reset-Schaltfläche              |

## Lernen

- `AGENTS.md` – Regeln, Architektur, Lesbarkeitsleitfaden und Befehle
- `ROADMAP.md` – Pakete P0–P7 mit Abnahmekriterien und Start-Prompts
- Ein Paket pro Session; nach jedem Paket `typecheck`, `test`, `build`
- Lesbarkeit vor Cleverness: der Code soll ohne Vorwissen verständlich sein
