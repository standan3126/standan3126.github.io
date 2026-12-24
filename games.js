// The list of games on the launchpad. Read by both the launchpad (app.js) and the offline
// helper (sw.js), so this is the one place to add a game.
//
//   id      short name, used for its offline cache ("game-<id>") and its save keys
//   path    where the game lives; a game in its own repo is "/<repo>/"
//   status  'ready'  playable, and saved for offline by the hub
//           'soon'   shown as Coming soon; the hub leaves its address completely alone
//   test    true for the hub's own test game
self.GAMES = [
  {
    id: 'bubbles',
    name: 'Calm Bubbles',
    path: '/games/bubbles/',
    blurb: 'A tiny test game. Pop bubbles and hear soft notes.',
    icon: '🫧',
    color: '#9cc3c9',
    status: 'ready',
    test: true,
  },
  {
    id: 'melody-garden',
    name: 'Melody Garden',
    path: '/games/melody-garden/',
    blurb: 'Make your own calm music: pick a style and shape it.',
    icon: '🎶',
    color: '#a9c79a',
    status: 'ready',
  },
  {
    id: 'momahjong',
    name: 'Momahjong',
    path: '/momahjong/',
    blurb: 'Match the tiles and clear the board.',
    icon: '🀄',
    color: '#8fb39a',
    status: 'ready',
  },
  {
    id: 'quiet-words',
    name: 'Quiet Words',
    path: '/quiet_words/',
    blurb: 'Swipe letters to fill a calm crossword.',
    icon: '🌿',
    color: '#c9b48f',
    status: 'ready',
  },
  {
    id: 'love-to-color',
    name: 'Love To Color',
    path: '/love-to-color/',
    blurb: 'Tap to fill: color by number or in your own colors.',
    icon: '🎨',
    color: '#d6a7a0',
    status: 'ready',
  },
  {
    id: 'arrowhead',
    name: 'Arrowhead',
    path: '/arrowhead/',
    blurb: 'Tap the arrows with a clear way out and untangle the picture.',
    icon: '🏹',
    color: '#b9a58a',
    status: 'ready',
  },
  {
    id: 'quiet-numbers',
    name: 'Quiet Numbers',
    path: '/quiet_numbers/',
    blurb: 'Sudoku and Sum Cross, played like a puzzle book.',
    icon: '✏️',
    color: '#d8c79a',
    status: 'ready',
  },
  {
    id: 'sort-it',
    name: 'Sort It',
    path: '/sort-it/',
    blurb: 'Pour the colours until every tube holds just one.',
    icon: '🧪',
    color: '#9bb7d4',
    status: 'ready',
  },
  {
    id: 'stitch-by-stitch',
    name: 'Stitch by Stitch',
    path: '/stitchbystitch/',
    blurb: 'Cross stitch on real-looking cloth, printed or counted.',
    icon: '🧵',
    color: '#c98b8f',
    status: 'ready',
  },
]
