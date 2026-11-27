// The farmer: a gap in metres behind the turkey. He runs a little slower than the
// turkey's cruising speed, so every stumble, gravy puddle or slowdown lets him
// close in — and hiding makes him lose the trail and search for a while.
import { FARMER } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER.startGap;
    this.searchT = 0;
    this.surgeT = 0;
    this.runPhase = 0;
    this.warn = false;
  }

  update(dt, turkeySpeedM, stageIdx, stumbled) {
    if (stumbled) this.surgeT = 1.0;
    if (this.surgeT > 0) this.surgeT -= dt;
    if (this.searchT > 0) this.searchT -= dt;
    let fSpeed = FARMER.baseSpeed + FARMER.stageBoost * stageIdx;
    if (this.surgeT > 0) fSpeed += FARMER.surge;
    if (this.searchT > 0) fSpeed *= 0.25;
    // The gap grows when the turkey outruns the farmer and shrinks whenever
    // the turkey is slower (stumble, gravy, hiding crawl).
    this.gap += (turkeySpeedM - fSpeed) * dt;
    if (this.gap < 0) this.gap = 0;
    if (this.gap > FARMER.maxGap) this.gap = FARMER.maxGap;
    this.warn = this.gap < 8;
    this.runPhase += dt * 10;
  }

  get caught() {
    return this.gap <= 0;
  }
}
