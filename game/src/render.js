// Rendering the candle-lit table: hero panels, card backs, boards, the
// player's fanned hand, the log, and the title / rules / ending overlays.
// Everything is DOM + CSS; cards are drawn, never loaded as images.

import { CARD_BY_ID } from './cards.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card rarity-${card.rarity}${card.kind === 'spell' ? ' spell' : ''}${opts.minion ? ' minion' : ''}`;
  if (opts.uid) el.dataset.uid = String(opts.uid);
  const atk = opts.atk ?? card.atk;
  const hp = opts.hp ?? card.hp;
  const damaged = card.kind === 'creature' && hp < card.hp;
  el.innerHTML = `
    ${opts.cost !== false ? `<div class="cost" title="Ember cost">${card.cost}</div>` : ''}
    ${opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : ''}
    <div class="name">${card.name}</div>
    <div class="art ${card.element}">${card.glyph}</div>
    <div class="kind">${card.kind === 'spell' ? '◆ SPELL ◆' : `◆ ${card.rarity.toUpperCase()} ◆`}</div>
    <div class="text">${card.text}</div>
    ${card.kind === 'creature' ? `<div class="stats">
      <div class="badge atk" title="Attack">${atk}</div>
      <div class="badge hp${damaged ? ' damaged' : ''}" title="Health">${hp}</div>
    </div>` : '<div class="stats"><div></div><div class="kind">cast ◆</div></div>'}
    ${opts.guard ? '<div class="guard-tag">⬢ GUARD</div>' : ''}`;
  el.title = `${card.name} — ${card.cost} Ember. ${card.text}`;
  return el;
}

function heroPanel(el, side, targetable, who) {
  el.className = `hero ${who === 'enemy' ? 'enemy' : 'mine'}${targetable ? ' targetable' : ''}`;
  el.innerHTML = `
    <div class="portrait">${side.glyph}</div>
    <div><div class="hero-name">${side.name}</div>
    <div class="hero-sub">${side.title}</div></div>
    <div class="life" title="Life">${side.life}<small>LIFE</small></div>`;
}

function emberPips(side) {
  let pips = '';
  for (let i = 0; i < 10; i += 1) {
    pips += `<span class="${i < side.ember ? 'ember-on' : 'ember-off'}">◆</span>`;
  }
  return pips;
}

function sideInfo(el, side, label) {
  el.innerHTML = `
    <div>${label} Ember <b>${side.ember}/${side.maxEmber}</b></div>
    <div class="ember-row">${emberPips(side)}</div>
    <div>Deck ${side.deck.length} · Hand ${side.hand.length}</div>`;
}

