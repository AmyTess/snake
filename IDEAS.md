# Ideas

Backlog of possible improvements for the Snake project.
When an item is shipped, mark it as done (`[x]`) and keep it in the list.

## Gameplay
- [ ] Wrap-around mode (optional): leaving one edge enters from the opposite edge.
- [ ] Obstacles/levels: fixed or random blocks on the board.
- [ ] Power-ups with timed effects (slow down, bonus points, shrink).
- [ ] Board size setting (small/medium/large).
- [ ] Game modes
  - [x] Classic (current default gameplay)
  - [x] Endless (no speed-up)
  - [x] Time attack
    - [x] Time bonus per eaten food in Time attack (+3s, capped at selected duration)
    - [x] Configurable Time attack duration (60/90/120s)
    - [ ] Optional bonus food (extra time/points)

## Controls & UX
- [ ] Touch/swipe controls for mobile.
- [ ] Gamepad support (Gamepad API).
- [ ] Optional key remapping.
- [ ] Pause/start countdown to avoid instant collisions.
- [ ] Safe start after pause (brief freeze/invulnerability hint) as alternative to countdown.

## Audio
- [x] Separate volume sliders for music and sound effects (0 = muted).
- [ ] More sound variants (start, pause, game over, menu click), kept subtle.
- [ ] Short game-over motif.

## UI / Polish
- [x] Game-over stats: length, time, food eaten, best run this session.
- [x] Color themes (light/dark).
- [x] High-contrast theme.
- [ ] Accessibility: ARIA live region for score, pause, and game over.
- [x] Language setting: German/English for UI text.
- [x] Time attack: show goal/rules clearly (ready overlay/instructions)
- [ ] Session/lifetime stats (total food eaten, best length, games played).
- [ ] Local share/score screenshot or copyable score summary (no network/telemetry).

## Tech / Maintenance
- [ ] Deploy (e.g. GitHub Pages).
- [ ] PWA/offline support.
- [ ] Refactor `src/main.ts`: split menu/audio/session wiring into small modules.
- [ ] Targeted browser/input integration tests where unit tests are not enough.
- [x] Translate existing German code comments and docs to English.
