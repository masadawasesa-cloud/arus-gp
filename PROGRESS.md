# ARUS GP — progress

## 3 Dec 2026 ~17:35 WIB — SPEC revised + P0 (Prompt 3) slice DONE
- SPEC.md revised with all 8 of Denny's clarifications (section 9b): art in P0,
  bridge logic separated from checkpoints, turn = rad/s x speed x grip,
  thresholds pinned (% of own top speed; drift+draft stack, label DRIFT+DRAFT;
  drafting gap bumper-to-bumper), whole-race AI test protocol, AI finish rules,
  extras low priority, main.js bootstrap-only.
- P0 built: complete race on Crossover Eight — menu/car select, grid +
  countdown lights, 8 racers, 3 laps, sequential checkpoints, positions/gaps,
  results with points + measured lost-time line. FINAL VISUAL BASELINE from the
  start: flat outlined cel cars, plain contrast road, paper-cut islands/
  grandstand/bridge deck with hard offset shadows, HUD in the margins.
- Evidence (bot-driven real play, CDP): full 3-lap race finishes, no console
  errors; field spread at the finish ~5-7 s; two AI finished ahead of the
  player and kept their places (finish times recorded). Draft probe: drafting
  true 5/8 samples at a 62 px bumper gap; beside (false) and 190 px (false)
  correct. Drift probe at the left hairpin: drifting 12/14 samples, on-road,
  boost 16 -> 53 from DRIFT alone.
- Fixes during the pass: grip model made energy-preserving (steering scrubbed
  ~60% speed/s, drift was unreachable); AI name duplication; grandstand moved
  clear of the HUD; menu blurb overflow.
- Repo masadawasesa-cloud/arus-gp created (after opening), HEAD 143b0478,
  Pages trial live. NOT submitted — packaging is Prompt 8.
- Known limits: pace is tame (corner speeds ~70-105 km/h displayed; the
  target-speed table is conservative) — Prompt 4 tunes it with sector times.
  The smooth bot never drifts/drafts in natural play; mechanics are proven by
  probes. Audio = beeps + jingle only (engine hum deferred, per Denny).
  Circuits 2/3 + championship = Prompt 5. main.ts/dossier = Prompt 8.
