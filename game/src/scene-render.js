// scene-render.js — paints the cove: sky by the hour, water above and below
// the surface, the three spots, the angler, rod, line, bobber and fish.
// Pure drawing: it reads state and never changes it.

import { drawFish, drawFishShadow } from './fish-art.js';
import { SPECIES } from './species-catalog.js';
import { currentSpot, currentTime } from './game-state.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 372;
export const ANGLER_X = 212;
export const DECK_Y = 356;

const PALETTES = {
  dawn:  { skyTop: '#5b7fb8', skyMid: '#e8909a', skyLow: '#ffd9a0', sun: '#fff3c4', sunX: 1020, sunY: 300,
           waterTop: '#3d8fa8', waterDeep: '#14425e', sand: '#c9b083', hill: '#4a6a8a', cloud: 'rgba(255,220,210,0.85)' },
  noon:  { skyTop: '#3d9be9', skyMid: '#8fd0f5', skyLow: '#dff4ff', sun: '#fffbe8', sunX: 1080, sunY: 96,
           waterTop: '#2fb3c9', waterDeep: '#0d5a7d', sand: '#e3cf9e', hill: '#5d8a72', cloud: 'rgba(255,255,255,0.92)' },
  dusk:  { skyTop: '#2e2a5e', skyMid: '#b04a6e', skyLow: '#ff9e57', sun: '#ffb347', sunX: 980, sunY: 332,
           waterTop: '#2a6f8e', waterDeep: '#10283f', sand: '#9a7f5e', hill: '#33355e', cloud: 'rgba(255,180,160,0.7)' },
  night: { skyTop: '#060d24', skyMid: '#12264a', skyLow: '#274a6e', sun: '#f4f1de', sunX: 1060, sunY: 110,
           waterTop: '#17486b', waterDeep: '#07182c', sand: '#5e5a4a', hill: '#101f38', cloud: 'rgba(160,190,230,0.35)' },
};

