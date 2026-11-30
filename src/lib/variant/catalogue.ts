export const MYSTICS = [
  ['Prophecy', 'Instead of drawing, order the next four playable tiles and keep the first.'],
  ['Deep Sight', 'Instead of drawing, examine eight playable tiles, keep one, and bury seven.'],
  ['Recall', 'Instead of drawing, recover any available discard into your hand.'],
  [
    'Transmutation',
    'Before drawing, exchange concealed tiles for equal replacements; then draw normally.',
  ],
  ['Abundance', 'Instead of drawing, draw three and bury any two concealed tiles.'],
  [
    'Reserve',
    'Take one extra tile after a normal draw and set one aside. Redeem once before a later draw.',
  ],
  [
    'Reclamation',
    'Exchange three concealed tiles for three discards. Use at least two in a new exposed meld. End without drawing or discarding.',
  ],
  [
    'Reweaving',
    'Return any exposed chows or pungs to your hand before drawing. Exposure history remains.',
  ],
  [
    'Confluence',
    'Take two of the last six available discards into one meld, then discard two. Only the second opens claims.',
  ],
  [
    'Treasure Hunt',
    'Name a face. Search up to eight playable wall tiles; keep the first match. If none match, bury misses and draw normally.',
  ],
  [
    'Swift Wind',
    'Arm before discarding. An unclaimed discard grants one extra normal turn; a claim cancels it.',
  ],
  [
    'Illusion',
    'When winning, shift one concealed numbered tile one rank within its suit. No wrapping or fifth virtual copy.',
  ],
] as const;
export const GUARDIANS = [
  {
    name: 'Azure Dragon',
    chinese: '青龍',
    wind: 'East',
    element: 'Wood',
    color: '#70c8b4',
    rules: [
      ['Spring Awakening', 'On a normal draw, choose one of two tiles and bury the other.'],
      ['Bountiful Beginning', 'After dealing, draw three extra tiles and bury three.'],
      ['Shared Harvest', 'Instead of drawing, take a public market tile. Refill when possible.'],
      ['Flourishing Grove', 'Each chow in the winning grouping adds two qualifying points.'],
    ],
  },
  {
    name: 'Vermilion Bird',
    chinese: '朱雀',
    wind: 'South',
    element: 'Fire',
    color: '#ed9c80',
    rules: [
      [
        'Rebirth',
        'After an ordinary meld claim, optionally exchange one concealed tile before discarding.',
      ],
      [
        'Passing Flame',
        'After dealing, simultaneously pass three concealed tiles to the player on your right.',
      ],
      ['Second Life', 'Instead of drawing, take the most recent available discard into your hand.'],
      ['Phoenix Rising', 'Once per hand, dismantle one exposed chow or pung before drawing.'],
    ],
  },
  {
    name: 'White Tiger',
    chinese: '白虎',
    wind: 'West',
    element: 'Metal',
    color: '#e3d5a7',
    rules: [
      ['Conquest', 'Each current exposed meld in a winning hand adds two qualifying points.'],
      [
        'Dominion',
        'Instead of drawing, take one of the last three available discards into a new exposed meld.',
      ],
      [
        'Challenge',
        'Competing nonwinning claims resolve by seat distance, regardless of meld type.',
      ],
      ['Trial by Combat', 'A winning hand must contain a current exposed meld.'],
    ],
  },
  {
    name: 'Black Tortoise',
    chinese: '玄武',
    wind: 'North',
    element: 'Water',
    color: '#a1b6da',
    rules: [
      ['Patience', 'A player with exposure history may win only on their own turn.'],
      ['Winter’s Reward', 'A winning hand without exposure history earns four qualifying points.'],
      ['Still Waters', 'No chow formed from discards, except a valid winning declaration.'],
      ['Long Winter', 'Require twelve qualifying points; flowers do not qualify.'],
    ],
  },
] as const;
export const RULES = GUARDIANS.flatMap<readonly [string, string]>((g) => [...g.rules]);
export const PROFILE = 'prototype-v1' as const;
