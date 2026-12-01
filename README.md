# gilded-tide-pirate-game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/fauzaax/gilded-tide-pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/fauzaax/gilded-tide-pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

**Gilded Tide** — an original pirate game of wind, cannon & cargo. Captain Wren Halloway sails *The Salt Wren* across the charted waters of Blackwater Reach: mind the wind, it decides how fast you sail; keep your crew fed and your powder dry; trade rum and silk at port; dig where the X marks; and sink the sloops and galleons that cross your bow. Reach 500 gold and become a Pirate Legend.

## Play it

Serve `game/` with any static server and open it in a desktop browser — no build step, no network requests, everything is in the folder:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Steer** with ← →, **set sails** with ↑ ↓ (more canvas, more speed — but only if the wind is with you)
- **Aim** with the mouse — the gold arc on the water is your broadside — **click or Space** to fire
- **E** to dock at a port, dig for treasure, or trade; **1 / 2 / 3** in port to sell cargo, repair, hire crew
- **M** hushes the shanty

## What is in here

- `game/` — the game as static files: `index.html` plus one module per job under `src/` (wind and world, ship and cargo, enemy captains, cannonballs, the renderer, sound)
- `screenshots/` — real renders of the game's own code: the cover broadside, the title, a sail across the chart, the treasure dig
- `main.ts` — the program that hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

All art, sounds, music and names are original, drawn and synthesized in code for this game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xrzvk6jq&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
