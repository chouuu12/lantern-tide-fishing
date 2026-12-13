// hud-panels.js — everything drawn over the water: the top bar with spot and
// hour pickers, catch counter and coins, cast/tension meters, the catch card,
// the tackle-shop-and-logbook ledger, and the help overlay. It also reports
// the clickable regions so input-controls.js can route mouse clicks.

import { GEAR_TRACKS, RARITY_COLORS, SPECIES, SPOTS, TIMES } from './species-catalog.js';
import { currentSpot, currentTime, gearTier, speciesSeenCount } from './game-state.js';
import { drawFish } from './fish-art.js';
import { SURFACE_Y, W } from './scene-render.js';

const INK = '#f4ecd9';
const PANEL = 'rgba(10,26,42,0.82)';
const GOLD = '#f2b134';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,236,217,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function text(ctx, str, x, y, font, color = INK, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, w, h, label, active) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = active ? GOLD : 'rgba(244,236,217,0.14)';
  ctx.fill();
  if (!active) { ctx.strokeStyle = 'rgba(244,236,217,0.35)'; ctx.stroke(); }
  text(ctx, label, x + w / 2, y + h / 2 + 1, '700 15px Georgia, serif', active ? '#26303e' : INK, 'center');
}

/** Clickable regions for the current frame, in canvas coordinates. */
export function hitRegions(state) {
  const regions = [];
  if (state.overlay === 'ledger') {
    GEAR_TRACKS.forEach((track, i) => {
      regions.push({ id: `buy-${track.id}`, x: 470, y: 196 + i * 118, w: 150, h: 44 });
    });
    regions.push({ id: 'close-overlay', x: 1086, y: 86, w: 76, h: 36 });
    return regions;
  }
  if (state.overlay === 'help') {
    regions.push({ id: 'close-overlay', x: 980, y: 96, w: 76, h: 36 });
    return regions;
  }
  SPOTS.forEach((spot, i) => regions.push({ id: `spot-${i}`, x: 372 + i * 176, y: 20, w: 166, h: 34 }));
  TIMES.forEach((time, i) => regions.push({ id: `time-${i}`, x: 372 + i * 133, y: 60, w: 124, h: 30 }));
  regions.push({ id: 'open-ledger', x: 946, y: 18, w: 196, h: 38 });
  regions.push({ id: 'open-help', x: 1152, y: 18, w: 112, h: 38 });
  return regions;
}

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, 342, 84);
  text(ctx, '🏮 LANTERN TIDE', 30, 36, '700 27px Georgia, serif', GOLD);
  text(ctx, `🎣 Catches ${state.catches}    🪙 ${state.coins} coins`, 30, 66, '700 17px Georgia, serif');
  text(ctx, `Day's worth ${state.dayWorth} coins · ${speciesSeenCount(state)}/10 species`, 30, 86, '15px Georgia, serif', '#bcd3e2');

  panel(ctx, 362, 12, 538, 84);
  SPOTS.forEach((spot, i) => pill(ctx, 372 + i * 176, 20, 166, 34, `${i + 1} ${spot.name}`, i === state.spotIndex));
  TIMES.forEach((time, i) => pill(ctx, 372 + i * 133, 60, 124, 30, time.name, i === state.timeIndex));

  panel(ctx, 910, 12, 356, 84);
  pill(ctx, 946, 18, 196, 38, '🛒 Shop & Log (B)', false);
  pill(ctx, 1152, 18, 112, 38, '? Help (H)', false);
  const best = state.bestCatch
    ? `Best today: ${state.bestCatch.kg} kg · ${state.bestCatch.coins} coins`
    : 'Best today: nothing yet — cast!';
  text(ctx, best, 1088, 76, '15px Georgia, serif', '#bcd3e2', 'center');
}

function drawMessage(ctx, state) {
  if (!state.message || state.clock > state.messageUntil) return;
  ctx.font = '700 21px Georgia, serif';
  const w = Math.min(980, ctx.measureText(state.message).width + 52);
  panel(ctx, (W - w) / 2, 106, w, 42, 21);
  text(ctx, state.message, W / 2, 128, '700 21px Georgia, serif', INK, 'center');
}

