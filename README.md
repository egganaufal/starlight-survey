# Starlight Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/egganaufal/starlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/egganaufal/starlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Survey is a complete, original space exploration game that plays offline in a desktop browser from its own static files. Pilot the survey ship *SS Astraea* across the uncharted Veridia system: scan six planets, harvest crystal and gas fields, dodge asteroid storms, recover lost relics, and bring the survey home. Every run is a fresh seeded system; every discovery is written into the ship's log.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Or open `game/index.html` directly — the game needs no build step and makes no network requests.

## Play

- **W / ↑** thrust, **A D / ← →** steer, **S / ↓** brake
- **Click** anywhere to set a nav beacon — the ship steers itself there
- **E** (hold) scan a planet when you are inside its scan ring
- **Dock** at Orion Gate station to refuel, repair, and buy upgrades
- **P** pause, **M** mute, **R** restart

Win by surveying all six planets and recovering three relics. Lose your hull or run dry on fuel and the expedition ends.

## How it is built

- `main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `game/` is plain static files: `index.html` plus ES modules under `game/src/` — one file per job (world, rendering, input, audio, autopilot, screenshots).
- `screenshots/` holds real renders of the game running in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bgcz4w0h&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
