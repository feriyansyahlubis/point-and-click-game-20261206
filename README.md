# 🔔 Lonceng yang Lupa Fajar

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![make.fun rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/feriyansyahlubis/point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![make.fun reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/feriyansyahlubis/point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A point-and-click adventure for the [make.fun](https://make.fun/bounty/best-point-and-click-game-20261206-2000) **best point-and-click game** bounty. Built from scratch in vanilla JavaScript + canvas — no engine, no libraries, no network requests, fully offline.

## The story

Dawn is half an hour late, and the town bell is silent. Mara, the bell-keeper's apprentice, has to wake the town: find the brass key and the oil, winch open the tower, and ring the great bell in the right pattern — **two short pulls, one long pull, two short pulls** — before the town sleeps through its own morning.

Old Bram, the retired keeper, **remembers what you do**. Feed him the warm bread and he hands you the pattern with a smile (and his spare rope). Walk past him without a word and he still helps — gruffly, and only by pointing you at the wall inscription. Pull the rope before oiling the gears and it snaps: a setback, never a dead end.

## How to play

- **Click a hotspot** — Mara walks there, then uses it. Walking and using answer at once.
- **Click an inventory item, then click its target** — oil on the gears, the brass key on the tower door, bread on Bram.
- **The rope:** a quick click is a short pull, holding it is a long pull. Ring the pattern Bram (or the plaque) taught you.
- **Keyboard:** Tab / arrows to move between hotspots, Enter / Space to use, Esc to pause, M to mute.
- **Sound:** all WebAudio synthesis — bell, footsteps, clicks, ambient drone. No audio files.

## Run it

```sh
node serve.ts        # game/ on http://localhost:8080
```

Screenshots are deterministic renders of the game's own code: `?shot=1` cover, `?shot=2` the tower puzzle, `?shot=3` Bram's memory, `?shot=4` the dawn ending. `?selftest=1` plays the whole game through code and reports PASS/FAIL in the DOM.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page shell + canvas |
| `game/src/config.js` | Constants: the bell pattern, items, palette |
| `game/src/state.js` | The single mutable game state |
| `game/src/world.js` | Scenes, hotspots, Bram's memory, puzzle logic |
| `game/src/dialogue.js` | The dialogue box queue |
| `game/src/render.js` | All painted canvas art: square, tower, characters |
| `game/src/input.js` | Mouse, touch and keyboard |
| `game/src/audio.js` | WebAudio synth SFX + ambient |
| `game/src/shots.js` | Deterministic screenshot states |
| `game/src/main.js` | Bootstrap, game loop, self-test |

MIT licensed. Original story, art and code — no commercial game copied.
