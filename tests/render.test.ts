import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_CELL_SIZE,
  FOOD_BANANA_COLOR,
  FOOD_CHERRY_COLOR,
  FOOD_COLOR,
  FOOD_GRAPE_COLOR,
  FOOD_LEAF_COLOR,
  FOOD_STEM_COLOR,
  HUD_HEIGHT,
  OVERLAY_TITLE_FONT_SIZE,
  SNAKE_EYE_COLOR,
  SNAKE_HEAD_COLOR,
  THEME_COLORS,
  TIME_ATTACK_DURATION_MS,
  UI_FONT_FAMILY,
} from "../src/config";
import { createGame } from "../src/game/state";
import type { Direction, GameState, Point } from "../src/game/types";
import {
  canvasSize,
  draw,
  fitCanvas,
  formatDurationMs,
  fruitKindAt,
  highscoreText,
  overlayLines,
  scoreText,
  timeText,
} from "../src/render/canvas";
import type { FruitKind } from "../src/render/canvas";

interface ClearRectCall {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FillRectCall {
  fillStyle: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FillTextCall {
  fillStyle: string;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  text: string;
  x: number;
  y: number;
}

interface ArcCall {
  fillStyle: string;
  x: number;
  y: number;
  radius: number;
}

interface PathCommand {
  type: "moveTo" | "lineTo" | "quadraticCurveTo" | "arc" | "closePath";
  points: number[];
}

interface FilledPath {
  fillStyle: string;
  commands: PathCommand[];
}

/**
 * Only draws and records calls. `as unknown as` is needed because the fake
 * intentionally implements only the methods used by rendering.
 */
function createFakeContext() {
  const clearRects: ClearRectCall[] = [];
  const fillRects: FillRectCall[] = [];
  const fillTexts: FillTextCall[] = [];
  const arcs: ArcCall[] = [];
  const paths: FilledPath[] = [];
  let pendingArc: { x: number; y: number; radius: number } | null = null;
  let currentPath: PathCommand[] = [];

  const fake = {
    fillStyle: "",
    font: "",
    textAlign: "start" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
    clearRect(x: number, y: number, width: number, height: number): void {
      clearRects.push({ x, y, width, height });
    },
    fillRect(x: number, y: number, width: number, height: number): void {
      fillRects.push({ fillStyle: this.fillStyle, x, y, width, height });
    },
    fillText(text: string, x: number, y: number): void {
      fillTexts.push({
        fillStyle: this.fillStyle,
        font: this.font,
        textAlign: this.textAlign,
        textBaseline: this.textBaseline,
        text,
        x,
        y,
      });
    },
    measureText(text: string): { width: number } {
      // Rough estimate; enough to exercise the title font fitting.
      return { width: text.length * 10 };
    },
    beginPath(): void {
      pendingArc = null;
      currentPath = [];
    },
    moveTo(x: number, y: number): void {
      currentPath.push({ type: "moveTo", points: [x, y] });
    },
    lineTo(x: number, y: number): void {
      currentPath.push({ type: "lineTo", points: [x, y] });
    },
    quadraticCurveTo(
      controlX: number,
      controlY: number,
      x: number,
      y: number,
    ): void {
      currentPath.push({
        type: "quadraticCurveTo",
        points: [controlX, controlY, x, y],
      });
    },
    closePath(): void {
      currentPath.push({ type: "closePath", points: [] });
    },
    arc(
      x: number,
      y: number,
      radius: number,
      startAngle: number,
      endAngle: number,
    ): void {
      pendingArc = { x, y, radius };
      currentPath.push({
        type: "arc",
        points: [x, y, radius, startAngle, endAngle],
      });
    },
    fill(): void {
      if (pendingArc !== null) {
        arcs.push({ fillStyle: this.fillStyle, ...pendingArc });
        pendingArc = null;
      }

      paths.push({ fillStyle: this.fillStyle, commands: currentPath });
      currentPath = [];
    },
  };

  const ctx = fake as unknown as CanvasRenderingContext2D;
  return { ctx, clearRects, fillRects, fillTexts, arcs, paths };
}

/**
 * Records only `setTransform`. The fake intentionally covers only the method
 * used by `fitCanvas`.
 */
function createTransformRecorder() {
  const transforms: number[][] = [];
  const ctx = {
    setTransform(
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      f: number,
    ): void {
      transforms.push([a, b, c, d, e, f]);
    },
  } as unknown as CanvasRenderingContext2D;

  return { ctx, transforms };
}

/** Canvas fake for `fitCanvas`; the real DOM API is not needed here. */
function createCanvasFake(context: CanvasRenderingContext2D | null) {
  const canvas = {
    width: 0,
    height: 0,
    style: { width: "", height: "" },
    getContext: () => context,
  };

  return canvas as unknown as HTMLCanvasElement;
}

function game(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createGame(20, 20, 3, () => 0),
    ...overrides,
  };
}

describe("canvasSize", () => {
  it("adds the HUD height to the board height", () => {
    expect(canvasSize(game(), 24)).toEqual({
      width: 480,
      height: 480 + HUD_HEIGHT,
    });
  });

  it("uses DEFAULT_CELL_SIZE when no cell size is given", () => {
    expect(canvasSize(game())).toEqual({
      width: 20 * DEFAULT_CELL_SIZE,
      height: 20 * DEFAULT_CELL_SIZE + HUD_HEIGHT,
    });
  });

  it("calculates other board and cell sizes", () => {
    expect(canvasSize({ ...game(), width: 10, height: 5 }, 16)).toEqual({
      width: 160,
      height: 80 + HUD_HEIGHT,
    });
  });
});

describe("fitCanvas", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("scales backing store and CSS size with devicePixelRatio", () => {
    vi.stubGlobal("window", { devicePixelRatio: 2 });
    const { ctx, transforms } = createTransformRecorder();
    const canvas = createCanvasFake(ctx);

    fitCanvas(canvas, 480, 512);

    expect(canvas.width).toBe(960);
    expect(canvas.height).toBe(1024);
    expect(canvas.style.width).toBe("480px");
    expect(canvas.style.height).toBe("512px");
    expect(transforms).toEqual([[2, 0, 0, 2, 0, 0]]);
  });

  it("uses factor 1 when devicePixelRatio is missing", () => {
    vi.stubGlobal("window", {});
    const { ctx, transforms } = createTransformRecorder();
    const canvas = createCanvasFake(ctx);

    fitCanvas(canvas, 480, 512);

    expect(canvas.width).toBe(480);
    expect(canvas.height).toBe(512);
    expect(transforms).toEqual([[1, 0, 0, 1, 0, 0]]);
  });

  it("throws a clear error when no 2D context is available", () => {
    vi.stubGlobal("window", { devicePixelRatio: 1 });
    const canvas = createCanvasFake(null);

    expect(() => fitCanvas(canvas, 480, 512)).toThrow(/2D context/);
  });
});

