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
  SNAKE_EYE_COLOR,
  SNAKE_HEAD_COLOR,
} from "../src/config";
import { createGame } from "../src/game/state";
import type { Direction, GameState, Point } from "../src/game/types";
import {
  canvasSize,
  draw,
  fitCanvas,
  fruitKindAt,
  highscoreText,
  overlayLines,
  scoreText,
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
 * Zeichnet nur mit und merkt sich die Aufrufe. `as unknown as` ist nötig, weil
 * der Fake bewusst nur die vom Rendering genutzten Methoden abdeckt.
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
    [
      "gameover",
      ["Game over", "Leertaste für eine neue Runde", "Esc für das Menü"],
    ],
    [
      "won",
      ["Gewonnen!", "Leertaste für eine neue Runde", "Esc für das Menü"],
    ],
  ] as const)("liefert die Texte für %s", (status, expected) => {
    expect(overlayLines(status)).toEqual(expected);
  });

  it("zeichnet im laufenden Spiel kein Overlay", () => {
    expect(overlayLines("playing")).toEqual([]);
  });
});

describe("fruitKindAt", () => {
  it("wechselt die Frucht mit der Futterzelle", () => {
    expect(fruitKindAt({ x: 0, y: 0 })).toBe("apple");
    expect(fruitKindAt({ x: 0, y: 1 })).toBe("cherry");
    expect(fruitKindAt({ x: 2, y: 0 })).toBe("banana");
    expect(fruitKindAt({ x: 1, y: 0 })).toBe("grape");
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

  it.each<{ kind: FruitKind; food: Point; color: string }>([
    { kind: "apple", food: { x: 0, y: 0 }, color: FOOD_COLOR },
    { kind: "cherry", food: { x: 0, y: 1 }, color: FOOD_CHERRY_COLOR },
    { kind: "banana", food: { x: 2, y: 0 }, color: FOOD_BANANA_COLOR },
    { kind: "grape", food: { x: 1, y: 0 }, color: FOOD_GRAPE_COLOR },
  ])("zeichnet $kind in der passenden Farbe", ({ food, color }) => {
    const { ctx, paths } = createFakeContext();

    draw(ctx, game({ food }), DEFAULT_CELL_SIZE);

    expect(
      paths.some((call) => call.fillStyle === color && call.commands.length > 0),
    ).toBe(true);
  });

  it("zeichnet den Apfelkörper mittig in der Futterzelle", () => {
    const { ctx, arcs } = createFakeContext();

    // Zelle (4, 0) ergibt einen Apfel und prüft den x-Versatz mit.
    draw(ctx, game({ food: { x: 4, y: 0 } }), DEFAULT_CELL_SIZE);

    const body = arcs.find((call) => call.fillStyle === FOOD_COLOR);

    expect(body).toBeDefined();
    if (!body) {
      return;
    }

    // Zelle (4, 0) bei 24 px: Mitte x = 4*24+12, y = HUD + 12 + 1.
    expect(body.x).toBe(108);
    expect(body.y).toBe(45);
    expect(body.radius).toBeCloseTo(7.2);
  });

  it("ergänzt den Apfel um Stiel und Blatt", () => {
    const { ctx, arcs, fillRects } = createFakeContext();

    draw(ctx, game({ food: { x: 4, y: 0 } }), DEFAULT_CELL_SIZE);

    const stem = fillRects.find(
      (call) => call.fillStyle === FOOD_STEM_COLOR,
    );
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

  it("zeichnet ohne Futter kein Futter", () => {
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

  it("zeichnet den Kopf mit zwei Augen", () => {
    const { ctx, arcs } = createFakeContext();

    draw(ctx, game(), 0);

    const heads = arcs.filter((call) => call.fillStyle === SNAKE_HEAD_COLOR);
    const eyes = arcs.filter((call) => call.fillStyle === SNAKE_EYE_COLOR);

    expect(heads).toHaveLength(1);
    expect(eyes).toHaveLength(2);
  });

  it("macht den Kopf hinten gerade und vorne rund", () => {
    const { ctx, paths } = createFakeContext();

    draw(ctx, game({ direction: "right" }), 0);

    const head = paths.find((call) => call.fillStyle === SNAKE_HEAD_COLOR);
    expect(head).toBeDefined();
    if (!head) {
      return;
    }

    const arcsInHead = head.commands.filter(
      (command) => command.type === "arc",
    );
    const backPoints = head.commands.filter(
      (command) => command.type === "lineTo",
    );
    const frontX = arcsInHead[0]?.points[0] ?? 0;
    const startAngle = arcsInHead[0]?.points[3] ?? 0;
    const endAngle = arcsInHead[0]?.points[4] ?? 0;
    const backX = backPoints.map((command) => command.points[0]);

    expect(arcsInHead).toHaveLength(1);
    expect(backPoints).toHaveLength(2);
    // Der Bogen muss ein Halbkreis sein, nicht nur irgendein Bogen.
    expect(Math.abs(endAngle - startAngle)).toBeCloseTo(Math.PI);
    // Bei Blick nach rechts liegt die gerade Rückseite links vom Bogen.
    expect(backX[0]).toBe(backX[1]);
    expect(backX[0]).toBeLessThan(frontX);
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
