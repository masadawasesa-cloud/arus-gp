// ai.js — rival drivers. Each AI follows the racing line (the centre line with
// a per-driver offset, pulled toward the apex in corners), brakes from the
// same per-car target-speed table the player is judged by, uses the
// slipstream to pass, and commits on corner exit when the road opens.
// Catch-up is soft and capped: target speeds scale by at most +/-5%.
// AI tuning pass (3 Dec, Denny's order): racing line, drafting use and
// corner-exit decisions only — no stat changes, no teleporting.

import { sampleAt } from "./tracks.js";

export function aiControl(car, race, dt) {
  const track = race.track;
  const n = track.n;
  const table = track.targetFor(car.arch.id);
  const spd = Math.hypot(car.vx, car.vy);
  // lookahead grows with speed
  const look = car.progIndex + Math.round(7 + spd / 20);
  const li = ((look % n) + n) % n;

  // --- racing line: base offset, apex pull, overtake pull-out ---
  let offset = car.lineOffset;
  // apex: pull toward the inside of the corner at the lookahead point.
  // Turn sign from the tangent change ahead; inside is opposite the turn's
  // outward side. Amount grows with curvature, capped inside the road.
  const tA = track.tan[li], tB = track.tan[(li + 8) % n];
  let turn = tB - tA;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  const apexAmt = Math.min(17, track.curve[li] * 9000);
  if (apexAmt > 2) offset += (turn > 0 ? apexAmt : -apexAmt);
  // overtake: a slower car just ahead — pull out to pass. In the tow the
  // speed advantage is smaller, so the threshold drops while drafting.
  for (const other of race.cars) {
    if (other === car) continue;
    const gap = other.prog - car.prog;
    if (gap > 2 && gap < 26) {
      const os = Math.hypot(other.vx, other.vy);
      const need = car.drafting ? 4 : 12;
      if (os < spd - need) offset = car.lineOffset >= 0 ? 20 : -20;
    }
  }
  offset = Math.max(-24, Math.min(24, offset));
  const tp = sampleAt(track, look);
  const tang = track.tan[li];
  const px = tp.x + Math.cos(tang + Math.PI / 2) * offset;
  const py = tp.y + Math.sin(tang + Math.PI / 2) * offset;
  let want = Math.atan2(py - car.y, px - car.x);
  let diff = want - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // --- speed: windowed braking + committed exits ---
  // Brake for the slowest point in the window ahead (earlier, smoother);
  // but if the road opens right after a brief pinch, judge by the lookahead
  // point's own profile instead of braking early for the pinch.
  let winMin = Infinity;
  for (let k = 0; k <= 12; k++) winMin = Math.min(winMin, table[(li + k) % n]);
  const farTarget = table[(li + 12) % n];
  let base = farTarget > winMin + 40 ? table[li] : winMin;
  let target = base * car.skill;
  target *= race.catchUpFor(car);
  // in the tow, hold speed rather than lifting off behind the leader
  if (car.drafting) target += 12;
  target = Math.min(target, car.arch.top * 1.0);
  let throttle = 0, brake = 0;
  if (spd < target - 6) throttle = 1;
  else if (spd > target + 18) brake = 1;
  else if (spd > target + 6) brake = 0.45;
  return { steer, throttle, brake, boost: false };
}
