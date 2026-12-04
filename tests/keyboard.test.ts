import { describe, expect, it } from "vitest";
import { actionForKey, bindKeyboard } from "../src/input/keyboard";
import type { InputAction } from "../src/input/keyboard";

describe("actionForKey", () => {
  it("liefert für Pfeiltasten die passende Richtung", () => {
    expect(actionForKey("ArrowUp")).toEqual({ type: "turn", direction: "up" });
    expect(actionForKey("ArrowDown")).toEqual({
      type: "turn",
      direction: "down",
    });
    expect(actionForKey("ArrowLeft")).toEqual({
      type: "turn",
      direction: "left",
    });
    expect(actionForKey("ArrowRight")).toEqual({
      type: "turn",
      direction: "right",
    });
  });

  it("liefert für WASD die passende Richtung", () => {
    expect(actionForKey("w")).toEqual({ type: "turn", direction: "up" });
    expect(actionForKey("W")).toEqual({ type: "turn", direction: "up" });
    expect(actionForKey("s")).toEqual({ type: "turn", direction: "down" });
    expect(actionForKey("S")).toEqual({ type: "turn", direction: "down" });
    expect(actionForKey("a")).toEqual({ type: "turn", direction: "left" });
    expect(actionForKey("A")).toEqual({ type: "turn", direction: "left" });
    expect(actionForKey("d")).toEqual({ type: "turn", direction: "right" });
    expect(actionForKey("D")).toEqual({ type: "turn", direction: "right" });
  });

  it("liefert für Leertaste und P startPauseRestart", () => {
    expect(actionForKey(" ")).toEqual({ type: "startPauseRestart" });
    expect(actionForKey("p")).toEqual({ type: "startPauseRestart" });
    expect(actionForKey("P")).toEqual({ type: "startPauseRestart" });
  });

  it("liefert für Escape toggleMenu", () => {
    expect(actionForKey("Escape")).toEqual({ type: "toggleMenu" });
  });

  it("liefert für unbekannte Tasten null", () => {
    expect(actionForKey("Enter")).toBeNull();
    expect(actionForKey("q")).toBeNull();
    expect(actionForKey("ArrowUpLeft")).toBeNull();
  });
});

type KeydownListener = (event: KeyboardEvent) => void;

function createTarget(): {
  target: Window;
  listeners: KeydownListener[];
  removedListeners: KeydownListener[];
} {
  const listeners: KeydownListener[] = [];
  const removedListeners: KeydownListener[] = [];

  const target = {
    addEventListener(type: string, listener: KeydownListener): void {
      if (type === "keydown") {
        listeners.push(listener);
      }
    },
    removeEventListener(type: string, listener: KeydownListener): void {
      if (type === "keydown") {
        removedListeners.push(listener);
      }
    },
  } as unknown as Window; // Test-Double: Im Node-Test gibt es kein echtes Window.

  return { target, listeners, removedListeners };
}

function createEvent(
  key: string,
  overrides: Partial<
    Pick<KeyboardEvent, "repeat" | "ctrlKey" | "metaKey" | "altKey">
  > = {},
): { event: KeyboardEvent; isPrevented: () => boolean } {
  let prevented = false;

  const event = {
    key,
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...overrides,
    preventDefault(): void {
      prevented = true;
    },
  } as unknown as KeyboardEvent;

  return { event, isPrevented: () => prevented };
}

function dispatch(
  listeners: KeydownListener[],
  event: KeyboardEvent,
): void {
  const listener = listeners[0];
  if (!listener) {
    throw new Error("kein keydown-Listener registriert");
  }
  listener(event);
}

describe("bindKeyboard", () => {
  it("meldet eine gemappte Taste und verhindert das Standardverhalten", () => {
    const { target, listeners } = createTarget();
    const actions: InputAction[] = [];
    bindKeyboard(target, (action) => actions.push(action));

    const { event, isPrevented } = createEvent("ArrowUp");
    dispatch(listeners, event);

    expect(actions).toEqual([{ type: "turn", direction: "up" }]);
    expect(isPrevented()).toBe(true);
  });

  it("blockiert Auto-Repeat, ohne die Aktion erneut auszulösen", () => {
    const { target, listeners } = createTarget();
    const actions: InputAction[] = [];
    bindKeyboard(target, (action) => actions.push(action));

    const { event, isPrevented } = createEvent(" ", { repeat: true });
    dispatch(listeners, event);

    expect(actions).toEqual([]);
    expect(isPrevented()).toBe(true);
  });

  it("ignoriert Shortcuts mit Modifiern", () => {
    const { target, listeners } = createTarget();
    const actions: InputAction[] = [];
    bindKeyboard(target, (action) => actions.push(action));

    const shortcuts = [
      createEvent("s", { ctrlKey: true }),
      createEvent("p", { metaKey: true }),
      createEvent("ArrowLeft", { altKey: true }),
    ];

    for (const { event, isPrevented } of shortcuts) {
      dispatch(listeners, event);
      expect(isPrevented()).toBe(false);
    }

    expect(actions).toEqual([]);
  });

  it("fragt vor dem Auslösen, ob eine Aktion erlaubt ist", () => {
    const { target, listeners } = createTarget();
    const actions: InputAction[] = [];
    bindKeyboard(
      target,
      (action) => actions.push(action),
      (action) => action.type === "toggleMenu",
    );

    const space = createEvent(" ");
    dispatch(listeners, space.event);
    expect(actions).toEqual([]);
    expect(space.isPrevented()).toBe(false);

    const escape = createEvent("Escape");
    dispatch(listeners, escape.event);
    expect(actions).toEqual([{ type: "toggleMenu" }]);
    expect(escape.isPrevented()).toBe(true);
  });

  it("ignoriert unbekannte Tasten", () => {
    const { target, listeners } = createTarget();
    const actions: InputAction[] = [];
    bindKeyboard(target, (action) => actions.push(action));

    const { event, isPrevented } = createEvent("q");
    dispatch(listeners, event);

    expect(actions).toEqual([]);
    expect(isPrevented()).toBe(false);
  });

  it("entfernt den Listener beim Aufräumen", () => {
    const { target, listeners, removedListeners } = createTarget();
    const cleanup = bindKeyboard(target, () => {});
    const listener = listeners[0];
    expect(listener).toBeDefined();

    cleanup();

    expect(removedListeners).toEqual([listener]);
  });
});
