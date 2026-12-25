"use strict";

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 540;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const gameState = {
  title: "G0637 Obsidian Thermopile",
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  mode: "init",
  running: true,
  lastTimestamp: 0,
  elapsedTime: 0,
  frameCount: 0,
  input: {
    keys: new Set(),
    pointer: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      down: false,
    },
  },
};

function update(dt) {
  gameState.elapsedTime += dt;
  gameState.frameCount += 1;
}

function render() {
  ctx.clearRect(0, 0, gameState.width, gameState.height);

  ctx.fillStyle = "#141720";
  ctx.fillRect(0, 0, gameState.width, gameState.height);

  ctx.strokeStyle = "#2b3040";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, gameState.width - 24, gameState.height - 24);

  ctx.fillStyle = "#e6e8ef";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(gameState.title, gameState.width / 2, gameState.height / 2 - 12);

  ctx.fillStyle = "#9aa3b2";
  ctx.font = "14px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `Canvas ${gameState.width}x${gameState.height} | State: ${gameState.mode}`,
    gameState.width / 2,
    gameState.height / 2 + 18
  );
}

function gameLoop(timestamp) {
  if (!gameState.running) {
    return;
  }

  if (gameState.lastTimestamp === 0) {
    gameState.lastTimestamp = timestamp;
  }

  const dt = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.1);
  gameState.lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function initInput() {
  window.addEventListener("keydown", (event) => {
    gameState.input.keys.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    gameState.input.keys.delete(event.code);
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = gameState.width / rect.width;
    const scaleY = gameState.height / rect.height;
    gameState.input.pointer.x = (event.clientX - rect.left) * scaleX;
    gameState.input.pointer.y = (event.clientY - rect.top) * scaleY;
  });

  canvas.addEventListener("pointerdown", () => {
    gameState.input.pointer.down = true;
  });

  window.addEventListener("pointerup", () => {
    gameState.input.pointer.down = false;
  });
}

function init() {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  initInput();
  gameState.mode = "ready";
  requestAnimationFrame(gameLoop);
}

init();
