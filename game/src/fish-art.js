// fish-art.js — draws every species as vector shapes on the canvas.
// Each shape family (slim, deep, round, eel, ray, marlin) has its own
// silhouette, and patterns (stripes, spots, glow) are painted over the body,
// so a snapper never reads as a mackerel even at thumbnail size.

function bodyPath(ctx, shape, L, H) {
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(-L / 2, 0);
    ctx.bezierCurveTo(-L / 4, -H * 0.9, L / 5, H * 0.7, L / 2, -H * 0.1);
    ctx.bezierCurveTo(L / 5, H * 1.1, -L / 4, -H * 0.1, -L / 2, H * 0.45);
    ctx.closePath();
  } else if (shape === 'ray') {
    ctx.moveTo(L / 2, 0);
    ctx.bezierCurveTo(L / 6, -H, -L / 3, -H * 0.8, -L / 2, 0);
    ctx.bezierCurveTo(-L / 3, H * 0.8, L / 6, H, L / 2, 0);
    ctx.closePath();
  } else if (shape === 'round') {
    ctx.ellipse(0, 0, L / 2, H, 0, 0, Math.PI * 2);
  } else {
    // slim, deep and marlin share a tapered torpedo, scaled by H.
    ctx.moveTo(L / 2, 0);
    ctx.bezierCurveTo(L / 5, -H, -L / 4, -H * 0.82, -L / 2, 0);
    ctx.bezierCurveTo(-L / 4, H * 0.82, L / 5, H, L / 2, 0);
    ctx.closePath();
  }
}

function tailFin(ctx, shape, L, H, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'ray') {
    ctx.moveTo(-L / 2, 0);
    ctx.quadraticCurveTo(-L * 0.95, H * 0.5, -L * 1.05, H * 1.15);
    ctx.quadraticCurveTo(-L * 0.7, H * 0.45, -L / 2, H * 0.18);
  } else if (shape === 'eel') {
    ctx.moveTo(-L / 2, -H * 0.1);
    ctx.quadraticCurveTo(-L * 0.78, 0, -L / 2, H * 0.5);
    ctx.quadraticCurveTo(-L * 0.6, H * 0.2, -L / 2, -H * 0.1);
  } else {
    const spread = shape === 'marlin' ? 1.25 : shape === 'slim' ? 0.82 : 1.0;
    ctx.moveTo(-L / 2 + 4, 0);
    ctx.lineTo(-L / 2 - L * 0.26, -H * spread);
    ctx.quadraticCurveTo(-L / 2 - L * 0.12, 0, -L / 2 - L * 0.26, H * spread);
    ctx.closePath();
  }
  ctx.fill();
}

function dorsalFin(ctx, shape, L, H, color) {
  if (shape === 'eel' || shape === 'ray') return;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'marlin') {
    ctx.moveTo(-L * 0.05, -H * 0.8);
    ctx.quadraticCurveTo(L * 0.12, -H * 2.1, L * 0.3, -H * 0.75);
    ctx.quadraticCurveTo(L * 0.1, -H * 0.95, -L * 0.05, -H * 0.8);
  } else {
    ctx.moveTo(-L * 0.18, -H * 0.78);
    ctx.quadraticCurveTo(0, -H * 1.5, L * 0.16, -H * 0.8);
    ctx.quadraticCurveTo(0, -H * 0.95, -L * 0.18, -H * 0.78);
  }
  ctx.fill();
}

function paintPattern(ctx, species, L, H, t) {
  ctx.save();
  bodyPath(ctx, species.shape, L, H);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,35,55,0.35)';
    for (let i = 0; i < 5; i++) {
      const x = -L * 0.32 + i * L * 0.16;
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.035, H * 1.05, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const spots = [[-0.3, -0.3], [-0.12, 0.25], [0.02, -0.45], [0.14, 0.1], [0.26, -0.2], [-0.22, 0.45], [0.3, 0.4]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx * L, fy * H, L * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
    for (let i = 0; i < 6; i++) {
      const x = -L * 0.36 + i * L * 0.14;
      const grad = ctx.createRadialGradient(x, H * 0.35, 0, x, H * 0.35, L * 0.09);
      grad.addColorStop(0, `rgba(140,240,255,${0.95 * pulse})`);
      grad.addColorStop(1, 'rgba(140,240,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, H * 0.35, L * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Pale belly wash along the lower half.
  const belly = ctx.createLinearGradient(0, 0, 0, H);
  belly.addColorStop(0, 'rgba(255,255,255,0)');
  belly.addColorStop(1, species.belly);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = belly;
  ctx.fillRect(-L / 2, 0, L, H);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * Draw one fish centred at (x, y). size is body length in pixels.
 * flip = 1 faces right, -1 faces left. wiggle bends the tail with time.
 */
export function drawFish(ctx, species, x, y, size, flip = 1, t = 0, silhouette = false) {
  const L = size;
  const heightRatio = { slim: 0.21, deep: 0.34, round: 0.42, eel: 0.13, ray: 0.3, marlin: 0.2 }[species.shape] || 0.25;
  const H = L * heightRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(t * 5 + x * 0.01) * 0.045);

  const body = silhouette ? '#16283d' : species.body;
  const fin = silhouette ? '#101e30' : species.fin;

  tailFin(ctx, species.shape, L, H, fin);
  dorsalFin(ctx, species.shape, L, H, fin);

  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, body);
  grad.addColorStop(1, silhouette ? body : species.belly);
  bodyPath(ctx, species.shape, L, H);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,35,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.stroke();

  if (!silhouette) paintPattern(ctx, species, L, H, t);

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(L * 0.1, H * 0.38, L * 0.075, H * 0.24, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,35,0.4)';
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, H * 0.72, -1.1, 1.1);
  ctx.stroke();

  if (species.shape === 'marlin') {
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(2, L * 0.03);
    ctx.beginPath();
    ctx.moveTo(L / 2 - 2, -H * 0.1);
    ctx.lineTo(L / 2 + L * 0.34, -H * 0.28);
    ctx.stroke();
  }
  if (species.pattern === 'glow' && !silhouette) {
    // The lantern stalk over the head.
    ctx.strokeStyle = '#7fd8e8';
    ctx.lineWidth = Math.max(1.5, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -H * 0.7);
    ctx.quadraticCurveTo(L * 0.45, -H * 1.5, L * 0.58, -H * 1.35);
    ctx.stroke();
    const glow = ctx.createRadialGradient(L * 0.6, -H * 1.3, 0, L * 0.6, -H * 1.3, L * 0.22);
    glow.addColorStop(0, 'rgba(190,250,255,0.95)');
    glow.addColorStop(1, 'rgba(190,250,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(L * 0.6, -H * 1.3, L * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  const eyeX = species.shape === 'ray' ? L * 0.3 : L * 0.36;
  ctx.fillStyle = silhouette ? '#2c4258' : '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX, -H * 0.22, Math.max(2.2, L * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0c1622';
  ctx.beginPath(); ctx.arc(eyeX + L * 0.012, -H * 0.22, Math.max(1.2, L * 0.024), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,35,0.55)';
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.44, H * 0.18, L * 0.05, 0.3, 2.2);
  ctx.stroke();
  ctx.restore();
}

/** A soft shadow ellipse a fish casts on the seabed. */
export function drawFishShadow(ctx, x, y, size) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,18,32,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.55, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
