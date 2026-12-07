# AGENTS.md

Guide for agents working in this repository. Read this first.

## Project

Snake in the browser - also a learning project for agentic coding.

- Stack: TypeScript (strict), Vite, Canvas, Vitest
- No runtime dependencies (by design)
- Game logic is DOM-free and fully unit-tested
- Tasks are tracked in `ROADMAP.md` (one package per session)

## Commands

On Windows/PowerShell, `npm.ps1` is blocked by execution policy. Use `npm.cmd`
there; in cmd/bash `npm` works.

```bash
npm.cmd install
npm.cmd run dev         # Vite dev server
npm.cmd test            # Run tests once
npm.cmd run test:watch  # Tests in watch mode
npm.cmd run typecheck   # tsc without emit
npm.cmd run build       # Typecheck + production build
npm.cmd run preview     # Preview build locally
```

Definition of Done: `typecheck`, `test`, and `build` are green.

## Architecture

| Path                 | Purpose                                            |
| -------------------- | -------------------------------------------------- |
| `src/config.ts`      | Central constants (board size, tempo presets, scoreboard, colors, sizes) |
| `src/game/types.ts`  | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`  | Pure game logic (`createGame`, `step`, `turn`, collisions) |
| `src/game/timing.ts` | Tick interval based on score and tempo             |
| `src/input/keyboard.ts` | Keyboard mapping and `bindKeyboard` (DOM side)  |
| `src/render/canvas.ts` | Draw board, food, snake, HUD, and overlays (DPR-aware) |
| `src/highscore.ts`   | High score and top-5 list with names (injected storage, fallback) |
| `src/player-name.ts` | Clean, load, and save player name                  |
| `src/settings.ts`    | Load, save, and validate tempo and volume settings |
| `src/audio.ts`       | Shared AudioContext for effects and music          |
| `src/sound.ts`       | Short synthetic sound effects (Web Audio API)      |
| `src/music.ts`       | Catchy title music with quieter in-game background |
| `src/storage.ts`     | Safe storage access for scores, name, tempo, volumes |
| `src/main.ts`        | Wiring: menus, canvas, state, rAF loop, rendering  |
| `tests/`             | Vitest tests for logic, input, rendering, scores, settings, sound, music |
| `index.html`         | Page with canvas and menu overlays                 |

**Hard rule:** `src/game/` imports nothing from `render/`, `main.ts`, or the
DOM. Game logic must run without a browser and stay testable.

## Conventions

- Imports without file extensions (Vite/bundler resolution).
- `strict` and `noUncheckedIndexedAccess` are enabled; no `any` escapes.
- `step()` and other logic functions are **pure**: do not mutate input, return a new state.
- Randomness and time are injected (RNG / `Date`), never used directly in logic.
- Tests describe behavior with concrete states, no snapshots.
- Add new tests in `tests/`, matching the module.

## Readability & Beginner-Friendliness

This is a learning project. Code is read by people still learning TypeScript -
readability beats cleverness and brevity.

- **No premature abstractions (YAGNI):** no interfaces, factories, config objects, or generic types for hypothetical cases. Abstract only when a second concrete need exists.
- **Small, honest functions:** one task per function, return early, avoid deep nesting. Guideline: 20-30 lines.
- **Clear names:** `nextHead`, `freeCells`, `eats` instead of `p`, `arr`, `tmp`. Common abbreviations like `rng` are fine when explained once.
- **No clever tricks:** no bit tricks, dense one-liners, or hidden side effects. Prefer three clear lines over one hard-to-read line.
- **Explicit types at boundaries:** public functions have clear parameter and return types. No `any`, no unnecessary `as` casts.
- **Comments explain why**, not what. Code should explain itself; comments justify decisions or warn about pitfalls.
- **No dead branches and no options without callers.** Remove or justify unused parameters, flags, and defensive checks that can never trigger.
- **Tests are documentation:** one behavior per test, concrete values, descriptive names.

In reviews, readability is its own criterion, not just correctness:
"Would a beginner understand this function without explanation?"

## Guardrails

- No new runtime dependencies without explicit approval.
- Do not delete or weaken tests just to make them pass.
- Do not move game rules into rendering or event handlers.
- Only change public function signatures together with updated tests.
- Do not trade readability for brevity or cleverness.
- No abstraction without a concrete second use case.
- No secrets, no network calls, no telemetry.

## Working style for agents

1. Pick one package from `ROADMAP.md`.
2. State a short plan and affected files; when there are multiple options, choose the simpler one.
3. Implement a small change and add tests first/in parallel.
4. Run `typecheck`, `test`, `build` and report results.
5. Review the diff yourself, then commit.

Current state: P0 (setup) through P7 (hardening and docs) are implemented. The
rAF loop in `src/main.ts` is thin; state transitions live in
`src/game/state.ts`, tick interval in `src/game/timing.ts`, and all constants in
`src/config.ts`. P2 also includes review fixes (input validation in
`createGame`, RNG contract in `spawnFood`, win only when the board is full);
P7 protects storage access and tests edge cases. Main/pause menus and the
scoreboard are HTML overlays in `index.html`; `src/main.ts` wires them to state
and keyboard input. After a top-5 result, an overlay asks for the player name.
Scores, last player name, tempo, and sound/music volume use the safe helpers in
`src/storage.ts`. Sound effects and title music are generated synthetically in
`src/sound.ts` and `src/music.ts` (Web Audio, no audio files). Effects play for
food and new records; music is louder in menus than in-game and starts only
after the first user action.
