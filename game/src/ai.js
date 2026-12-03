// ai.js — rival drivers. Each AI follows the racing line (the centre line with
// a per-driver offset), brakes from the same target-speed table the player is
// judged by, and overtakes by offsetting when it closes on a slower car.
// Catch-up is soft and capped: target speeds scale by at most +/-5%.

import { sampleAt } from "./tracks.js";

export function aiControl(car, race, dt) {
  const track = race.track;
  const n = track.n;
  const spd = Math.hypot(car.vx, car.vy);
  // lookahead grows with speed
  const look = car.progIndex + Math.round(7 + spd / 20);
  // overtake: if a car is just ahead and slower, offset to pass
  let offset = car.lineOffset;
  for (const other of race.cars) {
    if (other === car) continue;
    const gap = other.prog - car.prog;
    if (gap > 2 && gap < 26) {
      const os = Math.hypot(other.vx, other.vy);
      if (os < spd - 12) offset = car.lineOffset >= 0 ? 20 : -20;
    }
  }
  const tp = sampleAt(track, look);
  const tang = track.tan[((look % n) + n) % n];
  const px = tp.x + Math.cos(tang + Math.PI / 2) * offset;
  const py = tp.y + Math.sin(tang + Math.PI / 2) * offset;
  let want = Math.atan2(py - car.y, px - car.x);
  let diff = want - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // target speed at the lookahead point, from THIS car's own calibrated
  // corner profile, with skill and soft catch-up
  let target = track.targetFor(car.arch.id)[((look % n) + n) % n] * car.skill;
  target *= race.catchUpFor(car);
  target = Math.min(target, car.arch.top * 1.0);
  let throttle = 0, brake = 0;
  if (spd < target - 6) throttle = 1;
  else if (spd > target + 18) brake = 1;
  else if (spd > target + 6) brake = 0.45;
  return { steer, throttle, brake, boost: false };
}
