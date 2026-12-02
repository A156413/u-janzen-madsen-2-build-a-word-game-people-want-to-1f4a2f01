// Spellbound's rules: the board, the selection, the scoring and the spells.
// Pure state, no DOM: main.js drives it, render.js paints it, shots.js stages it.
import {
  BOARD, GAME_SECONDS, GOAL_SCORE, GRID, LETTER_BAG, LETTER_VALUES,
  MIN_WORD, SPELLS,
} from './config.js';
import { isWord } from './words.js';
import { pick } from './random.js';

/** The directions a selection may step: all eight neighbours. */
const NEIGHBOURS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

export const STATUS_TITLE = 'title';
export const STATUS_PLAYING = 'playing';
export const STATUS_OVER = 'over';

/** A fresh board: every cell a random letter from the bag. */
function freshLetters(random) {
  const letters = [];
  for (let row = 0; row < GRID; row += 1) {
    const line = [];
    for (let col = 0; col < GRID; col += 1) line.push(pick(random, LETTER_BAG));
    letters.push(line);
  }
  return letters;
}

/** The spell a word casts, if any: the first SPELLS entry whose test matches. */
export function spellFor(word) {
  return SPELLS.find((spell) => spell.test(word)) ?? null;
}

/** The word's base points before any spell: letter values plus a length bonus. */
export function basePoints(word) {
  let points = 0;
  for (const ch of word) points += LETTER_VALUES[ch] ?? 1;
  if (word.length >= 5) points += 5;
  if (word.length >= 7) points += 10;
  return points;
}