describe("scoreText", () => {
  it("shows the score with a label", () => {
    expect(scoreText(0)).toBe("Score: 0");
    expect(scoreText(12)).toBe("Score: 12");
  });

  it("shows the score in German", () => {
    expect(scoreText(12, "de")).toBe("Punkte: 12");
  });
});

describe("highscoreText", () => {
  it("shows the high score with a label", () => {
    expect(highscoreText(0)).toBe("Highscore: 0");
    expect(highscoreText(7)).toBe("Highscore: 7");
  });

  it("shows the high score in German", () => {
    expect(highscoreText(7, "de")).toBe("Rekord: 7");
  });
});

describe("timeText", () => {
  it("rounds the remaining time up to whole seconds", () => {
    expect(timeText(TIME_ATTACK_DURATION_MS)).toBe("Time: 60s");
    expect(timeText(59_000)).toBe("Time: 59s");
    expect(timeText(59_001)).toBe("Time: 60s");
    expect(timeText(0)).toBe("Time: 0s");
  });

  it("shows the time in German", () => {
    expect(timeText(TIME_ATTACK_DURATION_MS, "de")).toBe("Zeit: 60s");
  });
});

describe("formatDurationMs", () => {
  it("formats durations as minutes and padded seconds", () => {
    expect(formatDurationMs(0)).toBe("0:00");
    expect(formatDurationMs(5_000)).toBe("0:05");
    expect(formatDurationMs(59_999)).toBe("0:59");
    expect(formatDurationMs(60_000)).toBe("1:00");
    expect(formatDurationMs(83_000)).toBe("1:23");
    expect(formatDurationMs(3_599_000)).toBe("59:59");
  });

  it("clamps negative durations to zero", () => {
    expect(formatDurationMs(-500)).toBe("0:00");
  });
});

