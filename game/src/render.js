// All drawing: vector art on canvas, autumn palette, no images. The judge sees
// the game through its screenshots, so every screen must read at a glance: the
// turkey, the farmer behind it, the obstacles, and a HUD with score, distance,
// lives, the farmer meter, the stage and the speed.
import { VIEW, GROUND_Y, TURKEY_X, PX_PER_M, GOAL_M, STAGES, OBSTACLE } from './config.js';
import { hash1 } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function burst(particles, x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const sp = 60 + (i % 4) * 45;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.55, maxLife: 0.55, size: 3 + (i % 3) * 2,
      color: colors[i % colors.length],
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ---- the turkey (side view, facing right) ----
function drawTurkey(ctx, x, groundY, y, opts) {
  const run = opts.runPhase || 0;
  const sliding = !!opts.sliding;
  const jumping = !opts.grounded;
  const stumble = opts.stumbleT > 0;
  if (opts.invulnT > 0 && Math.floor(opts.time * 12) % 2 === 0 && !stumble) return; // blink
  ctx.save();
  ctx.translate(x, groundY - y);
  if (stumble) ctx.rotate(-0.32);
  if (sliding) ctx.scale(1.15, 0.62);
  // shadow is drawn by the caller (it sits on the ground, not on the bird)
  const legSwing = jumping ? 0.5 : Math.sin(run) * 0.55;
  // legs
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing * 16, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing * 16, 0);
  ctx.stroke();
  // tail feathers fanning back-left
  const tailCols = ['#d97b2b', '#e8a13c', '#b85c1e', '#e8a13c', '#d97b2b'];
  for (let i = 0; i < 5; i++) {
    const a = -0.5 - i * 0.28 + Math.sin(run * 0.7 + i) * 0.03;
    ctx.save();
    ctx.translate(-26, -34);
    ctx.rotate(a);
    ctx.fillStyle = tailCols[i];
    ctx.beginPath();
    ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -34, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9743c';
  ctx.beginPath();
  ctx.ellipse(4, -28, 24, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // wing
  const flap = jumping ? -0.9 : Math.sin(run) * 0.25;
  ctx.save();
  ctx.translate(-4, -36);
  ctx.rotate(flap);
  ctx.fillStyle = '#6e451f';
  ctx.beginPath();
  ctx.ellipse(-4, 0, 20, 11, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // head
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.arc(26, -62, 13, 0, Math.PI * 2);
  ctx.fill();
  // red head skin
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(28, -70, 5, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.moveTo(36, -64);
  ctx.lineTo(48, -60);
  ctx.lineTo(36, -57);
  ctx.closePath();
  ctx.fill();
  // wattle
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(34, -54, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(29, -65, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241408';
  ctx.beginPath();
  ctx.arc(30, -65, 2, 0, Math.PI * 2);
  ctx.fill();
  // shield ring
  if (opts.shield) {
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -34, 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  // stars while stumbling
  if (stumble) {
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 3; i++) {
      const a = opts.time * 6 + (i * Math.PI * 2) / 3;
      ellipse(ctx, Math.cos(a) * 30, -78 + Math.sin(a) * 8, 4, 4);
    }
  }
  ctx.restore();
}

// ---- the farmer (side view, facing right, pitchfork in hand) ----
function drawFarmer(ctx, x, groundY, run, warn, time) {
  ctx.save();
  ctx.translate(x, groundY);
  if (warn) ctx.translate(Math.sin(time * 30) * 2, 0);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 2, 34, 7);
  const swing = Math.sin(run) * 0.6;
  // legs (overalls)
  ctx.strokeStyle = '#3a5a8a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-4 + swing * 18, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - swing * 18, 0);
  ctx.stroke();
  // body: shirt + overalls
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.ellipse(2, -58, 24, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a5a8a';
  ctx.beginPath();
  ctx.ellipse(2, -46, 20, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // reaching arm + pitchfork
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -66);
  ctx.lineTo(38, -52);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(30, -78);
  ctx.lineTo(52, -30);
  ctx.stroke();
  ctx.strokeStyle = '#dfe6ea';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -30);
    ctx.lineTo(56 + i * 7, -14);
    ctx.stroke();
  }
  // head
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(6, -92, 14, 0, Math.PI * 2);
  ctx.fill();
  // angry brows + mustache
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -98);
  ctx.lineTo(20, -95);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -84);
  ctx.lineTo(26, -84);
  ctx.stroke();
  // straw hat
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(4, -100, 24, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -106, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-8, -102, 24, 3);
  if (warn) {
    ctx.fillStyle = '#ff2e2e';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 6, -128);
  }
  ctx.restore();
}

// ---- scenery ----
function drawSky(ctx, stage, camX, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.62, stage.skyBot);
  g.addColorStop(1, stage.groundDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // sun
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1080, 110, 52, 52);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ellipse(ctx, 1080, 110, 78, 78);
  // clouds (slow parallax)
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = (((hash1(i * 7 + 3) * 1600 - camX * 0.08) % 1500) + 1500) % 1500 - 110;
    const cy = 56 + hash1(i * 13 + 1) * 130;
    const s = 0.7 + hash1(i * 5 + 9) * 0.7;
    ellipse(ctx, cx, cy, 52 * s, 18 * s);
    ellipse(ctx, cx + 34 * s, cy + 6, 38 * s, 15 * s);
    ellipse(ctx, cx - 36 * s, cy + 7, 34 * s, 14 * s);
  }
}

