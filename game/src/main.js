// main.js — bootstrap, the app loop, and screen switching. Nothing else:
// race state and flow live in race.js, drawing in render.js and hud.js.

import { createInput } from "./input.js";
import { TRACKS } from "./tracks.js";
import { createRace, updateRace, RACE_LAPS } from "./race.js";
import { buildStatic, createEffects, drawWorld } from "./render.js";
import { drawHUD, drawMenu, drawResults, AI_NAMES } from "./hud.js";
import { audioInit, sfx, setMuted, isMuted } from "./audio.js";
import { speedOf } from "./physics.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const fx = createEffects();

let screen = "menu";
let race = null;
let paused = false;
let staticLayer = null;
const ui = { selectedCar: 1, selectedTrack: 0, buttons: [] };

function startRace(slot) {
  const track = TRACKS[ui.selectedTrack];
  staticLayer = buildStatic(track);
  fx.clearAll();
  race = createRace(track, ui.selectedCar, slot === undefined ? 2 : slot);
  let ai = 0;
  race.cars.forEach((c) => { if (!c.isPlayer) c.aiName = AI_NAMES[ai++ % AI_NAMES.length]; });
  screen = "race";
  paused = false;
  lastCount = -1; finishPlayed = false;
}

let lastCount = -1, finishPlayed = false;
let last = performance.now(), acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  if (input.pressed.has("m")) { setMuted(!isMuted()); }
  audioInit();

  if (screen === "menu") {
    if (input.clicked) {
      for (const b of ui.buttons) {
        if (input.clicked.x >= b.x && input.clicked.x <= b.x + b.w && input.clicked.y >= b.y && input.clicked.y <= b.y + b.h) {
          if (b.act === "car") { ui.selectedCar = b.idx; sfx.click(); }
          if (b.act === "track") { ui.selectedTrack = b.idx; sfx.click(); }
          if (b.act === "start") { sfx.click(); startRace(); }
        }
      }
    }
    if (input.pressed.has("arrowleft") || input.pressed.has("a")) ui.selectedCar = (ui.selectedCar + 2) % 3;
    if (input.pressed.has("arrowright") || input.pressed.has("d")) ui.selectedCar = (ui.selectedCar + 1) % 3;
    if (input.pressed.has("arrowup") || input.pressed.has("w")) ui.selectedTrack = (ui.selectedTrack + TRACKS.length - 1) % TRACKS.length;
    if (input.pressed.has("arrowdown") || input.pressed.has("s")) ui.selectedTrack = (ui.selectedTrack + 1) % TRACKS.length;
    if (input.pressed.has("enter")) startRace();
    drawMenu(ctx, ui, TRACKS);
  } else if (screen === "race" || screen === "results") {
    if (input.pressed.has("p") && screen === "race") paused = !paused;
    if (input.pressed.has("escape")) { screen = "menu"; race = null; }
    if (input.pressed.has("r")) startRace();
    if (screen === "results" && input.pressed.has("enter")) { screen = "menu"; race = null; }

    if (!paused && race) {
      let steps = 0;
      while (acc >= STEP && steps < 5) {
        updateRace(race, input, STEP);
        // effects follow the mechanics
        for (const car of race.cars) {
          if (car.drifting && !car.offroad && race.phase === "run") { fx.addMark(car); if (Math.random() < 0.6) fx.spawnSmoke(car); }
          else fx.clearMarks(car);
          if (car.boosting && race.phase === "run") fx.spawnBoost(car);
        }
        fx.update(STEP);
        acc -= STEP; steps++;
      }
      if (steps === 5) acc = 0;
      // countdown + finish sounds
      if (race.phase === "count") {
        const c = Math.floor(race.countT / 1.1);
        if (c !== lastCount && c <= 2) { lastCount = c; sfx.count(); }
      }
      if (race.flash === "GO" && race.flashT > 0.7 && lastCount !== 99) { lastCount = 99; sfx.go(); }
      if (race.phase === "done" && !finishPlayed) { finishPlayed = true; sfx.finish(); screen = "results"; }
    }
    if (race) {
      drawWorld(ctx, race, fx, staticLayer);
      if (screen === "race") drawHUD(ctx, race, paused);
      else drawResults(ctx, race);
    }
  } else {
    acc = 0;
  }
  if (screen !== "race" && screen !== "results") acc = 0;
  input.endFrame();
}
requestAnimationFrame(frame);

// dev hooks are loaded ONLY when the URL asks for them; the plain public page
// never loads shots.js and never exposes the test API.
if (new URLSearchParams(location.search).has("devhooks")) {
  window.__AG_API = {
    screen: () => screen,
    race: () => race,
    startRace: (i, slot) => { if (i !== undefined) ui.selectedCar = i; startRace(slot); },
    setTrack: (id) => { const k = TRACKS.findIndex((t) => t.id === id); if (k >= 0) ui.selectedTrack = k; },
    setBot: (on) => { if (race) race.botDrive = !!on; },
    player: () => (race ? race.player : null),
  };
  const s = document.createElement("script");
  s.src = "src/shots.js";
  document.body.appendChild(s);
}
