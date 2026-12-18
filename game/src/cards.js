// The Emberfall card pool: every creature, spell and keyword in the duel.
// kind: 'creature' | 'spell'. Keywords: guard (must be attacked first),
// rush (may attack the turn it is played), drain (heals its hero for the
// damage it deals). onPlay effects are resolved by the engine.

export const KEYWORD_TEXT = {
  guard: 'Guard — enemies must attack this first.',
  rush: 'Rush — can attack at once.',
  drain: 'Drain — heals your hero as it wounds.',
};

export const CARDS = [
  // ---- creatures, cheap to mighty ----
  { id: 'cinder-imp', name: 'Cinder Imp', kind: 'creature', cost: 1, atk: 2, hp: 1,
    element: 'fire', glyph: '♠', rarity: 'common', keywords: ['rush'],
    text: 'Rush. A spark with opinions.' },
  { id: 'ash-hound', name: 'Ash Hound', kind: 'creature', cost: 2, atk: 3, hp: 2,
    element: 'fire', glyph: '♣', rarity: 'common', keywords: [],
    text: 'It fetches. Mostly bones.' },
  { id: 'ember-sprite', name: 'Ember Sprite', kind: 'creature', cost: 2, atk: 2, hp: 2,
    element: 'fire', glyph: '✦', rarity: 'common', keywords: [], onPlay: { spark: 1 },
    text: 'Arrival: deal 1 damage to the enemy hero.' },
  { id: 'lantern-keeper', name: 'Lantern Keeper', kind: 'creature', cost: 2, atk: 1, hp: 4,
    element: 'star', glyph: '☀', rarity: 'common', keywords: ['guard'],
    text: 'Guard. The light holds the door.' },
  { id: 'stonewall-golem', name: 'Stonewall Golem', kind: 'creature', cost: 3, atk: 1, hp: 6,
    element: 'stone', glyph: '▲', rarity: 'common', keywords: ['guard'],
    text: 'Guard. Slow, but the wall agrees.' },
  { id: 'flame-acolyte', name: 'Flame Acolyte', kind: 'creature', cost: 3, atk: 3, hp: 3,
    element: 'fire', glyph: '♥', rarity: 'common', keywords: [], onPlay: { draw: 1 },
    text: 'Arrival: draw a card.' },
  { id: 'sky-lantern', name: 'Sky Lantern', kind: 'creature', cost: 3, atk: 2, hp: 4,
    element: 'gale', glyph: '☁', rarity: 'rare', keywords: [], onPlay: { heal: 3 },
    text: 'Arrival: restore 3 Life to your hero.' },
  { id: 'gale-duelist', name: 'Gale Duelist', kind: 'creature', cost: 4, atk: 5, hp: 3,
    element: 'gale', glyph: '♦', rarity: 'rare', keywords: ['rush'],
    text: 'Rush. First, and usually last.' },
  { id: 'thorn-revenant', name: 'Thorn Revenant', kind: 'creature', cost: 4, atk: 4, hp: 4,
    element: 'briar', glyph: '♧', rarity: 'rare', keywords: ['drain'],
    text: 'Drain. It drinks the autumn.' },
  { id: 'mist-oracle', name: 'Mist Oracle', kind: 'creature', cost: 4, atk: 2, hp: 5,
    element: 'void', glyph: '☾', rarity: 'rare', keywords: [], onPlay: { draw: 1, heal: 2 },
    text: 'Arrival: draw a card and restore 2 Life.' },
  { id: 'obsidian-knight', name: 'Obsidian Knight', kind: 'creature', cost: 5, atk: 5, hp: 5,
    element: 'stone', glyph: '♞', rarity: 'rare', keywords: ['guard'],
    text: 'Guard. Polished black, sworn twice.' },
  { id: 'briar-warden', name: 'Briar Warden', kind: 'creature', cost: 5, atk: 3, hp: 8,
    element: 'briar', glyph: '❀', rarity: 'common', keywords: ['guard'],
    text: 'Guard. The hedge has a keeper.' },
  { id: 'pyre-phoenix', name: 'Pyre Phoenix', kind: 'creature', cost: 6, atk: 6, hp: 4,
    element: 'fire', glyph: '♜', rarity: 'epic', keywords: ['rush'], onPlay: { spark: 2 },
    text: 'Rush. Arrival: deal 2 damage to the enemy hero.' },
  { id: 'void-reaper', name: 'Void Reaper', kind: 'creature', cost: 7, atk: 7, hp: 6,
    element: 'void', glyph: '☠', rarity: 'epic', keywords: ['drain'],
    text: 'Drain. The harvest is quiet.' },
  { id: 'magma-titan', name: 'Magma Titan', kind: 'creature', cost: 8, atk: 9, hp: 9,
    element: 'fire', glyph: '⬢', rarity: 'legend', keywords: [],
    text: 'The mountain stood up. Nobody argued.' },
  { id: 'starfall-seraph', name: 'Starfall Seraph', kind: 'creature', cost: 8, atk: 7, hp: 8,
    element: 'star', glyph: '✧', rarity: 'legend', keywords: ['guard', 'drain'],
    text: 'Guard, Drain. It fell upward, burning.' },

  // ---- spells ----
  { id: 'ember-bolt', name: 'Ember Bolt', kind: 'spell', cost: 2,
    element: 'fire', glyph: '⚡', rarity: 'common', target: 'enemy', damage: 3,
    text: 'Deal 3 damage to an enemy creature or hero.' },
  { id: 'frostbind', name: 'Frostbind', kind: 'spell', cost: 3,
    element: 'gale', glyph: '❄', rarity: 'common', target: 'enemy', damage: 2, draw: 1,
    text: 'Deal 2 damage to an enemy, then draw a card.' },
  { id: 'second-wind', name: 'Second Wind', kind: 'spell', cost: 2,
    element: 'briar', glyph: '♡', rarity: 'common', heal: 6,
    text: 'Restore 6 Life to your hero.' },
  { id: 'wildfire', name: 'Wildfire', kind: 'spell', cost: 5,
    element: 'fire', glyph: '♨', rarity: 'rare', damageAllEnemies: 2,
    text: 'Deal 2 damage to every enemy creature.' },
  { id: 'kindled-insight', name: 'Kindled Insight', kind: 'spell', cost: 3,
    element: 'star', glyph: '☼', rarity: 'rare', draw: 2,
    text: 'Draw 2 cards. The fire reads over your shoulder.' },
  { id: 'starfall', name: 'Starfall', kind: 'spell', cost: 7,
    element: 'void', glyph: '★', rarity: 'epic', damageHero: 5, damageAllEnemies: 2,
    text: 'Deal 5 damage to the enemy hero and 2 to each enemy creature.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 30-card deck recipe: [cardId, copies]. Both duelists draw from the same
// pool, so every game is a fair fight decided by choices, not collections.
export const DECK_RECIPE = [
  ['cinder-imp', 2], ['ash-hound', 2], ['ember-sprite', 2], ['lantern-keeper', 1],
  ['stonewall-golem', 2], ['flame-acolyte', 2], ['sky-lantern', 1], ['gale-duelist', 1],
  ['thorn-revenant', 2], ['mist-oracle', 1], ['obsidian-knight', 1], ['briar-warden', 1],
  ['pyre-phoenix', 1], ['void-reaper', 1], ['magma-titan', 1], ['starfall-seraph', 1],
  ['ember-bolt', 2], ['frostbind', 1], ['second-wind', 1], ['wildfire', 1],
  ['kindled-insight', 1], ['starfall', 1],
];

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i += 1) deck.push(id);
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Rough strength of a card, used by the AI to choose what to play.
export function cardValue(card) {
  if (card.kind === 'creature') {
    let v = card.atk * 1.15 + card.hp;
    if (card.keywords.includes('guard')) v += 1.4;
    if (card.keywords.includes('rush')) v += 1.1;
    if (card.keywords.includes('drain')) v += 1.2;
    if (card.onPlay) v += (card.onPlay.spark || 0) + (card.onPlay.draw || 0) * 1.6 + (card.onPlay.heal || 0) * 0.5;
    return v;
  }
  let v = 0;
  if (card.damage) v += card.damage * 1.2;
  if (card.damageAllEnemies) v += card.damageAllEnemies * 2.2;
  if (card.damageHero) v += card.damageHero * 1.1;
  if (card.heal) v += card.heal * 0.55;
  if (card.draw) v += card.draw * 1.7;
  return v;
}
