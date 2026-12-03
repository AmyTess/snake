import "./style.css";
import { createGame } from "./game/state";
import { DEFAULT_CELL_SIZE, draw } from "./render/canvas";

const state = createGame(20, 20);
const canvas = document.querySelector<HTMLCanvasElement>("#game");

if (!canvas) {
  throw new Error("Canvas #game wurde nicht gefunden.");
}

canvas.width = state.width * DEFAULT_CELL_SIZE;
canvas.height = state.height * DEFAULT_CELL_SIZE;

const ctx = canvas.getContext("2d");
if (!ctx) {
  throw new Error("2D-Kontext ist nicht verfügbar.");
}

draw(ctx, state);
