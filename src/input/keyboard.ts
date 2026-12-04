import type { Direction } from "../game/types";

export type InputAction =
  | { type: "turn"; direction: Direction }
  | { type: "startPauseRestart" }
  | { type: "toggleMenu" };

/** Übersetzt eine Taste in eine Aktion. Unbekannte Tasten liefern `null`. */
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
  // Mit Modifiern gehören Tastenkürzel wie Ctrl+S oder Cmd+P dem Browser.
  return event.ctrlKey || event.metaKey || event.altKey;
}

/**
 * Horcht auf Tastendrücke und meldet nur gemappte Aktionen. Liefert eine
 * Funktion, die den Listener wieder entfernt.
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

    // Auch Auto-Repeat blockiert das Scrollen, soll die Aktion aber nicht
    // erneut auslösen.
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