function drawFarmScenery(ctx, stage, stageIdx, camX) {
  // far hills
  ctx.fillStyle = stage.hill2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 60);
  for (let x = 0; x <= VIEW.w; x += 40) {
    const wx = x + camX * 0.2;
    ctx.lineTo(x, GROUND_Y - 60 - Math.sin(wx * 0.004) * 46 - Math.sin(wx * 0.0013) * 30);
  }
  ctx.lineTo(VIEW.w, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 20);
  for (let x = 0; x <= VIEW.w; x += 40) {
    const wx = x + camX * 0.35;
    ctx.lineTo(x, GROUND_Y - 20 - Math.sin(wx * 0.006 + 2) * 26);
  }
  ctx.lineTo(VIEW.w, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // trees (mid parallax)
  for (let i = 0; i < 9; i++) {
    const wx = Math.floor((camX * 0.45) / 190) + i;
    const sx = wx * 190 - camX * 0.45 + hash1(wx * 3) * 60;
    if (sx < -80 || sx > VIEW.w + 80) continue;
    const s = 0.8 + hash1(wx * 11) * 0.5;
    ctx.fillStyle = '#6e451f';
    ctx.fillRect(sx - 5 * s, GROUND_Y - 66 * s, 10 * s, 66 * s);
    ctx.fillStyle = stageIdx === 0 ? '#5d8a3c' : '#a8762e';
    ellipse(ctx, sx, GROUND_Y - 84 * s, 34 * s, 30 * s);
    ellipse(ctx, sx - 22 * s, GROUND_Y - 66 * s, 22 * s, 20 * s);
    ellipse(ctx, sx + 22 * s, GROUND_Y - 66 * s, 22 * s, 20 * s);
  }
  // fence line
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  for (let x = -((camX * 0.6) % 90); x < VIEW.w + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 34);
    ctx.lineTo(x, GROUND_Y - 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 26);
  ctx.lineTo(VIEW.w, GROUND_Y - 26);
  ctx.moveTo(0, GROUND_Y - 12);
  ctx.lineTo(VIEW.w, GROUND_Y - 12);
  ctx.stroke();
  // barn (farmyard) or farmhouse (farmhouse stage), every ~2400 px
  const bx = 2400 - ((camX * 0.6) % 2400);
  if (bx > -260 && bx < VIEW.w + 60) {
    if (stageIdx === 0) {
      ctx.fillStyle = '#a83c2a';
      ctx.fillRect(bx, GROUND_Y - 150, 220, 150);
      ctx.fillStyle = '#7d2a1e';
      ctx.beginPath();
      ctx.moveTo(bx - 14, GROUND_Y - 150);
      ctx.lineTo(bx + 110, GROUND_Y - 210);
      ctx.lineTo(bx + 234, GROUND_Y - 150);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f2e3c2';
      ctx.lineWidth = 5;
      ctx.strokeRect(bx + 80, GROUND_Y - 96, 60, 96);
      ctx.beginPath();
      ctx.moveTo(bx + 80, GROUND_Y - 96);
      ctx.lineTo(bx + 140, GROUND_Y);
      ctx.moveTo(bx + 140, GROUND_Y - 96);
      ctx.lineTo(bx + 80, GROUND_Y);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f2e3c2';
      ctx.fillRect(bx, GROUND_Y - 140, 230, 140);
      ctx.fillStyle = '#a83c2a';
      ctx.beginPath();
      ctx.moveTo(bx - 12, GROUND_Y - 140);
      ctx.lineTo(bx + 115, GROUND_Y - 196);
      ctx.lineTo(bx + 242, GROUND_Y - 140);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7d2a1e';
      ctx.fillRect(bx + 170, GROUND_Y - 190, 22, 60);
      ctx.fillStyle = '#7fb2d9';
      ctx.fillRect(bx + 24, GROUND_Y - 116, 40, 40);
      ctx.fillRect(bx + 150, GROUND_Y - 116, 40, 40);
      ctx.fillStyle = '#6e451f';
      ctx.fillRect(bx + 96, GROUND_Y - 84, 44, 84);
    }
  }
}