export function createWorld(random) {
  const world = {
    random,
    status: STATUS_TITLE,
    letters: freshLetters(random),
    /** Cells filled this frame, for the spawn pop: key "col,row" -> time. */
    spawnedAt: new Map(),
    selected: [],
    score: 0,
    best: 0,
    timeLeft: GAME_SECONDS,
    wordsPlayed: 0,
    history: [],
    banner: null,
    message: '',
    messageUntil: 0,
    won: false,
    /** Floating "+N" popups: {x, y, text, color, until}. */
    floats: [],
    /** Milliseconds the board shakes for (a rejected word). */
    shakeUntil: 0,
    now: 0,
  };

  /** Deal a new board and clear the round. */
  function reset() {
    world.letters = freshLetters(random);
    world.spawnedAt = new Map();
    world.selected = [];
    world.score = 0;
    world.timeLeft = GAME_SECONDS;
    world.wordsPlayed = 0;
    world.history = [];
    world.banner = null;
    world.message = '';
    world.floats = [];
    world.shakeUntil = 0;
    world.won = false;
    world.status = STATUS_TITLE;
  }

  /** The word the current selection spells, or ''. */
  function currentWord() {
    return world.selected.map(({ col, row }) => world.letters[row][col]).join('');
  }

  /** The points the current selection would score, spell included. */
  function previewPoints() {
    const word = currentWord();
    if (word.length < MIN_WORD || !isWord(word)) return 0;
    return scoreOf(word).points;
  }

  /** The full score of a word: base points, the spell, and its bonus. */
  function scoreOf(word) {
    const spell = spellFor(word);
    let points = basePoints(word);
    if (spell) points += spell.bonus;
    if (spell && spell.id === 'echo') points *= 2;
    return { points, spell };
  }

  function showMessage(text, ms = 2600) {
    world.message = text;
    world.messageUntil = world.now + ms;
  }

  function showBanner(spell, word, points) {
    world.banner = {
      spell: spell ? spell.name : 'PLAIN CAST',
      blurb: spell ? spell.blurb : 'a plain word — no spell this time.',
      word,
      points,
      color: spell ? spell.color : '#e2e8f0',
      until: world.now + 3200,
    };
  }

  function addFloat(x, y, text, color) {
    world.floats.push({ x, y, text, color, until: world.now + 1400 });
  }

  /** Refill the given cells with new letters, marking them as freshly spawned. */
  function refillCells(cells) {
    for (const { col, row } of cells) {
      world.letters[row][col] = pick(random, LETTER_BAG);
      world.spawnedAt.set(`${col},${row}`, world.now);
    }
  }

  /** Reshuffle every letter on the board (the STORM spell). */
  function reshuffle() {
    const flat = world.letters.flat();
    for (let i = flat.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [flat[i], flat[j]] = [flat[j], flat[i]];
    }
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        world.letters[row][col] = flat[row * GRID + col];
        world.spawnedAt.set(`${col},${row}`, world.now);
      }
    }
  }

  /** Flip the board left-to-right (the MIRROR spell). */
  function mirrorFlip() {
    for (let row = 0; row < GRID; row += 1) world.letters[row].reverse();
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) world.spawnedAt.set(`${col},${row}`, world.now);
    }
  }

  function cellCentre(col, row) {
    return {
      x: BOARD.x + col * (BOARD.cell + BOARD.gap) + BOARD.cell / 2,
      y: BOARD.y + row * (BOARD.cell + BOARD.gap) + BOARD.cell / 2,
    };
  }

  /** Can this cell extend the selection? First pick is free; later ones must be
   * adjacent to the last pick and not already picked. */
  function canSelect(col, row) {
    if (world.status !== STATUS_PLAYING) return false;
    if (world.selected.some((c) => c.col === col && c.row === row)) return false;
    if (world.selected.length === 0) return true;
    const last = world.selected[world.selected.length - 1];
    return NEIGHBOURS.some(([dc, dr]) => last.col + dc === col && last.row + dr === row);
  }

  /** Pick a cell into the selection; returns 'select' or null. */
  function select(col, row) {
    if (!canSelect(col, row)) return null;
    world.selected.push({ col, row });
    return 'select';
  }

  /** Undo the last pick; returns 'undo' or null. */
  function undo() {
    if (world.selected.length === 0) return null;
    world.selected.pop();
    return 'undo';
  }

  /** Clear the whole selection; returns 'clear' or null. */
  function clearSelection() {
    if (world.selected.length === 0) return null;
    world.selected = [];
    return 'clear';
  }

  /**
   * Submit the current selection as a word. Returns an event name for the sound
   * ('word', 'spell', 'reject', 'win') plus what happened, or null when there is
   * nothing to submit. A valid word scores, casts its spell, refills its tiles
   * and lands in the history; an invalid one shakes the board and says why.
   */
  function submit() {
    const word = currentWord();
    if (word.length === 0) return null;
    const cells = [...world.selected];
    world.selected = [];
    if (word.length < MIN_WORD) {
      world.shakeUntil = world.now + 350;
      showMessage(`"${word}" is too short — words need ${MIN_WORD} letters or more.`);
      return { event: 'reject', word, reason: 'short' };
    }
    if (!isWord(word)) {
      world.shakeUntil = world.now + 350;
      showMessage(`"${word}" is not in the word list — try another path.`);
      return { event: 'reject', word, reason: 'unknown' };
    }
    const { points, spell } = scoreOf(word);
    world.score += points;
    world.wordsPlayed += 1;
    world.history.unshift({ word, spell: spell ? spell.name : null, points });
    if (world.history.length > 6) world.history.length = 6;
    showBanner(spell, word, points);
    const last = cells[cells.length - 1];
    const at = cellCentre(last.col, last.row);
    addFloat(at.x, at.y - 20, `+${points}`, spell ? spell.color : '#fbbf24');
    refillCells(cells);
    if (spell && spell.id === 'storm') reshuffle();
    if (spell && spell.id === 'mirror') mirrorFlip();
    if (spell && spell.id === 'vowel') {
      world.timeLeft = Math.min(world.timeLeft + 5, GAME_SECONDS);
      showMessage('Vowel Verse: +5 seconds on the clock!');
    }
    if (world.score >= GOAL_SCORE) {
      world.won = true;
      world.status = STATUS_OVER;
      return { event: 'win', word, points, spell };
    }
    return { event: spell ? 'spell' : 'word', word, points, spell };
  }

  /** Advance the clock by dt seconds; the game ends when it runs out. */
  function tick(dt) {
    if (world.status !== STATUS_PLAYING) return null;
    world.timeLeft -= dt;
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.status = STATUS_OVER;
      world.selected = [];
      return 'timeup';
    }
    return null;
  }

  /** Start a round from the title screen. */
  function start() {
    reset();
    world.status = STATUS_PLAYING;
    showMessage('Spell your first word — drag across the letters!');
  }

  /** Overwrite cells with a word's letters, for a staged screenshot scene. */
  function plantWord(word, path) {
    path.forEach(({ col, row }, i) => {
      world.letters[row][col] = word[i];
    });
  }

  Object.assign(world, {
    reset,
    currentWord,
    previewPoints,
    scoreOf,
    spellFor,
    showMessage,
    select,
    undo,
    clearSelection,
    submit,
    tick,
    start,
    plantWord,
    cellCentre,
  });
  return world;
}
