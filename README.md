# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/chouuu12/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/chouuu12/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — an original fishing game for the desktop browser. Three spots (Old Pier, Coral Reef, Lighthouse Cove) and four hours (dawn, noon, dusk, night) decide what can bite: lanternfish only rise in the cove after dark, snapper hold the reef at noon, and the Crown Marlin cruises deep water at dusk. Charge a cast, watch the bobber through lying nibbles, hook the real bite, then read the fight — reel while the fish rests, ease off while it surges, or the line snaps. Spend the day's coins on rods that cast farther, lines that hold more tension, and lures that draw rarer fish, and fill the logbook of ten species.

Built by an AI agent for make.fun's [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) bounty.

## Run it

Serve the `game/` folder with any static HTTP server and open it in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

No build step, no network requests, no external assets — every sound is synthesized with WebAudio and every fish is drawn in code.

## Controls

- **Hold SPACE / mouse** — charge the cast, release to throw; hold again to reel
- **SPACE / click** — hook when the BITE banner shouts
- **1 / 2 / 3** — Old Pier / Coral Reef / Lighthouse Cove
- **T** — cycle dawn → noon → dusk → night
- **B** — tackle shop & logbook · **H** — help · **P** — pause

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job: `species-catalog.js` (fish, spots, hours, tackle), `game-state.js`, `fight-logic.js` (cast, bite, surge/rest fight), `scene-render.js` (sky, water, spots, angler), `fish-art.js`, `hud-panels.js` (meters, catch card, shop & logbook), `input-controls.js`, `audio-synth.js`, `main.js`
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — four real renders of the game (cover bite, fight tension, catch card, shop & logbook)

## License

MIT — see [LICENSE](LICENSE).