function drawBottomHint(ctx, state) {
  const hints = {
    idle: 'Hold SPACE / mouse: charge cast · 1-3 spot · T hour · B shop & log · H help',
    charging: 'Release to cast — farther water, bigger fish!',
    casting: '…',
    waiting: 'Watch the bobber. Nibbles lie; a real BITE shouts.',
    bite: 'SPACE / click NOW to hook it!',
    fight: 'Hold to reel while it rests — ease off when it surges!',
    caught: 'SPACE / click to cast again',
    missed: 'SPACE / click to cast again',
  };
  panel(ctx, 290, 678, 700, 34, 17);
  text(ctx, hints[state.phase] || '', W / 2, 696, '16px Georgia, serif', '#d9e7f0', 'center');
}

function drawCastPower(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 430, y = 606, w = 420, h = 30;
  panel(ctx, x - 16, y - 40, w + 32, 92);
  text(ctx, 'CAST POWER', W / 2, y - 20, '700 17px Georgia, serif', GOLD, 'center');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = 'rgba(244,236,217,0.16)'; ctx.fill();
  // Sweet zone: far enough for big fish, short of a wild overcast.
  ctx.fillStyle = 'rgba(127,208,138,0.55)';
  ctx.fillRect(x + w * 0.68, y + 3, w * 0.24, h - 6);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5db9e8'); grad.addColorStop(0.7, '#7fd08a'); grad.addColorStop(1, '#e85d5d');
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * state.castPower), h, 9);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, `${Math.round(state.castPower * 100)}%`, W / 2, y + h / 2 + 1, '700 18px Georgia, serif', '#12283d', 'center');
}

function drawFightMeters(ctx, state) {
  if (state.phase !== 'fight' || !state.fight) return;
  const f = state.fight;
  const cap = gearTier(state, 'line').tensionCap;
  const x = 390, w = 500;
  panel(ctx, x - 18, 540, w + 36, 124);
  const surging = f.mode === 'surge';
  text(ctx, surging ? '⚠ IT SURGES — EASE OFF!' : 'IT RESTS — REEL! REEL!',
    W / 2, 562, '700 23px Georgia, serif', surging ? '#ff8a7a' : '#7fd08a', 'center');
  // Tension bar with the line's breaking point marked.
  const ty = 584, th = 24;
  ctx.beginPath(); ctx.roundRect(x, ty, w, th, 8);
  ctx.fillStyle = 'rgba(244,236,217,0.16)'; ctx.fill();
  const frac = Math.min(1, f.tension / cap);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.62, '#f2b134'); grad.addColorStop(1, '#e83b3b');
  ctx.beginPath(); ctx.roundRect(x, ty, Math.max(12, w * frac), th, 8);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, `LINE TENSION ${Math.round(f.tension)} / ${cap}`, W / 2 + 1, ty + th / 2 + 2, '700 15px Georgia, serif', 'rgba(10,26,42,0.85)', 'center');
  text(ctx, `LINE TENSION ${Math.round(f.tension)} / ${cap}`, W / 2, ty + th / 2 + 1, '700 15px Georgia, serif', '#ffffff', 'center');
  // Distance-to-landing bar.
  const dy = 620, dh = 18;
  ctx.beginPath(); ctx.roundRect(x, dy, w, dh, 7);
  ctx.fillStyle = 'rgba(244,236,217,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, dy, Math.max(10, w * (1 - f.distance / 100)), dh, 7);
  ctx.fillStyle = '#5db9e8'; ctx.fill();
  text(ctx, `FISH ${Math.max(0, Math.round(f.distance))} m OUT`, W / 2 + 1, dy + dh / 2 + 2, '700 13px Georgia, serif', 'rgba(10,26,42,0.85)', 'center');
  text(ctx, `FISH ${Math.max(0, Math.round(f.distance))} m OUT`, W / 2, dy + dh / 2 + 1, '700 13px Georgia, serif', '#ffffff', 'center');
}

