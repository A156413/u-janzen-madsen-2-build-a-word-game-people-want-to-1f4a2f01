// Spellbound's tuning: board size, clock, goal, letter values and the spells.
// One file, one job: every number the rules use lives here, so a tweak is one edit.
export const GRID = 6;
export const GAME_SECONDS = 120;
export const GOAL_SCORE = 150;
export const MIN_WORD = 3;
export const BEST_KEY = 'spellbound-best-score';

/** Letter values, Scrabble-flavoured: common letters cheap, rare letters pay. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Rare letters that trigger the Rare Rune spell. */
export const RARE_LETTERS = new Set(['Q', 'Z', 'X', 'J']);

/** Board fill: how often each letter appears, roughly English frequency. */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUVVWWXYYZ';

/** Canvas is drawn at this size and scaled to the window. */
export const VIEW_W = 1280;
export const VIEW_H = 720;

/** The board's rectangle in view coordinates. */
export const BOARD = { x: 56, y: 118, cell: 88, gap: 8 };

/** The side panel's rectangle in view coordinates. */
export const PANEL = { x: 852, y: 96, w: 372, h: 528 };

/** Spells, in the priority order world.js checks them: the first match casts. */
export const SPELLS = [
  {
    id: 'echo',
    name: 'ECHO',
    test: (word) => word.length >= 4 && word === [...word].reverse().join(''),
    blurb: 'a palindrome — score doubled!',
    bonus: 0,
    color: '#e879f9',
  },
  {
    id: 'storm',
    name: 'STORM SURGE',
    test: (word) => word.endsWith('ING'),
    blurb: 'ends in -ING — the board reshuffles!',
    bonus: 25,
    color: '#38bdf8',
  },
  {
    id: 'mirror',
    name: 'MIRROR',
    test: (word) => /(.)\1/.test(word),
    blurb: 'a double letter — the board flips!',
    bonus: 10,
    color: '#fbbf24',
  },
  {
    id: 'epic',
    name: 'EPIC',
    test: (word) => word.length >= 7,
    blurb: 'seven letters or more!',
    bonus: 50,
    color: '#fb7185',
  },
  {
    id: 'rare',
    name: 'RARE RUNE',
    test: (word) => [...word].some((ch) => RARE_LETTERS.has(ch)),
    blurb: 'a rare letter — Q, Z, X or J!',
    bonus: 30,
    color: '#a78bfa',
  },
  {
    id: 'vowel',
    name: 'VOWEL VERSE',
    test: (word) => 'AEIOU'.includes(word[0]),
    blurb: 'starts with a vowel — +5 seconds!',
    bonus: 0,
    color: '#4ade80',
  },
];
