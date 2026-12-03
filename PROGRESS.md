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

## 3 Dec 2026 ~17:55 WIB — Prompt 4 (mechanics tuning) DONE
- Root cause of the tame pace found: the target-speed table was built from an
  arbitrary curvature constant and understated the physics by ~2x (table said
  130 px/s where the car could carry ~340). Table is now CALIBRATED to the
  physics: per sample, target = speed where demanded yaw (v x curvature)
  reaches 85% of the reference car's available yaw, using the same speed-factor
  curve as physics.js (falloff deepened 0.38 -> 0.5 in both places).
- Left loop top tightened slightly (498,214 / 318,158 / 200,262). A further
  kink-sharpening experiment (712,158) was REVERTED: it slowed the approach
  and let late braking profit from cutting the shoulder.
- Tests, all with NORMAL KEYBOARD INPUT (CDP key events, state-reading policy):
  * Brake comparison at the crossover kink (target 75 km/h), lap 2, 3 runs
    each, same conditions: EARLY median 3.78s vs LATE median 4.10s — early
    braking wins ~0.3s; late runs' apex minimums lower (75 vs up to 96 km/h).
    Below the spec example's 0.4s — reported honestly.
  * Full 3-lap keyboard race: finished P1, laps 14.42/13.05/13.45 (P0 bot laps
    were ~23s), top speed 217 km/h, drift active 264/816 ticks naturally,
    boost spent 3x via SHIFT, METER INTEGRITY: 0 violations in 816 samples
    (boost never rose without drift/draft active).
  * Follow mode (lift instead of passing): drafting active 48 ticks naturally,
    longest streak ~1.4s, +63 boost from DRAFT cause, 0 violations.
- Bot regression (AI control): full race 45.7s (P0: 69.5s), boost reached 100%
  in natural bot play, no errors.
- Remaining: bot/AI runs wide more at the higher pace (player-bot wideTime
  2.39s/race; AI spread at finish widened to ~7s) — AI line discipline is the
  open tuning item; the whole-race AI gap protocol (Denny clarification 5) is
  scheduled for the Prompt 7 playtest. FINAL LAP flash overlaps the grandstand
  slightly (Prompt 6 polish). NOT submitted.

## 3 Dec 2026 ~18:10 WIB — Prompt 5, stages 1-2 (three cars + AI on the Eight)
- Denny's Prompt 4 verdicts recorded: drift/draft/boost PASS; brake-early
  advantage NOT passed (median ~0.3s vs the agreed >=0.4s) — stays open, not
  marked passed; AI still monitored; final screenshots should include one
  genuine DRIFT or SLIPSTREAM frame.
- Per-car corner profiles: tracks.js now calibrates a target table per
  archetype (median Feather 301 / Arus 291 / Banteng 273 px/s; the crossover
  kink sits at the 120 floor for all three). ai.js brakes each car from its
  OWN table.
- Three-car keyboard comparison (same driver policy; note the test policy
  itself brakes to the Arus table for all — a human adapts per car):
  Feather best lap 12.28s, most drift (344 ticks); Arus most consistent
  (13.48/13.50); Banteng slowest and messiest (best 13.23, worst 15.20, P2).
- AI protocol (Denny clarification 5), 3 bot races (2 near-identical —
  the bot race is close to deterministic): field spread P1-P8 = ~4.5s at the
  lap-2 boundary, ~7.3s at lap 3; front five within ~2.2s; NO persistent
  stacking (max 1 sample). Wide time per AI car 0-1.8s per race; the worst
  offender is the player-bot itself (2.4s — a test driver, not the AI).
- OPEN BALANCE ITEM: both Banteng AI finish 7th-8th in every run, ~7s back —
  the heavy car is systematically uncompetitive on this twisty circuit. Its
  profile is honest physics; whether to buff it or let Crater Lake be its
  home is Denny's call. Tracks 2/3 + championship HELD per his order.