describe("overlayLines", () => {
  const stats = {
    score: 7,
    length: 10,
    foodEaten: 7,
    elapsedPlayMs: 83_000,
  };

  it.each([
    ["ready", ["Press Space to start", "Arrow keys or WASD to move"]],
    ["paused", ["Paused", "Press Space to continue"]],
  ] as const)("returns the text for %s", (status, expected) => {
    expect(overlayLines(status)).toEqual(expected);
  });

  it("draws no overlay during gameplay", () => {
    expect(overlayLines("playing")).toEqual([]);
  });

  it("shows the remaining seconds during the countdown", () => {
    expect(
      overlayLines("countdown", null, "classic", null, "en", 60_000, 2_300),
    ).toEqual(["3", "Get ready"]);
    expect(
      overlayLines("countdown", null, "classic", null, "en", 60_000, 2_000),
    ).toEqual(["2", "Get ready"]);
    expect(
      overlayLines("countdown", null, "classic", null, "en", 60_000, 1),
    ).toEqual(["1", "Get ready"]);
  });

  it("shows three seconds by default when no countdown value is given", () => {
    expect(overlayLines("countdown")).toEqual(["3", "Get ready"]);
  });

  it("shows the countdown in German", () => {
    expect(
      overlayLines("countdown", null, "classic", null, "de", 60_000, 2_300),
    ).toEqual(["3", "Mach dich bereit"]);
  });

  it("shows the time attack goal and rules before the round starts", () => {
    expect(overlayLines("ready", null, "time_attack")).toEqual([
      "Time attack: score before time runs out",
      "Eating food gives +3 seconds (max 60s)",
      "Press Space to start - Arrow keys or WASD to move",
    ]);
  });

  it("shows the selected time attack duration max on the ready overlay", () => {
    expect(overlayLines("ready", null, "time_attack", null, "en", 120_000)).toEqual([
      "Time attack: score before time runs out",
      "Eating food gives +3 seconds (max 120s)",
      "Press Space to start - Arrow keys or WASD to move",
    ]);
  });

  it("passes the selected time attack duration through draw to the ready overlay", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({
        status: "ready",
        mode: "time_attack",
        timeRemainingMs: 120_000,
        timeAttackDurationMs: 120_000,
      }),
      0,
    );

    expect(
      fillTexts.some(
        (call) => call.text === "Eating food gives +3 seconds (max 120s)",
      ),
    ).toBe(true);
  });

  it("keeps the regular ready lines in classic and endless modes", () => {
    const readyLines = ["Press Space to start", "Arrow keys or WASD to move"];

    expect(overlayLines("ready", null, "classic")).toEqual(readyLines);
    expect(overlayLines("ready", null, "endless")).toEqual(readyLines);
  });

  it("shows the run stats on game over", () => {
    expect(overlayLines("gameover", "collision", "classic", stats)).toEqual([
      "Game over",
      "Score: 7   Length: 10",
      "Food: 7   Time: 1:23",
      "Press Space for a new round",
      "Esc for the menu",
    ]);
  });

  it("shows the run stats after winning", () => {
    expect(overlayLines("won", null, "classic", stats)).toEqual([
      "You won!",
      "Score: 7   Length: 10",
      "Food: 7   Time: 1:23",
      "Press Space for a new round",
      "Esc for the menu",
    ]);
  });

  it("shows Time's up when the timer caused game over", () => {
    expect(overlayLines("gameover", "time", "classic", stats)).toEqual([
      "Time's up",
      "Score: 7   Length: 10",
      "Food: 7   Time: 1:23",
      "Press Space for a new round",
      "Esc for the menu",
    ]);
  });

  it("keeps the regular game over title for collisions", () => {
    expect(overlayLines("gameover", "collision")[0]).toBe("Game over");
  });

  it("returns the pause text in German", () => {
    expect(overlayLines("paused", null, "classic", null, "de")).toEqual([
      "Pausiert",
      "Leertaste zum Weiterspielen",
    ]);
  });

  it("shows the run stats in German on game over", () => {
    expect(overlayLines("gameover", "collision", "classic", stats, "de")).toEqual([
      "Spiel vorbei",
      "Punkte: 7   Länge: 10",
      "Futter: 7   Zeit: 1:23",
      "Leertaste für eine neue Runde",
      "Esc für das Menü",
    ]);
  });

  it("shows the time attack rules in German before the round starts", () => {
    expect(overlayLines("ready", null, "time_attack", null, "de")).toEqual([
      "Zeitangriff: Punkte sammeln, bevor die Zeit abläuft",
      "Futter gibt +3 Sekunden (max. 60 s)",
      "Leertaste zum Starten - Pfeiltasten oder WASD zum Bewegen",
    ]);
  });
});