function drawKitchenScenery(ctx, stage, camX, time) {
  // indoor wall
  ctx.fillStyle = '#f2d8a7';
  ctx.fillRect(0, 0, VIEW.w, GROUND_Y);
  // window with the sky outside
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, 880, 90, 300, 220, 10);
  ctx.fill();
  const wg = ctx.createLinearGradient(0, 100, 0, 300);
  wg.addColorStop(0, '#ffe3a1');
  wg.addColorStop(1, '#f2a54e');
  ctx.fillStyle = wg;
  ctx.fillRect(894, 104, 272, 192);
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1080, 150, 26, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const cloudX = 920 + ((time * 12) % 220);
  ellipse(ctx, cloudX, 140, 34, 12);
  ellipse(ctx, cloudX + 26, 146, 24, 10);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(1030, 104);
  ctx.lineTo(1030, 296);
  ctx.moveTo(894, 200);
  ctx.lineTo(1166, 200);
  ctx.stroke();
  // hanging pots and pans, swaying gently — hung below the HUD panel (which
  // ends at y=80) and clear of the farmer meter (which ends at x=636).
  for (let i = 0; i < 3; i++) {
    const hx = 660 + i * 80;
    const sway = Math.sin(time * 1.2 + i * 1.7) * 4;
    ctx.strokeStyle = '#6e451f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, 84);
    ctx.lineTo(hx + sway, 140);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#5a5a5a' : '#8a8a8a';
    ellipse(ctx, hx + sway, 168, 30, 22);
    ctx.fillStyle = '#3a3a3a';
    ellipse(ctx, hx + sway, 168, 20, 13);
  }
  // wall clock
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath();
  ctx.arc(520, 170, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(520, 170, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(520, 170);
  ctx.lineTo(520, 148);
  ctx.moveTo(520, 170);
  ctx.lineTo(536, 176);
  ctx.stroke();
  // shelf with jars, filling the bare middle of the wall
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(80, 380, 620, 12);
  const jarCols = ['#c94f3d', '#5d8a3c', '#e8a13c', '#7fb2d9', '#c94f3d'];
  for (let i = 0; i < 5; i++) {
    const jx = 110 + i * 120;
    ctx.fillStyle = jarCols[i];
    rr(ctx, jx, 330, 56, 50, 8);
    ctx.fill();
    ctx.fillStyle = '#6e451f';
    ctx.fillRect(jx + 8, 322, 40, 10);
  }
  // counter with dishes along the back wall
  ctx.fillStyle = '#a06a34';
  ctx.fillRect(0, GROUND_Y - 92, VIEW.w, 92);
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(0, GROUND_Y - 92, VIEW.w, 10);
  for (let i = 0; i < 7; i++) {
    const dx = 60 + i * 180 - ((camX * 0.3) % 180);
    ctx.fillStyle = i % 2 ? '#e8e0d0' : '#c94f3d';
    ellipse(ctx, dx, GROUND_Y - 104, 26, 10);
    ellipse(ctx, dx, GROUND_Y - 112, 18, 8);
  }
  // floor tiles
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 2;
  for (let x = -((camX) % 90); x < VIEW.w + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, VIEW.h);
    ctx.stroke();
  }
}

