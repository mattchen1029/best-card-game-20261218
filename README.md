[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mattchen1029/best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mattchen1029/best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# Emberfall Duels

A complete, original card game that plays offline in a desktop browser.
You are the Keeper of the Last Ember; across a candle-lit table sits the
Ash Warden. Spend growing Ember to play creatures and spells, command your
board in combat, and reduce the Warden from 30 Life to 0 before your own
ember gutters out.

## How to play

- Each turn your Ember grows by one (up to 10) and refills. The orange gem
  on a card is its cost — click a glowing card in your hand to play it.
- Click a green-glowing creature, then click its target. Attacker and
  defender deal their Attack to each other; creatures fight back.
- **Guard** creatures must be attacked first. **Rush** creatures attack the
  turn they are played. **Drain** heals its hero as it wounds. **Arrival**
  effects happen when a creature enters the table.
- Bolt-style spells ask you to click an enemy target and ignore Guard.
- Three difficulties (Story / Duel / Inferno) change the Warden's Life and
  how sharply it plays. Empty decks cause fatigue damage, so every duel ends.
- Keys: `1`–`9` play a card, `E` end turn, `Esc` cancel, `M` sound,
  `Enter` start / rematch / end turn.

## Run it

No build step and no network: serve `game/` with any static server, or

```sh
node serve.ts        # then open http://localhost:8080
```

The hand-in program copies the game and screenshots and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — the candle-lit table, CSS-drawn cards
- `game/src/cards.js` — the 22-card pool, deck recipe, keywords
- `game/src/engine.js` — pure rules: Ember, combat, spells, fatigue, endings
- `game/src/ai.js` — the Ash Warden's decisions
- `game/src/render.js` — hero panels, boards, hand, overlays
- `game/src/sound.js` — synthesized WebAudio effects, no audio files
- `screenshots/` — title, mid-duel, victory and defeat, rendered by the game
- `main.ts`, `vendor/makefun-game.ts` — the make.fun hand-in

MIT licensed; see `LICENSE`.
