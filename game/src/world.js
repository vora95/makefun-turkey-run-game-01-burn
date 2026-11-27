// The world: seeded spawner, scenery queries, stage logic and collisions.
// Entities live in world px; screen x = entity.x - cameraX. The turkey is fixed
// at TURKEY_X on screen while the world scrolls past it.
import { VIEW, GROUND_Y, TURKEY_X, PX_PER_M, STEP, STAGES, OBSTACLE } from './config.js';
import { mulberry32, range, chance } from './random.js';

function circleRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class World {
  constructor(seed) {
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed >>> 0;
    this.rng = mulberry32(this.seed);
    this.steps = 0;
    this.time = 0;
    this.distancePx = 0;
    this.distanceM = 0;
    this.cameraX = -TURKEY_X;
    this.stageIdx = 0;
    this.entities = [];
    this.nextSpawnX = 1000;
    this.god = false;
  }

  stageIndex() {
    if (this.distanceM >= STAGES[2].from) return 2;
    if (this.distanceM >= STAGES[1].from) return 1;
    return 0;
  }

  add(e) {
    e.dead = false;
    e.hit = false;
    this.entities.push(e);
    return e;
  }

  // One obstacle pattern at world x; advances nextSpawnX past it plus a gap.
  spawnPattern(x) {
    const stage = this.stageIndex();
    const gapBase = 330 - stage * 25;
    const gap = () => gapBase + range(this.rng, 0, 240 - stage * 20);
    const table = [['fence', 18], ['fence2', 10], ['hay', 14]];
    if (stage >= 1) {
      table.push(['oven', 14]);
      table.push(['knife', 12]);
    }
    table.push(['gravy', 12]);
    if (stage >= 2) table.push(['combo', 8]);
    table.push(['pickups', 8]);
    table.push(['feather', 4]);
    let total = 0;
    for (const [, w] of table) total += w;
    let roll = this.rng() * total;
    let kind = 'fence';
    for (const [k, w] of table) {
      roll -= w;
      if (roll <= 0) {
        kind = k;
        break;
      }
    }

    if (kind === 'fence') {
      this.add({ kind: 'fence', x, w: OBSTACLE.fence.w, h: OBSTACLE.fence.h });
      if (chance(this.rng, 0.6)) this.add({ kind: 'corn', x: x + 4, y: 130, w: 24, h: 24 });
      this.nextSpawnX = x + OBSTACLE.fence.w + gap();
    } else if (kind === 'fence2') {
      this.add({ kind: 'fence', x, w: OBSTACLE.fence.w, h: OBSTACLE.fence.h });
      this.add({ kind: 'fence', x: x + 150, w: OBSTACLE.fence.w, h: OBSTACLE.fence.h });
      if (chance(this.rng, 0.5)) this.add({ kind: 'corn', x: x + 154, y: 130, w: 24, h: 24 });
      this.nextSpawnX = x + 150 + OBSTACLE.fence.w + gap();
    } else if (kind === 'hay') {
      this.add({ kind: 'hay', x, w: OBSTACLE.hay.w, h: OBSTACLE.hay.h });
      if (chance(this.rng, 0.5)) this.add({ kind: 'pie', x: x + 150, y: 0, w: 36, h: 36 });
      this.nextSpawnX = x + OBSTACLE.hay.w + gap();
    } else if (kind === 'oven') {
      this.add({ kind: 'oven', x, w: OBSTACLE.oven.w, h: OBSTACLE.oven.h });
      if (chance(this.rng, 0.5)) this.add({ kind: 'corn', x: x + 10, y: 140, w: 24, h: 24 });
      this.nextSpawnX = x + OBSTACLE.oven.w + gap();
    } else if (kind === 'knife') {
      this.add({
        kind: 'knife', x, w: OBSTACLE.knife.w, h: 0,
        period: 1.7 - stage * 0.12, phase: this.rng() * Math.PI * 2,
      });
      this.nextSpawnX = x + OBSTACLE.knife.w + gap();
    } else if (kind === 'gravy') {
      this.add({ kind: 'gravy', x, w: OBSTACLE.gravy.w, h: OBSTACLE.gravy.h });
      if (chance(this.rng, 0.5)) this.add({ kind: 'corn', x: x + 60, y: 130, w: 24, h: 24 });
      this.nextSpawnX = x + OBSTACLE.gravy.w + gap();
    } else if (kind === 'combo') {
      this.add({ kind: 'fence', x, w: OBSTACLE.fence.w, h: OBSTACLE.fence.h });
      this.add({
        kind: 'knife', x: x + 320, w: OBSTACLE.knife.w, h: 0,
        period: 1.7 - stage * 0.12, phase: this.rng() * Math.PI * 2,
      });
      this.nextSpawnX = x + 320 + OBSTACLE.knife.w + gap();
    } else if (kind === 'pickups') {
      if (chance(this.rng, 0.5)) {
        this.add({ kind: 'corn', x, y: 0, w: 24, h: 24 });
        this.add({ kind: 'corn', x: x + 55, y: 0, w: 24, h: 24 });
        this.add({ kind: 'corn', x: x + 110, y: 0, w: 24, h: 24 });
      } else {
        this.add({ kind: 'pie', x: x + 40, y: 0, w: 36, h: 36 });
      }
      this.nextSpawnX = x + 180 + gap() * 0.6;
    } else {
      // feather: a rare golden feather high up — a shield, worth a jump.
      this.add({ kind: 'feather', x, y: 130, w: 32, h: 32 });
      this.nextSpawnX = x + 40 + gap();
    }
  }

  // What the turkey needs to know before it moves: gravy underfoot, a haystack
  // to hide in, the current stage, the camera (for the hidden draw position).
  sense(turkey) {
    let inGravy = false;
    let hideSpot = null;
    const tx0 = TURKEY_X - 30;
    const tx1 = TURKEY_X + 30;
    for (const e of this.entities) {
      if (e.dead) continue;
      const sx = e.x - this.cameraX;
      if (sx > VIEW.w + 100 || sx + e.w < -100) continue;
      if (e.kind === 'gravy' && sx < tx1 && sx + e.w > tx0) inGravy = true;
      if (e.kind === 'hay' && !e.hit && sx + e.w > TURKEY_X - 70 && sx < TURKEY_X + 60) hideSpot = e;
    }
    return { inGravy, hideSpot, stageIdx: this.stageIndex(), cameraX: this.cameraX };
  }

  // Blade tip of a swinging carving knife, in screen coords, dtAhead seconds
  // from now (the world scrolls at speedPx while we wait).
  tipAt(e, dtAhead, speedPx) {
    const t = this.time + dtAhead;
    const th = OBSTACLE.knife.amp * Math.sin((2 * Math.PI * (t + e.phase)) / e.period);
    const camX = this.cameraX + (speedPx || 0) * dtAhead;
    const px = e.x - camX;
    const py = GROUND_Y - OBSTACLE.knife.pivotH;
    return {
      x: px + OBSTACLE.knife.len * Math.sin(th),
      y: py + OBSTACLE.knife.len * Math.cos(th),
    };
  }

  knifeTip(e) {
    return this.tipAt(e, 0, 0);
  }

  update(dt, turkey, farmer) {
    const events = [];
    this.steps += 1;
    this.time = this.steps * STEP;
    this.distancePx += turkey.speedPx * dt;
    this.distanceM = this.distancePx / PX_PER_M;
    this.cameraX = this.distancePx - TURKEY_X;

    const stage = this.stageIndex();
    if (stage !== this.stageIdx) {
      this.stageIdx = stage;
      events.push({ type: 'stage', index: stage });
    }

    while (this.nextSpawnX < this.cameraX + VIEW.w + 500) {
      this.spawnPattern(this.nextSpawnX);
    }
    this.entities = this.entities.filter((e) => e.x + (e.w || 80) > this.cameraX - 320);

    // The hide ends only once the haystack has fully passed the turkey, so the
    // turkey never pops out still overlapping it (that cost a life on emerge).
    if (turkey.hidden && turkey.hideEntity) {
      const e = turkey.hideEntity;
      const centreX = e.x + e.w / 2 - this.cameraX;
      if (centreX < TURKEY_X - 82 || turkey.hideT > 3) {
        turkey.hidden = false;
        turkey.hideEntity = null;
        turkey.invulnT = Math.max(turkey.invulnT, 1.0);
        events.push({ type: 'emerge' });
      }
    }

    if (!turkey.hidden) {
      const r = turkey.rect();
      for (const e of this.entities) {
        if (e.dead) continue;
        const sx = e.x - this.cameraX;
        if (sx > VIEW.w + 100 || sx + e.w < -100) continue;
        if (e.kind === 'corn' || e.kind === 'pie' || e.kind === 'feather') {
          const rad = e.kind === 'corn' ? 14 : 18;
          const cx = sx + e.w / 2;
          const cy = GROUND_Y - (e.y || 0) - e.h / 2;
          if (r && circleRect(cx, cy, rad, r)) {
            e.dead = true;
            events.push({ type: 'pickup', kind: e.kind });
          }
          continue;
        }
        if (e.kind === 'gravy') continue; // handled by sense()
        if (e.kind === 'knife') {
          const tip = this.knifeTip(e);
          if (r && circleRect(tip.x, tip.y, 24, r) && turkey.invulnT <= 0 && !this.god) {
            e.hit = true;
            events.push({ type: 'hit', entity: e });
          }
          continue;
        }
        // Solid obstacles: fence, haystack, oven.
        const er = { x: sx, y: GROUND_Y - e.h, w: e.w, h: e.h };
        if (r && rectsOverlap(r, er) && turkey.invulnT <= 0 && !e.hit && !this.god) {
          e.hit = true;
          events.push({ type: 'hit', entity: e });
        }
      }
    }
    return events;
  }
}
