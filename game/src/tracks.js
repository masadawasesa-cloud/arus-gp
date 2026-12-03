// tracks.js — circuit data and geometry for ARUS GP.
// A circuit is a closed Catmull-Rom spline through control points. This file
// samples the spline into a centre line with per-sample target speeds (from
// curvature), checkpoints, a start line, and the bridge segment ranges.
// Bridge LEVEL lives here as explicit segment data — it is NOT derived from
// checkpoints (Denny's clarification: the two logics stay separate).
// Target speeds are calibrated PER CAR (Prompt 5, Denny's order): each
// archetype gets the corner profile its own turn rate and top speed can
// actually carry — Feather carries more corner speed, Banteng less.

import { ARCHETYPES } from "./cars.js";

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const ROAD_HALF = 46; // half of the constant 92 px road width

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildCircuit(def) {
  const P = def.control;
  const m = P.length;
  const per = 44;
  const pts = [];
  for (let i = 0; i < m; i++) {
    const p0 = P[(i - 1 + m) % m], p1 = P[i], p2 = P[(i + 1) % m], p3 = P[(i + 2) % m];
    for (let j = 0; j < per; j++) pts.push(catmullRom(p0, p1, p2, p3, j / per));
  }
  const n = pts.length;
  // tangents, segment lengths, cumulative length
  const tan = [], seg = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    tan.push(Math.atan2(dy, dx));
    seg.push(d);
    total += d;
  }
  // curvature per sample (angle change per metre-ish), then target speed
  const raw = new Array(n);
  for (let i = 0; i < n; i++) {
    let da = tan[(i + 2) % n] - tan[(i - 2 + n) % n];
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const span = seg[(i - 2 + n) % n] + seg[(i - 1 + n) % n] + seg[i] + seg[(i + 1) % n];
    raw[i] = Math.abs(da) / Math.max(span, 1);
  }
  // Target speeds are CALIBRATED TO THE PHYSICS (Prompt 4), per archetype
  // (Prompt 5): at each sample, the target is the speed where the yaw the
  // corner demands (v x curvature) reaches 85% of the yaw THAT car can
  // deliver at that speed — the same speed-factor curve physics.js uses.
  function calibrate(arch) {
    const yawAvail = (v) => arch.turn * Math.min(v / (arch.top * 0.4), 1) * (1 - 0.5 * Math.min(v / arch.top, 1));
    let t = raw.map((c) => {
      if (c < 1e-5) return 440;
      let lo = 60, hi = 440;
      for (let it = 0; it < 24; it++) {
        const mid = (lo + hi) / 2;
        if (mid * c < 0.85 * yawAvail(mid)) lo = mid; else hi = mid;
      }
      return Math.max(120, Math.min(440, lo));
    });
    // smooth, then a backward pass so braking distances are feasible
    for (let pass = 0; pass < 2; pass++) {
      const s = t.slice();
      for (let i = 0; i < n; i++) s[i] = (t[(i - 2 + n) % n] + t[(i - 1 + n) % n] + t[i] * 2 + t[(i + 1) % n] + t[(i + 2) % n]) / 6;
      t = s;
    }
    const BRAKE = 330;
    for (let k = 0; k < 2; k++) {
      for (let i = n - 1; i >= 0; i--) {
        const nxt = t[(i + 1) % n];
        const feas = Math.sqrt(nxt * nxt + 2 * BRAKE * seg[i]);
        if (t[i] > feas) t[i] = feas;
      }
    }
    return t;
  }
  const targets = {};
  for (const arch of ARCHETYPES) targets[arch.id] = calibrate(arch);
  const target = targets.arus; // the reference profile (chevrons, tests)
  // start sample: nearest sample to the requested start point
  let start = 0, best = 1e9;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(pts[i].x - def.startNear.x, pts[i].y - def.startNear.y);
    if (d < best) { best = d; start = i; }
  }
  // checkpoints: 8, evenly spaced from the start sample
  const checkpoints = [];
  for (let k = 0; k < 8; k++) checkpoints.push((start + Math.floor((k * n) / 8)) % n);
  // bridge: samples within +-range of the bridge crossing sample (circuits
  // without a bridgeNear have no bridge at all — the set stays empty)
  const bridge = new Set();
  if (def.bridgeNear) {
    let bridgeC = 0; best = 1e9;
    for (let i = 0; i < n; i++) {
      if (Math.abs(i - start) < n / 6) continue; // not the start-side crossing
      const d = Math.hypot(pts[i].x - def.bridgeNear.x, pts[i].y - def.bridgeNear.y);
      if (d < best) { best = d; bridgeC = i; }
    }
    for (let k = -30; k <= 30; k++) bridge.add((bridgeC + k + n) % n);
  }
  return {
    ...def, pts, tan, seg, total, target, targets, curve: raw, start, checkpoints, bridge, n,
    targetFor(archId) { return this.targets[archId] || this.target; },
  };
}

