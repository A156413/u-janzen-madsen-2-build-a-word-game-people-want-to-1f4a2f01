// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// three screens: title, play and over.
//
// ?seed=N fixes the board's letters. ?shot=start|play|spell|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice at a fixed time
// and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, STATUS_OVER, STATUS_PLAYING, STATUS_TITLE } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const ui = { hover: null, help: false, muted: false, submitButton: null, clearButton: null };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

world.best = readBest();

function announce() {
  const word = world.currentWord();
  status.textContent = world.status === STATUS_TITLE
    ? 'Spellbound: the word game where your words cast spells. Press Enter to play.'
    : world.status === STATUS_OVER
      ? `${world.won ? 'You won' : "Time's up"} with ${world.score} points. Press R to play again.`
      : `${world.score} points, ${Math.ceil(world.timeLeft)} seconds left${word ? `, spelling ${word}` : ''}.`;
}

function finishGame(event) {
  if (world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  if (event === 'win') audio.win();
  else audio.timeup();
  announce();
}

function handleSubmitResult(result) {
  if (!result) return;
  if (result.event === 'reject') audio.reject();
  else if (result.event === 'word') audio.word();
  else if (result.event === 'spell') audio.spell();
  else if (result.event === 'win') finishGame('win');
  announce();
}

const handlers = {
  onSelect(col, row) {
    if (world.status !== STATUS_PLAYING) return;
    if (world.select(col, row)) audio.select();
  },
  onSubmit() {
    if (world.status === STATUS_TITLE) { world.start(); announce(); return; }
    if (world.status !== STATUS_PLAYING) return;
    handleSubmitResult(world.submit());
  },
  onUndo() {
    if (world.status === STATUS_PLAYING && world.undo()) audio.undo();
  },
  onClear() {
    if (world.status === STATUS_PLAYING && world.clearSelection()) audio.undo();
  },
  onEnter() {
    if (world.status === STATUS_TITLE) { world.start(); announce(); return; }
    if (world.status === STATUS_PLAYING) handleSubmitResult(world.submit());
    else if (world.status === STATUS_OVER) { world.start(); announce(); }
  },
  onBackgroundClick() {
    if (world.status === STATUS_TITLE) { world.start(); announce(); }
  },
  onHelp() {
    if (world.status === STATUS_OVER) return;
    ui.help = !ui.help;
  },
  onMute() {
    ui.muted = audio.toggleMute();
  },
  onRestart() {
    ui.help = false;
    world.start();
    announce();
  },
};

createInput(canvas, handlers, ui);

if (shot) {
  // A staged scene: paint it twice at a fixed time and signal the screenshot.
  const staged = stageShot(shot, world);
  world.best = 0;
  renderer.render(world, staged.ui, staged.time);
  renderer.render(world, staged.ui, staged.time);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let lastWholeSecond = Math.ceil(world.timeLeft);
  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (world.status === STATUS_PLAYING && !ui.help) {
      const event = world.tick(dt);
      const whole = Math.ceil(world.timeLeft);
      if (whole !== lastWholeSecond) {
        lastWholeSecond = whole;
        if (whole <= 10 && whole > 0) audio.tick();
      }
      if (event === 'timeup') finishGame('timeup');
    }
    renderer.render(world, ui, now);
    requestAnimationFrame(frame);
  }
  announce();
  requestAnimationFrame(frame);
}
