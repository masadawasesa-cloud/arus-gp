// physics.js — the one car movement model for player and AI.
// Velocity is a vector; the body yaws toward it with a grip-limited rate, so
// drift is EMERGENT (speed + angle + steering), never a button. Effective yaw
// = archetype turn (rad/s) x speed factor x grip factor (SPEC 9b.3).

import { nearestSample, isBridge, ROAD_HALF } from "./tracks.js";

export function makeCar(arch, num, colorSet, x, y, heading) {
  return {
    arch, num,
    color: colorSet ? colorSet.color : arch.color,
    trim: colorSet ? colorSet.trim : arch.trim,
    x, y, heading, vx: 0, vy: 0,
    steerVis: 0, braking: false, throttle: 0,
    // race progress (owned by race.js, kept here for locality)
    prog: 0, progIndex: 0, lap: 1, nextCp: 1, finished: false, finishTime: 0,
    // mechanics state
    slip: 0, drifting: false, cleanDriftTime: 0,
    drafting: false, draftTarget: null, boost: 0, boosting: false,
    boostCause: "", wideTime: 0, offroad: false, level: 0,
    skill: 1, lineOffset: 0,
  };
}

export function speedOf(car) { return Math.hypot(car.vx, car.vy); }
export function forwardSpeed(car) { return car.vx * Math.cos(car.heading) + car.vy * Math.sin(car.heading); }

const GRIP_ROAD = 7.2, GRIP_DRIFT = 3.1;

export function stepCar(car, ctl, dt, track) {
  const arch = car.arch;
  const spd = speedOf(car);
  const fwd = forwardSpeed(car);
  // steering: yaw rate scaled by speed (rises from 0, eases at top speed) and grip
  const speedRatio = Math.min(Math.abs(fwd) / arch.top, 1);
  const speedFactor = Math.min(Math.abs(fwd) / (arch.top * 0.4), 1) * (1 - 0.3 * speedRatio);
  const gripFactor = car.drifting ? 0.8 : 1;
  const steer = ctl.steer; // -1..1
  if (fwd < -1) { /* reversing flips steering feel */ }
  const yaw = arch.turn * steer * speedFactor * gripFactor * (fwd < -1 ? -1 : 1);
  car.heading += yaw * dt;
  car.steerVis = steer;

  // engine and brake along the heading
  const dirx = Math.cos(car.heading), diry = Math.sin(car.heading);
  let ax = 0, ay = 0;
  car.braking = false;
  if (ctl.throttle > 0) {
    const force = arch.accel * ctl.throttle * Math.max(0, 1 - fwd / (arch.top * (car.boosting ? 1.38 : 1)));
    ax += dirx * force; ay += diry * force;
  }
  if (ctl.brake > 0) {
    if (fwd > 8) { ax -= dirx * 345 * ctl.brake; ay -= diry * 345 * ctl.brake; car.braking = true; }
    else { ax -= dirx * 120 * ctl.brake; ay -= diry * 120 * ctl.brake; } // reverse
  }
  if (car.boosting) { ax += dirx * arch.accel * 0.5; ay += diry * arch.accel * 0.5; }
  if (car.drafting) { ax += dirx * 85; ay += diry * 85; } // the tow
  car.vx += ax * dt; car.vy += ay * dt;

  // grip: rotate the velocity toward the heading at a grip-limited rate.
  // The lateral component decays, but its energy returns to the forward
  // component — steering scrubs a little speed, it does not drain it.
  const latx = -diry, laty = dirx;
  const vLat = car.vx * latx + car.vy * laty;
  let grip = car.drifting ? GRIP_DRIFT : GRIP_ROAD;
  if (!car.drifting && Math.abs(steer) > 0.9 && speedRatio > 0.55) grip *= 0.72;
  const bleed = Math.exp(-grip * dt);
  const vFwdNow = car.vx * dirx + car.vy * diry;
  const vLat2 = vLat * bleed;
  const speedSq = vFwdNow * vFwdNow + vLat * vLat;
  const vFwd2 = Math.sign(vFwdNow || 1) * Math.sqrt(Math.max(speedSq - vLat2 * vLat2, 0));
  car.vx = dirx * vFwd2 + latx * vLat2;
  car.vy = diry * vFwd2 + laty * vLat2;

  // drag and rolling resistance
  const dragK = car.offroad ? 1.5 : 0.32;
  car.vx *= Math.max(0, 1 - dragK * dt);
  car.vy *= Math.max(0, 1 - dragK * dt);
  // off-road top-speed cap
  if (car.offroad) {
    const s2 = speedOf(car), cap = arch.top * 0.55;
    if (s2 > cap) { car.vx *= cap / s2; car.vy *= cap / s2; }
  }

  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.x = Math.max(14, Math.min(1266, car.x));
  car.y = Math.max(14, Math.min(706, car.y));

  // slip angle between heading and velocity
  const s3 = speedOf(car);
  if (s3 > 12) {
    let d = Math.atan2(car.vy, car.vx) - car.heading;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    car.slip = d;
  } else car.slip = 0;
  car.drifting = Math.abs(car.slip) > 0.244 && s3 > arch.top * 0.55;

  // track position: continuous nearest-sample tracking
  const near = nearestSample(track, car.x, car.y, car.progIndex, 8);
  car.progIndex = near.index;
  car.offroad = near.dist > ROAD_HALF + 4;
  car.level = isBridge(track, near.index) ? 1 : 0;
  return near;
}

// soft circle collision between two cars on the SAME bridge level
export function collidePair(a, b) {
  if (a.level !== b.level) return;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy), min = 30;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2, nx = dx / d, ny = dy / d;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    const j = -rel * 0.4;
    a.vx -= nx * j; a.vy -= ny * j;
    b.vx += nx * j; b.vy += ny * j;
  }
}