## 3 Dec 2026 ~18:45 WIB — Prompt 5 stage 3: Crater Lake + fair tests
- Denny's rulings: NO Banteng buff yet; the Eight keyboard comparison was
  unbalanced (one brake table for all) — retest per-car with grid swaps;
  judge Banteng after Crater Lake; AI spread re-measured there.
- Crater Lake built: long bottom straight, sweepers, one west hairpin,
  paper-cut lake + island + jetty in the infield; no bridge (bridge set
  empty). Menu gained a circuit selector with drawn outlines (W/S or click).
  Player grid slot is now a parameter (tests use slots 0 and 6).
- Test driver policy now brakes to the PLAYER car's own target table.
- Fair keyboard comparison at Crater (best lap 2): Feather 10.45s,
  Arus 10.85s, Banteng 11.05s — Banteng within 0.6s (5.7%). From the back
  slot Banteng suffers most (11.70s, slow acceleration in traffic); Feather
  gains most from the back (338 drafting ticks through the field).
- AI protocol at Crater (3 runs, 2 distinct): field spread P1-P8 only
  1.1-1.2s at lap 2 and 1.2-1.6s at lap 3 (Eight: 4.5s / 7.3s). Banteng AI
  WON run 0 and finished 4th-6th otherwise (Eight: 7th-8th every run).
  No stacking (0 samples). Verdict per Denny's criteria: specialisation is
  real — NO BUFF. Eight's wide tail remains a property of that circuit.
- One audit flag: a single boost sample in one Feather run rose while
  neither flag was set at the sample instant (sampling aliasing across
  ticks is the plausible cause; all other audits clean).
- Menu fix: statBar leaked textAlign=left into the card blurbs (they drew
  from the card centre rightwards, clipped); blurbs now centred, shortened
  to one line. Crater stand moved into the north infield grass (was hidden
  behind the HUD panels at the top-left).
- HELD per Denny: track 3 and championship. Next stage on his word.

## 3 Dec 2026 ~19:05 WIB — Prompt 5 stage 4: Canyon + audit closed + comparison
- Canyon Serpent built (rock mesas, S-curves; Banteng median target 224 —
  between Eight 273... note Feather median 250). Stand moved bottom-right
  after the speed panel covered the top-right spot.
