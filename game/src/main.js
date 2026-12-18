// Emberfall Duels — table controller.
// Wires mouse and keyboard to the engine, paces the Ash Warden's moves so
// each one can be watched, plays the synthesized sounds, and stages the
// deterministic positions used for screenshots (?shot=title|duel|victory|defeat).

import { CARD_BY_ID } from './cards.js';
import {
  attack, beginDuel, canPlay, endTurn, newGame, playCard, stageShowcase,
} from './engine.js';
import { aiStep } from './ai.js';
import {
  endHtml, floatText, hideOverlay, renderTable, rulesHtml, showOverlay, titleHtml,
} from './render.js';
import { setSound, sfx, soundOn } from './sound.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let difficulty = params.get('difficulty') || 'duel';
let seed = Number(params.get('seed')) || (Date.now() % 2147483647);

let game = newGame(seed, difficulty);
const ui = {
  busy: false, selectedAttacker: null, targeting: null,
  hint: 'Play a card from your hand, or click a ready creature to attack.',
  lunging: null, shaken: new Set(),
};

function refresh() { renderTable(game, ui, handlers); }

function drainEvents() {
  for (const ev of game.events.splice(0)) {
    if (ev.type === 'hero-hit' || ev.type === 'hero-heal') {
      const el = document.getElementById(ev.who === 'player' ? 'my-hero' : 'opp-hero');
      const r = el.getBoundingClientRect();
      floatText(`${ev.type === 'hero-heal' ? '+' : '−'}${ev.amount}`,
        r.left + r.width - 34, r.top + 26, ev.type === 'hero-heal');
      if (ev.type === 'hero-hit') sfx.hurt(); else sfx.heal();
    }
    if (ev.type === 'minion-hit') {
      ui.shaken.add(ev.uid);
      const el = document.querySelector(`[data-uid="${ev.uid}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        floatText(`−${ev.amount}`, r.left + r.width / 2, r.top + 30);
      }
    }
    if (ev.type === 'attack') { ui.lunging = ev.uid; sfx.attack(); }
    if (ev.type === 'summon') sfx.play();
  }
  setTimeout(() => { ui.shaken.clear(); ui.lunging = null; if (!ui.busy) refresh(); }, 480);
}

function afterAction() {
  drainEvents();
  ui.selectedAttacker = null;
  ui.targeting = null;
  if (game.phase === 'ended') {
    ui.busy = false;
    ui.hint = game.winner === 'player' ? 'Victory! The hearth is yours.' : 'Defeat. The Warden keeps the cold hearth.';
    refresh();
    setTimeout(() => {
      showOverlay(endHtml(game));
      document.getElementById('btn-again').onclick = () => startDuel();
      if (game.winner === 'player') sfx.win(); else sfx.lose();
    }, 750);
    return;
  }
  ui.hint = game.active === 'player'
    ? 'Play a card from your hand, or click a ready creature to attack.'
    : 'The Ash Warden moves…';
  refresh();
}

function startDuel() {
  seed = (seed * 1103515245 + 12345) % 2147483647;
  game = newGame(seed, difficulty);
  ui.busy = false; ui.selectedAttacker = null; ui.targeting = null;
  hideOverlay();
  beginDuel(game);
  ui.hint = 'Your move: spend your Ember, then end the turn.';
  sfx.turn();
  afterAction();
}

function showTitle() {
  game = newGame(seed, difficulty);
  ui.busy = false; ui.selectedAttacker = null; ui.targeting = null;
  ui.hint = 'A duel of ash and ember awaits.';
  refresh();
  showOverlay(titleHtml(difficulty));
  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.onclick = () => { difficulty = btn.dataset.diff; showTitle(); };
  });
  document.getElementById('btn-start').onclick = () => startDuel();
}

const handlers = {
  onHandCard(index) {
    if (ui.busy || game.phase !== 'play' || game.active !== 'player') return;
    const card = CARD_BY_ID[game.player.hand[index]];
    if (!card) return;
    if (!canPlay(game, 'player', index)) {
      ui.hint = card.cost > game.player.ember
        ? `${card.name} costs ${card.cost} Ember — you have ${game.player.ember}.`
        : 'Your side of the table is full (5 creatures).';
      refresh();
      return;
    }
    if (card.target === 'enemy') {
      ui.targeting = { index };
      ui.selectedAttacker = null;
      ui.hint = `${card.name}: click an enemy creature or the Ash Warden. Esc cancels.`;
      refresh();
      return;
    }
    if (playCard(game, 'player', index)) { sfx.play(); afterAction(); }
  },
  onMyMinion(uid) {
    if (ui.busy || game.phase !== 'play' || game.active !== 'player') return;
    const m = game.player.board.find((x) => x.uid === uid);
    if (!m) return;
    if (!m.canAttack || m.atk <= 0) {
      ui.hint = m.justPlayed
        ? `${m.name} just arrived — it can attack next turn (Rush creatures strike at once).`
        : `${m.name} has already attacked this turn.`;
      refresh();
      return;
    }
    ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
    ui.targeting = null;
    const guards = game.enemy.board.some((x) => x.keywords.includes('guard'));
    ui.hint = ui.selectedAttacker
      ? (guards ? `${m.name} ready — a Guard blocks the way; click the Guard.` : `${m.name} ready — click an enemy creature or the Warden.`)
      : 'Attack cancelled.';
    refresh();
  },
  onEnemyMinion(uid) {
    if (ui.busy || game.phase !== 'play' || game.active !== 'player') return;
    if (ui.targeting) {
      if (playCard(game, 'player', ui.targeting.index, { uid })) { sfx.play(); afterAction(); }
      return;
    }
    if (ui.selectedAttacker && attack(game, 'player', ui.selectedAttacker, { uid })) afterAction();
  },
  onEnemyHero() {
    if (ui.busy || game.phase !== 'play' || game.active !== 'player') return;
    if (ui.targeting) {
      if (playCard(game, 'player', ui.targeting.index, { hero: 'enemy' })) { sfx.play(); afterAction(); }
      return;
    }
    if (ui.selectedAttacker) {
      if (attack(game, 'player', ui.selectedAttacker, { hero: 'enemy' })) afterAction();
      else { ui.hint = 'A Guard creature blocks the Warden — attack the Guard first.'; refresh(); }
    }
  },
};

function runEnemyTurn() {
  ui.busy = true;
  ui.hint = 'The Ash Warden moves…';
  refresh();
  const step = () => {
    if (game.phase !== 'play') { ui.busy = false; afterAction(); return; }
    const acted = aiStep(game);
    drainEvents();
    refresh();
    if (game.phase !== 'play') { ui.busy = false; afterAction(); return; }
    if (acted) { setTimeout(step, 720); return; }
    endTurn(game, 'enemy');
    ui.busy = false;
    sfx.turn();
    afterAction();
  };
  setTimeout(step, 650);
}

document.getElementById('btn-end').onclick = () => {
  if (ui.busy || game.phase !== 'play' || game.active !== 'player') return;
  ui.selectedAttacker = null; ui.targeting = null;
  endTurn(game, 'player');
  afterAction();
  if (game.phase === 'play') runEnemyTurn();
};
document.getElementById('btn-new').onclick = () => showTitle();
document.getElementById('btn-rules').onclick = () => {
  const wasTitle = game.phase === 'title';
  showOverlay(rulesHtml());
  document.getElementById('btn-close-rules').onclick = () => {
    if (wasTitle) showTitle(); else hideOverlay();
  };
};
const soundBtn = document.getElementById('btn-sound');
soundBtn.onclick = () => {
  setSound(!soundOn());
  soundBtn.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`;
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ui.selectedAttacker = null; ui.targeting = null;
    ui.hint = 'Selection cancelled.';
    refresh();
  } else if (e.key === 'm' || e.key === 'M') soundBtn.click();
  else if (e.key === 'Enter') {
    if (game.phase === 'title') startDuel();
    else if (game.phase === 'ended') startDuel();
    else if (game.active === 'player' && !ui.busy) document.getElementById('btn-end').click();
  } else if ((e.key === 'e' || e.key === 'E') && game.phase === 'play') {
    document.getElementById('btn-end').click();
  } else if (/^[1-9]$/.test(e.key) && game.phase === 'play') {
    handlers.onHandCard(Number(e.key) - 1);
  }
});

// ---- boot: title screen, or a staged screenshot position ----
if (shot === 'duel' || shot === 'victory' || shot === 'defeat') {
  game = stageShowcase(newGame(20261218, 'duel'));
  if (shot === 'duel') {
    const duelist = game.player.board.find((m) => m.name === 'Gale Duelist');
    ui.selectedAttacker = duelist ? duelist.uid : null;
    ui.hint = 'Gale Duelist ready — a Guard blocks the way; click the Guard.';
  }
  if (shot === 'victory' || shot === 'defeat') {
    game.phase = 'ended';
    game.winner = shot === 'victory' ? 'player' : 'enemy';
    game.enemy.life = shot === 'victory' ? 0 : 14;
    game.player.life = shot === 'victory' ? 16 : 0;
    game.turn = 11;
    game.player.cardsPlayed = 16;
    game.player.damageDealt = 31;
  }
  refresh();
  if (shot !== 'duel') showOverlay(endHtml(game));
} else {
  showTitle();
}
