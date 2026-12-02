// Spellbound's controls: mouse drag across the tiles, click the panel buttons,
// and the keyboard (Enter submit, Backspace undo, Esc clear, H help, M mute,
// R restart). Pointer coordinates are mapped back into the 1280x720 view.
import { BOARD, GRID, VIEW_H, VIEW_W } from './config.js';

function toView(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function cellAt(x, y) {
  const col = Math.floor((x - BOARD.x) / (BOARD.cell + BOARD.gap));
  const row = Math.floor((y - BOARD.y) / (BOARD.cell + BOARD.gap));
  if (col < 0 || row < 0 || col >= GRID || row >= GRID) return null;
  const withinX = x - BOARD.x - col * (BOARD.cell + BOARD.gap);
  const withinY = y - BOARD.y - row * (BOARD.cell + BOARD.gap);
  if (withinX > BOARD.cell || withinY > BOARD.cell) return null;
  return { col, row };
}

function inside(point, rect) {
  return !!rect && point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function createInput(canvas, handlers, ui) {
  let dragging = false;

  function pointerCell(event) {
    const point = toView(canvas, event.clientX, event.clientY);
    return { point, cell: cellAt(point.x, point.y) };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const { point, cell } = pointerCell(event);
    if (inside(point, ui.submitButton)) { handlers.onSubmit(); return; }
    if (inside(point, ui.clearButton)) { handlers.onClear(); return; }
    if (cell) {
      dragging = true;
      handlers.onSelect(cell.col, cell.row);
    } else {
      handlers.onBackgroundClick();
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const { cell } = pointerCell(event);
    ui.hover = cell;
    if (dragging && cell) handlers.onSelect(cell.col, cell.row);
  });

  window.addEventListener('pointerup', () => {
    dragging = false;
  });

  canvas.addEventListener('pointerleave', () => {
    ui.hover = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.key) {
      case 'Enter': handlers.onEnter(); break;
      case 'Backspace': handlers.onUndo(); event.preventDefault(); break;
      case 'Escape': handlers.onClear(); break;
      case 'h': case 'H': handlers.onHelp(); break;
      case 'm': case 'M': handlers.onMute(); break;
      case 'r': case 'R': handlers.onRestart(); break;
      default: break;
    }
  });
}
