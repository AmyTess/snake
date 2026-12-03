import { describe, expect, it } from "vitest";
import { createGame } from "../src/game/state";
import type { GameState } from "../src/game/types";
import {
  canvasSize,
  DEFAULT_CELL_SIZE,
  draw,
  FOOD_COLOR,
  highscoreText,
  HUD_HEIGHT,
  overlayLines,
  scoreText,
  SNAKE_HEAD_COLOR,
} from "../src/render/canvas";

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

/**
 * Zeichnet nur mit und merkt sich die Aufrufe. `as unknown as` ist nötig, weil
 * der Fake bewusst nur die vom Rendering genutzten Methoden abdeckt.
 */
function createFakeContext() {
  const clearRects: ClearRectCall[] = [];
  const fillRects: FillRectCall[] = [];
  const fillTexts: FillTextCall[] = [];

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
  };

  const ctx = fake as unknown as CanvasRenderingContext2D;
  return { ctx, clearRects, fillRects, fillTexts };
}

function game(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createGame(20, 20, 3, () => 0),
    ...overrides,
  };
}

describe("canvasSize", () => {
  it("addiert die HUD-Höhe auf die Spielfeldhöhe", () => {
    expect(canvasSize(game(), 24)).toEqual({
      width: 480,
      height: 480 + HUD_HEIGHT,
    });
  });

  it("nutzt ohne Zellgröße DEFAULT_CELL_SIZE", () => {
    expect(canvasSize(game())).toEqual({
      width: 20 * DEFAULT_CELL_SIZE,
      height: 20 * DEFAULT_CELL_SIZE + HUD_HEIGHT,
    });
  });

  it("rechnet andere Board- und Zellgrößen mit", () => {
    expect(canvasSize({ ...game(), width: 10, height: 5 }, 16)).toEqual({
      width: 160,
      height: 80 + HUD_HEIGHT,
    });
  });
});

describe("scoreText", () => {
  it("zeigt den Punktestand mit Beschriftung", () => {
    expect(scoreText(0)).toBe("Punkte: 0");
    expect(scoreText(12)).toBe("Punkte: 12");
  });
});

describe("highscoreText", () => {
  it("zeigt den Highscore mit Beschriftung", () => {
    expect(highscoreText(0)).toBe("Highscore: 0");
    expect(highscoreText(7)).toBe("Highscore: 7");
  });
});

describe("overlayLines", () => {
  it.each([
    ["ready", ["Leertaste zum Starten", "Pfeiltasten oder WASD zum Lenken"]],
    ["paused", ["Pause", "Leertaste zum Weiter"]],
    ["gameover", ["Game over", "Leertaste für eine neue Runde"]],
    ["won", ["Gewonnen!", "Leertaste für eine neue Runde"]],
  ] as const)("liefert die Texte für %s", (status, expected) => {
    expect(overlayLines(status)).toEqual(expected);
  });

  it("zeichnet im laufenden Spiel kein Overlay", () => {
    expect(overlayLines("playing")).toEqual([]);
  });
});

describe("draw", () => {
  it("verändert den übergebenen Zustand nicht", () => {
    const state = game({ status: "paused", score: 5 });
    const before = structuredClone(state);
    const { ctx } = createFakeContext();

    draw(ctx, state, 0);

    expect(state).toEqual(before);
  });

  it("leert das gesamte Canvas inklusive HUD", () => {
    const { ctx, clearRects } = createFakeContext();

    draw(ctx, game(), 0);

    expect(clearRects).toEqual([
      { x: 0, y: 0, width: 480, height: 480 + HUD_HEIGHT },
    ]);
  });

  it("beginnt das Spielfeld unter der HUD-Leiste", () => {
    const { ctx, fillRects } = createFakeContext();

    draw(ctx, game(), 0);

    expect(fillRects[0]?.y).toBe(HUD_HEIGHT);
  });

  it("zeichnet das Futter in der Futterfarbe", () => {
    const { ctx, fillRects } = createFakeContext();

    draw(ctx, game({ food: { x: 3, y: 4 } }), 0);

    expect(fillRects.some((call) => call.fillStyle === FOOD_COLOR)).toBe(true);
  });

  it("zeichnet ohne Futter keine Futterfarbe", () => {
    const { ctx, fillRects } = createFakeContext();

    draw(ctx, game({ food: null }), 0);

    expect(fillRects.some((call) => call.fillStyle === FOOD_COLOR)).toBe(false);
  });

  it("schreibt den Score in die HUD-Leiste", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ score: 5 }), 0);

    expect(fillTexts.some((call) => call.text === "Punkte: 5")).toBe(true);
  });

  it("schreibt den Highscore in die HUD-Leiste", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game(), 7);

    expect(fillTexts.some((call) => call.text === "Highscore: 7")).toBe(true);
  });

  it("zeichnet im pausierten Zustand ein Overlay", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "paused" }), 0);

    expect(fillTexts.some((call) => call.text === "Pause")).toBe(true);
  });

  it("zeichnet im laufenden Spiel nur HUD-Texte", () => {
    const { ctx, fillTexts } = createFakeContext();

    draw(ctx, game({ status: "playing" }), 0);

    expect(fillTexts.map((call) => call.text)).toEqual([
      "Punkte: 0",
      "Highscore: 0",
    ]);
  });

  it("zeichnet den Kopf in der Kopf-Farbe", () => {
    const { ctx, fillRects } = createFakeContext();

    draw(ctx, game(), 0);

    expect(fillRects.some((call) => call.fillStyle === SNAKE_HEAD_COLOR)).toBe(
      true,
    );
  });
});
