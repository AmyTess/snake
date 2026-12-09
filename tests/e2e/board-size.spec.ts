import { expect, test } from "@playwright/test";

const CELL_SIZE = 24;
const HUD_HEIGHT = 32;

function boardPixels(cells: number): { width: number; height: number } {
  return {
    width: cells * CELL_SIZE,
    height: cells * CELL_SIZE + HUD_HEIGHT,
  };
}

test.describe("Board size setting", () => {
  test("uses medium by default, persists selection, and applies on a new game", async ({
    page,
  }) => {
    await page.goto("/");

    // Default setting is Medium (20x20).
    await page.getByTestId("settings-button").click();
    await expect(page.getByTestId("board-size-medium")).toBeChecked();

    // Change to Large and make sure it is saved across reload.
    await page.getByTestId("board-size-large").check();
    await page.getByTestId("settings-back-button").click();

    await page.reload();
    await page.getByTestId("settings-button").click();
    await expect(page.getByTestId("board-size-large")).toBeChecked();
    await page.getByTestId("settings-back-button").click();

    // The selected size applies when a new game starts.
    await page.getByTestId("start-game-button").click();

    const large = boardPixels(24);
    const canvas = page.getByTestId("game-canvas");
    await expect(canvas).toHaveCSS("width", `${large.width}px`);
    await expect(canvas).toHaveCSS("height", `${large.height}px`);
  });

  test("keeps the cell size the same across board presets", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("settings-button").click();
    await page.getByTestId("board-size-small").check();
    await page.getByTestId("settings-back-button").click();
    await page.getByTestId("start-game-button").click();

    const small = boardPixels(16);
    const canvas = page.getByTestId("game-canvas");
    await expect(canvas).toHaveCSS("width", `${small.width}px`);
    await expect(canvas).toHaveCSS("height", `${small.height}px`);
  });
});
