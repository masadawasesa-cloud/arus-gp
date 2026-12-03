// race.js — race state AND race flow (countdown, running, finish, results).
// main.js only bootstraps and switches screens; everything about a race
// lives here (SPEC 9b.8).

import { ARCHETYPES, AI_COLORS } from "./cars.js";
import { makeCar, stepCar, collidePair, speedOf } from "./physics.js";
import { sampleAt } from "./tracks.js";
import { aiControl } from "./ai.js";

export const RACE_LAPS = 3;

export function createRace(track, playerArchIdx, playerSlot = 2) {
  const n = track.n;
  const start = track.start;
  const cars = [];
  const aiNums = [1, 2, 3, 4, 5, 6, 8];
  // grid: 8 slots behind the start line, two columns
  const slotPos = (slot) => {
    const back = Math.floor(slot / 2) + 1;
    const idx = (start - back * 9 + n * 4) % n;
    const p = sampleAt(track, idx);
    const tang = track.tan[idx];
    const side = slot % 2 === 0 ? -1 : 1;
    return {
      x: p.x + Math.cos(tang + Math.PI / 2) * side * 21,
      y: p.y + Math.sin(tang + Math.PI / 2) * side * 21,
      heading: tang, idx,
    };
  };
  const pArch = ARCHETYPES[playerArchIdx];
  const pSlot = slotPos(playerSlot);
  const player = makeCar(pArch, pArch.num, null, pSlot.x, pSlot.y, pSlot.heading);
  player.progIndex = pSlot.idx;
  player.isPlayer = true;
  cars.push(player);
  let aiSlot = 0;
  for (let i = 0; i < 7; i++) {
    if (aiSlot === playerSlot) aiSlot++;
    const slot = slotPos(aiSlot++);
    const arch = ARCHETYPES[i % ARCHETYPES.length];
    const c = makeCar(arch, aiNums[i], AI_COLORS[i % AI_COLORS.length], slot.x, slot.y, slot.heading);
    c.progIndex = slot.idx;
    c.skill = 0.94 + ((i * 37) % 10) * 0.011; // 0.94 .. 1.03 spread
    c.lineOffset = ((i * 53) % 17) - 8;
    cars.push(c);
  }
  // checkpoint thresholds (absolute progress values, in samples)
  const offs = track.checkpoints.map((ci) => (ci - start + n) % n).sort((a, b) => a - b);
  for (const c of cars) {
    // grid slots sit behind the start line: progress starts negative
    c.prog = -((start - c.progIndex + n) % n);
    c._lastIdx = c.progIndex;
    c.lap = 1; c.cpNext = 1; // next threshold index into offs (0 = start line)
    c.cpCycle = 1;
  }
  return {
    track, cars, player, offs,
    phase: "count", countT: 0, time: 0, finishT: 0,
    flash: "", flashT: 0, finishOrder: [],
    botDrive: false,
    catchUpFor(car) {
      if (car.isPlayer) return 1;
      const gap = this.player.prog - car.prog; // samples behind the player
      const f = 1 + Math.max(-0.05, Math.min(0.05, gap / 9000));
      return f;
    },
  };
}

function playerControl(race, input) {
  if (race.botDrive) return aiControl(race.player, race, 0);
  return {
    steer: (input.left() ? -1 : 0) + (input.right() ? 1 : 0),
    throttle: input.up() ? 1 : 0,
    brake: input.down() ? 1 : 0,
    boost: input.boost(),
  };
}

function updateMechanics(race, car, ctl, dt) {
  // drafting: bumper-to-bumper gap 40..120 px, inside a 24-degree cone behind
  // a rival whose heading is roughly aligned, at >= 60% of own top speed
  car.drafting = false; car.draftTarget = null;
  const spd = speedOf(car);
  if (spd > car.arch.top * 0.6) {
    for (const other of race.cars) {
      if (other === car) continue;
      const dx = other.x - car.x, dy = other.y - car.y;
      const centre = Math.hypot(dx, dy);
      const gap = centre - (car.arch.len / 2 + other.arch.len / 2);
      if (gap < 40 || gap > 120) continue;
      let ang = Math.atan2(dy, dx) - car.heading;
      while (ang > Math.PI) ang -= 2 * Math.PI;
      while (ang < -Math.PI) ang += 2 * Math.PI;
      if (Math.abs(ang) > 0.42) continue;
      let rel = other.heading - car.heading;
      while (rel > Math.PI) rel -= 2 * Math.PI;
      while (rel < -Math.PI) rel += 2 * Math.PI;
      if (Math.abs(rel) > 0.7) continue;
      car.drafting = true; car.draftTarget = other;
      break;
    }
  }
  // boost charge: clean drift and drafting, stackable (SPEC 9b.4)
  let charge = 0; const causes = [];
  const cleanDrift = car.drifting && !car.offroad;
  if (cleanDrift) { charge += 26; causes.push("DRIFT"); car.cleanDriftTime += dt; }
  if (car.drafting) { charge += 20; causes.push("DRAFT"); }
  if (charge > 0) car.boost = Math.min(100, car.boost + charge * dt);
  car.boostCause = charge > 0 ? causes.join("+") : "";
  // Dev-only audit recorder (installed by shots.js under ?devhooks; never
  // present in shipped play): one record per substep for the player, so the
  // meter audit can check every gain against its own tick's flags and cause.
  if (car.isPlayer && typeof window !== "undefined" && window.__AG_AUDIT) {
    window.__AG_AUDIT.push([+car.boost.toFixed(2), cleanDrift ? 1 : 0, car.drafting ? 1 : 0, charge]);
  }
  // boost spend
  car.boosting = !!(ctl.boost && car.boost > 0);
  if (car.boosting) car.boost = Math.max(0, car.boost - 45 * dt);
  // lost-time evidence: time spent off the road at speed (real events only)
  if (car.offroad && spd > car.arch.top * 0.4) car.wideTime += dt;
}