function drawBiteBanner(ctx, state) {
  if (state.phase !== 'bite' || !state.bobber) return;
  const bx = Math.min(1120, Math.max(430, state.bobber.x));
  const pulse = 1 + Math.sin(state.clock * 14) * 0.07;
  ctx.save();
  ctx.translate(bx, SURFACE_Y - 196);
  ctx.scale(pulse, pulse);
  ctx.beginPath(); ctx.roundRect(-118, -40, 236, 80, 18);
  ctx.fillStyle = '#d93b3b'; ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'BITE!', 0, -8, '700 44px Georgia, serif', '#ffffff', 'center');
  text(ctx, 'SPACE to hook!', 0, 24, '700 17px Georgia, serif', '#ffe9a3', 'center');
  ctx.restore();
}

function drawCatchCard(ctx, state) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const fish = state.lastCatch;
  const x = 400, y = 138, w = 520, h = 372;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22);
  ctx.fillStyle = '#f7efdc'; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.stroke();
  text(ctx, '🎣 CAUGHT!', W / 2, y + 40, '700 34px Georgia, serif', '#8a5a12', 'center');
  // Watery stage for the fish.
  const stage = ctx.createLinearGradient(0, y + 70, 0, y + 240);
  stage.addColorStop(0, '#2fb3c9'); stage.addColorStop(1, '#0d5a7d');
  ctx.beginPath(); ctx.roundRect(x + 36, y + 70, w - 72, 168, 16);
  ctx.fillStyle = stage; ctx.fill();
  drawFish(ctx, fish.species, W / 2, y + 154, 238, 1, state.clock);
  const isNew = (state.logbook[fish.species.id]?.count || 0) <= 1;
  text(ctx, fish.species.name, W / 2, y + 272, '700 32px Georgia, serif', '#26303e', 'center');
  text(ctx, `${fish.species.rarity}${isNew ? ' · ★ NEW SPECIES ★' : ''}`,
    W / 2, y + 302, '700 18px Georgia, serif', RARITY_COLORS[fish.species.rarity] === '#b8c9d4' ? '#5a7186' : '#8a5a12', 'center');
  text(ctx, `${fish.kg} kg  ·  +${fish.coins} coins  ·  Catch #${state.catches} counted`,
    W / 2, y + 334, '700 20px Georgia, serif', '#31435c', 'center');
}

