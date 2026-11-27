// TURKEY DASH — state machine, fixed-step loop, and the ?shot= staging hook.
// Screens: title (with a live attract run) -> play -> paused / caught / escaped.
import { VIEW, STEP, GOAL_M, STAGES, SCORE, PX_PER_M, GROUND_Y } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { drawGame, burst, updateParticles } from './render.js';
import { stageShot, autopilot } from './shots.js';

export class Game {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.world = new World(this.seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.sound = new Sound();
    this.input = new Input(document.getElementById('game'));
    this.particles = [];
    this.screen = 'title';
    this.bonus = 0;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('turkey-dash-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.muted = false;
    this.banner = '';
    this.bannerT = 0;
    this.god = false;
    this.steps = 0;
  }

  get score() {
    return Math.floor(this.world.distanceM) * SCORE.perMeter + this.bonus;
  }

  get time() {
    return this.world.time;
  }

  reset(seed) {
    this.world.reset(seed === undefined ? this.seed : seed);
    this.turkey.reset();
    this.farmer.reset();
    this.bonus = 0;
    this.particles = [];
    this.banner = '';
    this.bannerT = 0;
    this.god = false;
  }

  start() {
    this.sound.ensure();
    if (this.screen !== 'play') {
      this.reset(this.seed);
      this.screen = 'play';
      this.sound.click();
    }
  }

  restart() {
    this.start();
  }

  togglePause() {
    if (this.screen === 'play') this.screen = 'paused';
    else if (this.screen === 'paused') this.screen = 'play';
  }

  toggleMute() {
    this.muted = !this.muted;
    this.sound.setMuted(this.muted);
  }

  // One fixed step of the simulation. Used by the live loop and by staging.
  step(dt, ctrl) {
    const sense = this.world.sense(this.turkey);
    const tEv = this.turkey.update(dt, ctrl, sense);
    const wEv = this.world.update(dt, this.turkey, this.farmer);
    const events = tEv.concat(wEv);
    // God mode (title attract + screenshot fast-forward): hits cost nothing.
    this.applyEvents(this.god ? events.filter((e) => e.type !== 'hit') : events);
    if (!this.god) {
      const stumbled = wEv.some((e) => e.type === 'hit');
      this.farmer.update(dt, this.turkey.speedPx / PX_PER_M, this.world.stageIdx, stumbled);
      this.checkEnd();
    }
    if (this.bannerT > 0) this.bannerT -= dt;
    updateParticles(this.particles, dt);
    this.steps += 1;
  }

  applyEvents(evs) {
    for (const e of evs) {
      if (e.type === 'jump') {
        this.sound.jump();
        burst(this.particles, this.turkey.drawX, GROUND_Y - this.turkey.y - 8, 6, ['#d8b98a', '#c9a06a']);
      } else if (e.type === 'land') {
        burst(this.particles, this.turkey.drawX, GROUND_Y, 4, ['#c9a06a']);
      } else if (e.type === 'pickup') {
        if (e.kind === 'corn') {
          this.bonus += SCORE.corn;
          this.sound.pickup();
        } else if (e.kind === 'pie') {
          this.bonus += SCORE.pie;
          this.sound.pie();
        } else if (e.kind === 'feather') {
          this.turkey.shield = true;
          this.sound.feather();
        }
        burst(this.particles, this.turkey.drawX + 20, 588, 10, ['#ffd94a', '#ff9d2e']);
      } else if (e.type === 'hit') {
        if (this.turkey.shield) {
          this.turkey.shield = false;
          this.turkey.stumble();
          this.sound.hit();
        } else {
          this.turkey.lives -= 1;
          this.turkey.stumble();
          this.sound.hit();
          burst(this.particles, this.turkey.drawX, 588, 16, ['#ffffff', '#e8c85a', '#c94f3d']);
        }
      } else if (e.type === 'hide') {
        this.farmer.gap = Math.min(40, this.farmer.gap + 10);
        this.farmer.searchT = 1.6;
        this.sound.hide();
      } else if (e.type === 'stage') {
        this.bonus += SCORE.stage;
        this.banner = `${STAGES[e.index].name} — IT GETS HOTTER!`;
        this.bannerT = 2.2;
        this.sound.stage();
      }
    }
  }

  checkEnd() {
    if (this.screen !== 'play') return;
    if (this.farmer.caught || this.turkey.lives <= 0) {
      this.screen = 'caught';
      this.sound.lose();
      this.saveBest();
    } else if (this.world.distanceM >= GOAL_M) {
      this.screen = 'escaped';
      this.bonus += SCORE.escape;
      this.sound.win();
      this.saveBest();
    }
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        localStorage.setItem('turkey-dash-best', String(this.best));
      } catch {
        // Best score is a nicety; storage may be unavailable.
      }
    }
  }

  // One frame of input handling + simulation (the live loop calls this at STEP).
  update(dt) {
    const ctrl = this.input.control();
    if (ctrl.mutePressed) this.toggleMute();
    if (this.screen === 'play') {
      if (ctrl.pausePressed) this.togglePause();
      else this.step(dt, ctrl);
    } else if (this.screen === 'paused') {
      if (ctrl.pausePressed) this.togglePause();
    } else if (this.screen === 'title') {
      // Attract mode: the turkey runs on autopilot behind the title.
      this.god = true;
      this.step(dt, autopilot(this));
      this.god = false;
      if (this.world.distanceM > 480) this.reset(this.seed);
      if (ctrl.jumpPressed || ctrl.pointerQueued || ctrl.restartPressed) this.start();
    } else {
      // caught / escaped
      if (ctrl.restartPressed || ctrl.jumpPressed || ctrl.pointerQueued) this.restart();
    }
    this.input.endFrame();
  }
}

// ---- boot ----
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') >>> 0;
const game = new Game(seed);
window.__game = game;

const shot = params.get('shot');
if (shot) {
  // Screenshot staging: run the real simulation forward, render once, flag ready.
  try {
    stageShot(game, shot, seed);
    drawGame(ctx, game);
    window.__shotReady = true;
  } catch (err) {
    window.__shotError = String((err && err.stack) || err);
  }
} else {
  game.input.attach();
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) {
      game.update(STEP);
      acc -= STEP;
      n += 1;
    }
    if (n === 5) acc = 0;
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
