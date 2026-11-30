# Ember Clash — Two-Player Fighting Game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/iqbalmaulana25/two-player-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/iqbalmaulana25/two-player-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200): **Kira, the Ember Fist**, versus **Bram, the Storm Guard**, duelling on the Cinder Rooftop at sunset. Best of three rounds, 60-second timer, health bars, meter and a KO that ends the round.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no build step, no network request:

```sh
node serve.ts
# then open http://localhost:8080
```

## Controls — two fighters, one keyboard

| | Move | Jump | Block | Jab | Kick | Uppercut (50 meter) |
|---|---|---|---|---|---|---|
| **Player 1 — Kira** | A / D | W | S | F | G | H |
| **Player 2 — Bram** | ← / → | ↑ | ↓ | K | L | . |

Enter starts the match, P pauses, R restarts after a match.

## The fight

- **Ember Jab** — fast, short reach, builds meter.
- **Roundhouse Kick** — long reach and heavy damage, but slow to recover.
- **Ember Uppercut** — costs 50 meter, launches the rival into the air.
- **Block** — hold back toward your rival (or S / ↓) to block; a blocked hit chips 1 health and builds a little meter.
- Hits freeze the action for a beat (hitstop), throw sparks and shake the screen. The title screen runs a demo spar on its own.

## Files

- `game/` — the playable game, plain static files (`index.html` + `src/*.js`)
- `screenshots/` — 4 screenshots taken from the game's own code (`shots.json` lists the scenes)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny static server for local play

Built with the [make.fun](https://make.fun) kit. Referral: `hhk4ynvx`.
