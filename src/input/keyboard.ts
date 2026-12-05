import type { Direction } from "../game/types";

export type InputAction =
  | { type: "turn"; direction: Direction }
  | { type: "startPauseRestart" }
  | { type: "toggleMenu" };

/** Map a key to an action. Unknown keys return `null`. */
export function actionForKey(key: string): InputAction | null {
  switch (key) {
    case "ArrowUp":
    case "w":
    case "W":
      return { type: "turn", direction: "up" };
    case "ArrowDown":
    case "s":
    case "S":
      return { type: "turn", direction: "down" };
    case "ArrowLeft":
    case "a":
    case "A":
      return { type: "turn", direction: "left" };
    case "ArrowRight":
    case "d":
    case "D":
      return { type: "turn", direction: "right" };
    case " ":
    case "p":
    case "P":
      return { type: "startPauseRestart" };
    case "Escape":
      return { type: "toggleMenu" };
    default:
      return null;
  }
}

type ModifierEvent = Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "altKey">;

function hasModifier(event: ModifierEvent): boolean {
  // With modifiers, shortcuts like Ctrl+S or Cmd+P belong to the browser.
  return event.ctrlKey || event.metaKey || event.altKey;
}

/**
 * Listen for key presses and report only mapped actions. Returns a function
 * that removes the listener again.
 */
export function bindKeyboard(
  target: Window,
  onAction: (action: InputAction) => void,
  isEnabled: (action: InputAction) => boolean = () => true,
): () => void {
  function handleKeyDown(event: KeyboardEvent): void {
    if (hasModifier(event)) {
      return;
    }

    const action = actionForKey(event.key);
    if (action === null || !isEnabled(action)) {
      return;
    }

    // Auto-repeat should still block scrolling, but not trigger the action again.
    event.preventDefault();

    if (event.repeat) {
      return;
    }

    onAction(action);
  }

  target.addEventListener("keydown", handleKeyDown);

  return () => {
    target.removeEventListener("keydown", handleKeyDown);
  };
}