function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(4,14,26,0.72)';
  ctx.fillRect(0, 0, W, 720);
  const x = 84, y = 64, w = 1112, h = 592;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22);
  ctx.fillStyle = 'rgba(10,26,42,0.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,177,52,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '🛒 Tackle Shop  &  📖 Logbook', x + 36, y + 42, '700 32px Georgia, serif', GOLD);
  pill(ctx, 1086, 86, 76, 36, '✕ Close', false);
  text(ctx, `🪙 ${state.coins} coins in pocket`, x + 36, y + 82, '700 19px Georgia, serif');

  // Left: the shop. Each track shows what you own and what the next tier does.
  GEAR_TRACKS.forEach((track, i) => {
    const ry = 168 + i * 118;
    const owned = track.tiers[state.gear[track.id]];
    const next = track.tiers[state.gear[track.id] + 1];
    ctx.beginPath(); ctx.roundRect(120, ry, 520, 104, 14);
    ctx.fillStyle = 'rgba(244,236,217,0.08)'; ctx.fill();
    ctx.strokeStyle = 'rgba(244,236,217,0.2)'; ctx.stroke();
    text(ctx, `${track.name}: ${owned.name}`, 140, ry + 28, '700 21px Georgia, serif');
    text(ctx, owned.note, 140, ry + 56, '16px Georgia, serif', '#bcd3e2');
    if (next) {
      text(ctx, `Next: ${next.name} — ${next.note}`, 140, ry + 82, '15px Georgia, serif', '#d9c9a3');
      const afford = state.coins >= next.cost;
      ctx.beginPath(); ctx.roundRect(470, ry + 28, 150, 44, 12);
      ctx.fillStyle = afford ? GOLD : 'rgba(244,236,217,0.18)'; ctx.fill();
      text(ctx, `Buy · ${next.cost}🪙`, 545, ry + 51, '700 18px Georgia, serif', afford ? '#26303e' : '#8fa5b5', 'center');
    } else {
      text(ctx, '★ Best in the cove ★', 545, ry + 50, '700 18px Georgia, serif', GOLD, 'center');
    }
  });

  // Right: the logbook — every species, caught or still a rumour.
  text(ctx, `Species ${speciesSeenCount(state)} / 10`, 680, 150, '700 21px Georgia, serif', GOLD);
  SPECIES.forEach((species, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = 680 + col * 252, cy = 182 + row * 74;
    const entry = state.logbook[species.id];
    ctx.beginPath(); ctx.roundRect(cx, cy, 240, 64, 12);
    ctx.fillStyle = entry ? 'rgba(244,236,217,0.1)' : 'rgba(244,236,217,0.04)'; ctx.fill();
    drawFish(ctx, species, cx + 50, cy + 32, 66, 1, state.clock, !entry);
    if (entry) {
      text(ctx, species.name, cx + 104, cy + 20, '700 15px Georgia, serif');
      text(ctx, `×${entry.count} · best ${entry.bestKg} kg`, cx + 104, cy + 42, '14px Georgia, serif', '#bcd3e2');
    } else {
      text(ctx, '???', cx + 104, cy + 20, '700 16px Georgia, serif', '#7d93a8');
      text(ctx, species.rarity, cx + 104, cy + 42, '14px Georgia, serif', '#7d93a8');
    }
  });

  // Footer: what the day was worth.
  ctx.beginPath(); ctx.roundRect(120, 560, 1040, 72, 14);
  ctx.fillStyle = 'rgba(242,177,52,0.16)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,177,52,0.5)'; ctx.stroke();
  const best = state.bestCatch ? `${state.bestCatch.kg} kg (${state.bestCatch.coins} coins)` : '—';
  text(ctx, `☀ WHAT THE DAY WAS WORTH:  ${state.catches} catches  ·  ${state.dayWorth} coins earned  ·  best fish ${best}`,
    W / 2, 596, '700 21px Georgia, serif', '#ffe9a3', 'center');
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(4,14,26,0.62)';
  ctx.fillRect(0, 0, W, 720);
  const x = 270, y = 76, w = 740, h = 568;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'How to fish Lantern Tide', x + 36, y + 46, '700 32px Georgia, serif', GOLD);
  pill(ctx, 980, 96, 76, 36, '✕ Close', false);
  const lines = [
    ['CAST', 'Hold SPACE or mouse to charge, release to throw.'],
    ['', 'Farther casts reach deeper, bigger fish.'],
    ['BITE', 'Nibbles are lies. When BITE! shouts, press SPACE fast.'],
    ['FIGHT', 'Hold to reel while the fish rests. Ease off while it'],
    ['', 'surges or tension maxes and the line snaps.'],
    ['SPOTS', '1 Old Pier · 2 Coral Reef · 3 Lighthouse Cove.'],
    ['', 'Each spot holds different species.'],
    ['HOURS', 'T cycles Dawn → Noon → Dusk → Night.'],
    ['', 'Lanternfish only rise in the cove at night…'],
    ['GEAR', 'B opens the shop & logbook. Rods cast farther,'],
    ['', 'lines hold more tension, lures draw rarer fish.'],
    ['ALSO', 'P pause · H help · Esc close · click the pills up top.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 108 + i * 36;
    if (head) text(ctx, head, x + 40, ly, '700 18px Georgia, serif', GOLD);
    text(ctx, body, x + 150, ly, '18px Georgia, serif');
  });
}

/** Paint every HUD layer for this frame. */
export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  if (!state.overlay) drawMessage(ctx, state);
  drawBiteBanner(ctx, state);
  drawCastPower(ctx, state);
  drawFightMeters(ctx, state);
  drawCatchCard(ctx, state);
  drawBottomHint(ctx, state);
  if (state.overlay === 'ledger') drawLedger(ctx, state);
  if (state.overlay === 'help') drawHelp(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,14,26,0.5)';
    ctx.fillRect(0, 0, W, 720);
    text(ctx, '⏸ PAUSED — press P to fish on', W / 2, 360, '700 40px Georgia, serif', INK, 'center');
  }
}

export { currentSpot, currentTime };
