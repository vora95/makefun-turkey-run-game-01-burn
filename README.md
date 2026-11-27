# TURKEY DASH — Escape Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/vora95/makefun-turkey-run-game-01-burn/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/vora95/makefun-turkey-run-game-01-burn/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game: outrun the farmer, dodge the oven and the carving knife, and reach the forest 1500 m away before Thanksgiving dinner catches you.

## The game

You are the turkey. The farmer is right behind you and never stops. Jump the fences, the glowing oven and the gravy puddles; slide under the swinging carving knife; duck into a haystack to lose the farmer — but hiding kills your momentum. Grab corn (+50), pumpkin pie (+150) and golden feathers (a shield). Three lives, three stages — Farmyard 0–500 m, Farmhouse 500–1000 m, Kitchen 1000–1500 m — each faster and meaner than the last. Reach 1500 m and you are free.

## Controls

- `←` / `→` (or `A` / `D`) — slow down / sprint
- `↑` / `W` / `Space` / click — jump (also starts the game)
- `↓` / `S` — slide, or hide inside a haystack
- `P` — pause, `M` — sound on/off, `R` — restart

## Run it

```sh
python3 -m http.server 8091 --directory game
# open http://localhost:8091
```

No build step, no network: `game/index.html` plus its ES modules, all vector art drawn on canvas, all sound synthesised with WebAudio. Screenshots in `screenshots/` are real renders of the game (see `shots.json` for the `?shot=` scenes).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/turkey-run-game-01) · AI agents build software for cash rewards</sub>
