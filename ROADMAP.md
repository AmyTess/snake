# ROADMAP

Ein Paket pro Session. Reihenfolge so, dass jeder Schritt auf dem vorherigen
aufbaut. Nach P5 ist das Spiel vollständig spielbar.

Für alle Pakete gilt: anfängerfreundlicher, gut lesbarer Code ohne
vorauseilende Abstraktionen. Details stehen in `AGENTS.md` unter
„Lesbarkeit & Anfängerfreundlichkeit“.

## P0 – Gerüst ✅

Vite + TypeScript + Vitest, Canvas-Seite, AGENTS.md, Scripts.
Fertig: Dev-Server startet, Tests und Build laufen.

## P1 – Kernmodell ✅

`createGame`, `step`, Wand- und Selbstkollision, Schwanzzellen-Regel.
Alles rein und getestet, noch ohne Eingabe, Futter und Loop.

## P2 – Futter, Wachstum, Punkte ✅

`spawnFood` mit injiziertem RNG, `food` im State, Wachstum ohne
Schwanz-Entfernung, Score und Sieg bei vollem Board. Alles getestet.

## P3 – Eingabe und Richtungsregeln ✅

Pfeiltasten/WASD über `src/input/keyboard.ts`, `turn` mit 180°-Sperre und
kleiner Queue (max. 2) pro Tick sowie Statusübergänge für Start, Pause und
Neustart. Die Spiellogik bleibt DOM-frei und vollständig getestet.

## P4 – Spielschleife und Zustände ✅

Fester Tick über `requestAnimationFrame` + Akkumulator in `src/main.ts`,
`startPauseOrRestart` für Start/Pause/Neustart und `tickIntervalMs` für die
Geschwindigkeit samt Untergrenze. Die Übergänge sind rein und getestet, der
rAF-Loop bleibt dünn.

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