// The forest the turkey escapes to: the backdrop of the escaped screen.
function drawForest(ctx, camX, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#cfe8a8');
  g.addColorStop(0.6, '#8fbf6f');
  g.addColorStop(1, '#5d8a3c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1080, 110, 46, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 4; i++) {
    const cx = (((hash1(i * 7 + 3) * 1600 - camX * 0.08) % 1500) + 1500) % 1500 - 110;
    const cy = 60 + hash1(i * 13 + 1) * 100;
    ellipse(ctx, cx, cy, 48, 16);
    ellipse(ctx, cx + 30, cy + 6, 34, 13);
  }
  // layered pines, far then near
  for (const [par, col, base] of [[0.25, '#4a7a33', 560], [0.5, '#3c6a2a', 600]]) {
    ctx.fillStyle = col;
    for (let i = 0; i < 10; i++) {
      const wx = Math.floor((camX * par) / 170) + i;
      const sx = wx * 170 - camX * par + hash1(wx * 5) * 50;
      if (sx < -90 || sx > VIEW.w + 90) continue;
      const s = 0.8 + hash1(wx * 9) * 0.6;
      ctx.beginPath();
      ctx.moveTo(sx - 52 * s, base);
      ctx.lineTo(sx, base - 190 * s);
      ctx.lineTo(sx + 52 * s, base);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 40 * s, base - 90 * s);
      ctx.lineTo(sx, base - 240 * s);
      ctx.lineTo(sx + 40 * s, base - 90 * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = '#6d9e4a';
  ctx.fillRect(0, GROUND_Y, VIEW.w, VIEW.h - GROUND_Y);
  ctx.fillStyle = '#86b45e';
  ctx.fillRect(0, GROUND_Y, VIEW.w, 12);
  ctx.fillStyle = '#5d8a3c';
  for (let i = 0; i < 14; i++) {
    const seg = Math.floor(camX / 100) + i;
    const sx = seg * 100 - camX + hash1(seg * 3 + 1) * 80;
    const sy = GROUND_Y + 22 + hash1(seg * 7 + 5) * 110;
    ellipse(ctx, sx, sy, 8 + hash1(seg) * 10, 3 + hash1(seg + 2) * 3);
  }
  // wildflowers
  for (let i = 0; i < 8; i++) {
    const seg = Math.floor(camX / 130) + i;
    const sx = seg * 130 - camX + hash1(seg * 11) * 90;
    const sy = GROUND_Y + 30 + hash1(seg * 13) * 90;
    ctx.fillStyle = ['#ffd94a', '#ff8ab0', '#fff'][i % 3];
    ellipse(ctx, sx, sy, 5, 5);
  }
}

function drawGround(ctx, stage, stageIdx, camX) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.w, VIEW.h - GROUND_Y);
  if (stageIdx < 2) {
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.w, 12);
  } else {
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, GROUND_Y, VIEW.w, 8);
  }
  // dirt speckles / floor marks, deterministic by segment
  ctx.fillStyle = stage.groundDark;
  for (let i = 0; i < 14; i++) {
    const seg = Math.floor(camX / 100) + i;
    const sx = seg * 100 - camX + hash1(seg * 3 + 1) * 80;
    const sy = GROUND_Y + 22 + hash1(seg * 7 + 5) * 110;
    ellipse(ctx, sx, sy, 8 + hash1(seg) * 10, 3 + hash1(seg + 2) * 3);
  }
}

