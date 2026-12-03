// hud.js — every screen-space element: HUD panels, the position tower, the
// countdown lights, menus and the results table. The HUD lives in the margins
// of the 1280x720 frame so it never covers the road (SPEC section 6).

import { ARCHETYPES, drawCar, kmh, rr } from "./cars.js";
import { RACE_LAPS, standings, playerPosition, gapSeconds, POINTS, champRows } from "./race.js";
import { speedOf } from "./physics.js";

const INK = "#22303a";
export const AI_NAMES = ["VEX", "ORIN", "SABLE", "KOBALT", "MIRA", "JUNO", "TARO"];

function panel(ctx, x, y, w, h, fill = "rgba(17,25,33,0.85)") {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}
export function carName(car) {
  if (car.isPlayer) return "YOU";
  const idx = car.num; // AI numbers 1..6,8 map into names by creation order stored on the car
  return car.aiName || AI_NAMES[(idx - 1 + 7) % 7];
}

export function drawHUD(ctx, race, paused) {
  const p = race.player;
  // lap + time, top-left
  panel(ctx, 14, 12, 158, 62);
  ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.font = "bold 25px system-ui, sans-serif";
  ctx.fillText("LAP " + Math.min(p.lap, RACE_LAPS) + "/" + RACE_LAPS, 26, 42);
  ctx.font = "14px system-ui, sans-serif"; ctx.fillStyle = "#bcd2e8";
  ctx.fillText(fmtTime(race.time), 26, 63);
  // speed + position, top-right
  panel(ctx, 1082, 12, 184, 62);
  ctx.fillStyle = "#fff"; ctx.textAlign = "right";
  ctx.font = "bold 31px system-ui, sans-serif";
  ctx.fillText(String(kmh(speedOf(p))), 1196, 46);
  ctx.font = "13px system-ui, sans-serif"; ctx.fillStyle = "#bcd2e8";
  ctx.fillText("km/h", 1256, 46);
  ctx.font = "bold 17px system-ui, sans-serif"; ctx.fillStyle = "#ffd23e";
  ctx.fillText("P" + playerPosition(race) + " / 8", 1256, 67);
  // position tower, left margin
  const rows = standings(race);
  panel(ctx, 14, 92, 158, 8 + rows.length * 19.5);
  ctx.textAlign = "left";
  rows.forEach((car, i) => {
    const y = 92 + 15 + i * 19.5;
    if (car.isPlayer) { ctx.fillStyle = "rgba(255,210,62,0.25)"; rr(ctx, 18, y - 11, 150, 17, 4); ctx.fill(); }
    ctx.fillStyle = "#8fa6ba"; ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText(String(i + 1), 24, y);
    ctx.fillStyle = car.color; rr(ctx, 40, y - 9, 13, 10, 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = car.isPlayer ? "#ffd23e" : "#e8eef4";
    ctx.font = (car.isPlayer ? "bold " : "") + "12px system-ui, sans-serif";
    ctx.fillText(carName(car), 58, y);
    ctx.fillStyle = "#8fa6ba"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "right";
    ctx.fillText(car.finished ? "FIN" : (i === 0 ? "—" : "+" + gapSeconds(race, car).toFixed(1)), 166, y);
    ctx.textAlign = "left";
  });
  // boost meter, bottom-centre
  panel(ctx, 478, 668, 324, 42);
  ctx.fillStyle = "#bcd2e8"; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("BOOST", 490, 686);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; rr(ctx, 490, 692, 236, 10, 5); ctx.fill();
  if (p.boost > 0.4) {
    ctx.fillStyle = p.boosting ? "#7fe7ff" : "#40c8ff";
    rr(ctx, 490, 692, 236 * (p.boost / 100), 10, 5); ctx.fill();
  }
  ctx.fillStyle = "#fff"; ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(Math.floor(p.boost) + "%", 796, 700);
  if (p.boostCause) {
    ctx.fillStyle = "#7fe7ff"; ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("+" + p.boostCause, 546, 686);
  }
  ctx.fillStyle = "#5f7488"; ctx.font = "10px system-ui, sans-serif";
  ctx.fillText("SHIFT", 742, 686);
  // status tags above the player car
  const tags = [];
  if (p.drifting && !p.offroad) tags.push("DRIFT");
  if (p.drafting) tags.push("SLIPSTREAM");
  tags.forEach((t, i) => {
    ctx.font = "bold 11px system-ui, sans-serif";
    const w = ctx.measureText(t).width + 14;
    const x = p.x - w / 2, y = p.y - 62 - i * 19;
    ctx.fillStyle = t === "DRIFT" ? "rgba(255,181,46,0.92)" : "rgba(64,200,255,0.92)";
    rr(ctx, x, y, w, 15, 7); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = "center";
    ctx.fillText(t, p.x, y + 11.5);
  });
  // countdown lights
  if (race.phase === "count") {
    const lit = Math.floor(race.countT / 1.1);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(596 + i * 44, 108, 16, 0, 7);
      ctx.fillStyle = i <= lit ? "#ff3524" : "rgba(20,28,36,0.75)"; ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 21px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("GET READY", 640, 152);
  }
  // centre flash
  if (race.flashT > 0 && race.flash) {
    ctx.font = "bold 54px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 9; ctx.strokeStyle = INK;
    ctx.strokeText(race.flash, 640, 130);
    ctx.fillStyle = race.flash === "GO" ? "#7dff6a" : "#ffffff";
    ctx.fillText(race.flash, 640, 130);
  }
  if (paused) {
    ctx.fillStyle = "rgba(10,16,22,0.55)"; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = "#fff"; ctx.font = "bold 44px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("PAUSED", 640, 330);
    ctx.font = "17px system-ui, sans-serif";
    ctx.fillText("P resume · R restart · ESC menu", 640, 366);
  }
}

function statBar(ctx, x, y, w, label, v01, color) {
  ctx.fillStyle = "#5f7488"; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y + 8);
  ctx.fillStyle = "rgba(255,255,255,0.15)"; rr(ctx, x + 38, y, w - 38, 9, 4); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x + 38, y, (w - 38) * v01, 9, 4); ctx.fill();
}

