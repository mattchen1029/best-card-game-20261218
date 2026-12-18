// Emberfall Duels engine: pure game state and rules, no DOM.
// Two heroes at 30 Life, Ember (mana) that grows by one each turn, hands,
// boards of at most five creatures, Guard/Rush/Drain keywords, targeted
// spells, fatigue when a deck runs dry, and a clear win/loss ending.

import { CARD_BY_ID, buildDeck } from './cards.js';

export const MAX_BOARD = 5;
export const MAX_HAND = 9;
export const START_LIFE = 30;

let nextUid = 1;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSide(name, title, glyph, deck) {
  return {
    name, title, glyph,
    life: START_LIFE, maxLife: START_LIFE,
    ember: 0, maxEmber: 0,
    deck, hand: [], board: [], fatigue: 0,
    cardsPlayed: 0, damageDealt: 0,
  };
}

export function newGame(seed, difficulty) {
  const rng = mulberry32(seed);
  const game = {
    rng, difficulty, turn: 1, active: 'player', phase: 'title',
    winner: null, log: [], events: [],
    player: makeSide('You', 'Keeper of the Last Ember', '♜', buildDeck(rng)),
    enemy: makeSide('The Ash Warden', 'Warden of the Cold Hearth', '☾', buildDeck(rng)),
  };
  if (difficulty === 'story') game.enemy.life = game.enemy.maxLife = 24;
  if (difficulty === 'inferno') game.enemy.life = game.enemy.maxLife = 36;
  for (let i = 0; i < 4; i += 1) drawCard(game, 'player', true);
  for (let i = 0; i < 5; i += 1) drawCard(game, 'enemy', true);
  return game;
}

export function other(who) { return who === 'player' ? 'enemy' : 'player'; }

export function say(game, text) {
  game.log.push(text);
  if (game.log.length > 30) game.log.shift();
}

export function drawCard(game, who, silent = false) {
  const side = game[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(game, who, side.fatigue, 'fatigue');
    if (!silent) say(game, `${side.name} has no cards left — fatigue bites for ${side.fatigue}.`);
    return null;
  }
  const id = side.deck.pop();
  if (side.hand.length >= MAX_HAND) {
    if (!silent) say(game, `${side.name}'s hand is full; ${CARD_BY_ID[id].name} burns away.`);
    return null;
  }
  side.hand.push(id);
  return id;
}

export function startTurn(game, who) {
  const side = game[who];
  game.active = who;
  if (who === 'player') game.turn += 0; // turn counter advances on player turns below
  side.maxEmber = Math.min(10, side.maxEmber + 1);
  side.ember = side.maxEmber;
  for (const m of side.board) { m.canAttack = true; m.justPlayed = false; }
  drawCard(game, who);
  say(game, who === 'player' ? `— Your turn ${game.turn} · ${side.maxEmber} Ember —`
    : `— The Ash Warden's turn · ${side.maxEmber} Ember —`);
}

export function beginDuel(game) {
  game.phase = 'play';
  game.turn = 1;
  startTurn(game, 'player');
}

function checkEnd(game) {
  if (game.phase !== 'play') return;
  if (game.enemy.life <= 0 && game.player.life > 0) finish(game, 'player');
  else if (game.player.life <= 0) finish(game, 'enemy');
}

function finish(game, winner) {
  game.phase = 'ended';
  game.winner = winner;
  say(game, winner === 'player' ? 'The Ash Warden crumbles into cinders. Victory!'
    : 'Your ember gutters out. The Warden keeps the cold hearth.');
}

export function damageHero(game, who, amount, source = '') {
  const side = game[who];
  side.life -= amount;
  game.events.push({ type: 'hero-hit', who, amount });
  if (source !== 'fatigue') game[other(who)].damageDealt += amount;
  checkEnd(game);
}

export function healHero(game, who, amount) {
  const side = game[who];
  const healed = Math.min(amount, side.maxLife - side.life);
  side.life += healed;
  if (healed > 0) game.events.push({ type: 'hero-heal', who, amount: healed });
  return healed;
}

function summon(game, who, card) {
  const minion = {
    uid: nextUid++, cardId: card.id, name: card.name,
    atk: card.atk, hp: card.hp, maxHp: card.hp,
    keywords: [...card.keywords],
    canAttack: card.keywords.includes('rush'),
    justPlayed: true,
  };
  game[who].board.push(minion);
  game.events.push({ type: 'summon', who, uid: minion.uid });
  return minion;
}

function sweepDead(game) {
  for (const who of ['player', 'enemy']) {
    const dead = game[who].board.filter((m) => m.hp <= 0);
    for (const m of dead) {
      say(game, `${m.name} is destroyed.`);
      game.events.push({ type: 'death', who, uid: m.uid });
    }
    game[who].board = game[who].board.filter((m) => m.hp > 0);
  }
}

// Can `who` legally play hand[index] right now (ignoring spell targets)?
export function canPlay(game, who, index) {
  if (game.phase !== 'play' || game.active !== who) return false;
  const side = game[who];
  const card = CARD_BY_ID[side.hand[index]];
  if (!card || card.cost > side.ember) return false;
  if (card.kind === 'creature' && side.board.length >= MAX_BOARD) return false;
  return true;
}

