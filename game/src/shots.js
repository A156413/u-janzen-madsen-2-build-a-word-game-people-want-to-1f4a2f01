// The screenshot scenes behind ?shot=start|play|spell|end. Each one plays the real
// rules forward from a fresh board for a fixed setup, so the frame is what a real
// game looks like at that point and the same seed always gives the same frame.
import { spellFor } from './world.js';
import { WORDS_SORTED, findWordPath } from './words.js';

/** The first word on this board that casts a spell (or any word, as a fallback).
 * Prefers a longer spell word, so the staged frame shows the magic, not a
 * three-letter filler. */
function findSpellWord(world) {
  let any = null;
  let shortSpell = null;
  for (const word of WORDS_SORTED) {
    if (word.length < 4) continue;
    const path = findWordPath(world.letters, word);
    if (!path) continue;
    if (!any) any = { word, path };
    const spell = spellFor(word);
    if (!spell) continue;
    if (word.length >= 5) return { word, path };
    if (!shortSpell) shortSpell = { word, path };
  }
  return shortSpell ?? any;
}

function baseUi(overrides) {
  return {
    hover: null,
    help: false,
    muted: false,
    submitButton: null,
    clearButton: null,
    ...overrides,
  };
}

/** A history entry for `word`, scored by the real rules — never hand-written. */
function historyEntry(world, word) {
  const { points, spell } = world.scoreOf(word);
  return { word, spell: spell ? spell.name : null, points };
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    // A fresh board under the title card: the rules, the spells and the goal,
    // all on screen before the first word.
    return { ui: baseUi({}), time: 800 };
  }
  if (name === 'play') {
    // Mid-game: 64 points, 83 seconds left, three words in the history, and a
    // spell word half-spelled on the board, its path lit up gold.
    world.start();
    world.score = 64;
    world.timeLeft = 83;
    world.history = ['CASTLE', 'RIVER', 'MOON'].map((w) => historyEntry(world, w));
    world.wordsPlayed = 3;
    const found = findSpellWord(world);
    if (found) {
      for (const { col, row } of found.path) world.select(col, row);
      world.showMessage(`"${found.word}" is on the board — submit it to cast ${spellFor(found.word)?.name ?? 'a spell'}!`);
    } else {
      world.showMessage('Drag across touching letters to spell a word!');
    }
    return { ui: baseUi({}), time: 800 };
  }
  if (name === 'spell') {
    // The ECHO moment: LEVEL is planted on the top row, spelled through the
    // real rules, and the palindrome doubles its score — the banner stays up.
    world.start();
    world.score = 96;
    world.timeLeft = 71;
    world.history = ['GARDEN', 'WATER'].map((w) => historyEntry(world, w));
    world.wordsPlayed = 2;
    const path = [
      { col: 0, row: 0 }, { col: 1, row: 0 }, { col: 2, row: 0 },
      { col: 3, row: 0 }, { col: 4, row: 0 },
    ];
    world.plantWord('LEVEL', path);
    for (const { col, row } of path) world.select(col, row);
    const result = world.submit();
    if (result && world.banner) world.banner.until = 1e12;
    world.showMessage('LEVEL is a palindrome — ECHO doubled it!');
    return { ui: baseUi({}), time: 800 };
  }
  // end: the winning frame. The score sits at 148, STAR is planted on the
  // board, and spelling it through the real rules crosses the 150 goal.
  world.start();
  world.score = 148;
  world.timeLeft = 4;
  world.history = ['SILVER', 'CASTLE', 'LEVEL', 'RIVER', 'MOON'].map((w) => historyEntry(world, w));
  world.wordsPlayed = 5;
  const path = [
    { col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 }, { col: 4, row: 2 },
  ];
  world.plantWord('STAR', path);
  for (const { col, row } of path) world.select(col, row);
  world.submit();
  return { ui: baseUi({}), time: 800 };
}
