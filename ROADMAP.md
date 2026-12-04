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

## P5 – Rendering und HUD ✅

Futter, Score in der HUD-Leiste und Overlays für Start, Pause, Game over und
Sieg. `canvasSize` ist die einzige Quelle für die Maße, `fitCanvas` hält das
Canvas per `devicePixelRatio` scharf. Das Rendering liest nur den State; die
Tests prüfen das mit einem Fake-Kontext.

## P6 – Highscore und Feinschliff ✅

`src/highscore.ts` kapselt Laden, Speichern und Zurücksetzen über einen
injizierbaren Storage; kaputte oder fehlende Werte ergeben 0. Die HUD zeigt
Score und Highscore, die Schaltfläche setzt ihn zurück. `localStorage` wird in
`src/main.ts` injiziert, das Canvas hat Fokus und die Pfeiltasten scrollen
nicht. Laden/Speichern sind mit einem Fake-Storage getestet.

## P7 – Härtung und Doku ✅

Randfälle sind getestet: Wandkollisionen in alle vier Richtungen, Zug in die
alte Schwanzzelle, Futter auf der letzten freien Zelle und sofortige
Richtungswechsel. Alle Konstanten (Feldgröße, Tick, Farben, Maße) liegen in
`src/config.ts`, `fitCanvas` hat DPR-Tests. Storage-Zugriffe sind gekapselt und
fallen in restriktiven Browsern auf einen Sitzungsspeicher zurück. README und
AGENTS.md beschreiben den finalen Stand.

---

## Ideen für danach

- Hindernisse und Level
- Wrap-around-Modus (Ränder sind durchlässig)
- Touch/Swipe für Mobilgeräte
- Sound und Themes
- Zwei Spieler lokal