// Play a card. For targeted spells pass target = {hero:'enemy'} or
// {uid} of an enemy creature. Returns true when the play happened.
export function playCard(game, who, index, target = null) {
  if (!canPlay(game, who, index)) return false;
  const side = game[who];
  const foe = other(who);
  const card = CARD_BY_ID[side.hand[index]];
  if (card.target === 'enemy' && !target) return false;
  side.hand.splice(index, 1);
  side.ember -= card.cost;
  side.cardsPlayed += 1;
  say(game, `${side.name} plays ${card.name} (${card.cost}◆).`);

  if (card.kind === 'creature') {
    summon(game, who, card);
    const fx = card.onPlay || {};
    if (fx.spark) { say(game, `${card.name} sparks the ${game[foe].name} for ${fx.spark}.`); damageHero(game, foe, fx.spark); }
    if (fx.heal) healHero(game, who, fx.heal);
    if (fx.draw) for (let i = 0; i < fx.draw; i += 1) drawCard(game, who);
  } else {
    if (card.target === 'enemy' && card.damage) {
      if (target.hero) { damageHero(game, foe, card.damage); say(game, `${card.name} strikes ${game[foe].name} for ${card.damage}.`); }
      else {
        const m = game[foe].board.find((x) => x.uid === target.uid);
        if (m) { m.hp -= card.damage; game.events.push({ type: 'minion-hit', who: foe, uid: m.uid, amount: card.damage }); say(game, `${card.name} hits ${m.name} for ${card.damage}.`); }
      }
    }
    if (card.damageAllEnemies) {
      for (const m of game[foe].board) { m.hp -= card.damageAllEnemies; game.events.push({ type: 'minion-hit', who: foe, uid: m.uid, amount: card.damageAllEnemies }); }
      if (game[foe].board.length) say(game, `${card.name} scorches every enemy creature for ${card.damageAllEnemies}.`);
    }
    if (card.damageHero) damageHero(game, foe, card.damageHero);
    if (card.heal) { const h = healHero(game, who, card.heal); say(game, `${side.name} restores ${h} Life.`); }
    if (card.draw) for (let i = 0; i < card.draw; i += 1) drawCard(game, who);
  }
  sweepDead(game);
  checkEnd(game);
  return true;
}

// Legal attack targets for a creature of `who`: Guard creatures first,
// otherwise every enemy creature plus the enemy hero.
export function attackTargets(game, who) {
  const foe = other(who);
  const guards = game[foe].board.filter((m) => m.keywords.includes('guard'));
  if (guards.length) return guards.map((m) => ({ uid: m.uid }));
  return [...game[foe].board.map((m) => ({ uid: m.uid })), { hero: foe }];
}

export function attack(game, who, attackerUid, target) {
  if (game.phase !== 'play' || game.active !== who) return false;
  const side = game[who];
  const foe = other(who);
  const attacker = side.board.find((m) => m.uid === attackerUid);
  if (!attacker || !attacker.canAttack || attacker.atk <= 0) return false;
  const legal = attackTargets(game, who);
  const ok = legal.some((t) => (target.hero && t.hero === target.hero) || (target.uid && t.uid === target.uid));
  if (!ok) return false;
  attacker.canAttack = false;
  game.events.push({ type: 'attack', who, uid: attacker.uid });

  if (target.hero) {
    say(game, `${attacker.name} strikes ${game[foe].name} for ${attacker.atk}.`);
    damageHero(game, foe, attacker.atk);
    if (attacker.keywords.includes('drain')) healHero(game, who, attacker.atk);
  } else {
    const defender = game[foe].board.find((m) => m.uid === target.uid);
    if (!defender) return false;
    say(game, `${attacker.name} attacks ${defender.name} (${attacker.atk} vs ${defender.atk}).`);
    defender.hp -= attacker.atk;
    attacker.hp -= defender.atk;
    game.events.push({ type: 'minion-hit', who: foe, uid: defender.uid, amount: attacker.atk });
    game.events.push({ type: 'minion-hit', who, uid: attacker.uid, amount: defender.atk });
    if (attacker.keywords.includes('drain')) healHero(game, who, attacker.atk);
  }
  sweepDead(game);
  checkEnd(game);
  return true;
}

export function endTurn(game, who) {
  if (game.phase !== 'play' || game.active !== who) return;
  if (who === 'player') startTurn(game, 'enemy');
  else { game.turn += 1; startTurn(game, 'player'); }
}

// A staged mid-duel position for screenshots and the "watch a demo" feel:
// both boards populated, hands full of readable cards, life totals apart.
export function stageShowcase(game) {
  game.phase = 'play';
  game.turn = 7;
  game.active = 'player';
  const place = (who, id, hp, ready) => {
    const card = CARD_BY_ID[id];
    const m = summon(game, who, card);
    m.hp = hp; m.canAttack = ready; m.justPlayed = false;
    return m;
  };
  game.player.life = 24; game.enemy.life = 18;
  game.player.maxEmber = 7; game.player.ember = 5;
  game.enemy.maxEmber = 6; game.enemy.ember = 0;
  place('enemy', 'obsidian-knight', 5, false);
  place('enemy', 'thorn-revenant', 2, false);
  place('enemy', 'ember-sprite', 2, false);
  place('player', 'stonewall-golem', 4, true);
  place('player', 'gale-duelist', 3, true);
  place('player', 'flame-acolyte', 3, false);
  game.player.hand = ['pyre-phoenix', 'ember-bolt', 'briar-warden', 'kindled-insight'];
  game.enemy.hand = ['wildfire', 'ash-hound', 'void-reaper', 'second-wind', 'cinder-imp'];
  game.player.cardsPlayed = 9; game.enemy.cardsPlayed = 10;
  game.player.damageDealt = 12; game.enemy.damageDealt = 6;
  game.log = [
    'The Ash Warden plays Thorn Revenant (4◆).',
    'You play Gale Duelist (4◆).',
    'Gale Duelist attacks Thorn Revenant (5 vs 4).',
    '— Your turn 7 · 7 Ember —',
  ];
  game.events = [];
  return game;
}
