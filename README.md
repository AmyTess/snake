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

Aktueller Stand: P0–P2. Spielfeld und Startschlange werden gezeichnet, die
Futter- und Wachstumslogik steht. Darstellung von Futter, Eingabe und
Spielschleife folgen in P3–P5 (siehe `ROADMAP.md`).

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
| `src/game/types.ts`    | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`    | reine Spiellogik: `createGame`, `step`, Kollisionen  |
| `src/render/canvas.ts` | zeichnet einen `GameState`                            |
| `src/main.ts`          | Verdrahtung von Canvas und State                      |
| `tests/`               | Vitest-Tests der Spiellogik                           |
| `index.html`           | Seite mit Canvas                                      |

## Lernen

- `AGENTS.md` – Regeln, Architektur, Lesbarkeitsleitfaden und Befehle
- `ROADMAP.md` – Pakete P3–P7 mit Abnahmekriterien und Start-Prompts
- Ein Paket pro Session; nach jedem Paket `typecheck`, `test`, `build`
- Lesbarkeit vor Cleverness: der Code soll ohne Vorwissen verständlich sein
