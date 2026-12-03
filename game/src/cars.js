// cars.js — the three car archetypes: handling numbers and top-down drawing.
// One physics system serves all three; an archetype is data (stats) plus a
// silhouette. Turn rate is the yaw rate in rad/s at full lock and low speed;
// physics.js scales it by speed and grip (SPEC section 9b.3).

export const ARCHETYPES = [
  {
    id: "feather", name: "FEATHER", num: 7,
    blurb: "Light, agile, turns in fast. Slowest on the straight.",
    top: 342, accel: 265, turn: 3.45, len: 32, wid: 17, wing: 0.5,
    color: "#ffb52e", trim: "#fff3d6",
  },
  {
    id: "arus", name: "ARUS", num: 7,
    blurb: "Balanced everywhere. The driver's car.",
    top: 374, accel: 238, turn: 3.05, len: 34, wid: 18, wing: 0.75,
    color: "#2e9be6", trim: "#dff2ff",
  },
  {
    id: "banteng", name: "BANTENG", num: 7,
    blurb: "Heavy power. Fastest top speed, slow to turn.",
    top: 410, accel: 205, turn: 2.58, len: 36, wid: 20, wing: 1,
    color: "#e64c3c", trim: "#ffe3de",
  },
];

export const AI_COLORS = [
  { color: "#43c04e", trim: "#e2ffe4" }, { color: "#8b5fd6", trim: "#efe6ff" },
  { color: "#ef6fb0", trim: "#ffe6f3" }, { color: "#2ec4b6", trim: "#dcfffa" },
  { color: "#f07f2e", trim: "#ffe9d6" }, { color: "#e8e4da", trim: "#5a6068" },
  { color: "#3a3f47", trim: "#cfd6dd" }, { color: "#ffd23e", trim: "#5a4a00" },
];

export function kmh(pxPerSec) { return Math.round(pxPerSec * 0.625); }

// draw one car, centred at 0,0 pointing +x. visualYaw lets render.js show the
// drift angle between the body and the direction of travel.
export function drawCar(ctx, arch, num, opts = {}) {
  const { brake = false, player = false } = opts;
  const L = arch.len, W = arch.wid;
  ctx.save();
  // hard block shadow (cel style)
  ctx.fillStyle = "rgba(24,32,38,0.35)";
  rr(ctx, -L / 2 + 3, -W / 2 + 4, L, W, 6); ctx.fill();
  // body
  ctx.fillStyle = arch.color;
  ctx.strokeStyle = "#22303a";
  ctx.lineWidth = 2.5;
  rr(ctx, -L / 2, -W / 2, L, W, 6); ctx.fill(); ctx.stroke();
  // nose taper
  ctx.fillStyle = arch.color;
  ctx.beginPath();
  ctx.moveTo(L / 2 - 8, -W / 2 + 3);
  ctx.lineTo(L / 2 + 4, 0);
  ctx.lineTo(L / 2 - 8, W / 2 - 3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#22303a"; ctx.lineWidth = 2; ctx.stroke();
  // cockpit
  ctx.fillStyle = "#22303a";
  rr(ctx, -2, -W / 2 + 4.5, 11, W - 9, 4); ctx.fill();
  ctx.fillStyle = arch.trim;
  rr(ctx, 0, -W / 2 + 6, 4, W - 12, 2); ctx.fill();
  // stripe
  ctx.fillStyle = arch.trim;
  ctx.fillRect(-L / 2 + 3, -1.6, L - 12, 3.2);
  // rear wing, sized by archetype (silhouette difference)
  const ww = W * (0.55 + arch.wing * 0.5);
  ctx.fillStyle = "#22303a";
  rr(ctx, -L / 2 - 3, -ww / 2, 5, ww, 2); ctx.fill();
  // wheels
  ctx.fillStyle = "#171d22";
  for (const [wx, wy] of [[L / 2 - 7, -W / 2 - 1.5], [L / 2 - 7, W / 2 - 1.5], [-L / 2 + 5, -W / 2 - 1.5], [-L / 2 + 5, W / 2 - 1.5]]) {
    rr(ctx, wx - 3.5, wy - 1, 7, 3.4, 1.5); ctx.fill();
  }
  // brake lights
  if (brake) {
    ctx.fillStyle = "#ff2a1e";
    ctx.beginPath(); ctx.arc(-L / 2 - 1, -W / 2 + 3.4, 2.1, 0, 7); ctx.arc(-L / 2 - 1, W / 2 - 3.4, 2.1, 0, 7); ctx.fill();
  }
  // number
  ctx.fillStyle = player ? "#ffffff" : "#22303a";
  ctx.font = "bold 9px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(num), -L / 2 + 8, 0.5);
  ctx.restore();
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