describe("fruitKindAt", () => {
  it("changes the fruit with the food cell", () => {
    expect(fruitKindAt({ x: 0, y: 0 })).toBe("apple");
    expect(fruitKindAt({ x: 0, y: 1 })).toBe("cherry");
    expect(fruitKindAt({ x: 2, y: 0 })).toBe("banana");
    expect(fruitKindAt({ x: 1, y: 0 })).toBe("grape");
  });
});

describe("draw", () => {
  it("does not mutate the passed state", () => {
    const state = game({ status: "paused", score: 5 });
    const before = structuredClone(state);
    const { ctx } = createFakeContext();

    draw(ctx, state, 0);

    expect(state).toEqual(before);
  });

  it("clears the whole canvas including the HUD", () => {
    const { ctx, clearRects } = createFakeContext();

    draw(ctx, game(), 0);

    expect(clearRects).toEqual([
      { x: 0, y: 0, width: 480, height: 480 + HUD_HEIGHT },
    ]);
  });

  it("starts the board below the HUD bar", () => {
    const { ctx, fillRects } = createFakeContext();

    draw(ctx, game(), 0);

    expect(fillRects[0]?.y).toBe(HUD_HEIGHT);
  });

  it("uses different canvas colors for the light theme", () => {
    const dark = createFakeContext();
    draw(dark.ctx, game({ status: "paused" }), 0, DEFAULT_CELL_SIZE, "en", "dark");

    const light = createFakeContext();
    draw(light.ctx, game({ status: "paused" }), 0, DEFAULT_CELL_SIZE, "en", "light");

    const darkHud = dark.fillRects.find((call) => call.height === HUD_HEIGHT);
    const lightHud = light.fillRects.find((call) => call.height === HUD_HEIGHT);
    const darkBoard = dark.fillRects.find((call) => call.y === HUD_HEIGHT);
    const lightBoard = light.fillRects.find((call) => call.y === HUD_HEIGHT);
    const darkOverlay = dark.fillRects.find(
      (call) => call.y === HUD_HEIGHT && call.height === 20 * DEFAULT_CELL_SIZE,
    );
    const lightOverlay = light.fillRects.find(
      (call) => call.y === HUD_HEIGHT && call.height === 20 * DEFAULT_CELL_SIZE,
    );

    expect(darkHud?.fillStyle).toBe(THEME_COLORS.dark.hudBackground);
    expect(lightHud?.fillStyle).toBe(THEME_COLORS.light.hudBackground);
    expect(darkBoard?.fillStyle).toBe(THEME_COLORS.dark.boardLight);
    expect(lightBoard?.fillStyle).toBe(THEME_COLORS.light.boardLight);
    expect(darkOverlay?.fillStyle).toBe(THEME_COLORS.dark.overlayBackground);
    expect(lightOverlay?.fillStyle).toBe(THEME_COLORS.light.overlayBackground);
    expect(lightHud?.fillStyle).not.toBe(darkHud?.fillStyle);
    expect(lightBoard?.fillStyle).not.toBe(darkBoard?.fillStyle);
    expect(lightOverlay?.fillStyle).not.toBe(darkOverlay?.fillStyle);
  });

  it("uses the high contrast palette for board, HUD, and overlay", () => {
    const { ctx, fillRects, fillTexts } = createFakeContext();
    const colors = THEME_COLORS.high_contrast;

    draw(ctx, game({ status: "paused" }), 0, DEFAULT_CELL_SIZE, "en", "high_contrast");

    const hud = fillRects.find((call) => call.height === HUD_HEIGHT);
    const board = fillRects.find((call) => call.y === HUD_HEIGHT);
    const overlay = fillRects.find(
      (call) => call.y === HUD_HEIGHT && call.height === 20 * DEFAULT_CELL_SIZE,
    );
    const hudText = fillTexts.find((call) => call.text === "Score: 0");

    expect(hud?.fillStyle).toBe(colors.hudBackground);
    expect(board?.fillStyle).toBe(colors.boardLight);
    expect(overlay?.fillStyle).toBe(colors.overlayBackground);
    expect(hudText?.fillStyle).toBe(colors.hudText);
    expect(hud?.fillStyle).not.toBe(THEME_COLORS.dark.hudBackground);
    expect(board?.fillStyle).not.toBe(THEME_COLORS.dark.boardLight);
  });

  it.each<{ kind: FruitKind; food: Point; color: string }>([
    { kind: "apple", food: { x: 0, y: 0 }, color: FOOD_COLOR },
    { kind: "cherry", food: { x: 0, y: 1 }, color: FOOD_CHERRY_COLOR },
    { kind: "banana", food: { x: 2, y: 0 }, color: FOOD_BANANA_COLOR },
    { kind: "grape", food: { x: 1, y: 0 }, color: FOOD_GRAPE_COLOR },
  ])("draws $kind in the matching color", ({ food, color }) => {
    const { ctx, paths } = createFakeContext();

    draw(ctx, game({ food }), DEFAULT_CELL_SIZE);

    expect(
      paths.some((call) => call.fillStyle === color && call.commands.length > 0),
    ).toBe(true);
  });

  it("draws the apple body centered in the food cell", () => {
    const { ctx, arcs } = createFakeContext();

    // Cell (4, 0) produces an apple and checks the x offset too.
    draw(ctx, game({ food: { x: 4, y: 0 } }), DEFAULT_CELL_SIZE);

    const body = arcs.find((call) => call.fillStyle === FOOD_COLOR);

    expect(body).toBeDefined();
    if (!body) {
      return;
    }

    // Cell (4, 0) at 24 px: center x = 4*24+12, y = HUD + 12 + 1.
    expect(body.x).toBe(108);
    expect(body.y).toBe(45);
    expect(body.radius).toBeCloseTo(7.2);
  });

  it("adds a stem and leaf to the apple", () => {
    const { ctx, arcs, fillRects } = createFakeContext();

    draw(ctx, game({ food: { x: 4, y: 0 } }), DEFAULT_CELL_SIZE);

    const stem = fillRects.find((call) => call.fillStyle === FOOD_STEM_COLOR);
    const leaf = arcs.find((call) => call.fillStyle === FOOD_LEAF_COLOR);

    expect(stem).toBeDefined();
    expect(leaf).toBeDefined();
    if (!stem || !leaf) {
      return;
    }

    expect(stem.x).toBe(107);
    expect(stem.y).toBeCloseTo(33.72);
    expect(stem.height).toBeCloseTo(5.04);
    expect(leaf.x).toBeCloseTo(112.32);
    expect(leaf.y).toBeCloseTo(34.72);
  });

  it("draws no food when there is none", () => {
    const { ctx, paths, fillRects } = createFakeContext();

    draw(ctx, game({ food: null }), 0);

    const fruitColors = [
      FOOD_COLOR,
      FOOD_CHERRY_COLOR,
      FOOD_BANANA_COLOR,
      FOOD_GRAPE_COLOR,
      FOOD_STEM_COLOR,
      FOOD_LEAF_COLOR,
    ];
    const drawnColors = [
      ...paths.map((call) => call.fillStyle),
      ...fillRects.map((call) => call.fillStyle),
    ];

    expect(drawnColors.some((color) => fruitColors.includes(color))).toBe(false);
  });

  it("writes the score into the HUD bar", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ score: 5 }), 0);

    expect(fillTexts.some((call) => call.text === "Score: 5")).toBe(true);
  });

  it("writes the high score into the HUD bar", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game(), 7);

    expect(fillTexts.some((call) => call.text === "Highscore: 7")).toBe(true);
  });

  it.each(["playing", "paused", "gameover"] as const)(
    "writes the remaining time into the HUD while %s",
    (status) => {
      const { ctx, fillTexts } = createFakeContext();

      draw(
        ctx,
        game({
          mode: "time_attack",
          status,
          timeRemainingMs: TIME_ATTACK_DURATION_MS,
        }),
        0,
      );

      expect(fillTexts.some((call) => call.text === "Time: 60s")).toBe(true);
    },
  );

  it("hides the timer before a time attack round starts", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({
        mode: "time_attack",
        status: "ready",
        timeRemainingMs: TIME_ATTACK_DURATION_MS,
      }),
      0,
    );

    expect(fillTexts.some((call) => call.text.startsWith("Time:"))).toBe(false);
  });

  it("does not show a timer outside time attack mode", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "playing", timeRemainingMs: 5_000 }), 0);

    expect(fillTexts.some((call) => call.text.startsWith("Time:"))).toBe(false);
  });

  it("draws Time's up for a timeout game over", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({
        mode: "time_attack",
        status: "gameover",
        timeRemainingMs: 0,
        gameOverReason: "time",
      }),
      0,
    );

    expect(fillTexts.some((call) => call.text === "Time's up")).toBe(true);
    expect(fillTexts.some((call) => call.text === "Time: 0s")).toBe(true);
  });

  it("draws the run stats on game over", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({
        status: "gameover",
        score: 4,
        foodEaten: 4,
        elapsedPlayMs: 65_000,
      }),
      0,
    );

    expect(fillTexts.some((call) => call.text === "Score: 4   Length: 3")).toBe(
      true,
    );
    expect(fillTexts.some((call) => call.text === "Food: 4   Time: 1:05")).toBe(
      true,
    );
  });

  it("draws the run stats after winning", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({
        status: "won",
        score: 5,
        foodEaten: 5,
        elapsedPlayMs: 125_000,
      }),
      0,
    );

    expect(fillTexts.some((call) => call.text === "Score: 5   Length: 3")).toBe(
      true,
    );
    expect(fillTexts.some((call) => call.text === "Food: 5   Time: 2:05")).toBe(
      true,
    );
  });

  it("draws an overlay while paused", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "paused" }), 0);

    expect(fillTexts.some((call) => call.text === "Paused")).toBe(true);
  });

  it("shrinks a long overlay title to fit the canvas", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(
      ctx,
      game({ status: "ready", mode: "time_attack" }),
      0,
      DEFAULT_CELL_SIZE,
      "de",
    );

    const title = fillTexts.find((call) => call.text.startsWith("Zeitangriff:"));
    expect(title).toBeDefined();
    const fontSize = Number(title?.font.match(/(\d+)px/)?.[1]);
    expect(fontSize).toBeLessThan(OVERLAY_TITLE_FONT_SIZE);
  });

  it("keeps the title font when the title already fits", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "paused" }), 0);

    const title = fillTexts.find((call) => call.text === "Paused");
    expect(title?.font).toBe(
      `bold ${OVERLAY_TITLE_FONT_SIZE}px ${UI_FONT_FAMILY}`,
    );
  });

  it("draws only HUD text during gameplay", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "playing" }), 0);

    expect(fillTexts.map((call) => call.text)).toEqual([
      "Score: 0",
      "Highscore: 0",
    ]);
  });

  it("writes the HUD text in German", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "playing", score: 5 }), 7, DEFAULT_CELL_SIZE, "de");

    expect(fillTexts.map((call) => call.text)).toEqual([
      "Punkte: 5",
      "Rekord: 7",
    ]);
  });

  it("draws the head with two eyes", () => {
    const { ctx, arcs } = createFakeContext();

    draw(ctx, game(), 0);

    const heads = arcs.filter((call) => call.fillStyle === SNAKE_HEAD_COLOR);
    const eyes = arcs.filter((call) => call.fillStyle === SNAKE_EYE_COLOR);

    expect(heads).toHaveLength(1);
    expect(eyes).toHaveLength(2);
  });

  it("makes the head flat at the back and round at the front", () => {
    const { ctx, paths } = createFakeContext();

    draw(ctx, game({ direction: "right" }), 0);

    const head = paths.find((call) => call.fillStyle === SNAKE_HEAD_COLOR);
    expect(head).toBeDefined();
    if (!head) {
      return;
    }

    const arcsInHead = head.commands.filter((command) => command.type === "arc");
    const backPoints = head.commands.filter((command) => command.type === "lineTo");
    const frontX = arcsInHead[0]?.points[0] ?? 0;
    const startAngle = arcsInHead[0]?.points[3] ?? 0;
    const endAngle = arcsInHead[0]?.points[4] ?? 0;
    const backX = backPoints.map((command) => command.points[0]);

    expect(arcsInHead).toHaveLength(1);
    expect(backPoints).toHaveLength(2);
    // The arc must be a semicircle, not just any arc.
    expect(Math.abs(endAngle - startAngle)).toBeCloseTo(Math.PI);
    // Facing right means the flat back side is left of the arc.
    expect(backX[0]).toBe(backX[1]);
    expect(backX[0]).toBeLessThan(frontX);
  });

  const eyeIsAhead: Record<Direction, (eye: ArcCall, head: ArcCall) => boolean> = {
    right: (eye, head) => eye.x > head.x,
    left: (eye, head) => eye.x < head.x,
    up: (eye, head) => eye.y < head.y,
    down: (eye, head) => eye.y > head.y,
  };

  it.each(["right", "left", "up", "down"] as const)(
    "places the eyes in the %s movement direction",
    (direction) => {
      const { ctx, arcs } = createFakeContext();
      const state = game({ direction });

      draw(ctx, state, 0);

      const head = arcs.find((call) => call.fillStyle === SNAKE_HEAD_COLOR);
      const eyes = arcs.filter((call) => call.fillStyle === SNAKE_EYE_COLOR);

      expect(head).toBeDefined();
      if (!head) {
        return;
      }

      const isAhead = eyeIsAhead[direction];
      expect(eyes.every((eye) => isAhead(eye, head))).toBe(true);

      const eyesAreOnBothSides =
        direction === "left" || direction === "right"
          ? eyes.some((eye) => eye.y < head.y) && eyes.some((eye) => eye.y > head.y)
          : eyes.some((eye) => eye.x < head.x) && eyes.some((eye) => eye.x > head.x);

      expect(eyesAreOnBothSides).toBe(true);
    },
  );
});
