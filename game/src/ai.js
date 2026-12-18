// The Ash Warden's mind: a greedy but sensible duelist.
// It spends Ember on its strongest affordable cards, aims removal at the
// biggest threat (or the hero when that ends the game), clears wide boards
// with Wildfire, heals when hurt, and attacks for lethal, then for good
// trades, then at the hero. Difficulty changes how often it blunders.

import { CARD_BY_ID, cardValue } from './cards.js';
import { attack, attackTargets, canPlay, playCard, MAX_BOARD } from './engine.js';

function blunderRate(difficulty) {
  if (difficulty === 'story') return 0.38;
  if (difficulty === 'inferno') return 0.03;
  return 0.14;
}

function bestSpellTarget(game, card) {
  const foe = game.player;
  if (card.damage && foe.life <= card.damage && !foe.board.some((m) => m.keywords.includes('guard') && false)) {
    return { hero: 'player' }; // spells ignore Guard: go for the kill
  }
  const killable = foe.board.filter((m) => m.hp <= (card.damage || 0));
  const pool = killable.length ? killable : foe.board;
  if (!pool.length) return { hero: 'player' };
  const best = [...pool].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  return { uid: best.uid };
}

function spellWorthPlaying(game, card) {
  const me = game.enemy;
  const foe = game.player;
  if (card.id === 'wildfire' || (card.damageAllEnemies && !card.damageHero)) {
    return foe.board.length >= 2 || foe.board.some((m) => m.hp <= card.damageAllEnemies && m.atk >= 3);
  }
  if (card.heal && !card.damage && !card.draw) return me.life <= me.maxLife - 5;
  if (card.target === 'enemy' && !foe.board.length && foe.life > (card.damage || 0) + 6) {
    return game.turn >= 6; // hold the bolt early when there is nothing to hit
  }
  return true;
}

// One AI decision at a time so the table can animate between moves.
// Returns a short label of what happened, or null when the Warden is done.
export function aiStep(game) {
  if (game.phase !== 'play' || game.active !== 'enemy') return null;
  const me = game.enemy;
  const rng = game.rng;
  const blunder = rng() < blunderRate(game.difficulty);

  // 1) Play cards while Ember lasts.
  const playable = me.hand
    .map((id, index) => ({ id, index, card: CARD_BY_ID[id] }))
    .filter(({ index, card }) => canPlay(game, 'enemy', index) && spellWorthPlaying(game, card));
  if (playable.length && !(blunder && rng() < 0.4)) {
    playable.sort((a, b) => (blunder ? rng() - 0.5 : cardValue(b.card) / (b.card.cost + 0.6) - cardValue(a.card) / (a.card.cost + 0.6)));
    // Prefer filling the board before pure draw/heal when behind on board.
    const pick = playable[0];
    const target = pick.card.target === 'enemy' ? bestSpellTarget(game, pick.card) : null;
    if (playCard(game, 'enemy', pick.index, target)) return `play:${pick.id}`;
  }

  // 2) Attack with every ready creature.
  const ready = me.board.filter((m) => m.canAttack && m.atk > 0);
  if (ready.length) {
    const attacker = ready.sort((a, b) => b.atk - a.atk)[0];
    const targets = attackTargets(game, 'enemy');
    const heroTarget = targets.find((t) => t.hero);
    const creatureTargets = targets
      .filter((t) => t.uid)
      .map((t) => game.player.board.find((m) => m.uid === t.uid))
      .filter(Boolean);

    let chosen = null;
    const totalReady = ready.reduce((sum, m) => sum + m.atk, 0);
    if (heroTarget && totalReady >= game.player.life) chosen = heroTarget; // lethal
    if (!chosen && creatureTargets.length) {
      // Best trade: kill something valuable and survive, else kill the
      // biggest threat even at a cost, else respect Guard and hit it.
      const scored = creatureTargets.map((m) => {
        const kills = attacker.atk >= m.hp;
        const survives = attacker.hp > m.atk;
        let score = m.atk * 1.2 + m.hp * 0.4;
        if (kills && survives) score += 6;
        else if (kills) score += 2.5;
        else score -= 3;
        if (m.keywords.includes('drain')) score += 1.5;
        return { m, score };
      }).sort((a, b) => b.score - a.score);
      const mustHitGuard = !heroTarget;
      if (mustHitGuard || scored[0].score >= 4.2 || blunder) chosen = { uid: scored[0].m.uid };
    }
    if (!chosen && heroTarget) chosen = heroTarget;
    if (!chosen && creatureTargets.length) chosen = { uid: creatureTargets[0].uid };
    if (chosen && attack(game, 'enemy', attacker.uid, chosen)) return `attack:${attacker.uid}`;
  }

  // 3) A last affordable card after attacking, else pass.
  if (me.board.length < MAX_BOARD) {
    const late = me.hand
      .map((id, index) => ({ id, index, card: CARD_BY_ID[id] }))
      .filter(({ index, card }) => canPlay(game, 'enemy', index) && card.kind === 'creature');
    if (late.length && playCard(game, 'enemy', late[0].index)) return `play:${late[0].id}`;
  }
  return null;
}
