// fight-logic.js — the moment-to-moment game: charging a cast, the bobber's
// flight, nibbles and the bite, and the reel fight where reading the fish
// (surge vs rest) matters more than mashing. Each update returns sound-event
// names for main.js to play, keeping audio out of the rules.

import { gearTier, pickBitingFish, recordCatch, setMessage } from './game-state.js';
import { SURFACE_Y } from './scene-render.js';

export function spawnSplash(state, x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + Math.random() * 0.7);
    const speed = (60 + Math.random() * 150) * power;
    state.splash.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: 1.6 + Math.random() * 3, life: 0.55 + Math.random() * 0.4,
    });
  }
}

export function startCharge(state) {
  if (state.phase !== 'idle' && state.phase !== 'missed' && state.phase !== 'caught') return false;
  state.phase = 'charging';
  state.castPower = 0;
  state.castDirection = 1;
  state.hooked = null;
  state.lastCatch = null;
  return true;
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return null;
  const reach = gearTier(state, 'rod').reach;
  const distance = Math.max(0.08, state.castPower) * reach; // 0..1 of the cove
  const targetX = 452 + distance * 612;
  state.phase = 'casting';
  state.bobber = { x: 374, y: 178, fromX: 374, fromY: 178, toX: targetX, t: 0, distance };
  setMessage(state, distance > 0.75 ? 'A long cast into deep water…' : 'The bobber settles. Now we wait.', 2.6);
  return 'cast';
}

function landBobber(state) {
  const lure = gearTier(state, 'lure');
  state.phase = 'waiting';
  state.bobber.y = SURFACE_Y;
  state.bobber.landedAt = state.clock;
  state.hooked = pickBitingFish(state, state.bobber.distance);
  state.biteAt = (2.2 + Math.random() * 3.6) / lure.biteSpeed;
  state.nibbleAt = state.biteAt * (0.35 + Math.random() * 0.3);
  spawnSplash(state, state.bobber.x, SURFACE_Y, 14, 0.8);
  return 'plip';
}

export function hookAttempt(state) {
  if (state.phase === 'bite' && state.hooked) {
    const fish = state.hooked;
    state.phase = 'fight';
    state.fight = {
      distance: 34 + (state.bobber?.distance || 0.5) * 52,
      tension: 34,
      stamina: 40 + fish.kg * 6 * fish.species.fight,
      mode: 'rest',
      modeLeft: 1.4,
      fishX: state.bobber.x,
      fishY: SURFACE_Y + 120,
    };
    spawnSplash(state, state.bobber.x, SURFACE_Y, 30, 1.5);
    setMessage(state, `Hooked a ${fish.species.name}! Reel while it rests!`, 3.4);
    return 'hook';
  }
  if (state.phase === 'waiting') {
    state.phase = 'missed';
    setMessage(state, 'Too eager — that was only a nibble. The fish is gone.', 3.4);
    return 'miss';
  }
  return null;
}

function landFish(state) {
  const fish = state.hooked;
  recordCatch(state, fish);
  state.phase = 'caught';
  state.fight = null;
  spawnSplash(state, 392, SURFACE_Y, 36, 1.6);
  setMessage(state, `${fish.species.name}, ${fish.kg} kg — +${fish.coins} coins!`, 5);
  return 'catch';
}

function snapLine(state) {
  state.phase = 'missed';
  state.fight = null;
  setMessage(state, 'SNAP! The line gave out. Ease off during a surge next time.', 4);
  return 'snap';
}

