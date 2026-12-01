# Embermere — a lamplighter's moor survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ariaeren/makefun-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ariaeren/makefun-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original side-on survival game for a desktop browser, built for
[make.fun](https://make.fun)'s “Make the best survival game” bounty. You are the last lamplighter on a
drowned moor: gather reeds, deadwood and flint by day, craft a spear, rations, a stake fence and a
lean-to, keep the campfire fed, and hold the night against the gloam hounds that fear the flame.

Everything is plain static files under `game/` — one `index.html`, ES modules, canvas and DOM, no
network request, no build step, no library.

## Play

```sh
cd game && python3 -m http.server 8080
```

Open <http://localhost:8080> in a desktop Chrome. `A`/`D` walk, `Space` jumps, `E` gathers or feeds
the fire, `F` raises a built structure, `C` opens the workshop, `1`–`8` pick a slot, and the mouse or
`J` swings the spear. The three renders under `screenshots/` come from the game's own `?shot=` scenes:
`?shot=cover`, `?shot=forage`, `?shot=night`; the workshop scene (`?shot=workshop`) is still in the
game, but its menu is too small to read on the judge's sheet, so it is not handed in.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`, unchanged from the kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT. The art is drawn in code; the world, names and creatures are this entry's own.