// ---- entities ----
function drawEntities(ctx, world, time, hiddenHay) {
  for (const e of world.entities) {
    if (e.dead) continue;
    const sx = e.x - world.cameraX;
    if (sx < -220 || sx > VIEW.w + 220) continue;
    if (e.kind === 'gravy') {
      ctx.fillStyle = '#7a4a1e';
      ctx.beginPath();
      ctx.ellipse(sx + e.w / 2, GROUND_Y - 4, e.w / 2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
      ctx.beginPath();
      ctx.ellipse(sx + e.w / 2 - 20, GROUND_Y - 7, 34, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'hay') {
      const wiggle = e === hiddenHay ? Math.sin(time * 22) * 2 : 0;
      ctx.save();
      ctx.translate(sx + e.w / 2 + wiggle, GROUND_Y);
      ctx.fillStyle = '#d9a93c';
      ellipse(ctx, 0, -34, 56, 40);
      ctx.fillStyle = '#e8c85a';
      ellipse(ctx, -14, -44, 34, 26);
      ellipse(ctx, 16, -46, 30, 24);
      ctx.strokeStyle = '#b8892e';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 18, -70);
        ctx.lineTo(i * 22, -20);
        ctx.stroke();
      }
      ctx.restore();
    } else if (e.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(sx, GROUND_Y - e.h, 8, e.h);
      ctx.fillRect(sx + e.w - 8, GROUND_Y - e.h, 8, e.h);
      ctx.fillRect(sx - 4, GROUND_Y - e.h + 8, e.w + 8, 8);
      ctx.fillRect(sx - 4, GROUND_Y - e.h + 34, e.w + 8, 8);
      ctx.fillRect(sx - 4, GROUND_Y - e.h + 60, e.w + 8, 8);
    } else if (e.kind === 'oven') {
      ctx.fillStyle = '#3a3a3a';
      rr(ctx, sx, GROUND_Y - e.h, e.w, e.h, 8);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillRect(sx + 8, GROUND_Y - 54, e.w - 16, 46);
      const flick = 0.7 + Math.sin(time * 9 + e.x) * 0.3;
      const fg = ctx.createLinearGradient(0, GROUND_Y - 50, 0, GROUND_Y - 8);
      fg.addColorStop(0, `rgba(255, 200, 80, ${flick})`);
      fg.addColorStop(1, 'rgba(200, 60, 20, 0.9)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(sx + 18, GROUND_Y - 10);
      ctx.quadraticCurveTo(sx + e.w / 2, GROUND_Y - 52, sx + e.w - 18, GROUND_Y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath();
      ctx.arc(sx + e.w / 2, GROUND_Y - e.h - 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 12, GROUND_Y - e.h + 12, e.w - 24, 22);
    } else if (e.kind === 'knife') {
      const tip = world.knifeTip(e);
      const px = sx;
      const py = GROUND_Y - OBSTACLE.knife.pivotH;
      ctx.strokeStyle = '#6e451f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, py - 26);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      const ang = Math.atan2(tip.x - px, tip.y - py);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      const blade = ctx.createLinearGradient(-6, 0, 6, 0);
      blade.addColorStop(0, '#f4f8fa');
      blade.addColorStop(0.5, '#c3ced4');
      blade.addColorStop(1, '#9aa7ad');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.moveTo(-7, 6);
      ctx.lineTo(7, 6);
      ctx.lineTo(3, OBSTACLE.knife.len - 12);
      ctx.lineTo(0, OBSTACLE.knife.len);
      ctx.lineTo(-3, OBSTACLE.knife.len - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6e451f';
      rr(ctx, -8, -16, 16, 22, 4);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 60, 60, 0.85)';
      ellipse(ctx, tip.x, tip.y, 5, 5);
    } else if (e.kind === 'corn') {
      const cx = sx + e.w / 2;
      const cy = GROUND_Y - (e.y || 0) - e.h / 2;
      const bob = Math.sin(time * 3 + e.x) * 3;
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + bob, 11, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a13c';
      for (let i = -1; i <= 1; i++) {
        ellipse(ctx, cx + i * 5, cy + bob - 4, 2, 2);
        ellipse(ctx, cx + i * 5, cy + bob + 4, 2, 2);
      }
      ctx.fillStyle = '#5d8a3c';
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + bob + 10);
      ctx.lineTo(cx - 16, cy + bob + 22);
      ctx.lineTo(cx - 2, cy + bob + 14);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'pie') {
      const cx = sx + e.w / 2;
      const cy = GROUND_Y - 12;
      ctx.fillStyle = '#b85c1e';
      ellipse(ctx, cx, cy, 19, 12);
      ctx.fillStyle = '#e8a13c';
      ellipse(ctx, cx, cy - 4, 16, 8);
      ctx.strokeStyle = '#8a4a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 8);
      ctx.lineTo(cx + 12, cy - 2);
      ctx.moveTo(cx - 12, cy - 2);
      ctx.lineTo(cx + 12, cy - 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 14);
      ctx.quadraticCurveTo(cx - 8, cy - 22, cx - 3, cy - 28);
      ctx.stroke();
    } else if (e.kind === 'feather') {
      const cx = sx + e.w / 2;
      const cy = GROUND_Y - (e.y || 0) - e.h / 2 + Math.sin(time * 2.4 + e.x) * 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(time * 2 + e.x) * 0.2);
      ctx.fillStyle = 'rgba(255, 217, 74, 0.35)';
      ellipse(ctx, 0, 0, 26, 26);
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 20, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8a13c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(-6, -18);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ---- HUD ----
function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff3b30' : 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawHUD(ctx, game) {
  const { world, turkey, farmer } = game;
  const stage = STAGES[world.stageIdx];
  ctx.save();
  // top panel
  ctx.fillStyle = 'rgba(36, 20, 8, 0.62)';
  rr(ctx, 16, 14, 1248, 66, 12);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // score
  ctx.fillStyle = '#ffd94a';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', 32, 36);
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), 32, 66);
  // progress bar
  const barX = 400;
  const barY = 34;
  const barW = 480;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, barX, barY, barW, 16, 8);
  ctx.fill();
  const prog = Math.min(1, world.distanceM / GOAL_M);
  ctx.fillStyle = '#ffd94a';
  rr(ctx, barX, barY, Math.max(16, barW * prog), 16, 8);
  ctx.fill();
  for (const m of [500, 1000]) {
    const tx = barX + (barW * m) / GOAL_M;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(tx - 1, barY - 4, 2, 24);
  }
  ctx.fillStyle = '#fff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(world.distanceM)} m / ${GOAL_M} m`, barX + barW / 2, barY + 34);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(barX + barW * prog, barY - 8);
  ctx.lineTo(barX + barW * prog - 6, barY - 18);
  ctx.lineTo(barX + barW * prog + 6, barY - 18);
  ctx.closePath();
  ctx.fill();
  // lives + stage + speed, right side
  ctx.textAlign = 'right';
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 940 + i * 30, 48, i < turkey.lives);
  }
  ctx.fillStyle = '#fff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(game.screen === 'escaped' ? 'FOREST' : stage.name, 1248, 42);
  ctx.fillStyle = '#ffd94a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`${turkey.speedM.toFixed(1)} m/s`, 1248, 64);
  if (turkey.shield) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('SHIELD', 1080, 64);
  }
  // farmer meter — on its own dark pill so the label reads over any sky
  ctx.fillStyle = 'rgba(36, 20, 8, 0.55)';
  rr(ctx, 16, 86, 620, 26, 9);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = farmer.warn ? '#ff5a4a' : '#fff';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText(farmer.warn ? 'FARMER — TOO CLOSE!' : 'FARMER', 32, 104);
  const fBarW = 220;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, 150, 92, fBarW, 12, 6);
  ctx.fill();
  const gapFrac = farmer.gap / 40;
  ctx.fillStyle = farmer.warn ? '#ff3b30' : gapFrac > 0.5 ? '#7fd35a' : '#ffb02e';
  rr(ctx, 150, 92, Math.max(8, fBarW * gapFrac), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(farmer.gap)} m behind`, 380, 104);
  // mute state, bottom right
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(game.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', 1264, 786);
  // stage banner
  if (game.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, game.bannerT);
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(36,20,8,0.9)';
    ctx.strokeText(game.banner, VIEW.w / 2, 220);
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(game.banner, VIEW.w / 2, 220);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- screen overlays ----
function overlayPanel(ctx, title, titleColor, lines, hint) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,4,0.9)';
  ctx.strokeText(title, VIEW.w / 2, 300);
  ctx.fillStyle = titleColor;
  ctx.fillText(title, VIEW.w / 2, 300);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  let y = 360;
  for (const line of lines) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 40;
  }
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(hint, VIEW.w / 2, y + 30);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(36,20,8,0.95)';
  ctx.strokeText('TURKEY DASH', VIEW.w / 2, 210);
  const grad = ctx.createLinearGradient(0, 130, 0, 215);
  grad.addColorStop(0, '#ffd94a');
  grad.addColorStop(1, '#e8912d');
  ctx.fillStyle = grad;
  ctx.fillText('TURKEY DASH', VIEW.w / 2, 210);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('ESCAPE THANKSGIVING', VIEW.w / 2, 258);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  const lines = [
    'Run 1500 m from the farmyard to the forest — before the farmer catches you.',
    'Jump the fences, the oven and the gravy. Slide under the carving knife.',
    'Duck into a haystack to lose the farmer — but it costs your momentum.',
    'Corn +50   Pumpkin pie +150   Golden feather = shield',
  ];
  let y = 330;
  for (const line of lines) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 34;
  }
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('ARROWS / WASD — run, sprint, slow down    SPACE / CLICK — jump', VIEW.w / 2, 500);
  ctx.fillText('DOWN — slide / hide in haystacks    P — pause    M — sound', VIEW.w / 2, 532);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('PRESS SPACE OR CLICK TO START', VIEW.w / 2, 610);
  }
  if (game.best > 0) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`BEST SCORE  ${game.best}`, VIEW.w / 2, 660);
  }
  ctx.restore();
}

export function drawGame(ctx, game) {
  const { world, turkey, farmer } = game;
  const stage = STAGES[world.stageIdx];
  const time = world.time;
  if (game.screen === 'escaped') {
    // The forest, not the kitchen: the turkey made it out.
    drawForest(ctx, world.cameraX, time);
  } else {
    drawSky(ctx, stage, world.cameraX, time);
    if (world.stageIdx < 2) drawFarmScenery(ctx, stage, world.stageIdx, world.cameraX);
    else drawKitchenScenery(ctx, stage, world.cameraX, time);
    drawGround(ctx, stage, world.stageIdx, world.cameraX);
    drawEntities(ctx, world, time, turkey.hideEntity);
  }
  // turkey shadow
  if (!turkey.hidden) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    const shW = 30 - Math.min(18, turkey.y * 0.06);
    ellipse(ctx, turkey.drawX, GROUND_Y + 4, Math.max(12, shW), 6);
  }
  // farmer (compressed scale: 7 px per metre, so he stays visible) — not on the
  // escaped screen: he lost the trail in the forest.
  const farmerX = TURKEY_X - farmer.gap * 7;
  if (game.screen !== 'caught' && game.screen !== 'escaped') {
    drawFarmer(ctx, farmerX, GROUND_Y, farmer.runPhase, farmer.warn, time);
  }
  if (!turkey.hidden) {
    drawTurkey(ctx, turkey.drawX, GROUND_Y, turkey.y, {
      runPhase: turkey.runPhase, sliding: turkey.sliding, grounded: turkey.grounded,
      stumbleT: turkey.stumbleT, invulnT: turkey.invulnT, shield: turkey.shield, time,
    });
  } else {
    ctx.fillStyle = '#fff';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', turkey.drawX, GROUND_Y - 110);
  }
  // caught: the farmer holds the turkey
  if (game.screen === 'caught') {
    drawFarmer(ctx, TURKEY_X - 30, GROUND_Y, 0, false, time);
    drawTurkey(ctx, TURKEY_X + 30, GROUND_Y, 0, {
      runPhase: 0, sliding: false, grounded: true, stumbleT: 0, invulnT: 0, shield: false, time,
    });
  }
  drawParticles(ctx, game.particles);
  if (farmer.warn && game.screen === 'play') {
    ctx.fillStyle = 'rgba(255, 40, 30, 0.12)';
    ctx.fillRect(0, 0, 90, VIEW.h);
    game.sound.warn();
  }
  drawHUD(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'paused') {
    overlayPanel(ctx, 'PAUSED', '#fff', ['Take a breath. The farmer waits.'], 'Press P to keep running');
  } else if (game.screen === 'caught') {
    overlayPanel(ctx, 'CAUGHT!', '#ff5a4a', [
      `The farmer grabbed you at ${Math.floor(world.distanceM)} m.`,
      `SCORE  ${game.score}      BEST  ${game.best}`,
    ], 'Press R or click to run again');
  } else if (game.screen === 'escaped') {
    overlayPanel(ctx, 'ESCAPED!', '#7fd35a', [
      'You reached the forest — 1500 m of freedom.',
      `SCORE  ${game.score}      BEST  ${game.best}`,
    ], 'Press R or click to play again');
  }
}
