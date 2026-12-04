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
| `src/config.ts`      | zentrale Konstanten (Feldgröße, Tempo-Presets, Bestenliste, Farben, Maße) |
| `src/game/types.ts`  | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`  | reine Spiellogik (`createGame`, `step`, `turn`, Kollisionen) |
| `src/game/timing.ts` | Tick-Intervall abhängig von Score und Tempo       |
| `src/input/keyboard.ts` | Tastatur-Mapping und `bindKeyboard` (DOM-seitig) |
| `src/render/canvas.ts` | zeichnet Board, Futter, Snake, HUD und Overlays (DPR-fähig) |
| `src/highscore.ts`   | Highscore und Bestenliste (Top 5) mit Namen laden, speichern und zurücksetzen (Storage injiziert, Fallback) |
| `src/player-name.ts` | Spielernamen bereinigen, laden und speichern     |
| `src/settings.ts`    | Tempo, Sound und Musik laden, speichern und validieren |
| `src/audio.ts`       | gemeinsamer AudioContext für Effekte und Musik   |
| `src/sound.ts`       | kurze, synthetische Soundeffekte (Web Audio API) |
| `src/music.ts`       | eingängige Titelmusik mit leiser Spiel-Untermalung |
| `src/storage.ts`     | abgesicherte Storage-Zugriffe für Bestenliste, Spielernamen, Tempo, Sound und Musik |
| `src/main.ts`        | Verdrahtung: Menüs, Canvas, State, rAF-Loop, Rendern |
| `tests/`             | Vitest-Tests für Spiellogik, Eingabe, Rendering, Bestenliste, Einstellungen, Sound und Musik |
| `index.html`         | Seite mit Canvas und Menü-Overlays                |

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

## Lesbarkeit & Anfängerfreundlichkeit

Dieses Projekt ist ein Lernprojekt. Der Code wird von Menschen gelesen, die
TypeScript noch lernen – Lesbarkeit geht vor Cleverness und Kürze.

- **Keine vorauseilenden Abstraktionen (YAGNI):** keine Interfaces, Factories,
  Konfigurationsobjekte oder generischen Typen für hypothetische Fälle. Erst
  abstrahieren, wenn ein zweiter konkreter Bedarf existiert.
- **Kleine, ehrliche Funktionen:** eine Aufgabe pro Funktion, früh zurückgeben,
  tiefe Verschachtelung vermeiden. Richtwert: 20–30 Zeilen.
- **Sprechende Namen:** `nextHead`, `freeCells`, `eats` statt `p`, `arr`, `tmp`.
  Etablierte Kürzel wie `rng` sind in Ordnung, wenn sie einmal erklärt sind.
- **Keine cleveren Tricks:** keine Bit-Tricks, keine dichten Einzeiler, keine
  impliziten Seiteneffekte. Lieber drei klare Zeilen als eine schwer lesbare.
- **Explizite Typen an den Rändern:** öffentliche Funktionen haben klare
  Parameter- und Rückgabetypen. Keine `any`, keine unnötigen `as`-Casts.
- **Kommentare erklären das Warum**, nicht das Was. Der Code soll sich selbst
  erklären; Kommentare begründen Entscheidungen oder warnen vor Fallen.
- **Keine toten Zweige und keine Optionen ohne Aufrufer.** Ungenutzte Parameter,
  Flags und defensive Checks, die nie greifen können, weglassen oder begründen.
- **Tests sind Dokumentation:** ein Verhalten pro Test, konkrete Werte,
  beschreibende Namen – verständlich, ohne den Produktivcode zu lesen.

Bei Reviews ist Lesbarkeit ein eigenes Kriterium, nicht nur Korrektheit:
„Würde eine Anfängerin diese Funktion ohne Erklärung verstehen?“

## Guardrails

- Keine neuen Laufzeit-Abhängigkeiten ohne ausdrückliche Freigabe.
- Tests nicht löschen oder abschwächen, nur um grün zu werden.
- Keine Spielregeln ins Rendering oder in Event-Handler verschieben.
- Öffentliche Funktionssignaturen nur mit angepassten Tests ändern.
- Lesbarkeit nicht zugunsten von Kürze oder Cleverness opfern.
- Keine Abstraktion ohne konkreten zweiten Anwendungsfall.
- Keine Secrets, keine Netzwerkaufrufe, keine Telemetrie.

## Arbeitsweise für Agenten

1. Ein Paket aus `ROADMAP.md` wählen.
2. Kurz Plan + betroffene Dateien nennen; bei mehreren Lösungen die einfachere
   wählen.
3. Kleine Änderung umsetzen, Tests zuerst/parallel ergänzen.
4. `typecheck`, `test`, `build` ausführen und Ergebnis zeigen.
5. Diff selbst prüfen, dann committen.

Aktueller Stand: P0 (Gerüst) bis P7 (Härtung und Doku) sind umgesetzt. Der
rAF-Loop in `src/main.ts` ist dünn; die Zustandsübergänge liegen rein in
`src/game/state.ts`, das Tick-Intervall in `src/game/timing.ts`, alle
Konstanten in `src/config.ts`. P2 enthält zusätzlich die Review-Fixes
(Eingabevalidierung in `createGame`, RNG-Vertrag in `spawnFood`, Sieg nur bei
vollem Board); P7 schützt die Storage-Zugriffe und testet die Randfälle. Haupt-
und Pausenmenü sowie die Bestenliste liegen als HTML-Overlays in `index.html`;
`src/main.ts` verdrahtet sie mit State und Tastatur. Nach einem Top-5-Ergebnis
fragt ein Overlay nach dem Spielernamen. Bestenliste, letzter Spielername, Tempo,
Sound- und Musik-Einstellung nutzen gemeinsam die abgesicherten Helfer in
`src/storage.ts`. Soundeffekte und Titelmusik kommen synthetisch aus
`src/sound.ts` und `src/music.ts` (Web Audio, keine Audiodateien). Die Effekte
begleiten nur Futter und neue Bestwerte; die Musik läuft im Menü lauter als im
Spiel und startet erst nach der ersten Nutzeraktion.
