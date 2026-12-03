# AGENTS.md

Leitfaden für Agenten in diesem Repository. Bitte zuerst lesen.

## Projekt

Snake im Browser – gleichzeitig ein Lernprojekt für Agentic Coding.

- Stack: TypeScript (strict), Vite, Canvas, Vitest
- Keine Laufzeit-Abhängigkeiten (bewusst)
- Spiellogik ist DOM-frei und vollständig unit-getestet
- Aufgaben stehen in `ROADMAP.md` (ein Paket pro Session)

## Befehle

Unter Windows/PowerShell ist `npm.ps1` per Execution Policy blockiert. Dort
`npm.cmd` verwenden; in cmd/bash funktioniert `npm`.

```bash
npm.cmd install
npm.cmd run dev         # Vite-Dev-Server
npm.cmd test            # Tests einmalig
npm.cmd run test:watch  # Tests im Watch-Modus
npm.cmd run typecheck   # tsc ohne Emit
npm.cmd run build       # Typecheck + Produktions-Build
npm.cmd run preview     # Build lokal ansehen
```

Definition of Done: `typecheck`, `test` und `build` sind grün.

## Architektur

| Pfad                 | Zweck                                              |
| -------------------- | -------------------------------------------------- |
| `src/game/types.ts`  | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`  | reine Spiellogik (`createGame`, `step`, Kollisionen) |
| `src/render/canvas.ts` | zeichnet einen `GameState` auf ein Canvas        |
| `src/main.ts`        | Verdrahtung: Canvas holen, State anlegen, zeichnen |
| `tests/`             | Vitest-Tests für die Spiellogik                    |
| `index.html`         | Seite und Canvas-Element                           |

**Harte Regel:** `src/game/` importiert nichts aus `render/`, `main.ts` oder
dem DOM. Spiellogik muss ohne Browser laufen und testbar bleiben.

## Konventionen

- Imports ohne Dateiendung (Vite/bundler-Resolution).
- `strict` und `noUncheckedIndexedAccess` sind aktiv; keine `any`-Auswege.
- `step()` und andere Logikfunktionen sind **rein**: Eingabe nicht mutieren,
  neuen Zustand zurückgeben.
- Zufall und Zeit werden injiziert (RNG bzw. `Date`), nie direkt in der Logik
  verwendet – sonst sind Tests nicht reproduzierbar.
- Tests beschreiben Verhalten mit konkreten Zuständen, keine Snapshots.
- Neue Tests in `tests/` ergänzen, passend zum Modul.

## Guardrails

- Keine neuen Laufzeit-Abhängigkeiten ohne ausdrückliche Freigabe.
- Tests nicht löschen oder abschwächen, nur um grün zu werden.
- Keine Spielregeln ins Rendering oder in Event-Handler verschieben.
- Öffentliche Funktionssignaturen nur mit angepassten Tests ändern.
- Keine Secrets, keine Netzwerkaufrufe, keine Telemetrie.

## Arbeitsweise für Agenten

1. Ein Paket aus `ROADMAP.md` wählen.
2. Kurz Plan + betroffene Dateien nennen.
3. Kleine Änderung umsetzen, Tests zuerst/parallel ergänzen.
4. `typecheck`, `test`, `build` ausführen und Ergebnis zeigen.
5. Diff selbst prüfen, dann committen.

Aktueller Stand: P0 (Gerüst), P1 (Kernmodell) und P2 (Futter/Wachstum) sind
umgesetzt; P2 enthält zusätzlich die Review-Fixes (Eingabevalidierung in
`createGame`, RNG-Vertrag in `spawnFood`, Sieg nur bei vollem Board).