function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(0.62, pal.skyMid); grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y);
  const time = currentTime(state).id;
  if (time === 'night' || time === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 90; i++) {
      const x = seeded(i) * W, y = seeded(i + 200) * 260;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.clock * 1.3 + i));
      ctx.globalAlpha = (time === 'night' ? 0.95 : 0.45) * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun or moon with a halo.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 4, pal.sunX, pal.sunY, 130);
  halo.addColorStop(0, pal.sun); halo.addColorStop(0.25, 'rgba(255,240,200,0.35)'); halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, time === 'night' ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (time === 'night') {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(pal.sunX + 16, pal.sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Drifting clouds.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 6; i++) {
    const cx = ((seeded(i + 40) * 1400 + state.clock * (4 + i)) % 1500) - 110;
    const cy = 52 + seeded(i + 60) * 150;
    const s = 0.7 + seeded(i + 80) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 5 * s, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant headlands.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(430, SURFACE_Y);
  ctx.quadraticCurveTo(620, 268, 820, SURFACE_Y);
  ctx.quadraticCurveTo(1010, 300, 1280, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(300, SURFACE_Y);
  ctx.quadraticCurveTo(480, 310, 660, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLighthouse(ctx, state, pal) {
  const x = 1152, baseY = SURFACE_Y + 6;
  // Rocky islet.
  ctx.fillStyle = '#3a4453';
  ctx.beginPath();
  ctx.moveTo(x - 78, baseY + 26); ctx.lineTo(x - 40, baseY - 16); ctx.lineTo(x + 34, baseY - 20);
  ctx.lineTo(x + 84, baseY + 26); ctx.closePath(); ctx.fill();
  // Tower with stripes, tapering as it rises.
  const topY = 162;
  for (let i = 0; i < 5; i++) {
    const y0 = baseY - 14 - i * 37;
    const wBottom = 34 - i * 2.6, wTop = 34 - (i + 1) * 2.6;
    ctx.fillStyle = i % 2 ? '#c94f4f' : '#f2ede2';
    ctx.beginPath();
    ctx.moveTo(x - wBottom, y0); ctx.lineTo(x + wBottom, y0);
    ctx.lineTo(x + wTop, y0 - 37); ctx.lineTo(x - wTop, y0 - 37);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#26303e';
  ctx.fillRect(x - 20, topY - 6, 40, 26);
  ctx.beginPath(); ctx.moveTo(x - 26, topY - 6); ctx.lineTo(x, topY - 34); ctx.lineTo(x + 26, topY - 6); ctx.closePath(); ctx.fill();
  // Lamp and rotating beam after dark.
  const time = currentTime(state).id;
  const lampOn = time === 'night' || time === 'dusk' || time === 'dawn';
  ctx.fillStyle = lampOn ? '#ffe9a3' : '#9db8c9';
  ctx.beginPath(); ctx.arc(x, topY + 7, 10, 0, Math.PI * 2); ctx.fill();
  if (lampOn) {
    const angle = Math.sin(state.clock * 0.35) * 0.5 + Math.PI;
    const beam = ctx.createLinearGradient(x, topY + 7, x + Math.cos(angle) * 560, topY + 7 + Math.sin(angle) * 560);
    beam.addColorStop(0, 'rgba(255,233,163,0.4)'); beam.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, topY + 7);
    ctx.lineTo(x + Math.cos(angle - 0.09) * 560, topY + 7 + Math.sin(angle - 0.09) * 560);
    ctx.lineTo(x + Math.cos(angle + 0.09) * 560, topY + 7 + Math.sin(angle + 0.09) * 560);
    ctx.closePath(); ctx.fill();
  }
}

function drawWaterBody(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.waterTop); grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // Light shafts slanting down.
  ctx.save();
  ctx.globalAlpha = currentTime(state).id === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(state.clock * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 52, SURFACE_Y);
    ctx.lineTo(x - 40, H); ctx.lineTo(x - 110, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Seabed.
  ctx.fillStyle = pal.sand;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 668);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 668 + Math.sin(x * 0.012) * 12);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
}

function drawSeabedDecor(ctx, state) {
  const spot = currentSpot(state).id;
  const t = state.clock;
  if (spot === 'reef') {
    const corals = ['#ff7e8a', '#ffb26b', '#c39bf0', '#ff5d73'];
    for (let i = 0; i < 14; i++) {
      const x = 380 + seeded(i + 7) * 840, y = 676 + seeded(i + 21) * 26, s = 16 + seeded(i + 33) * 30;
      ctx.strokeStyle = corals[i % corals.length];
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + b * s * 0.4, y - s * 0.6, x + b * s * 0.62, y - s * (1 - Math.abs(b) * 0.16));
        ctx.stroke();
      }
    }
  }
  if (spot === 'cove' || spot === 'pier') {
    // Kelp strands swaying.
    for (let i = 0; i < 11; i++) {
      const x = 400 + seeded(i + 90) * 820, hgt = 90 + seeded(i + 110) * 150;
      ctx.strokeStyle = spot === 'cove' ? 'rgba(46,120,80,0.85)' : 'rgba(70,140,90,0.7)';
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, 692);
      ctx.quadraticCurveTo(x + Math.sin(t * 0.9 + i) * 16, 692 - hgt * 0.55, x + Math.sin(t * 0.9 + i + 1) * 26, 692 - hgt);
      ctx.stroke();
    }
  }
  // Rocks and shells everywhere.
  for (let i = 0; i < 9; i++) {
    const x = 360 + seeded(i + 140) * 880, y = 682 + seeded(i + 160) * 24, s = 14 + seeded(i + 180) * 34;
    ctx.fillStyle = 'rgba(70,86,104,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.45, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
}