function advanceProgress(race, car) {
  const n = race.track.n;
  // continuous progress from the tracked sample index
  if (car._lastIdx === undefined) car._lastIdx = car.progIndex;
  let d = car.progIndex - car._lastIdx;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  car._lastIdx = car.progIndex;
  car.prog += d;
  // checkpoints in strict order; the start-line threshold (cpNext 0) sits at
  // the END of the lap's progress span, not at offset 0
  const offs = race.offs;
  const thresh = (car.cpCycle - 1) * n + offs[car.cpNext] + (car.cpNext === 0 ? n : 0);
  if (car.prog >= thresh) {
    if (car.cpNext === 0) {
      // crossed the start line with all checkpoints done: a lap
      if (car.lap >= RACE_LAPS) {
        if (!car.finished) {
          car.finished = true;
          car.finishTime = race.time;
          race.finishOrder.push(car);
          if (car.isPlayer) { race.flash = "FINISH"; race.flashT = 2.4; race.finishT = 0.0001; }
        }
      } else {
        car.lap++;
        if (car.isPlayer) {
          race.flash = car.lap === RACE_LAPS ? "FINAL LAP" : "LAP " + car.lap;
          race.flashT = 1.6;
        }
      }
      car.cpCycle++;
    }
    car.cpNext = (car.cpNext + 1) % 8;
  }
}

export function updateRace(race, input, dt) {
  if (race.flashT > 0) race.flashT -= dt;
  if (race.phase === "count") {
    race.countT += dt;
    if (race.countT >= 3.3) { race.phase = "run"; race.flash = "GO"; race.flashT = 0.8; }
    return;
  }
  if (race.phase !== "run") return;
  race.time += dt;
  const sub = 2, sdt = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const car of race.cars) {
      const ctl = car.isPlayer ? playerControl(race, input) : aiControl(car, race, sdt);
      if (car === race.player) race._playerCtl = ctl;
      // Physics FIRST, mechanics second (audit fix, 3 Dec): stepCar sets
      // drifting/offroad from THIS substep's state at its end; the boost
      // charge must read those same-tick values. The old order charged from
      // the previous substep's drift flag — real charges, but they landed on
      // frames whose flag had already cleared (6 flagged ticks in the audit).
      stepCar(car, ctl, sdt, race.track);
      updateMechanics(race, car, ctl, sdt);
    }
    for (let i = 0; i < race.cars.length; i++)
      for (let j = i + 1; j < race.cars.length; j++)
        collidePair(race.cars[i], race.cars[j]);
  }
  for (const car of race.cars) advanceProgress(race, car);
  if (race.player.finished) {
    race.finishT += dt;
    if (race.finishT > 1.4) race.phase = "done";
  }
}

// standings: recorded finishers by time, then everyone else by progress
export function standings(race) {
  const fin = race.finishOrder.slice();
  const rest = race.cars.filter((c) => !c.finished)
    .sort((a, b) => b.prog - a.prog);
  return fin.concat(rest);
}
export function playerPosition(race) {
  return standings(race).indexOf(race.player) + 1;
}
export function gapSeconds(race, car) {
  const lead = standings(race)[0];
  if (car === lead) return 0;
  const distPx = (lead.prog - car.prog) * (race.track.total / race.track.n);
  return Math.max(0, distPx / Math.max(speedOf(lead), 80));
}
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

// --- Championship: 3 rounds (one per circuit, in TRACKS order), points
// every round, same cast throughout (createRace is deterministic, so car
// numbers are a stable entrant identity across rounds).
export function createChampionship() {
  return { round: 0, totals: {}, perRound: [] };
}
export function recordRound(champ, race) {
  const order = standings(race);
  const gained = {};
  order.forEach((car, i) => {
    const pts = POINTS[i] || 0;
    gained[car.num] = pts;
    champ.totals[car.num] = (champ.totals[car.num] || 0) + pts;
  });
  champ.perRound.push({ trackId: race.track.id, gained });
  return gained;
}
export function champRows(champ, race) {
  const rows = race.cars.map((car) => ({
    car,
    total: champ.totals[car.num] || 0,
    rounds: champ.perRound.map((r) => r.gained[car.num] || 0),
  }));
  rows.sort((a, b) => b.total - a.total);
  return rows;
}
