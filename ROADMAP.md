# ROADMAP

One package per session. Ordered so that each step builds on the previous one.
After P5 the game is fully playable.

For every package: beginner-friendly, readable code without premature
abstractions. Details are in `AGENTS.md` under
"Readability & Beginner-Friendliness".

## P0 – Scaffold ✅

Vite + TypeScript + Vitest, canvas page, AGENTS.md, scripts.
Done: the dev server starts, tests and build pass.

## P1 – Core model ✅

`createGame`, `step`, wall and self collision, tail-cell rule.
Everything pure and tested, still without input, food, and loop.

## P2 – Food, growth, score ✅

`spawnFood` with injected RNG, `food` in the state, growth without removing the
tail, score and win on a full board. Everything tested.

## P3 – Input and direction rules ✅

Arrow keys/WASD via `src/input/keyboard.ts`, `turn` with a 180° lock and a
small queue (max. 2) per tick, plus status transitions for start, pause, and
restart. Game logic stays DOM-free and fully tested.

## P4 – Game loop and states ✅

Fixed tick via `requestAnimationFrame` + accumulator in `src/main.ts`,
`startPauseOrRestart` for start/pause/restart, and `tickIntervalMs` for the
speed including a lower bound. The transitions are pure and tested; the rAF
loop stays thin.

## P5 – Rendering and HUD ✅

Food, score in the HUD bar, and overlays for start, pause, game over, and win.
`canvasSize` is the only source of dimensions, `fitCanvas` keeps the canvas
sharp via `devicePixelRatio`. Rendering only reads the state; the tests check
this with a fake context.

## P6 – High score and polish ✅

`src/highscore.ts` encapsulates loading, saving, and resetting through an
injectable storage; broken or missing values yield 0. The HUD shows score and
high score, and the button resets it. `localStorage` is injected in
`src/main.ts`, the canvas has focus, and the arrow keys do not scroll.
Loading/saving are tested with a fake storage.

## P7 – Hardening and docs ✅

Edge cases are tested: wall collisions in all four directions, moving into the
old tail cell, food on the last free cell, and immediate direction changes. All
constants (board size, tick, colors, dimensions) live in `src/config.ts`,
`fitCanvas` has DPR tests. Storage access is encapsulated and falls back to
session storage in restrictive browsers. README and AGENTS.md describe the
final state.

---

## Ideas for later

- Obstacles and levels
- Wrap-around mode (edges are passable)
- Touch/swipe for mobile devices
- Sound and themes
- Two players locally
