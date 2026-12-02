# arcade-game-entry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Harliboys2991/arcade-game-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Harliboys2991/arcade-game-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Neon Reef — Arcade Harvest: pilot the Lumen Skiff over a neon lagoon, collect glowing pearls, chain them into a combo up to x8, dodge the spiky urchins, and dash straight through them to shatter them. Clear each wave's pearl quota to ride the next wave; every fifth wave is a SURGE with a golden pearl worth 500. Three lives, and the game-over screen shows your final score.

## How to play

- **WASD / arrows** — swim
- **SPACE / CLICK** — dash (brief invulnerability; dashing through an urchin shatters it for +50)
- **ENTER / CLICK** — start, and restart after game over
- **P** — pause, **M** — mute

Pearls near urchins glow orange and pay 3x — the risk is the reward. The combo climbs with every pearl in a chain and resets when you take a hit or let it run out.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network, no library — plain static files under `game/`, synthesised WebAudio only.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vjxcycer&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