export function renderTable(game, ui, handlers) {
  const foeTargetable = ui.targeting || (ui.selectedAttacker && !game.enemy.board.some((m) => m.keywords.includes('guard')));
  heroPanel($('opp-hero'), game.enemy, Boolean(foeTargetable) && game.phase === 'play', 'enemy');
  heroPanel($('my-hero'), game.player, false, 'player');
  $('opp-hero').onclick = () => handlers.onEnemyHero();
  sideInfo($('opp-side'), game.enemy, 'Warden');
  sideInfo($('my-side'), game.player, 'Your');

  // Opponent hand: fanned card backs.
  const backs = $('opp-hand');
  backs.innerHTML = '';
  game.enemy.hand.forEach((_, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    const mid = (game.enemy.hand.length - 1) / 2;
    back.style.setProperty('--tilt', `${(i - mid) * 4}deg`);
    back.style.setProperty('--lift', `${Math.abs(i - mid) * 3}px`);
    back.textContent = '◆';
    backs.appendChild(back);
  });

  renderBoard($('opp-board'), game, 'enemy', ui, handlers);
  renderBoard($('my-board'), game, 'player', ui, handlers);

  // Player hand.
  const hand = $('my-hand');
  hand.innerHTML = '';
  game.player.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const playable = game.phase === 'play' && game.active === 'player' && !ui.busy
      && card.cost <= game.player.ember
      && (card.kind !== 'creature' || game.player.board.length < 5);
    const el = cardElement(card, { keyHint: i + 1 });
    el.classList.add(playable ? 'playable' : 'unplayable');
    if (ui.targeting && ui.targeting.index === i) el.classList.add('chosen');
    const mid = (game.player.hand.length - 1) / 2;
    el.style.setProperty('--tilt', `${(i - mid) * 3.2}deg`);
    el.style.setProperty('--lift', `${Math.abs(i - mid) * 5}px`);
    el.onclick = () => handlers.onHandCard(i);
    hand.appendChild(el);
  });
  if (!game.player.hand.length) hand.innerHTML = '<div class="empty-note" style="color:#c9ae7c;font-style:italic">Your hand is empty — end the turn to draw.</div>';

  const banner = $('turn-banner');
  if (game.phase === 'ended') banner.textContent = game.winner === 'player' ? 'Victory — the hearth is yours' : 'Defeat — the ash prevails';
  else if (game.phase === 'title') banner.textContent = 'A duel of ash and ember';
  else banner.textContent = game.active === 'player' ? `Your turn · Round ${game.turn}` : 'The Ash Warden is thinking…';
  banner.classList.toggle('enemy', game.active === 'enemy' && game.phase === 'play');

  $('btn-end').disabled = !(game.phase === 'play' && game.active === 'player' && !ui.busy);
  $('hint').textContent = ui.hint;
  const logEl = $('log');
  const lines = game.log.slice(-3);
  logEl.innerHTML = lines.map((l, i) => `<div class="${i < lines.length - 1 ? 'old' : ''}">${l}</div>`).join('');
}

function renderBoard(el, game, who, ui, handlers) {
  el.innerHTML = '';
  const side = game[who];
  if (!side.board.length) {
    el.innerHTML = `<div class="empty-note">${who === 'enemy' ? 'The Warden\'s side of the table is empty' : 'Your creatures will stand here — play a card below'}</div>`;
    return;
  }
  const guardsExist = game.enemy.board.some((m) => m.keywords.includes('guard'));
  for (const m of side.board) {
    const card = CARD_BY_ID[m.cardId];
    const elCard = cardElement(card, {
      minion: true, uid: m.uid, atk: m.atk, hp: m.hp,
      cost: false, guard: m.keywords.includes('guard'),
    });
    if (who === 'player' && game.phase === 'play' && game.active === 'player' && !ui.busy) {
      if (m.canAttack && m.atk > 0) elCard.classList.add('ready');
      else elCard.classList.add('sleeping');
      if (ui.selectedAttacker === m.uid) elCard.classList.add('selected');
      elCard.onclick = () => handlers.onMyMinion(m.uid);
    }
    if (who === 'enemy' && game.phase === 'play' && game.active === 'player' && !ui.busy) {
      const attackable = ui.selectedAttacker && (!guardsExist || m.keywords.includes('guard'));
      if (attackable || ui.targeting) {
        elCard.classList.add('targetable');
        elCard.onclick = () => handlers.onEnemyMinion(m.uid);
      }
    }
    if (ui.lunging === m.uid) {
      elCard.classList.add('lunging');
      elCard.style.setProperty('--lunge', who === 'player' ? '-38px' : '38px');
    }
    if (ui.shaken && ui.shaken.has(m.uid)) elCard.classList.add('hit');
    el.appendChild(elCard);
  }
}

export function showOverlay(html) {
  $('overlay-card').innerHTML = html;
  $('overlay').classList.remove('hidden');
}
export function hideOverlay() { $('overlay').classList.add('hidden'); }

