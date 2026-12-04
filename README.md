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

Aktueller Stand: P0–P7 und die folgenden Ausbaustufen sind umgesetzt. Ein
Hauptmenü führt zu Spiel, Bestenliste, Anleitung und Einstellungen; im Spiel
öffnet Esc das Pausenmenü mit Fortsetzen, Neustart und Zurück zum Menü. Die
Bestenliste zeigt die besten fünf Runden mit Name und lässt sich dort
zurücksetzen. Nach einem Top-5-Ergebnis fragt das Spiel nach einem Namen; der
zuletzt genutzte Name wird beim nächsten Mal vorgeschlagen. In den Einstellungen
lassen sich das Tempo (Langsam/Normal/Schnell), die Soundeffekte und die
Titelmusik wählen. Eine kurze, eingängige Musikschleife begleitet das Spiel – im
Menü lauter, im Spiel leiser – und startet erst nach der ersten Nutzeraktion,
wie es Browser für Audio verlangen. Kurze, leise Töne begleiten gefressenes
Futter und neue Bestwerte; Game over ohne neuen Bestwert und Menüklicks bleiben
still. Leertaste oder P startet, pausiert und startet nach Game over neu,
Pfeiltasten/WASD steuern die Schlange. Futter, Punktestand und Highscore werden
direkt im Canvas angezeigt. Bestenliste, letzter Spielername, Tempo, Sound- und
Musik-Einstellung liegen im `localStorage`, überleben einen Reload und lassen
sich zurücksetzen bzw. ändern. Alle Konstanten stehen in `src/config.ts`.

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
| `src/config.ts`        | zentrale Konstanten: Feldgröße, Tempo, Farben, Maße  |
| `src/game/types.ts`    | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`    | reine Spiellogik: `createGame`, `step`, `turn`, Statusübergänge |
| `src/game/timing.ts`   | Tick-Intervall abhängig von Score und Tempo           |
| `src/input/keyboard.ts` | Tastatur-Mapping und `bindKeyboard`                 |
| `src/render/canvas.ts` | Board, Futter, Snake, HUD und Overlays; Maße und DPR |
| `src/highscore.ts`     | Highscore und Bestenliste (Top 5) mit Namen laden, speichern und zurücksetzen |
| `src/player-name.ts`   | Spielernamen bereinigen, laden und speichern         |
| `src/settings.ts`      | Tempo und Sound laden, speichern und validieren      |
| `src/sound.ts`         | kurze, synthetische Soundeffekte über die Web Audio API |
| `src/storage.ts`       | abgesicherte `localStorage`-Zugriffe                  |
| `src/main.ts`          | Menüs, Canvas, State und rAF-Loop                     |
| `tests/`               | Vitest-Tests für Spiellogik, Eingabe, Rendering, Bestenliste, Einstellungen und Sound |
| `index.html`           | Seite mit Canvas und Menü-Overlays                    |

## Lernen

- `AGENTS.md` – Regeln, Architektur, Lesbarkeitsleitfaden und Befehle
- `ROADMAP.md` – Pakete P0–P7 mit Abnahmekriterien und Start-Prompts
- Ein Paket pro Session; nach jedem Paket `typecheck`, `test`, `build`
- Lesbarkeit vor Cleverness: der Code soll ohne Vorwissen verständlich sein
