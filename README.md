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

## The loop

A day is under three minutes (`DAY_SECONDS` is 168), and the dial in the HUD's top-right corner
walks it — `FIRST LIGHT`, `DAWN`, `MORNING`, `HIGH DAY`, `GOLDEN HOUR`, `DUSK`, `NIGHTFALL`,
`DEEP NIGHT`, `BEFORE DAWN` — with the day number beside it.

Three bars carry the survival: **health**, **hunger**, and **fire** — that last one appears the
moment a campfire stands. Reeds, deadwood, flint, berries
and mushrooms fill the eight-slot satchel; the workshop (`C`) turns them into a spear, rations, a
torch, a stake fence and a lean-to; `F` raises what the satchel holds, `E` feeds the campfire from
the deadwood you are carrying.

Night is the whole game. At `NIGHTFALL` the gloam hounds come out of the mist — two of them, and a
third once the dark is deepest — and they shy away from a burning campfire and from a raised torch,
so the fire is the fence you sleep behind. Let the fuel run out and the pack closes in, and the
spear is the only answer left. Lose your last health and the end screen offers `R`: you rise at
dawn of the same day with an empty satchel and no camp, so a bad night costs you the night's work
while the calendar keeps counting.

## Play

```sh
cd game && python3 -m http.server 8080
```

Open <http://localhost:8080> in a desktop Chrome. `A`/`D` walk, `Space` jumps, `E` gathers or feeds
the fire, `F` raises a built structure, `C` opens the workshop, `1`–`8` pick a slot, and the mouse or
`J` swings the spear. The four renders under `screenshots/` come from the game's own `?shot=` scenes:
`?shot=cover` (dusk and the hounds), `?shot=forage` (gathering), `?shot=night` (the spear
against the pack) and `?shot=workshop` (the full satchel, the recipe list, the campfire and
the lean-to in one frame).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`, unchanged from the kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT. The art is drawn in code; the world, names and creatures are this entry's own.