function updateFight(state, dt, holding, events) {
  const f = state.fight;
  const fish = state.hooked;
  const rod = gearTier(state, 'rod');
  const cap = gearTier(state, 'line').tensionCap;

  f.modeLeft -= dt;
  if (f.modeLeft <= 0) {
    if (f.mode === 'rest') {
      f.mode = 'surge';
      f.modeLeft = (0.9 + Math.random() * 0.9) * (0.6 + fish.species.surge);
    } else {
      f.mode = 'rest';
      f.modeLeft = 1.1 + Math.random() * 1.3;
    }
  }

  if (holding) {
    events.push('reel');
    if (f.mode === 'rest') {
      const tired = f.stamina <= 0 ? 1.5 : 1;
      f.distance -= (10 + rod.reelSpeed * 8) * tired * dt;
      f.tension += 15 * dt;
      f.stamina -= (7 + rod.reelSpeed * 4) * dt;
    } else {
      // Reeling into a surge barely gains line and loads the rod fast.
      f.distance -= 2.2 * dt;
      f.tension += 58 * fish.species.fight * dt;
    }
  } else {
    f.tension -= 42 * dt;
    f.distance += (f.mode === 'surge' ? 6.5 : 1.4) * fish.species.fight * dt;
    if (f.mode === 'surge') f.stamina = Math.min(80, f.stamina + 2.5 * dt);
  }
  f.tension = Math.max(4, f.tension);
  f.distance = Math.min(96, f.distance);
  f.fishX = 372 + (f.distance / 100) * 580;
  f.fishY = SURFACE_Y + 118 + Math.sin(state.clock * 2.3) * 26 + (f.mode === 'surge' ? -22 : 12);

  if (f.tension >= cap) events.push(snapLine(state));
  else if (f.distance <= 2) events.push(landFish(state));
}

/** Advance the whole game by dt seconds. holding = reel/charge button down. */
export function updateGame(state, dt, holding) {
  const events = [];
  state.clock += dt;

  for (const p of state.splash) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
  }
  state.splash = state.splash.filter((p) => p.life > 0 && p.y < SURFACE_Y + 26);

  switch (state.phase) {
    case 'charging': {
      state.castPower += state.castDirection * dt * 0.85;
      if (state.castPower >= 1) { state.castPower = 1; state.castDirection = -1; }
      if (state.castPower <= 0) { state.castPower = 0; state.castDirection = 1; }
      break;
    }
    case 'casting': {
      const b = state.bobber;
      b.t += dt / 0.95;
      const t = Math.min(1, b.t);
      b.x = b.fromX + (b.toX - b.fromX) * t;
      b.y = b.fromY + (SURFACE_Y - b.fromY) * t - Math.sin(t * Math.PI) * 150;
      if (b.t >= 1) events.push(landBobber(state));
      break;
    }
    case 'waiting': {
      state.biteAt -= dt;
      state.nibbleAt -= dt;
      if (state.nibbleAt <= 0 && state.biteAt > 0.7) {
        events.push('nibble');
        spawnSplash(state, state.bobber.x, SURFACE_Y, 5, 0.45);
        state.nibbleAt = 0.9 + Math.random() * 1.4;
      }
      if (state.biteAt <= 0) {
        state.phase = 'bite';
        state.biteWindow = 0.95 + gearTier(state, 'lure').biteSpeed * 0.12;
        spawnSplash(state, state.bobber.x, SURFACE_Y, 26, 1.3);
        setMessage(state, 'BITE! Press SPACE to hook it!', 2);
        events.push('bite');
      }
      break;
    }
    case 'bite': {
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) {
        state.phase = 'missed';
        setMessage(state, 'It spat the hook… a heartbeat too slow.', 3.4);
        events.push('miss');
      }
      break;
    }
    case 'fight':
      updateFight(state, dt, holding, events);
      break;
    default:
      break;
  }
  return events;
}

/** Buy the next tier of a gear track if the pocket allows. Returns event name. */
export function buyGear(state, trackId, track) {
  const next = track.tiers[state.gear[trackId] + 1];
  if (!next) return 'deny';
  if (state.coins < next.cost) {
    setMessage(state, `Not enough coins — the ${next.name} costs ${next.cost}.`, 3);
    return 'deny';
  }
  state.coins -= next.cost;
  state.gear[trackId] += 1;
  setMessage(state, `${next.name} equipped! ${next.note}`, 3.6);
  return 'buy';
}