- BOOST AUDIT (Denny's open item 1) RESOLVED. Per-frame logger found 6 rises
  whose frame-end flags were false; per-substep recorder found the truth:
  updateMechanics ran BEFORE stepCar, so the drift charge read the flag
  from the previous substep — every charge was real, but it landed on the
  frame where the flag had just cleared. Fix: step order swapped (physics
  first, mechanics second) + a dev-only per-substep recorder in
  updateMechanics (window.__AG_AUDIT, player only, ?devhooks only).
  Proof after fix: 4,338 substeps, 115 charge events (25 DRIFT + 90 DRAFT),
  +20.4 boost gained, ZERO unexplained rises. Item closed with evidence.
- THREE-TRACK AI COMPARISON (protocol runs; spread = P1-P8 seconds):
  Eight: lap2 4.6-5.3s, lap3 7.4-7.5s; grass ~5.5s/race total; Banteng AI
  7th-8th every run; front five within ~2.8s.
  Crater: lap2 1.2s, lap3 1.6s; grass ~6.4s (two Feather AI run widest on
  the fast sweepers); Banteng AI won a run, else 4th-6th.
  Canyon: lap2 3.7s, lap3 5.8-5.9s; grass ~4.0s (lowest); Banteng AI 7th-8th
  again; front five within ~2.7s. No stacking anywhere (max 1 sample).
  Honest read: the whole field is close only at Crater; on the two
  corner-dominated circuits the tail is systematically the two Banteng AI.
  Not chaos — an archetype x circuit interaction. Whether to soften it
  (AI-side) or accept it as specialisation is Denny's call; no buff applied.
- Prompt 5 content complete (3 cars, 3 tracks). Championship still held —
  it is the last P5 piece and starts on Denny's word.

## 3 Dec 2026 ~19:20 WIB — Prompt 5 COMPLETE: championship + AI tuning
- Denny's rulings applied: audit closed; no player-car Banteng buff; ONE
  limited AI tuning pass (racing line, drafting use, corner-exit) allowed;
  championship green-lit with the AI-gap issue kept OPEN.
- AI tuning (ai.js only): apex pull toward the inside of the corner at the
  lookahead (curvature-scaled, capped 17px, offset clamp 24); windowed
  braking (min target over 12 samples) with a pinch exception (if the road
  opens >40 past the window minimum, judge by the lookahead profile —
  committed exits); drafting: hold +12 target in the tow and a lower
  pull-out threshold while drafting. tracks.js now exports per-sample
  curvature for the apex calc. No stats changed, no teleporting.
- Results: CANYON spread lap3 5.8-5.9 -> 4.6s, lap2 3.7 -> 2.7s, grass
  ~4.0 -> ~0.8s per race, front six within 1.4s. EIGHT spread UNCHANGED
  (lap3 7.4-7.7s): the tail there is the Banteng corner-speed deficit,
  bigger than the line/exit gains; several AI now run 0 grass there.
  Remaining lever (NOT in Denny's tuning scope): catchUpFor keys on the
  PLAYER's progress (+/-5%) — re-keying to the leader or widening the band
  is Denny's decision. Item stays OPEN per his instruction.
- Championship built: menu gains a CHAMPIONSHIP button beside QUICK RACE;
  3 rounds in TRACKS order, player grid slot rotates 2/5/1, points
  10-8-6-5-4-3-2-1 recorded on leaving each results screen, standings
  intermission (R1/R2/R3 columns), final table with champion tag.
  Bot-drove a full championship through the real screen flow: arithmetic
  verified (39 pts/round), VEX (Feather AI) swept 30, player-bot 3rd (17).
- Prompt 5 is COMPLETE. Open items carried forward: Eight AI tail;
  brake-early >=0.4s threshold (Prompt 4 verdict, still not passed);
  Denny's own playtest has not happened yet (Prompt 7).

## 3 Dec 2026 ~19:40 WIB — catch-up experiment verdict + P6 start
- EXPERIMENT (Denny's authorised test): catch-up reference moved from the
  player to the median of the top 3, trailing AI only, cap unchanged.
  Same-protocol results: Eight lap3 7.4s (was 7.4-7.7), Canyon 4.7-4.8
  (was 4.6), Crater 1.9 (was 1.6). NOT tighter anywhere -> REVERTED, per
  Denny's keep-condition. No rubber-band look either (winners unchanged,
  no stacking). Nuance recorded: in bot protocol races the player-bot runs
  P3, so the two references nearly coincide — the test cannot see the
  human-player case; and with the +/-5% cap kept, the Eight tail is a
  corner-speed deficit problem, not a reference problem. Item stays OPEN.
- P6 items done: Eight grandstand moved (530,28) -> (330,30): the FINAL
  LAP flash now stands clear of it (verified in the lap-3 shot). Canyon
  mesas redrawn as stepped strata with a flat pale top — read as layered
  rock now, not smooth mounds (verified in the race shot).
- Carried open: Eight AI tail (~7.4s); brake-early >=0.4s (P4 verdict);
  Prompt 7 playtest (incl. Denny's own hands) and Prompt 8 still ahead.

## 3 Dec 2026 ~19:50 WIB — Prompt 7 playtest (normal keyboard input)
- Denny's framing accepted: the reverted catch-up experiment is "not proven
  to help in the untested scenarios", not proof the idea is useless — in
  bot protocol races the player-bot runs P3, so the references coincide.
- Play mode added to drive-keys (gap series logging). Results:
  Eight LEAD (slot 1): wire-to-wire P1; gap to P2 grows 0.2 -> 5.2s — a
  clean driver outruns the field; no collapse, no rubber-band.
  Eight TRAIL (slot 8): P8 -> P1; the pack was never >0.8s ahead during
  the climb (the player-anchored +/-5% catch-up slows leaders the player
  trails — comebacks are generous by design); drafting 100 ticks en route.
  Crater: P1, 236 km/h max, drift 121 ticks, 3 boost spends.
  Canyon: P1; coarse sampler under-reads drift (21 sampled ticks) but the
  per-substep audit shows 136 DRIFT charge events — drift triggers in
  short bursts between samples. Substep audit at Canyon: 4,522 substeps,
  142 charge events, +30.5 gained, ZERO unexplained rises (the coarse
  sampler's 3 flags are its own granularity, again).
  Follow mode (Eight): drafting 69 ticks, +84 boost from DRAFT, longest
  streak ~2s — drafting is easy to trigger and clearly pays.
  Championship re-run on the current build: identical totals, clean flow.
- Recommendation recorded for Denny: NO further AI change before P8. The
  Eight tail (+7.5s, two Banteng AI) remains the known rubric risk; the
  only lever with real effect (a wider far-tail band) is outside the cap
  he set. Front racing is close on all three tracks.

## 3 Dec 2026 ~21:35 WIB — Prompt 8 package checks (NO submit, per Denny)
- main.ts entrypoint written (own implementation of the hand-in contract);
  verified byte-identical to the starter on a good tree (dossier + logs)
  and on a broken tree (refusal report + exit 1). A TDZ bug in the first
  draft was found by the broken-tree test and fixed.
- Screenshots captured on the PLAIN page (no ?devhooks) by a vision
  driver (drive-final.mjs): reads only rendered pixels (player-car colour
  centroid + panel probes), drives with real keyboard events, geometry
  from tracks.js. Three driver bugs found and fixed on evidence: the
  tower's blue YOU chip poisoned the centroid (excluded the tower box);
  speed must be wall-clock corrected; the figure-8 crossover needs
  prediction-based sample tracking.
- Final 4 (all 1280x720, 157-166 KiB): 01 canyon drift (LAP 3/3, DRIFT
  tag + smoke + boost cause +DRIFT 90%), 02 crater pack (7 cars
  nose-to-tail over the finish line, gaps +0.2..+1.1), 03 start grid
  (countdown lights, GET READY, full Eight), 04 championship standings
  after round 1 (R1/R2/R3 table, START ROUND 2). The vision driver never
  finished a full championship (Crater round 2 timed out twice); the
  standings-after-round-1 frame is the championship evidence.
- Dev hooks STRIPPED from the shipped game (devhooks block removed from
  main.js, shots.js deleted); smoke test on the stripped build clean.
- Push HEAD f309966 (20 files). Grader-style: clean clone, read-only,
  cwd=/, main.ts exit 0 twice, dossier.json byte-identical (946,221 B).
  vendor/makefun-game.ts identical to the kit original. game/ has no
  external URLs (offline).
- Kit check: 14 passed / 0 failed (authorship 91.8%). Bundle
  transcripts-arus-gp.tgz (sha 1ce074ac...). STOPPED before submit,
  awaiting Denny's SUBMIT. Deadline 4 Dec 03:00 WIB.

## 3 Dec 2026 ~21:50 WIB — screenshot set finalised with Denny
- Cover retaken per Denny's objection (old cover showed P8 +10.9): new
  cover = Canyon lap 1, player P2 +0.3 in the pack, visibly yawed in the
  esses. Approved by Denny.
- Drift frame retaken on the FINAL build (no hooks exist in it): LAP 3/3,
  player P4 +1.1, DRIFT label + smoke + boost cause +DRIFT, 155,662 B.
  Replaces the pre-strip P8 +10.9 frame. Approved by Denny.
- Denny's standing note, recorded honestly: the set proves the player and
  the nearest group race closely; it does NOT close the whole-field
  spread issue (the tail still reads +7.8/+8.5 in the drift frame, and
  the Eight tail ~7.5s stands). Never claim otherwise.
- Final set: 01 canyon pack cover, 02 canyon labelled drift, 03 crater
  pack, 04 eight start grid. HEAD c3a8839; grader double-run identical;
  kit check 14/0. Awaiting Denny's SUBMIT (deadline 4 Dec 03:00 WIB,
  verified against the API: 2026-12-03T20:00:00Z).