export function titleHtml(difficulty) {
  const showcase = ['pyre-phoenix', 'obsidian-knight', 'magma-titan']
    .map((id) => cardElement(CARD_BY_ID[id]).outerHTML).join('');
  const diff = (id, label) => `<button type="button" class="diff-btn${difficulty === id ? ' chosen' : ''}" data-diff="${id}">${label}</button>`;
  return `
    <div class="game-title">EMBERFALL<br>DUELS</div>
    <div class="subtitle">A card game of ash and ember — outwit the Ash Warden across a candle-lit table.</div>
    <div class="title-cards">${showcase}</div>
    <div class="rules-grid">
      <div class="rule-box"><h3>◆ SPEND EMBER</h3>Each turn your Ember grows by one (up to 10) and refills. The orange gem is a card's cost — click a glowing card in your hand to play it.</div>
      <div class="rule-box"><h3>⚔ COMMAND CREATURES</h3>Click a green-glowing creature, then click its target. Creatures fight back. <b>Guard</b> must be attacked first; <b>Rush</b> strikes at once; <b>Drain</b> heals you.</div>
      <div class="rule-box"><h3>♥ BREAK THE WARDEN</h3>Reduce the Ash Warden from 30 Life to 0 before your own ember gutters out. Watch both Life totals, decks and hands at the table's edge.</div>
    </div>
    <div class="difficulty-row">${diff('story', 'Story · Warden 24 Life')}${diff('duel', 'Duel · Warden 30 Life')}${diff('inferno', 'Inferno · Warden 36 Life')}</div>
    <button type="button" class="big-btn" id="btn-start">BEGIN THE DUEL</button>
    <div class="controls-line">Mouse: click cards &amp; targets &nbsp;·&nbsp; Keys: 1–9 play a card · E end turn · Esc cancel · M sound</div>`;
}

export function rulesHtml() {
  return `
    <div class="end-title" style="font-size:42px;color:var(--gold)">HOW TO PLAY</div>
    <div class="rules-grid" style="grid-template-columns:1fr 1fr;text-align:left">
      <div class="rule-box"><h3>THE DUEL</h3>You and the Ash Warden each hold 30 Life and a 30-card deck. You draw 4 cards, the Warden 5, and you move first. Empty decks cause growing fatigue damage, so duels always end.</div>
      <div class="rule-box"><h3>EMBER &amp; CARDS</h3>Ember grows by 1 each of your turns and refills fully. Creatures stay on the table (at most 5); spells resolve at once. Bolt-style spells ask you to click an enemy target — they ignore Guard.</div>
      <div class="rule-box"><h3>COMBAT</h3>A creature attacks once per turn, from the turn after it is played unless it has Rush. Attacker and defender deal their Attack to each other. If any enemy has Guard, only Guards may be attacked.</div>
      <div class="rule-box"><h3>KEYWORDS</h3><b>Guard</b> — must be attacked first. <b>Rush</b> — attacks immediately. <b>Drain</b> — heals its hero for the damage it deals. <b>Arrival</b> — happens when the creature is played.</div>
    </div>
    <button type="button" class="big-btn" id="btn-close-rules">BACK TO THE TABLE</button>`;
}

export function endHtml(game) {
  const won = game.winner === 'player';
  return `
    <div class="end-title ${won ? 'win' : 'lose'}">${won ? '✦ VICTORY ✦' : 'THE ASH PREVAILS'}</div>
    <div class="subtitle">${won
      ? 'The Ash Warden crumbles into cinders, and the last ember is yours to keep.'
      : 'Your ember gutters out on the cold hearth. The Warden waits for a rematch.'}</div>
    <div class="end-stats">
      <div><b>${game.turn}</b>rounds fought</div>
      <div><b>${game.player.cardsPlayed}</b>cards played</div>
      <div><b>${game.player.damageDealt}</b>damage dealt</div>
      <div><b>${Math.max(0, game.player.life)} / ${Math.max(0, game.enemy.life)}</b>final Life (you / Warden)</div>
    </div>
    <button type="button" class="big-btn" id="btn-again">DUEL AGAIN</button>
    <div class="controls-line">Press Enter for an immediate rematch on the same difficulty.</div>`;
}

export function floatText(text, x, y, heal = false) {
  const el = document.createElement('div');
  el.className = `floater${heal ? ' heal' : ''}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