function drawAmbientFish(ctx, state) {
  const spot = currentSpot(state).id;
  const time = currentTime(state).id;
  const locals = SPECIES.filter((s) => (s.spots[spot] || 0) > 0 && (s.times[time] || 0) > 0);
  for (let i = 0; i < 7; i++) {
    const species = locals[i % locals.length] || SPECIES[0];
    const speed = 14 + seeded(i + 300) * 22;
    const dir = i % 2 ? 1 : -1;
    const span = 980;
    let x = 340 + ((seeded(i + 320) * span + state.clock * speed * dir) % span + span) % span;
    const y = 452 + seeded(i + 340) * 190 + Math.sin(state.clock * 1.4 + i * 2) * 9;
    const size = 44 + seeded(i + 360) * 58;
    drawFishShadow(ctx, x, 694, size);
    ctx.globalAlpha = 0.82;
    drawFish(ctx, species, x, y, size, dir, state.clock + i);
    ctx.globalAlpha = 1;
  }
  // Bubbles rising.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const x = 380 + seeded(i + 400) * 860;
    const y = SURFACE_Y + 24 + ((seeded(i + 420) * 300 + state.clock * (12 + seeded(i) * 16)) % 300);
    ctx.beginPath(); ctx.arc(x, H - (y - SURFACE_Y) - 30, 2 + seeded(i + 440) * 3.4, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPlatform(ctx, state) {
  const spot = currentSpot(state).id;
  if (spot === 'cove') {
    // Rocky ledge.
    ctx.fillStyle = '#46536a';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, DECK_Y + 6); ctx.lineTo(150, DECK_Y - 4);
    ctx.lineTo(320, DECK_Y + 2); ctx.lineTo(372, 470); ctx.lineTo(330, H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.moveTo(0, DECK_Y + 6); ctx.lineTo(150, DECK_Y - 4); ctx.lineTo(320, DECK_Y + 2);
    ctx.lineTo(300, DECK_Y + 26); ctx.lineTo(20, DECK_Y + 30); ctx.closePath(); ctx.fill();
    // Rock strata and facets so the ledge reads as stone, not a slab.
    ctx.strokeStyle = 'rgba(18,28,44,0.45)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const y = DECK_Y + 74 + i * 62;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(120 + (i % 2) * 60, y - 16);
      ctx.lineTo(310 - i * 14, y + 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.moveTo(40, 470); ctx.lineTo(180, 440); ctx.lineTo(250, 540); ctx.lineTo(90, 580); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, 620); ctx.lineTo(160, 596); ctx.lineTo(220, 690); ctx.lineTo(30, 712); ctx.closePath(); ctx.fill();
  } else {
    // Wooden pier / dock: deck planks and posts into the water.
    ctx.fillStyle = '#6e4a2f';
    for (const px of [36, 150, 264, 336]) ctx.fillRect(px, DECK_Y, 17, 330);
    ctx.fillStyle = '#8a5f3a';
    ctx.fillRect(0, DECK_Y, 372, 16);
    ctx.strokeStyle = 'rgba(60,38,20,0.7)'; ctx.lineWidth = 2;
    for (let x = 24; x < 372; x += 42) { ctx.beginPath(); ctx.moveTo(x, DECK_Y); ctx.lineTo(x, DECK_Y + 16); ctx.stroke(); }
    ctx.fillStyle = '#7a5233';
    ctx.fillRect(0, DECK_Y + 16, 372, 9);
    // Crate and bucket of bait.
    ctx.fillStyle = '#a4713f'; ctx.fillRect(52, DECK_Y - 44, 46, 44);
    ctx.strokeStyle = '#6e4a2f'; ctx.strokeRect(52, DECK_Y - 44, 46, 44);
    ctx.beginPath(); ctx.moveTo(52, DECK_Y - 44); ctx.lineTo(98, DECK_Y); ctx.moveTo(98, DECK_Y - 44); ctx.lineTo(52, DECK_Y); ctx.stroke();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(112, DECK_Y - 30); ctx.lineTo(146, DECK_Y - 30); ctx.lineTo(141, DECK_Y); ctx.lineTo(117, DECK_Y); ctx.closePath(); ctx.fill();
  }
  // Lantern post beside the angler — the game's namesake light.
  const lx = 322;
  ctx.strokeStyle = '#2c3542'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx, DECK_Y); ctx.lineTo(lx, DECK_Y - 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, DECK_Y - 118); ctx.quadraticCurveTo(lx + 26, DECK_Y - 126, lx + 30, DECK_Y - 104); ctx.stroke();
  const time = currentTime(state).id;
  if (time !== 'noon') {
    const glow = ctx.createRadialGradient(lx + 30, DECK_Y - 92, 2, lx + 30, DECK_Y - 92, 86);
    glow.addColorStop(0, 'rgba(255,214,130,0.75)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx + 30, DECK_Y - 92, 86, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2c3542'; ctx.fillRect(lx + 19, DECK_Y - 106, 22, 30);
  ctx.fillStyle = '#ffd682'; ctx.fillRect(lx + 23, DECK_Y - 101, 14, 20);
}

/** Where the rod tip is right now — bends back to charge, down under tension. */
export function rodTip(state) {
  const handX = ANGLER_X + 34, handY = DECK_Y - 78;
  if (state.phase === 'charging') {
    const pull = state.castPower;
    return { x: handX + 118 - pull * 74, y: handY - 92 - pull * 26, handX, handY };
  }
  if (state.phase === 'fight' && state.fight) {
    const bend = Math.min(1, state.fight.tension / 110);
    return { x: handX + 128 - bend * 30, y: handY - 96 + bend * 58, handX, handY };
  }
  if (state.phase === 'bite') return { x: handX + 124, y: handY - 74, handX, handY };
  return { x: handX + 126, y: handY - 98, handX, handY };
}

function drawAngler(ctx, state) {
  const x = ANGLER_X, feet = DECK_Y;
  const bob = Math.sin(state.clock * 1.8) * 1.6;
  ctx.save();
  ctx.translate(0, bob);
  // Legs and boots.
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feet - 52); ctx.lineTo(x - 14, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feet - 52); ctx.lineTo(x + 22, feet - 4); ctx.stroke();
  ctx.fillStyle = '#26303e';
  ctx.fillRect(x - 26, feet - 8, 24, 8); ctx.fillRect(x + 12, feet - 8, 26, 8);
  // Raincoat body.
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath();
  ctx.moveTo(x - 24, feet - 44);
  ctx.quadraticCurveTo(x - 28, feet - 112, x - 6, feet - 122);
  ctx.lineTo(x + 20, feet - 118);
  ctx.quadraticCurveTo(x + 30, feet - 76, x + 24, feet - 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,10,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c94f4f'; ctx.fillRect(x - 24, feet - 58, 50, 8); // belt
  // Head, hat, scarf.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + 6, feet - 136, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31435c';
  ctx.beginPath(); ctx.ellipse(x + 6, feet - 148, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 4, feet - 156, 16, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath(); ctx.ellipse(x + 4, feet - 120, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26303e';
  ctx.beginPath(); ctx.arc(x + 17, feet - 138, 2.4, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod grip.
  const tip = rodTip(state);
  ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(x + 14, feet - 108); ctx.quadraticCurveTo(x + 34, feet - 92, tip.handX, tip.handY); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(tip.handX, tip.handY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // The rod itself, flexing toward its tip.
  const gripX = ANGLER_X + 22, gripY = DECK_Y - 66 + bob;
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo((gripX + tip.x) / 2 + 18, (gripY + tip.y) / 2 - 14, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5f3a'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo((gripX + tip.x) / 2 + 9, (gripY + tip.y) / 2 - 7);
  ctx.quadraticCurveTo((gripX + tip.x * 3) / 4 + 12, (gripY + tip.y * 3) / 4 - 10, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#9db8c9';
  ctx.beginPath(); ctx.arc(gripX + 12, gripY + 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31435c';
  ctx.beginPath(); ctx.arc(gripX + 12, gripY + 8, 3.4, 0, Math.PI * 2); ctx.fill();
}

function lineTarget(state) {
  if (state.phase === 'fight' && state.fight) return { x: state.fight.fishX - 78, y: state.fight.fishY - 6 };
  if (state.phase === 'bite' && state.bobber) return { x: state.bobber.x, y: SURFACE_Y - 26 };
  if (state.bobber && state.phase !== 'idle' && state.phase !== 'charging') {
    return { x: state.bobber.x, y: state.phase === 'casting' ? state.bobber.y : SURFACE_Y };
  }
  return null;
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state);
  const target = lineTarget(state);
  if (target) {
    const taut = state.phase === 'fight' || state.phase === 'bite';
    const sag = taut ? 6 : Math.max(18, (target.x - tip.x) * 0.14);
    const vibe = state.phase === 'fight' && state.fight.mode === 'surge'
      ? Math.sin(state.clock * 46) * 2.4 : 0;
    ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = taut ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag + vibe, target.x, target.y);
    ctx.stroke();
  }
  if (!state.bobber || ['idle', 'charging', 'caught', 'fight'].includes(state.phase)) return;
  const bx = state.bobber.x;
  const by = state.phase === 'casting' ? state.bobber.y : SURFACE_Y + Math.sin(state.clock * 2.6 + bx) * 3;
  if (state.phase !== 'casting') {
    // Ripple rings; they shout when a fish bites.
    const bite = state.phase === 'bite';
    for (let i = 0; i < (bite ? 4 : 2); i++) {
      const r = 14 + ((state.clock * (bite ? 90 : 26) + i * 22) % (bite ? 88 : 44));
      ctx.strokeStyle = bite ? `rgba(255,255,255,${0.85 - r / 110})` : `rgba(255,255,255,${0.4 - r / 130})`;
      ctx.lineWidth = bite ? 3 : 2;
      ctx.beginPath(); ctx.ellipse(bx, SURFACE_Y + 3, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Red-and-white bobber.
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(state.phase === 'bite' ? Math.sin(state.clock * 30) * 0.5 : Math.sin(state.clock * 2.6) * 0.12);
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93b3b';
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,35,55,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#26303e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(0, -24, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHookedFish(ctx, state) {
  if (!state.hooked) return;
  const species = state.hooked.species;
  const size = 90 + Math.min(150, state.hooked.kg * 7);
  if (state.phase === 'bite' && state.bobber) {
    // The fish breaks the surface on the line — the cover moment.
    const leap = state.demo ? 0.62 : 0.5 + Math.sin(state.clock * 9) * 0.14;
    const x = state.bobber.x - 96;
    const y = SURFACE_Y - 6 - leap * 74;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.translate(-x, -y);
    drawFish(ctx, species, x, y, size + 30, -1, state.clock);
    ctx.restore();
    drawSplash(ctx, state.bobber.x - 10, SURFACE_Y, 1.5);
  } else if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    drawFishShadow(ctx, f.fishX, 694, size);
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(f.mode === 'surge' ? 0.34 : -0.12);
    ctx.translate(-f.fishX, -f.fishY);
    drawFish(ctx, species, f.fishX, f.fishY, size + 30, -1, state.clock * (f.mode === 'surge' ? 2.2 : 1));
    ctx.restore();
    // Bubbles streaming from the fight.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const bx = f.fishX - 40 + seeded(i + Math.floor(state.clock * 3)) * 90;
      const by = f.fishY - 20 - ((state.clock * 60 + i * 26) % 90);
      ctx.beginPath(); ctx.arc(bx, by, 2.5 + seeded(i) * 3, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (state.phase === 'waiting' && state.bobber) {
    // A curious shadow circles under the bobber before it commits.
    const angle = state.clock * 1.7;
    const x = state.bobber.x + Math.cos(angle) * 66;
    const y = SURFACE_Y + 74 + Math.sin(angle * 2) * 14;
    ctx.globalAlpha = 0.55;
    drawFish(ctx, species, x, y, size, Math.cos(angle) > 0 ? -1 : 1, state.clock, true);
    ctx.globalAlpha = 1;
  }
}

export function drawSplash(ctx, x, y, scale = 1) {
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.12 + i * 0.095);
    const len = (20 + seeded(i + 7) * 26) * scale;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 8 * scale, y - 2);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (len + 7 * scale), y + Math.sin(a) * (len + 7 * scale), 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSurfaceWaves(ctx, state) {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let row = 0; row < 3; row++) {
    const y = SURFACE_Y + 2 + row * 15;
    ctx.globalAlpha = 0.75 - row * 0.2;
    ctx.beginPath();
    for (let x = 330; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.03 + state.clock * 2.4 + row * 1.7) * 3;
      if (x === 330) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Sun glitter path.
  const pal = PALETTES[currentTime(state).id];
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  for (let i = 0; i < 26; i++) {
    const gx = pal.sunX - 90 + seeded(i + 500) * 180 + Math.sin(state.clock * 2 + i) * 8;
    const gy = SURFACE_Y + 8 + seeded(i + 520) * 66;
    ctx.fillRect(gx, gy, 12 + seeded(i + 540) * 22, 2.4);
  }
}

function drawSplashParticles(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const p of state.splash) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole scene (everything except HUD panels). */
export function drawScene(ctx, state) {
  const pal = PALETTES[currentTime(state).id];
  drawSky(ctx, state, pal);
  if (currentSpot(state).id === 'cove') drawLighthouse(ctx, state, pal);
  drawWaterBody(ctx, state, pal);
  drawSeabedDecor(ctx, state);
  drawAmbientFish(ctx, state);
  drawPlatform(ctx, state);
  drawHookedFish(ctx, state);
  drawSurfaceWaves(ctx, state);
  drawLineAndBobber(ctx, state);
  drawAngler(ctx, state);
  drawSplashParticles(ctx, state);
}
