// main.js — Lantern Tide's entry point: builds the day's state, wires input
// intentions to the fight rules, plays the sounds those rules ask for, and
// runs the render loop. A ?scene=cover|fight|catch|ledger query poses a real
// game state and freezes it, so the maker can photograph the game itself.

import { GEAR_TRACKS, SPOTS, TIMES } from './species-catalog.js';
import { createDayState, poseDemoScene, setMessage } from './game-state.js';
import { buyGear, hookAttempt, releaseCast, startCharge, updateGame } from './fight-logic.js';
import { drawScene } from './scene-render.js';
import { drawHud } from './hud-panels.js';
import { bindInput } from './input-controls.js';
import {
  ensureAudio, playBiteAlarm, playBobberPlip, playBuyThunk, playCastWhoosh,
  playCatchFanfare, playCoinChime, playDenyBuzz, playHookSet, playLineSnap,
  playNibbleTick, playReelClick,
} from './audio-synth.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const state = createDayState();

const sceneParam = new URLSearchParams(window.location.search).get('scene');
if (sceneParam) poseDemoScene(state, sceneParam);

let lastReelClick = 0;
function playEvent(name) {
  if (name === 'cast') playCastWhoosh();
  else if (name === 'plip') playBobberPlip();
  else if (name === 'nibble') playNibbleTick();
  else if (name === 'bite') playBiteAlarm();
  else if (name === 'hook') playHookSet();
  else if (name === 'catch') { playCatchFanfare(); setTimeout(playCoinChime, 420); }
  else if (name === 'snap') playLineSnap();
  else if (name === 'buy') playBuyThunk();
  else if (name === 'deny') playDenyBuzz();
  else if (name === 'reel' && state.clock - lastReelClick > 0.09) {
    lastReelClick = state.clock;
    playReelClick();
  }
}

function canChangeVenue() {
  return ['idle', 'missed', 'caught'].includes(state.phase) && !state.overlay;
}

const handlers = {
  onPress() {
    ensureAudio();
    if (state.paused || state.overlay) return;
    if (state.phase === 'bite' || state.phase === 'waiting') {
      const event = hookAttempt(state);
      if (event) playEvent(event);
    } else {
      startCharge(state);
    }
  },
  onRelease() {
    if (state.phase === 'charging') {
      const event = releaseCast(state);
      if (event) playEvent(event);
    }
  },
  onSpot(index) {
    if (!canChangeVenue() || index === state.spotIndex) return;
    state.spotIndex = index;
    state.phase = 'idle';
    state.bobber = null;
    state.hooked = null;
    setMessage(state, `${SPOTS[index].name} — ${SPOTS[index].blurb}`, 3.6);
  },
  onTime(index) {
    if (!canChangeVenue() || index === state.timeIndex) return;
    state.timeIndex = index;
    state.phase = 'idle';
    state.bobber = null;
    state.hooked = null;
    setMessage(state, `${TIMES[index].name} — ${TIMES[index].blurb}`, 3.6);
  },
  onCycleTime() { handlers.onTime((state.timeIndex + 1) % TIMES.length); },
  onToggleLedger() {
    ensureAudio();
    state.overlay = state.overlay === 'ledger' ? null : 'ledger';
  },
  onToggleHelp() {
    state.overlay = state.overlay === 'help' ? null : 'help';
  },
  onPause() { state.paused = !state.paused; },
  onCloseOverlay() { state.overlay = null; },
  onBuy(trackId) {
    ensureAudio();
    const track = GEAR_TRACKS.find((t) => t.id === trackId);
    if (track) playEvent(buyGear(state, trackId, track));
  },
};

const input = bindInput(canvas, state, handlers);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (state.demo) {
    state.clock += dt * 0.25; // posed for a photograph: shimmer, don't play
  } else if (state.paused || state.overlay) {
    state.clock += dt; // water keeps moving; timers wait
  } else {
    for (const event of updateGame(state, dt, input.holding)) playEvent(event);
  }
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
