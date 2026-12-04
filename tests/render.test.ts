import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_CELL_SIZE,
  FOOD_COLOR,
  FOOD_LEAF_COLOR,
  FOOD_STEM_COLOR,
  HUD_HEIGHT,
  SNAKE_EYE_COLOR,
  SNAKE_HEAD_COLOR,
} from "../src/config";
import { createGame } from "../src/game/state";
import type { Direction, GameState } from "../src/game/types";
import {
  canvasSize,
  draw,
  fitCanvas,
  highscoreText,
  overlayLines,
  scoreText,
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

interface ArcCall {
  fillStyle: string;
  x: number;
  y: number;
  radius: number;
}

/**
 * Zeichnet nur mit und merkt sich die Aufrufe. `as unknown as` ist nötig, weil
 * der Fake bewusst nur die vom Rendering genutzten Methoden abdeckt.
 */
function createFakeContext() {
  const clearRects: ClearRectCall[] = [];
  const fillRects: FillRectCall[] = [];
  const fillTexts: FillTextCall[] = [];
  const arcs: ArcCall[] = [];
  let pendingArc: { x: number; y: number; radius: number } | null = null;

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
    beginPath(): void {
      pendingArc = null;
    },
    arc(x: number, y: number, radius: number): void {
      pendingArc = { x, y, radius };
    },
    fill(): void {
      if (pendingArc === null) {
        return;
      }

      arcs.push({ fillStyle: this.fillStyle, ...pendingArc });
      pendingArc = null;
    },
  };

  const ctx = fake as unknown as CanvasRenderingContext2D;
  return { ctx, clearRects, fillRects, fillTexts, arcs };
}

/**
 * Zeichnet nur `setTransform` auf. Der Fake deckt bewusst nur die von
 * `fitCanvas` genutzte Methode ab.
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

/** Canvas-Fake für `fitCanvas`; die echte DOM-API wird hier nicht gebraucht. */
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

describe("fitCanvas", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("skaliert Backing-Store und CSS-Größe mit devicePixelRatio", () => {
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

  it("nutzt ohne devicePixelRatio den Faktor 1", () => {
    vi.stubGlobal("window", {});
    const { ctx, transforms } = createTransformRecorder();
    const canvas = createCanvasFake(ctx);

    fitCanvas(canvas, 480, 512);

    expect(canvas.width).toBe(480);
    expect(canvas.height).toBe(512);
    expect(transforms).toEqual([[1, 0, 0, 1, 0, 0]]);
  });

  it("wirft einen klaren Fehler, wenn kein 2D-Kontext verfügbar ist", () => {
    vi.stubGlobal("window", { devicePixelRatio: 1 });
    const canvas = createCanvasFake(null);

    expect(() => fitCanvas(canvas, 480, 512)).toThrow(/2D-Kontext/);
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

  it("zeichnet den Apfelkörper mittig in der Futterzelle", () => {
    const { ctx, arcs } = createFakeContext();

    draw(ctx, game({ food: { x: 3, y: 4 } }), DEFAULT_CELL_SIZE);

    const body = arcs.find((call) => call.fillStyle === FOOD_COLOR);

    expect(body).toBeDefined();
    if (!body) {
      return;
    }

    // Zelle (3, 4) bei 24 px: Mitte x = 3*24+12, y = HUD + 4*24+12+1.
    expect(body.x).toBe(84);
    expect(body.y).toBe(141);
    expect(body.radius).toBeCloseTo(7.2);
  });

  it("ergänzt den Apfel um Stiel und Blatt", () => {
    const { ctx, arcs, fillRects } = createFakeContext();

    draw(ctx, game({ food: { x: 3, y: 4 } }), DEFAULT_CELL_SIZE);

    const stem = fillRects.find(
      (call) => call.fillStyle === FOOD_STEM_COLOR,
    );
    const leaf = arcs.find((call) => call.fillStyle === FOOD_LEAF_COLOR);

    expect(stem).toBeDefined();
    expect(leaf).toBeDefined();
    if (!stem || !leaf) {
      return;
    }

    expect(stem.x).toBe(83);
    expect(stem.y).toBeCloseTo(129.72);
    expect(stem.height).toBeCloseTo(5.04);
    expect(leaf.x).toBeCloseTo(88.32);
    expect(leaf.y).toBeCloseTo(130.72);
  });

  it("zeichnet ohne Futter kein Futter", () => {
    const { ctx, arcs, fillRects } = createFakeContext();

    draw(ctx, game({ food: null }), 0);

    expect(arcs.some((call) => call.fillStyle === FOOD_COLOR)).toBe(false);
    expect(arcs.some((call) => call.fillStyle === FOOD_LEAF_COLOR)).toBe(false);
    expect(fillRects.some((call) => call.fillStyle === FOOD_STEM_COLOR)).toBe(
      false,
    );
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

  it("zeichnet den Kopf als Kreis mit zwei Augen", () => {
    const { ctx, arcs } = createFakeContext();

    draw(ctx, game(), 0);

    const heads = arcs.filter((call) => call.fillStyle === SNAKE_HEAD_COLOR);
    const eyes = arcs.filter((call) => call.fillStyle === SNAKE_EYE_COLOR);

    expect(heads).toHaveLength(1);
    expect(eyes).toHaveLength(2);
  });

  const eyeIsAhead: Record<
    Direction,
    (eye: ArcCall, head: ArcCall) => boolean
  > = {
    right: (eye, head) => eye.x > head.x,
    left: (eye, head) => eye.x < head.x,
    up: (eye, head) => eye.y < head.y,
    down: (eye, head) => eye.y > head.y,
  };

  it.each(["right", "left", "up", "down"] as const)(
    "setzt die Augen bei %s in Bewegungsrichtung",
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
          ? eyes.some((eye) => eye.y < head.y) &&
            eyes.some((eye) => eye.y > head.y)
          : eyes.some((eye) => eye.x < head.x) &&
            eyes.some((eye) => eye.x > head.x);

      expect(eyesAreOnBothSides).toBe(true);
    },
  );
});
