// The turkey: run / jump / slide / hide physics and lives.
// Speed is the world scroll speed; distance is derived from it, so hiding (which
// stops the turkey) really does cost momentum.
import { GROUND_Y, TURKEY_X, PX_PER_M, PHYS } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.y = 0; // height above the ground, px
    this.vy = 0;
    this.grounded = true;
    this.sliding = false;
    this.slideT = 0;
    this.hidden = false;
    this.hideEntity = null;
    this.hideT = 0;
    this.stumbleT = 0;
    this.invulnT = 0;
    this.shield = false;
    this.lives = 3;
    this.speedPx = PHYS.baseSpeed;
    this.runPhase = 0;
    this.drawX = TURKEY_X;
  }

  get speedM() {
    return this.speedPx / PX_PER_M;
  }

  height() {
    return this.sliding ? 36 : 72;
  }

  rect() {
    if (this.hidden) return null;
    const h = this.height();
    return { x: this.drawX - 26, y: GROUND_Y - h - this.y, w: 52, h };
  }

  stumble() {
    this.stumbleT = 0.7;
    this.invulnT = Math.max(this.invulnT, 1.4);
    this.sliding = false;
    this.slideT = 0;
  }

  // sense comes from world.sense(): { inGravy, hideSpot, stageIdx, cameraX }.
  // Returns the events this step produced (jump / land / hide).
  update(dt, ctrl, sense) {
    const events = [];
    if (this.stumbleT > 0) this.stumbleT -= dt;
    if (this.invulnT > 0) this.invulnT -= dt;
    if (this.slideT > 0) {
      this.slideT -= dt;
      if (this.slideT <= 0) this.sliding = false;
    }

    if (this.hidden) {
      this.hideT += dt;
      // The world creeps while the turkey hides: the haystack has to pass.
      this.speedPx += (PHYS.crawlSpeed - this.speedPx) * Math.min(1, 6 * dt);
      if (this.hideEntity) {
        this.drawX = this.hideEntity.x + this.hideEntity.w / 2 - sense.cameraX;
      }
      this.runPhase += dt * 2;
      return events;
    }
    this.drawX = TURKEY_X;

    // Hide: press down right at a haystack to duck inside it. The farmer loses
    // the trail (gap +10, he searches), but the turkey stops dead.
    if (ctrl.down && this.grounded && this.stumbleT <= 0 && sense.hideSpot) {
      this.hidden = true;
      this.hideEntity = sense.hideSpot;
      this.hideT = 0;
      this.sliding = false;
      this.slideT = 0;
      events.push({ type: 'hide', entity: sense.hideSpot });
      return events;
    }

    let target = PHYS.baseSpeed + PHYS.stageBoost * sense.stageIdx;
    if (ctrl.right) target = PHYS.sprintSpeed + PHYS.stageBoost * sense.stageIdx;
    if (ctrl.left) target = PHYS.slowSpeed;
    if (sense.inGravy) target *= 0.55;
    if (this.stumbleT > 0) target = 0;
    const rate = target > this.speedPx ? PHYS.accel : PHYS.accel * 1.6;
    const dv = target - this.speedPx;
    this.speedPx += Math.max(-rate * dt, Math.min(rate * dt, dv));

    if (ctrl.down && this.grounded && this.stumbleT <= 0) {
      this.sliding = true;
      this.slideT = 0.55;
    }
    if (!ctrl.down) {
      this.sliding = false;
      this.slideT = 0;
    }

    if (ctrl.jumpPressed && this.grounded && this.stumbleT <= 0) {
      this.vy = PHYS.jumpV;
      this.grounded = false;
      this.sliding = false;
      this.slideT = 0;
      events.push({ type: 'jump' });
    }

    if (!this.grounded) {
      this.vy -= PHYS.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.grounded = true;
        events.push({ type: 'land' });
      }
    }

    this.runPhase += this.speedPx * dt * 0.045;
    return events;
  }
}
