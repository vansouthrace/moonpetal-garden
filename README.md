# Moonpetal Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/vansouthrace/moonpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/vansouthrace/moonpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Entry for the [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun.

![Moonpetal Garden — title screen](screenshots/1-start.jpg)

## The game

You are the gardener of a small plot under a wide sky, with one year — four
seasons of seven days — to grow the best harvest you can. It is an original
game: no commercial names, characters or assets appear anywhere in it.

Three beds hold twelve plots. Walk between them with Arrow keys or WASD
(or click to walk there), and press Space beside a plot to plant, water or
harvest it:

- **Plant** the selected seed in an empty plot (keys **1/2/3** pick the
  seed). **Water** a thirsty crop to grow it through its stages — sprout,
  leaves, bud, then the ready harvest. **Harvest** a ready crop for coins.
- **Three crops, three schedules.** Sunpetal is fast and cheap (12 coins),
  Starcarrot is steady (22), Moonberry is slow and rich (35). Each season
  pays **double** for one crop — Spring loves Sunpetal, Summer loves
  Starcarrot, Autumn loves Moonberry — so what to plant is a choice, not a
  habit. Winter grows everything slowly and rewards nothing extra.
- **Water carries between days.** A watered plot stays wet when the day
  turns; only a dry plot waits. Plan your watering around the day timer.
- **Seeds cost coins.** Press **B** to buy a seed of the selected crop.
  Every harvest pays for the next planting, so a good gardener never runs
  dry.
- **The year ends after day 28.** The Season's End screen shows your final
  coins, how many of each crop you harvested, and your best harvest.

The HUD keeps your coins at the top left, the season calendar in the middle
(four seasons, seven day-dots each, the current day lit gold), and the day
counter at the top right. The bottom shelf shows your seed inventory (with
the selected seed lit) and the harvest basket. The gardener always carries
the watering can, and it tilts to pour while watering. Butterflies drift
over the beds, and a new one arrives each season. Sounds are synthesised
chimes (WebAudio, no audio files); the best harvest is kept in
`localStorage`. The game is also playable by keyboard alone, and a live
status line announces screen changes and each harvest for screen readers.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Everything is static files under `game/` — no build step, no network
request. `main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

The four shots in `screenshots/` are real renders of the game's own code in
a headless browser (`?shot=start|play|season|end` with a fixed seed, steered
by an autopilot that plays the real rules forward — planting, watering,
harvesting and buying seeds). The first by name is the cover. See
`shots.json` for the exact queries.

## License

MIT — see [LICENSE](LICENSE).