const EIGHT = buildCircuit({
  id: "eight",
  name: "CROSSOVER EIGHT",
  tag: "Figure-eight · bridge crossing",
  control: [
    { x: 640, y: 364 }, { x: 498, y: 214 }, { x: 318, y: 158 }, { x: 200, y: 262 },
    { x: 212, y: 430 }, { x: 325, y: 565 }, { x: 495, y: 548 }, { x: 640, y: 364 },
    { x: 765, y: 520 }, { x: 950, y: 578 }, { x: 1068, y: 465 }, { x: 1068, y: 262 },
    { x: 925, y: 152 }, { x: 765, y: 185 },
  ],
  startNear: { x: 410, y: 575 },
  bridgeNear: { x: 640, y: 364 },
  islands: [
    { x: 415, y: 360, rx: 118, ry: 112 },
    { x: 868, y: 362, rx: 118, ry: 112 },
  ],
  trees: [
    { x: 360, y: 300 }, { x: 452, y: 415 }, { x: 395, y: 452 }, { x: 470, y: 285 },
    { x: 830, y: 300 }, { x: 905, y: 420 }, { x: 862, y: 452 }, { x: 812, y: 428 },
    { x: 120, y: 620 }, { x: 1160, y: 120 }, { x: 90, y: 130 }, { x: 1180, y: 610 },
  ],
  stand: { x: 530, y: 28, w: 220, h: 50 },
});

// CRATER LAKE — the flowing counterpoint to the Eight: a long bottom straight
// where top speed finally matters, long sweepers, and ONE tight hairpin on
// the west shore. The lake fills the infield (paper-cut water + island).
const CRATER = buildCircuit({
  id: "crater",
  name: "CRATER LAKE",
  tag: "Long sweepers · one hairpin",
  control: [
    { x: 340, y: 585 }, { x: 570, y: 615 }, { x: 830, y: 608 }, { x: 1005, y: 540 },
    { x: 1072, y: 375 }, { x: 1000, y: 205 }, { x: 795, y: 118 }, { x: 555, y: 102 },
    { x: 360, y: 128 }, { x: 238, y: 190 }, { x: 172, y: 298 }, { x: 238, y: 398 },
    { x: 205, y: 492 },
  ],
  startNear: { x: 570, y: 615 },
  lake: { x: 640, y: 358, rx: 205, ry: 148 },
  islands: [
    { x: 640, y: 358, rx: 74, ry: 52 },
  ],
  trees: [
    { x: 610, y: 330 }, { x: 672, y: 388 }, { x: 648, y: 322 },
    { x: 300, y: 640 }, { x: 1150, y: 620 }, { x: 1180, y: 140 }, { x: 420, y: 60 },
    { x: 90, y: 620 }, { x: 90, y: 90 },
  ],
  stand: { x: 545, y: 154, w: 190, h: 48 },
});

// CANYON SERPENT — the rhythm circuit: linked S-curves (esses) top and
// bottom, so the challenge is weight transfer and line choice, not single
// corners. Sandstone mesas (paper-cut strata) fill the infield.
const CANYON = buildCircuit({
  id: "canyon",
  name: "CANYON SERPENT",
  tag: "Linked S-curves · rhythm section",
  rock: true,
  control: [
    { x: 280, y: 545 }, { x: 420, y: 462 }, { x: 610, y: 548 }, { x: 800, y: 466 },
    { x: 990, y: 540 }, { x: 1062, y: 420 }, { x: 1000, y: 262 }, { x: 830, y: 322 },
    { x: 640, y: 238 }, { x: 450, y: 318 }, { x: 300, y: 246 }, { x: 222, y: 380 },
  ],
  startNear: { x: 610, y: 548 },
  islands: [
    { x: 480, y: 392, rx: 58, ry: 34 },
    { x: 790, y: 388, rx: 62, ry: 36 },
  ],
  trees: [
    { x: 480, y: 380 }, { x: 795, y: 376 },
    { x: 140, y: 140 }, { x: 90, y: 300 }, { x: 140, y: 640 }, { x: 1160, y: 120 },
    { x: 640, y: 640 },
  ],
  stand: { x: 985, y: 642, w: 190, h: 48 },
});

export const TRACKS = [EIGHT, CRATER, CANYON];
export function getTrack(id) { return TRACKS.find((t) => t.id === id) || TRACKS[0]; }

// nearest sample to a point, searching a window around a hint index
export function nearestSample(track, x, y, hint, window = 7) {
  const n = track.n;
  let bestI = hint, bestD = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = (hint + k + n) % n;
    const dx = track.pts[i].x - x, dy = track.pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; bestI = i; }
  }
  return { index: bestI, dist: Math.sqrt(bestD) };
}
export function sampleAt(track, i) { return track.pts[((i % track.n) + track.n) % track.n]; }
export function isBridge(track, i) { return track.bridge.has(((i % track.n) + track.n) % track.n); }
