// game-state.js — the whole mutable state of a day's fishing, plus the rules
// that turn a cast (spot + hour + distance + lure) into a fish that might bite.

import { GEAR_TRACKS, SPECIES, SPOTS, TIMES, speciesById } from './species-catalog.js';

export const PHASES = ['idle', 'charging', 'casting', 'waiting', 'bite', 'fight', 'caught', 'missed'];

export function createDayState() {
  return {
    phase: 'idle',            // one of PHASES
    overlay: null,            // null | 'ledger' | 'help'
    paused: false,
    spotIndex: 2,             // Lighthouse Cove: the prettiest first cast
    timeIndex: 2,             // Dusk
    coins: 40,
    catches: 0,
    dayWorth: 0,              // coins earned from fish today (shop spend excluded)
    bestCatch: null,          // { speciesId, kg, coins }
    logbook: {},              // speciesId -> { count, bestKg }
    gear: { rod: 0, line: 0, lure: 0 },
    castPower: 0,             // 0..1 while charging
    castDirection: 1,
    bobber: null,             // { x, y, vx, vy, landedAt }
    biteAt: 0,                // seconds until the real bite
    biteWindow: 0,            // seconds left to hook once it bites
    nibbleAt: 0,
    hooked: null,             // the fish on the line: { species, kg, coins }
    fight: null,              // see fight-logic.js
    lastCatch: null,
    message: 'Hold SPACE (or mouse) to charge your cast, release to throw.',
    messageUntil: 0,
    clock: 0,                 // seconds of play, drives animation
    splash: [],               // short-lived splash particles
    demo: null,               // screenshot scene name, when posed via ?scene=
  };
}

export function currentSpot(state) { return SPOTS[state.spotIndex]; }
export function currentTime(state) { return TIMES[state.timeIndex]; }

export function gearTier(state, trackId) {
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  return track.tiers[state.gear[trackId]];
}

/**
 * Pick the fish that will bite this cast. Habitat weights come from the
 * catalog; casting far favours big deep-water species, and a better lure
 * multiplies the weight of anything Rare or better.
 */
export function pickBitingFish(state, castDistance, random = Math.random) {
  const spot = currentSpot(state).id;
  const time = currentTime(state).id;
  const lure = gearTier(state, 'lure');
  const weighted = [];
  let total = 0;
  for (const species of SPECIES) {
    let weight = (species.spots[spot] || 0) * (species.times[time] || 0);
    if (weight <= 0) continue;
    const deepBonus = 0.55 + castDistance * (species.maxKg > 4 ? 1.5 : 0.7);
    weight *= deepBonus;
    if (species.rarity !== 'Common' && species.rarity !== 'Uncommon') weight *= lure.rareBoost;
    weighted.push({ species, weight });
    total += weight;
  }
  let roll = random() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return rollFish(entry.species, random);
  }
  return rollFish(weighted[weighted.length - 1].species, random);
}

/** Roll one individual fish: weight skewed small, value from weight and rarity. */
export function rollFish(species, random = Math.random) {
  const skew = Math.pow(random(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * skew;
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg));
  return { species, kg: Math.round(kg * 10) / 10, coins };
}

/** Record a landed fish in the logbook, the counter and the day's worth. */
export function recordCatch(state, fish) {
  state.catches += 1;
  state.coins += fish.coins;
  state.dayWorth += fish.coins;
  const entry = state.logbook[fish.species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, fish.kg);
  state.logbook[fish.species.id] = entry;
  if (!state.bestCatch || fish.coins > state.bestCatch.coins) {
    state.bestCatch = { speciesId: fish.species.id, kg: fish.kg, coins: fish.coins };
  }
  state.lastCatch = fish;
}

export function speciesSeenCount(state) {
  return Object.keys(state.logbook).length;
}

export function setMessage(state, text, seconds = 4) {
  state.message = text;
  state.messageUntil = state.clock + seconds;
}

/**
 * Pose the game for a screenshot scene (?scene=cover|fight|catch|ledger).
 * These are real states the game itself can reach — a dusk bite at the cove,
 * a mid-fight surge, a landed snapper, an open tackle-and-logbook — frozen
 * mid-action so the maker can photograph them.
 */
export function poseDemoScene(state, scene) {
  state.demo = scene;
  state.coins = 186;
  state.catches = 7;
  state.dayWorth = 342;
  state.gear = { rod: 1, line: 1, lure: 1 };
  state.logbook = {
    shiner: { count: 2, bestKg: 0.5 }, perch: { count: 2, bestKg: 1.6 },
    snapper: { count: 1, bestKg: 3.4 }, mackerel: { count: 1, bestKg: 2.2 },
    lanternfish: { count: 1, bestKg: 2.8 },
  };
  state.bestCatch = { speciesId: 'lanternfish', kg: 2.8, coins: 266 };
  state.clock = 12.4;

  if (scene === 'cover') {
    state.spotIndex = 2; state.timeIndex = 2; // Lighthouse Cove at dusk
    state.phase = 'bite';
    state.bobber = { x: 905, y: 352, vx: 0, vy: 0, landedAt: 0 };
    state.hooked = { species: speciesById('tuna'), kg: 9.6, coins: 403 };
    state.biteWindow = 0.8;
    setMessage(state, 'BITE! Press SPACE to hook it!', 99);
  } else if (scene === 'fight') {
    state.spotIndex = 1; state.timeIndex = 1; // Coral Reef at noon
    state.phase = 'fight';
    state.bobber = { x: 830, y: 356, vx: 0, vy: 0, landedAt: 0 };
    state.hooked = { species: speciesById('snapper'), kg: 3.9, coins: 133 };
    state.fight = { distance: 46, tension: 74, stamina: 58, mode: 'surge', modeLeft: 1.1, fishX: 828, fishY: 512, leap: 0 };
    setMessage(state, 'It surges — ease off or the line snaps!', 99);
  } else if (scene === 'catch') {
    state.spotIndex = 0; state.timeIndex = 0; // Old Pier at dawn
    state.phase = 'caught';
    state.bobber = { x: 640, y: 350, vx: 0, vy: 0, landedAt: 0 };
    state.lastCatch = { species: speciesById('snapper'), kg: 3.4, coins: 116 };
    state.hooked = state.lastCatch;
    setMessage(state, 'Landed! Catch #8 counted in the logbook.', 99);
    state.catches = 8;
  } else if (scene === 'ledger') {
    state.spotIndex = 2; state.timeIndex = 3; // Lighthouse Cove at night
    state.coins = 312; // a good day: the next tier of tackle is in reach
    state.phase = 'idle';
    state.overlay = 'ledger';
    setMessage(state, 'Tackle shop and logbook — what the day was worth.', 99);
  }
  return state;
}
