// input-controls.js — keyboard and mouse, translated into game intentions.
// It owns no rules: main.js passes handlers in, this file only decides which
// intention a key press, click, hold or release means right now.

import { hitRegions } from './hud-panels.js';

/**
 * Bind input on the canvas. Handlers:
 *   onPress()        action button went down (charge / hook / reel)
 *   onRelease()      action button came up (cast / ease)
 *   onSpot(index)    1/2/3 or a spot pill
 *   onCycleTime()    T, or onTime(index) from an hour pill
 *   onToggleLedger() B or L    onToggleHelp() H    onPause() P
 *   onCloseOverlay() Esc or a close pill
 *   onBuy(trackId)   a shop buy button
 * Returns a live { holding } object the game loop reads each frame.
 */
export function bindInput(canvas, state, handlers) {
  const input = { holding: false };
  let pressFromPointer = false;

  function press() {
    if (input.holding) return;
    input.holding = true;
    handlers.onPress();
  }
  function release() {
    if (!input.holding) return;
    input.holding = false;
    handlers.onRelease();
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    const hit = hitRegions(state).find((r) =>
      point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
    if (hit) {
      routeRegion(hit.id, handlers);
      return;
    }
    if (state.overlay) return;
    pressFromPointer = true;
    press();
  });
  window.addEventListener('pointerup', () => {
    if (pressFromPointer) { pressFromPointer = false; release(); }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') { event.preventDefault(); if (!state.overlay) press(); }
    else if (key === '1' || key === '2' || key === '3') handlers.onSpot(Number(key) - 1);
    else if (key === 't') handlers.onCycleTime();
    else if (key === 'b' || key === 'l') handlers.onToggleLedger();
    else if (key === 'h') handlers.onToggleHelp();
    else if (key === 'p') handlers.onPause();
    else if (key === 'escape') handlers.onCloseOverlay();
    else if (key === 'arrowleft') handlers.onSpot((state.spotIndex + 2) % 3);
    else if (key === 'arrowright') handlers.onSpot((state.spotIndex + 1) % 3);
    else if (key === 'arrowup' || key === 'arrowdown') handlers.onCycleTime();
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') release();
  });

  return input;
}

function routeRegion(id, handlers) {
  if (id.startsWith('spot-')) handlers.onSpot(Number(id.slice(5)));
  else if (id.startsWith('time-')) handlers.onTime(Number(id.slice(5)));
  else if (id.startsWith('buy-')) handlers.onBuy(id.slice(4));
  else if (id === 'open-ledger') handlers.onToggleLedger();
  else if (id === 'open-help') handlers.onToggleHelp();
  else if (id === 'close-overlay') handlers.onCloseOverlay();
}
