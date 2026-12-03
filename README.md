# ARUS GP — Slipstream Championship

A top-down 2D racing game drawn entirely in code (Canvas 2D, no assets, no
network). The whole circuit fits on one screen: a figure-eight with a bridge
crossing, 8 racers, 3 laps.

**Brake early. Drift clean. Ride the slipstream.** Drifting and drafting are
the only ways to fill the boost meter — watch for the DRIFT and SLIPSTREAM
tags, then spend the charge with SHIFT.

## Play

Open `game/index.html` (or the GitHub Pages build) in a desktop browser.

- W / ArrowUp — accelerate · S / ArrowDown — brake
- A D / ArrowLeft ArrowRight — steer
- SHIFT — boost · P — pause · R — restart · M — mute

## Cars

- **FEATHER** — light and agile, turns in fast, slowest on the straight.
- **ARUS** — balanced everywhere.
- **BANTENG** — heavy power, highest top speed, slow to turn in.

## Layout

- `game/` — the static browser game (open `game/index.html`).
- `vendor/makefun-game.ts` — the competition kit's harness file, unchanged.
- `main.ts` — the entrypoint program that assembles the hand-in.

## License

MIT — see `LICENSE`.
