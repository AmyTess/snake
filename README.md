# Snake

A browser Snake game and a learning project for agentic coding. The game logic
is DOM-free, fully tested, and split into small packages. The code is
intentionally beginner-friendly: simple structure, clear names, no speculative
abstractions.

## Quick start

```bash
npm.cmd install
npm.cmd run dev
```

Then open the printed URL (usually <http://localhost:5173>).

> Windows/PowerShell: `npm.ps1` is often blocked by execution policy, so use
> `npm.cmd`. In cmd or bash, `npm` is enough.

Current state: P0-P7 and the follow-up packages are implemented. A main menu
leads to game, high scores, instructions, and settings. During the game, Esc
opens the pause menu with resume, restart, and back-to-menu actions. The high
score list shows the best five runs with names and can be reset there. After a
top-5 result, the game asks for a name; the last used name is suggested next
time. In settings you can choose speed (Slow/Normal/Fast) and adjust separate
volume sliders for sound effects and title music. A short, catchy music loop
accompanies the game - louder in menus, quieter during play - and starts only
after the first user action, as browsers require for audio. Short, soft sounds
accompany eaten food and new records; game over without a new record and menu
clicks stay silent. Space or P starts, pauses, and restarts after game over.
Arrow keys/WASD steer the snake. Food, score, and high score are shown directly
on the canvas. High scores, last player name, speed, and volume settings are
stored in `localStorage`, survive reloads, and can be reset or changed. All
constants live in `src/config.ts`.

## Scripts

```bash
npm.cmd run dev         # Dev server with hot reload
npm.cmd test            # Run tests once
npm.cmd run test:watch  # Tests in watch mode
npm.cmd run typecheck   # TypeScript check
npm.cmd run build       # Typecheck + production build to dist/
npm.cmd run preview     # Preview the build locally
```

## Structure

| Path                   | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `src/config.ts`        | Central constants: board size, tempo, colors, sizes  |
| `src/game/types.ts`    | `Point`, `Direction`, `GameState`, `GameStatus`, `Rng` |
| `src/game/state.ts`    | Pure game logic: `createGame`, `step`, `turn`, status transitions |
| `src/game/timing.ts`   | Tick interval based on score and tempo               |
| `src/input/keyboard.ts`| Keyboard mapping and `bindKeyboard`                  |
| `src/render/canvas.ts` | Board, food, snake, HUD, overlays; sizes and DPR     |
| `src/highscore.ts`     | High score and top-5 list with names                 |
| `src/player-name.ts`   | Clean, load, and save player name                    |
| `src/settings.ts`      | Load, save, and validate tempo and volume settings   |
| `src/audio.ts`         | Shared AudioContext for effects and music            |
| `src/sound.ts`         | Short synthetic sound effects (Web Audio API)        |
| `src/music.ts`         | Catchy title music with quieter in-game background   |
| `src/storage.ts`       | Safe `localStorage` access                           |
| `src/main.ts`          | Menus, canvas, state, and rAF loop                   |
| `tests/`               | Vitest tests for logic, input, rendering, scores, settings, sound, music |
| `index.html`           | Page with canvas and menu overlays                   |

## Learning

- `AGENTS.md` - rules, architecture, readability guide, and commands
- `ROADMAP.md` - packages P0-P7 with acceptance criteria and starter prompts
- One package per session; after each package run `typecheck`, `test`, `build`
- Readability before cleverness: the code should be understandable without prior context