export function drawMenu(ctx, ui, tracks) {
  // sky placard
  ctx.fillStyle = "#17222c"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#1e2f3d"; ctx.fillRect(0, 470, 1280, 250);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23e"; ctx.font = "bold 74px system-ui, sans-serif";
  ctx.fillText("ARUS GP", 640, 108);
  ctx.fillStyle = "#e8eef4"; ctx.font = "bold 21px system-ui, sans-serif";
  ctx.fillText("S L I P S T R E A M   C H A M P I O N S H I P", 640, 142);
  ctx.fillStyle = "#9fc3e0"; ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Brake early. Drift clean. Ride the slipstream. Boost is earned, never given.", 640, 172);
  ctx.fillStyle = "#7e97ab"; ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("8 racers · 3 laps · choose your car, then your circuit (W/S switches circuit)", 640, 198);
  // car cards
  ui.buttons = [];
  ARCHETYPES.forEach((a, i) => {
    const x = 168 + i * 330, y = 218, w = 284, h = 216;
    const sel = ui.selectedCar === i;
    ctx.fillStyle = sel ? "#2a4256" : "#22333f";
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd23e" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = sel ? 3.5 : 1.5; ctx.stroke();
    ctx.save();
    ctx.translate(x + w / 2, y + 62); ctx.scale(2.3, 2.3);
    drawCar(ctx, a, a.num, { player: true });
    ctx.restore();
    ctx.fillStyle = "#fff"; ctx.font = "bold 21px system-ui, sans-serif";
    ctx.fillText(a.name, x + w / 2, y + 122);
    statBar(ctx, x + 22, y + 138, w - 44, "TOP", (a.top - 320) / 110, "#40c8ff");
    statBar(ctx, x + 22, y + 156, w - 44, "ACC", (a.accel - 190) / 90, "#7dff6a");
    statBar(ctx, x + 22, y + 174, w - 44, "TURN", (a.turn - 2.4) / 1.2, "#ffb52e");
    ctx.fillStyle = "#b9cbdb"; ctx.font = "11.5px system-ui, sans-serif"; ctx.textAlign = "center";
    wrapText(ctx, a.blurb, x + w / 2, y + 198, w - 34, 13);
    ui.buttons.push({ x, y, w, h, act: "car", idx: i });
  });
  // circuit selector: one button per circuit, with its outline drawn in
  tracks.forEach((t, i) => {
    const w = 300, h = 44, x = 640 + (i - (tracks.length - 1) / 2) * (w + 18) - w / 2, y = 448;
    const sel = ui.selectedTrack === i;
    ctx.fillStyle = sel ? "#2a4256" : "#22333f";
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd23e" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
    // outline
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (const p of t.pts) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mny = Math.min(mny, p.y); mxy = Math.max(mxy, p.y); }
    const sc = Math.min(96 / (mxx - mnx), 30 / (mxy - mny));
    ctx.beginPath();
    t.pts.forEach((p, k) => {
      const px = x + 14 + (p.x - mnx) * sc, py = y + 7 + (p.y - mny) * sc;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = "#e8eef4"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 14.5px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText((i + 1) + " · " + t.name, x + 122, y + 20);
    ctx.fillStyle = "#8fa6ba"; ctx.font = "10.5px system-ui, sans-serif";
    ctx.fillText(t.tag, x + 122, y + 36);
    ctx.textAlign = "center";
    ui.buttons.push({ x, y, w, h, act: "track", idx: i });
  });
  // start buttons: quick race on the chosen circuit, or the championship
  const by = 510, bh = 54;
  ctx.fillStyle = "#d8443c"; rr(ctx, 320, by, 300, bh, 12); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("QUICK RACE", 470, by + 36);
  ui.buttons.push({ x: 320, y: by, w: 300, h: bh, act: "start" });
  ctx.fillStyle = "#2a7d4f"; rr(ctx, 640, by, 300, bh, 12); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("CHAMPIONSHIP", 790, by + 36);
  ui.buttons.push({ x: 640, y: by, w: 300, h: bh, act: "champ" });
  // controls
  ctx.fillStyle = "#8fa6ba"; ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("W/↑ accelerate · S/↓ brake · A D / ← → steer · SHIFT boost · P pause · R restart · M mute", 640, 596);
  ctx.fillStyle = "#5f7488"; ctx.font = "12.5px system-ui, sans-serif";
  ctx.fillText("Drift and slipstream fill the boost meter — watch for the DRIFT and SLIPSTREAM tags.", 640, 622);
  ctx.fillText("Quick Race: one circuit. Championship: all three circuits, points every round.", 640, 648);
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW && line) { ctx.fillText(line, cx, yy); line = w; yy += lh; }
    else line = line ? line + " " + w : w;
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawResults(ctx, race, champ) {
  panel(ctx, 330, 74, 620, 560, "rgba(15,23,31,0.94)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23e"; ctx.font = "bold 32px system-ui, sans-serif";
  ctx.fillText(champ ? "ROUND " + (champ.round + 1) + " OF 3 — RESULTS" : "RESULTS", 640, 122);
  ctx.fillStyle = "#9fc3e0"; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(race.track.name + " · 3 LAPS", 640, 148);
  const rows = standings(race);
  rows.forEach((car, i) => {
    const y = 186 + i * 44;
    if (car.isPlayer) { ctx.fillStyle = "rgba(255,210,62,0.20)"; rr(ctx, 356, y - 24, 568, 36, 7); ctx.fill(); }
    ctx.fillStyle = "#8fa6ba"; ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(String(i + 1), 372, y);
    ctx.fillStyle = car.color; rr(ctx, 402, y - 13, 20, 14, 3); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = car.isPlayer ? "#ffd23e" : "#e8eef4";
    ctx.font = (car.isPlayer ? "bold " : "") + "16px system-ui, sans-serif";
    ctx.fillText(carName(car) + " · " + car.arch.name, 434, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#bcd2e8"; ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(car.finished ? fmtTime(car.finishTime) : "+" + gapSeconds(race, car).toFixed(1) + "s", 838, y);
    ctx.fillStyle = "#7dff6a"; ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText("+" + POINTS[i] + " pts", 912, y);
    ctx.textAlign = "left";
  });
  const p = race.player;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb52e"; ctx.font = "italic 14.5px system-ui, sans-serif";
  ctx.fillText(p.wideTime > 0.5
    ? "Time lost running wide: " + p.wideTime.toFixed(1) + "s off the road at speed — brake earlier for the hairpins."
    : "Clean race: no time lost running wide.", 640, 556);
  ctx.fillStyle = "#8fa6ba"; ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(champ ? "ENTER — championship standings" : "R — race again · ENTER — back to menu", 640, 592);
}

// Championship table: between rounds (mode "standings") and at the end
// (mode "final"). Rows come from champRows (totals + per-round points).
export function drawChamp(ctx, champ, race, ui, mode, nextName) {
  panel(ctx, 330, 74, 620, 560, "rgba(15,23,31,0.94)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23e"; ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(mode === "final" ? "CHAMPIONSHIP — FINAL" : "CHAMPIONSHIP STANDINGS", 640, 122);
  ctx.fillStyle = "#9fc3e0"; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(mode === "final" ? "Three rounds · every place paid points" : "After round " + (champ.round) + " · Next: " + nextName, 640, 148);
  const rows = champRows(champ, race);
  // column headers
  ctx.fillStyle = "#5f7488"; ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText("R1", 742, 172); ctx.fillText("R2", 786, 172); ctx.fillText("R3", 830, 172); ctx.fillText("TOTAL", 912, 172);
  ctx.textAlign = "left";
  rows.forEach((row, i) => {
    const y = 204 + i * 44;
    const car = row.car;
    if (car.isPlayer) { ctx.fillStyle = "rgba(255,210,62,0.20)"; rr(ctx, 356, y - 24, 568, 36, 7); ctx.fill(); }
    if (mode === "final" && i === 0) { ctx.fillStyle = "rgba(255,210,62,0.13)"; rr(ctx, 356, y - 24, 568, 36, 7); ctx.fill(); }
    ctx.fillStyle = "#8fa6ba"; ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(String(i + 1), 372, y);
    ctx.fillStyle = car.color; rr(ctx, 402, y - 13, 20, 14, 3); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = car.isPlayer ? "#ffd23e" : "#e8eef4";
    ctx.font = (car.isPlayer ? "bold " : "") + "16px system-ui, sans-serif";
    ctx.fillText(carName(car) + " · " + car.arch.name + (mode === "final" && i === 0 ? "  ★ CHAMPION" : ""), 434, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#8fa6ba"; ctx.font = "14px system-ui, sans-serif";
    for (let r = 0; r < 3; r++) ctx.fillText(row.rounds[r] === undefined ? "–" : String(row.rounds[r]), 742 + r * 44, y);
    ctx.fillStyle = "#7dff6a"; ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(String(row.total), 912, y);
    ctx.textAlign = "left";
  });
  const bx = 490, by = 566, bw = 300, bh = 46;
  ctx.fillStyle = "#d8443c"; rr(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(mode === "final" ? "BACK TO MENU" : "START ROUND " + (champ.round + 1), 640, by + 30);
  ui.buttons = [{ x: bx, y: by, w: bw, h: bh, act: mode === "final" ? "menu" : "next" }];
}
