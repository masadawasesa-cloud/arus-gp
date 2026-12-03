// render.js — all world drawing: the static paper-cut scene, the road, the
// bridge deck, cars, and effects. The locked style: flat outlined cartoon /
// comic cel-shaded for game elements, layered paper-cut ONLY on static
// scenery, plain high-contrast road. No textures, no external assets.

import { drawCar, rr } from "./cars.js";
import { ROAD_HALF } from "./tracks.js";

const INK = "#22303a";

function pathOf(ctx, pts, idxs) {
  ctx.beginPath();
  idxs.forEach((i, k) => { const p = pts[i]; if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
}
function fullLoop(ctx, track) {
  ctx.beginPath();
  track.pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
}

function drawTree(ctx, x, y, s = 1) {
  ctx.fillStyle = "rgba(24,32,38,0.30)";
  ctx.beginPath(); ctx.ellipse(x + 5 * s, y + 6 * s, 13 * s, 10 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a5230";
  ctx.fillRect(x - 2 * s, y, 4 * s, 9 * s);
  ctx.fillStyle = "#4e7d33";
  ctx.beginPath(); ctx.arc(x, y - 6 * s, 13 * s, 0, 7); ctx.fill();
  ctx.fillStyle = "#69a84b";
  ctx.beginPath(); ctx.arc(x - 4 * s, y - 10 * s, 8.5 * s, 0, 7); ctx.fill();
}

export function buildStatic(track) {
  const cv = document.createElement("canvas");
  cv.width = 1280; cv.height = 720;
  const ctx = cv.getContext("2d");
  // ground: flat colour fields, paper layers
  ctx.fillStyle = "#679c46"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#5d9040";
  ctx.beginPath(); ctx.ellipse(180, 640, 300, 130, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1130, 90, 320, 140, 0, 0, 7); ctx.fill();
  // lake (Crater Lake): paper-cut water — hard offset shadow, deep layer,
  // lighter top layer — drawn before the islands that sit in it
  if (track.lake) {
    const L = track.lake;
    ctx.fillStyle = "rgba(24,32,38,0.28)";
    ctx.beginPath(); ctx.ellipse(L.x + 7, L.y + 9, L.rx, L.ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#2e6da8";
    ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3d84c2";
    ctx.beginPath(); ctx.ellipse(L.x - 10, L.y - 12, L.rx * 0.78, L.ry * 0.74, 0, 0, 7); ctx.fill();
    // a small paper jetty on the south shore
    ctx.fillStyle = "#a9805a";
    ctx.fillRect(L.x - 6, L.y + L.ry * 0.55, 12, L.ry * 0.42);
    ctx.fillStyle = "#8a6845";
    for (let k = 0; k < 4; k++) ctx.fillRect(L.x - 6, L.y + L.ry * 0.55 + k * 14, 12, 2.5);
  }
  // infield islands (paper-cut: hard offset shadow, then flat layers).
  // On rock circuits (Canyon) they are sandstone mesas: strata bands with a
  // flat pale top instead of green layers.
  for (const isl of track.islands) {
    if (track.rock) {
      // mesa: stepped cliff bands rising to a FLAT pale top (the vertical
      // offsets between bands are what make it read as a mesa, not a mound)
      ctx.fillStyle = "rgba(24,32,38,0.26)";
      ctx.beginPath(); ctx.ellipse(isl.x + 7, isl.y + 9, isl.rx, isl.ry, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#9c4f27";
      ctx.beginPath(); ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#b96f36";
      ctx.beginPath(); ctx.ellipse(isl.x, isl.y - isl.ry * 0.18, isl.rx * 0.88, isl.ry * 0.84, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#c97e4a";
      ctx.beginPath(); ctx.ellipse(isl.x, isl.y - isl.ry * 0.36, isl.rx * 0.72, isl.ry * 0.66, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#e8c188";
      ctx.beginPath(); ctx.ellipse(isl.x, isl.y - isl.ry * 0.48, isl.rx * 0.6, isl.ry * 0.52, 0, 0, 7); ctx.fill();
      continue;
    }
    ctx.fillStyle = "#59863c";
    ctx.beginPath(); ctx.ellipse(isl.x + 7, isl.y + 9, isl.rx, isl.ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#8fbf62";
    ctx.beginPath(); ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#a5d178";
    ctx.beginPath(); ctx.ellipse(isl.x - 8, isl.y - 10, isl.rx * 0.62, isl.ry * 0.6, 0, 0, 7); ctx.fill();
  }
  // grandstand (paper-cut layers)
  const st = track.stand;
  ctx.fillStyle = "rgba(24,32,38,0.30)"; ctx.fillRect(st.x + 6, st.y + 7, st.w, st.h);
  ctx.fillStyle = "#e8e0cc"; ctx.fillRect(st.x, st.y, st.w, st.h);
  ctx.fillStyle = "#d8443c"; ctx.fillRect(st.x - 4, st.y - 10, st.w + 8, 12);
  ctx.fillStyle = "#b03028"; ctx.fillRect(st.x - 4, st.y + 2, st.w + 8, 3);
  ctx.fillStyle = "#9db3c8";
  for (let r = 0; r < 3; r++) ctx.fillRect(st.x + 8, st.y + 12 + r * 13, st.w - 16, 6);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(st.x, st.y, st.w, st.h);
  // trees under the road edges are drawn before the road
  for (const t of track.trees) drawTree(ctx, t.x, t.y, 1);
  // road: ink edge, kerbs, plain asphalt
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  fullLoop(ctx, track);
  ctx.strokeStyle = INK; ctx.lineWidth = ROAD_HALF * 2 + 10; ctx.stroke();
  fullLoop(ctx, track);
  ctx.strokeStyle = "#f2ede2"; ctx.lineWidth = ROAD_HALF * 2 + 6; ctx.stroke();
  fullLoop(ctx, track);
  ctx.strokeStyle = "#d8443c"; ctx.lineWidth = ROAD_HALF * 2 + 6;
  ctx.setLineDash([26, 26]); ctx.stroke();
  ctx.setLineDash([]);
  fullLoop(ctx, track);
  ctx.strokeStyle = "#3f4652"; ctx.lineWidth = ROAD_HALF * 2 - 6; ctx.stroke();
  // start line: chequered band
  const s = track.start, sp = track.pts[s], sa = track.tan[s];
  ctx.save();
  ctx.translate(sp.x, sp.y); ctx.rotate(sa);
  const sq = (ROAD_HALF * 2 - 6) / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#f5f2ea" : "#20262c";
    ctx.fillRect(-sq + r * sq, -ROAD_HALF + 3 + c * sq, sq, sq);
  }
  ctx.restore();
  // chevron boards before the sharp corners
  const n = track.n;
  let lastBoard = -100;
  for (let i = 0; i < n; i++) {
    if (track.target[i] > 205 || i - lastBoard < 70) continue;
    let isMin = true;
    for (let k = -14; k <= 14; k++) if (track.target[(i + k + n) % n] < track.target[i] - 4) { isMin = false; break; }
    if (!isMin) continue;
    lastBoard = i;
    const p = track.pts[i], a = track.tan[i];
    const ox = p.x - 640, oy = p.y - 360, ol = Math.hypot(ox, oy) || 1;
    const bx = p.x + (ox / ol) * (ROAD_HALF + 17), by = p.y + (oy / ol) * (ROAD_HALF + 17);
    ctx.save();
    ctx.translate(bx, by); ctx.rotate(a);
    ctx.fillStyle = "rgba(24,32,38,0.3)"; rr(ctx, -11, -7 + 3, 24, 16, 3); ctx.fill();
    ctx.fillStyle = "#f5f2ea"; rr(ctx, -13, -9, 24, 16, 3); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = "#d8443c"; ctx.lineWidth = 2.6;
    for (const off of [-6, 1]) {
      ctx.beginPath(); ctx.moveTo(off, -4.5); ctx.lineTo(off + 4.5, 0); ctx.lineTo(off, 4.5); ctx.stroke();
    }
    ctx.restore();
  }
  return cv;
}

// the ordered sample indices that form the bridge run
export function bridgeRun(track) {
  const set = track.bridge, n = track.n;
  let startI = 0;
  for (const i of set) if (!set.has((i - 1 + n) % n)) { startI = i; break; }
  const run = [];
  let i = startI;
  while (set.has(i) && run.length <= set.size) { run.push(i); i = (i + 1) % n; }
  return run;
}

function drawBridgeDeck(ctx, track) {
  const run = bridgeRun(track);
  if (run.length < 3) return;
  // hard shadow cast on the road below
  ctx.save();
  ctx.translate(9, 12);
  pathOf(ctx, track.pts, run);
  ctx.strokeStyle = "rgba(20,26,30,0.32)"; ctx.lineWidth = ROAD_HALF * 2 + 8;
  ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
  ctx.restore();
  // paper deck: cream rim, then asphalt
  pathOf(ctx, track.pts, run);
  ctx.strokeStyle = "#efe6cf"; ctx.lineWidth = ROAD_HALF * 2 + 8; ctx.stroke();
  pathOf(ctx, track.pts, run);
  ctx.strokeStyle = "#454c59"; ctx.lineWidth = ROAD_HALF * 2 - 4; ctx.stroke();
  pathOf(ctx, track.pts, run);
  ctx.strokeStyle = "rgba(245,242,234,0.55)"; ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]); ctx.stroke(); ctx.setLineDash([]);
}

export function createEffects() {
  const marks = document.createElement("canvas");
  marks.width = 1280; marks.height = 720;
  const mctx = marks.getContext("2d");
  return {
    marks, particles: [],
    clearAll() { mctx.clearRect(0, 0, 1280, 720); this.particles = []; },
    addMark(car) {
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      const rx = car.x - c * (car.arch.len / 2 - 2), ry = car.y - s * (car.arch.len / 2 - 2);
      const lx = -s, ly = c, off = car.arch.wid / 2 - 2;
      mctx.strokeStyle = "rgba(22,26,30,0.5)";
      mctx.lineWidth = 2.6;
      for (const side of [-1, 1]) {
        const nx = rx + lx * off * side, ny = ry + ly * off * side;
        const key = side < 0 ? "_mL" : "_mR";
        if (car[key]) { mctx.beginPath(); mctx.moveTo(car[key].x, car[key].y); mctx.lineTo(nx, ny); mctx.stroke(); }
        car[key] = { x: nx, y: ny };
      }
    },
    clearMarks(car) { car._mL = null; car._mR = null; },
    spawnSmoke(car) {
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      const rx = car.x - c * car.arch.len / 2, ry = car.y - s * car.arch.len / 2;
      this.particles.push({
        x: rx + (Math.random() - 0.5) * 8, y: ry + (Math.random() - 0.5) * 8,
        vx: -c * 22 + (Math.random() - 0.5) * 14, vy: -s * 22 + (Math.random() - 0.5) * 14,
        life: 0, max: 0.55 + Math.random() * 0.3, size: 4 + Math.random() * 4,
      });
    },
    spawnBoost(car) {
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      this.particles.push({
        x: car.x - c * (car.arch.len / 2 + 4), y: car.y - s * (car.arch.len / 2 + 4),
        vx: -c * 60, vy: -s * 60, life: 0, max: 0.22, size: 3.4, boost: true,
      });
    },
    update(dt) {
      for (const p of this.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.size += (p.boost ? 2 : 9) * dt; }
      this.particles = this.particles.filter((p) => p.life < p.max);
    },
    drawParticles(ctx) {
      for (const p of this.particles) {
        const a = 1 - p.life / p.max;
        ctx.fillStyle = p.boost ? `rgba(64,200,255,${0.75 * a})` : `rgba(238,238,232,${0.5 * a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
      }
    },
  };
}

export function drawWorld(ctx, race, fx, staticLayer) {
  ctx.drawImage(staticLayer, 0, 0);
  ctx.drawImage(fx.marks, 0, 0);
  const drawOne = (car) => {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading + car.slip * 0.55);
    drawCar(ctx, { ...car.arch, color: car.color, trim: car.trim }, car.num, { brake: car.braking, player: car.isPlayer });
    ctx.restore();
    if (car.isPlayer) {
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(car.x, car.y, 25, 0, 7); ctx.stroke();
      const bob = Math.sin(performance.now() / 280) * 2.5;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(car.x - 6, car.y - 40 + bob); ctx.lineTo(car.x + 6, car.y - 40 + bob); ctx.lineTo(car.x, car.y - 32 + bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  for (const car of race.cars) if (car.level === 0) drawOne(car);
  drawBridgeDeck(ctx, race.track);
  for (const car of race.cars) if (car.level === 1) drawOne(car);
  fx.drawParticles(ctx);
}
