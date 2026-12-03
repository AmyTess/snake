# ROADMAP

Ein Paket pro Session. Reihenfolge so, dass jeder Schritt auf dem vorherigen
aufbaut. Nach P5 ist das Spiel vollständig spielbar.

## P0 – Gerüst ✅

Vite + TypeScript + Vitest, Canvas-Seite, AGENTS.md, Scripts.
Fertig: Dev-Server startet, Tests und Build laufen.

## P1 – Kernmodell ✅

`createGame`, `step`, Wand- und Selbstkollision, Schwanzzellen-Regel.
Alles rein und getestet, noch ohne Eingabe, Futter und Loop.

## P2 – Futter, Wachstum, Punkte

**Ziel:** Futter erscheint auf einer freien Zelle; Fressen verlängert die
Schlange und erhöht den Score.

**Abnahmekriterien**
- `GameState` bekommt `food: Point | null`.
- Futter landet nie auf der Schlange; ein injizierter RNG macht es
  deterministisch testbar.
- Beim Fressen wächst die Schlange um eins (Schwanz bleibt in diesem Tick
  stehen) und `score` steigt um 1.
- Neues Futter erscheint sofort; ist das Board voll, endet das Spiel als Sieg
  (`status: "won"` oder gleichwertig, in `types.ts` dokumentiert).
- Tests: Fressen, kein Futter auf Schlange, volles Board.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P2 um. Zeige zuerst Plan und betroffene
> Dateien, dann die Änderung mit Tests.

## P3 – Eingabe und Richtungsregeln

**Ziel:** Pfeiltasten/WASD steuern die Schlange.

**Abnahmekriterien**
- `turn(state, direction)` lehnt die exakte Gegenrichtung ab.
- Mehrere Eingaben pro Tick gehen nicht verloren: kleine Queue (max. 2).
- Entscheidend ist die zuletzt **ausgeführte** Richtung, nicht die zuletzt
  gedrückte Taste.
- Tastatur-Handler liegt außerhalb von `src/game/`; Logik bleibt DOM-frei.
- Tests: Gegenrichtung ignoriert, zwei schnelle Eingaben (up, dann left)
  werden beide ausgeführt, Pause-Taste toggelt den Status.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P3 um. Erkläre zuerst, wie die
> Input-Queue die 180°-Regel korrekt hält, dann implementiere mit Tests.

## P4 – Spielschleife und Zustände

**Ziel:** Spiel starten, pausieren, verlieren, neu starten.

**Abnahmekriterien**
- Fester Tick (z. B. 120 ms) über `requestAnimationFrame` + Akkumulator, nicht
  ein Schritt pro Frame.
- Statusübergänge: `ready → playing → paused → playing`, `→ gameover → ready`.
- Geschwindigkeit steigt mit dem Score (Intervall sinkt, Untergrenze beachten).
- Neustart setzt Score, Schlange und Futter zurück.
- Logik der Übergänge ist testbar; der rAF-Loop bleibt dünn.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P4 um. Trenne Zustandsübergänge
> (testbar) vom rAF-Loop (dünn) und zeige beide Teile getrennt.

## P5 – Rendering und HUD

**Ziel:** Vollständige Darstellung.

**Abnahmekriterien**
- Futter, Score und Overlays (Start, Pause, Game over) werden gezeichnet.
- Canvas berücksichtigt `devicePixelRatio` (scharfe Kanten).
- Kopf ist visuell vom Körper unterscheidbar.
- Kein Flackern, kein Layout-Sprung beim Neustart.
- Rendering liest nur den State, verändert ihn nicht.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P5 um. Achte auf devicePixelRatio und
> darauf, dass das Rendering den State nicht mutiert.

## P6 – Highscore und Feinschliff

**Ziel:** Highscore überlebt Reload; Bedienung fühlt sich sauber an.

**Abnahmekriterien**
- Highscore in `localStorage`, robust gegen kaputte/fehlende Werte.
- Pfeiltasten scrollen die Seite nicht; Canvas hat Fokus.
- Highscore zurücksetzen ist möglich.
- Tests für das Laden/Speichern mit einem Fake-Storage.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P6 um. Lagere die localStorage-Logik in
> ein eigenes Modul mit injizierbarem Storage, damit sie testbar bleibt.

## P7 – Härtung und Doku

**Ziel:** Projekt sauber abschließen.

**Abnahmekriterien**
- Randfälle getestet: Wand in alle Richtungen, Kollision in den Schwanz,
  Futter auf letzter freier Zelle, sofortiger Richtungswechsel.
- Konstanten (Feldgröße, Tick, Farben) an einer Stelle gebündelt.
- README beschreibt Steuerung und Start; AGENTS.md ist aktuell.
- `typecheck`, `test`, `build` grün.

**Start-Prompt**
> Lies AGENTS.md und ROADMAP.md. Setze P7 um: erst Lücken auflisten, dann
> schließen. Keine Tests abschwächen.

---

## Ideen für danach

- Hindernisse und Level
- Wrap-around-Modus (Ränder sind durchlässig)
- Touch/Swipe für Mobilgeräte
- Sound und Themes
- Zwei Spieler lokal
