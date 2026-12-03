// input.js — keyboard and mouse state for ARUS GP.
// The game reads a plain input object each frame; nothing else touches events.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    clicked: null, // {x, y} in world coordinates, consumed by the UI each frame
    up: () => keys.has("arrowup") || keys.has("w"),
    down: () => keys.has("arrowdown") || keys.has("s"),
    left: () => keys.has("arrowleft") || keys.has("a"),
    right: () => keys.has("arrowright") || keys.has("d"),
    boost: () => keys.has("shift"),
    enter: () => keys.has("enter"),
    pressed: new Set(), // keys that went down this frame
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (!keys.has(k)) input.pressed.add(k);
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  });
  input.endFrame = () => { input.pressed.clear(); input.clicked = null; };
  return input;
}
