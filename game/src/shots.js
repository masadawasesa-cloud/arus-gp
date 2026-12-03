// shots.js — INTERNAL test/staging hooks for ARUS GP. Loaded only when the
// page URL carries ?devhooks (see main.js). Never used to fabricate a
// submission screenshot moment: it can place the player car at a real track
// state for evidence shots of the slice, and the submission captures come
// from real play states in the final build's own runs.

(function () {
  const api = window.__AG_API;
  if (!api) return;
  window.__AG = {
    // Per-substep boost audit: race.js records one entry per substep into
    // window.__AG_AUDIT while this array exists (player only).
    logStart() { window.__AG_AUDIT = []; },
    logDump() { return window.__AG_AUDIT || []; },
    screen: () => api.screen(),
    state() {
      const r = api.race();
      if (!r) return { screen: api.screen() };
      const p = r.player;
      return {
        screen: api.screen(), phase: r.phase, time: +r.time.toFixed(2),
        lap: p.lap, prog: Math.round(p.prog), pos: r.cars.slice().sort((a, b) => b.prog - a.prog).indexOf(p) + 1,
        speed: Math.round(Math.hypot(p.vx, p.vy)), kmh: Math.round(Math.hypot(p.vx, p.vy) * 0.625),
        boost: Math.round(p.boost), cause: p.boostCause, drifting: p.drifting,
        drafting: p.drafting, offroad: p.offroad, level: p.level,
        finished: p.finished, wideTime: +p.wideTime.toFixed(2),
        cars: r.cars.map((c) => ({ num: c.num, lap: c.lap, prog: Math.round(c.prog), fin: c.finished })),
      };
    },
    start(i, slot) { api.startRace(i, slot); },
    champ(i) { api.startChamp(i); },
    advance() { api.advance(); },
    champState() { return api.champState(); },
    track(id) { api.setTrack(id); },
    bot(on) { api.setBot(on); },
    // place the player at a sample index with a speed — a real game state
    place(idx, speed) {
      const r = api.race(); if (!r) return false;
      const t = r.track, n = t.n, c = r.player;
      const p = t.pts[idx], a = t.tan[idx];
      c.x = p.x; c.y = p.y; c.heading = a;
      c.vx = Math.cos(a) * speed; c.vy = Math.sin(a) * speed;
      c.progIndex = idx;
      const inLap = ((idx - t.start) + n) % n;
      c.prog = (c.lap - 1) * n + inLap;
      c._lastIdx = idx;
      let k = r.offs.findIndex((o) => o > inLap);
      if (k === -1) { c.cpNext = 0; c.cpCycle = c.lap; }
      else { c.cpNext = k; c.cpCycle = c.lap; }
      return true;
    },
    setLap(lap) { const p = api.player(); if (p) { p.lap = lap; } },
    setBoost(v) { const p = api.player(); if (p) p.boost = v; },
  };
})();
