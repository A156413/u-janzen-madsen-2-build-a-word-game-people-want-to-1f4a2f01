// Spellbound's painter: everything the player sees, drawn on one canvas at
// 1280x720 and scaled to the window. The board, the panel, the spell banner,
// the title and end overlays — all of it is drawn here, from world state alone.
import { BOARD, GAME_SECONDS, GOAL_SCORE, GRID, PANEL, RARE_LETTERS, SPELLS, VIEW_H, VIEW_W } from './config.js';
import { LETTER_VALUES } from './config.js';
import { STATUS_OVER, STATUS_PLAYING, STATUS_TITLE } from './world.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `500 ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  }

  function drawTile(world, col, row, now, ui) {
    const x = BOARD.x + col * (BOARD.cell + BOARD.gap);
    const y = BOARD.y + row * (BOARD.cell + BOARD.gap);
    const letter = world.letters[row][col];
    const isSelected = world.selected.some((c) => c.col === col && c.row === row);
    const isHover = ui.hover && ui.hover.col === col && ui.hover.row === row;
    const spawned = world.spawnedAt.get(`${col},${row}`);
    let scale = 1;
    if (spawned !== undefined) {
      const age = now - spawned;
      if (age < 220) scale = 0.6 + 0.4 * (age / 220);
    }
    const cx = x + BOARD.cell / 2;
    const cy = y + BOARD.cell / 2;
    const size = BOARD.cell * scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-BOARD.cell / 2, -BOARD.cell / 2);
    roundRect(ctx, 0, 0, BOARD.cell, BOARD.cell, 14);
    if (isSelected) {
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (RARE_LETTERS.has(letter)) {
      ctx.fillStyle = '#3b2a63';
      ctx.fill();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (isHover) {
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    text(ctx, letter, BOARD.cell / 2, BOARD.cell / 2 + 15, 40, isSelected ? '#fef3c7' : '#f1f5f9', 800, 'center');
    text(ctx, String(LETTER_VALUES[letter] ?? 1), BOARD.cell - 12, BOARD.cell - 10, 13, isSelected ? '#fde68a' : '#94a3b8', 700, 'right');
    if (RARE_LETTERS.has(letter)) text(ctx, '✦', 12, 20, 13, '#c4b5fd', 700, 'left');
    ctx.restore();
    return { x, y };
  }

  function drawSelectionPath(world) {
    if (world.selected.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    world.selected.forEach(({ col, row }, i) => {
      const c = world.cellCentre(col, row);
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  function drawBoard(world, now, ui) {
    ctx.save();
    if (now < world.shakeUntil) {
      const t = now % 60;
      ctx.translate(Math.sin(t * 0.6) * 5, 0);
    }
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) drawTile(world, col, row, now, ui);
    }
    drawSelectionPath(world);
    ctx.restore();
  }

  function drawBanner(world, now) {
    const banner = world.banner;
    if (!banner || now > banner.until) return;
    const w = 560;
    const h = 74;
    const x = BOARD.x + (GRID * (BOARD.cell + BOARD.gap) - BOARD.gap - w) / 2;
    const y = BOARD.y + 8;
    ctx.save();
    ctx.globalAlpha = 0.96;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = banner.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text(ctx, `✦ ${banner.spell} — ${banner.word}`, x + 18, y + 30, 22, banner.color, 800);
    text(ctx, `${banner.blurb}  +${banner.points} pts`, x + 18, y + 56, 15, '#e2e8f0', 500);
    ctx.restore();
  }

  function drawFloats(world, now) {
    for (const f of world.floats) {
      if (now > f.until) continue;
      const age = 1 - (f.until - now) / 1400;
      ctx.save();
      ctx.globalAlpha = 1 - age * 0.7;
      text(ctx, f.text, f.x, f.y - age * 44, 26, f.color, 800, 'center');
      ctx.restore();
    }
  }

  function drawPanel(world, now, ui) {
    const { x, y, w, h } = PANEL;
    roundRect(ctx, x, y, w, h, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let cy = y + 40;
    text(ctx, 'SCORE', x + 20, cy, 13, '#94a3b8', 700);
    text(ctx, String(world.score), x + w - 20, cy + 6, 34, '#fbbf24', 800, 'right');
    cy += 34;
    // Goal progress.
    roundRect(ctx, x + 20, cy, w - 40, 10, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    const goalFrac = Math.min(world.score / GOAL_SCORE, 1);
    if (goalFrac > 0) {
      roundRect(ctx, x + 20, cy, (w - 40) * goalFrac, 10, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
    }
    text(ctx, `Goal ${GOAL_SCORE} pts`, x + 20, cy + 28, 12, '#94a3b8', 600);
    cy += 48;
    // Timer.
    const secs = Math.ceil(world.timeLeft);
    const mins = Math.floor(secs / 60);
    const secStr = String(secs % 60).padStart(2, '0');
    const lowTime = world.timeLeft <= 20 && world.status === STATUS_PLAYING;
    text(ctx, 'TIME', x + 20, cy, 13, '#94a3b8', 700);
    text(ctx, `${mins}:${secStr}`, x + w - 20, cy + 2, 24, lowTime ? '#f87171' : '#e2e8f0', 800, 'right');
    cy += 22;
    roundRect(ctx, x + 20, cy, w - 40, 10, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    const timeFrac = Math.max(world.timeLeft / GAME_SECONDS, 0);
    roundRect(ctx, x + 20, cy, (w - 40) * timeFrac, 10, 5);
    ctx.fillStyle = lowTime ? '#ef4444' : '#38bdf8';
    ctx.fill();
    cy += 40;
    // Current word.
    const word = world.currentWord();
    text(ctx, 'YOUR WORD', x + 20, cy, 13, '#94a3b8', 700);
    cy += 30;
    if (word) {
      const valid = world.previewPoints() > 0;
      text(ctx, word, x + 20, cy, 30, valid ? '#fef3c7' : '#f87171', 800);
      const preview = world.previewPoints();
      if (preview > 0) text(ctx, `+${preview}`, x + w - 20, cy, 22, '#4ade80', 800, 'right');
      else if (word.length >= 3) text(ctx, 'not a word', x + w - 20, cy - 4, 14, '#f87171', 600, 'right');
    } else {
      text(ctx, 'drag across letters…', x + 20, cy, 18, '#475569', 500);
    }
    cy += 18;
    // Buttons.
    const btnY = cy;
    const btnH = 38;
    const submitW = 150;
    roundRect(ctx, x + 20, btnY, submitW, btnH, 9);
    ctx.fillStyle = word.length >= 3 ? '#15803d' : '#1e293b';
    ctx.fill();
    text(ctx, 'SUBMIT ⏎', x + 20 + submitW / 2, btnY + 25, 16, word.length >= 3 ? '#dcfce7' : '#64748b', 800, 'center');
    roundRect(ctx, x + 20 + submitW + 12, btnY, 96, btnH, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, 'CLEAR', x + 20 + submitW + 12 + 48, btnY + 25, 16, '#cbd5e1', 700, 'center');
    ui.submitButton = { x: x + 20, y: btnY, w: submitW, h: btnH };
    ui.clearButton = { x: x + 20 + submitW + 12, y: btnY, w: 96, h: btnH };
    cy = btnY + btnH + 26;
    // Spell legend.
    text(ctx, 'WORD MAGIC — every word casts a spell', x + 20, cy, 12, '#94a3b8', 700);
    cy += 20;
    for (const spell of SPELLS) {
      ctx.fillStyle = spell.color;
      ctx.beginPath();
      ctx.arc(x + 28, cy - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, spell.name, x + 40, cy, 13, '#e2e8f0', 700);
      const trigger = {
        echo: 'palindrome (LEVEL)',
        storm: 'ends in -ING',
        mirror: 'double letter (LETTER)',
        epic: '7+ letters',
        rare: 'has Q, Z, X or J',
        vowel: 'starts with a vowel',
      }[spell.id];
      text(ctx, trigger, x + w - 20, cy, 12, '#94a3b8', 500, 'right');
      cy += 19;
    }
    cy += 8;
    // Word history.
    text(ctx, 'WORDS PLAYED', x + 20, cy, 12, '#94a3b8', 700);
    cy += 20;
    if (world.history.length === 0) {
      text(ctx, 'No words yet — your spells land here.', x + 20, cy, 13, '#475569', 500);
    } else {
      for (const entry of world.history) {
        text(ctx, entry.word, x + 20, cy, 15, '#f1f5f9', 700);
        if (entry.spell) text(ctx, entry.spell, x + 150, cy, 12, '#fbbf24', 700);
        text(ctx, `+${entry.points}`, x + w - 20, cy, 14, '#e2e8f0', 700, 'right');
        cy += 20;
      }
    }
  }

  function drawHeader(world) {
    text(ctx, '✦ SPELLBOUND', 56, 52, 34, '#fbbf24', 800);
    text(ctx, 'the word game where your words cast spells', 392, 50, 16, '#94a3b8', 500);
    text(ctx, `Best ${world.best}`, 1224, 50, 15, '#94a3b8', 600, 'right');
    if (world.message && world.now < world.messageUntil) {
      text(ctx, world.message, 56, 100, 16, '#e2e8f0', 500);
    }
  }

  function drawFooter() {
    text(ctx, 'Drag letters to spell · Enter submit · Backspace undo · Esc clear · H help · M mute · R restart', 56, 708, 13, '#475569', 500);
  }

  function drawTitleOverlay(world) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 240;
    const y = 56;
    const w = 800;
    const h = 608;
    roundRect(ctx, x, y, w, h, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
    let cy = y + 62;
    text(ctx, '✦ SPELLBOUND', x + w / 2, cy, 46, '#fbbf24', 800, 'center');
    cy += 34;
    text(ctx, 'The word game where your words cast spells.', x + w / 2, cy, 18, '#e2e8f0', 500, 'center');
    cy += 44;
    cy = wrapText(ctx, 'Drag across touching letters to spell a word (3+ letters), then submit it. The word itself casts a spell — its shape decides the magic. Reach 150 points before the 2-minute sand runs out.', x + 48, cy, w - 96, 16, '#cbd5e1', 23) + 6;
    text(ctx, 'WORD MAGIC', x + 48, cy, 14, '#94a3b8', 700);
    cy += 24;
    const spellLines = [
      ['ECHO', 'a palindrome, like LEVEL — score ×2', '#e879f9'],
      ['STORM SURGE', 'ends in -ING — the board reshuffles, +25', '#38bdf8'],
      ['MIRROR', 'a double letter, like LETTER — board flips, +10', '#fbbf24'],
      ['EPIC', 'seven letters or more — +50', '#fb7185'],
      ['RARE RUNE', 'has Q, Z, X or J — +30', '#a78bfa'],
      ['VOWEL VERSE', 'starts with a vowel — +5 seconds', '#4ade80'],
    ];
    for (const [name, blurb, color] of spellLines) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 56, cy - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, name, x + 72, cy, 16, '#f1f5f9', 800);
      text(ctx, blurb, x + 250, cy, 15, '#94a3b8', 500);
      cy += 27;
    }
    cy += 10;
    text(ctx, 'CONTROLS', x + 48, cy, 14, '#94a3b8', 700);
    cy += 24;
    cy = wrapText(ctx, 'Mouse: drag across letters · Enter: submit · Backspace: undo a letter · Esc: clear the word · H: this help · M: mute · R: restart. Rare letters (Q, Z, X, J) glow purple and pay double-digit points.', x + 48, cy, w - 96, 15, '#cbd5e1', 22);
    cy += 14;
    text(ctx, 'Click or press Enter to play', x + w / 2, cy + 8, 18, '#fbbf24', 800, 'center');
    ctx.restore();
  }

  function drawEndOverlay(world) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 340;
    const y = 150;
    const w = 600;
    const h = 400;
    roundRect(ctx, x, y, w, h, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = world.won ? '#fbbf24' : '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();
    let cy = y + 70;
    text(ctx, world.won ? '✦ SPELLBOUND! ✦' : "TIME'S UP", x + w / 2, cy, 40, world.won ? '#fbbf24' : '#e2e8f0', 800, 'center');
    cy += 36;
    text(ctx, world.won ? 'You reached the goal — a true word wizard.' : 'The sand ran out before the goal.', x + w / 2, cy, 16, '#94a3b8', 500, 'center');
    cy += 62;
    text(ctx, 'FINAL SCORE', x + w / 2, cy, 13, '#94a3b8', 700, 'center');
    cy += 52;
    text(ctx, String(world.score), x + w / 2, cy, 56, '#fbbf24', 800, 'center');
    cy += 40;
    text(ctx, `Goal ${GOAL_SCORE}  ·  Words played ${world.wordsPlayed}  ·  Best ${Math.max(world.best, world.score)}`, x + w / 2, cy, 15, '#cbd5e1', 600, 'center');
    cy += 44;
    if (world.history.length > 0) {
      const bestWord = [...world.history].sort((a, b) => b.points - a.points)[0];
      text(ctx, `Best word: ${bestWord.word}  (+${bestWord.points}${bestWord.spell ? `, ${bestWord.spell}` : ''})`, x + w / 2, cy, 15, '#e2e8f0', 600, 'center');
      cy += 30;
    }
    text(ctx, 'Press R to play again', x + w / 2, cy + 14, 17, '#fbbf24', 800, 'center');
    ctx.restore();
  }

  function render(world, ui, now) {
    world.now = now;
    fitCanvas();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Faint background sparkle: deterministic dots from the seed positions.
    ctx.save();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
    for (let i = 0; i < 40; i += 1) {
      const px = (i * 317) % VIEW_W;
      const py = (i * 173) % VIEW_H;
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawHeader(world);
    drawBoard(world, now, ui);
    drawBanner(world, now);
    drawFloats(world, now);
    drawPanel(world, now, ui);
    drawFooter();
    if (world.status === STATUS_TITLE || ui.help) drawTitleOverlay(world);
    if (world.status === STATUS_OVER) drawEndOverlay(world);
  }

  return { render, fitCanvas };
}
