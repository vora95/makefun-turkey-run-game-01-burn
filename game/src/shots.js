// Screenshot staging behind ?shot=title|play|kitchen|escaped.
// Every scene plays the real rules forward from a fresh world with a fixed seed,
// steered by a simple autopilot, so each frame is what a short game really looks
// like and the same seed always gives the same frame.
import { STEP, GOAL_M, GROUND_Y, TURKEY_X } from './config.js';

// Steer the turkey: jump the solid obstacles and the gravy, time the carving
// knife (sprint through while its blade is high, wait while it is low), and
// grab high pickups when the way is clear.
export function autopilot(game) {
  const { world, turkey } = game;
  const ctrl = { left: false, right: false, down: false, jumpPressed: false };
  if (turkey.hidden || turkey.stumbleT > 0) return ctrl;
  const speed = Math.max(120, turkey.speedPx);

  let threat = null;
  let threatDist = Infinity;
  for (const e of world.entities) {
    if (e.dead) continue;
    const sx = e.x - world.cameraX;
    if (sx < TURKEY_X - 40 || sx > TURKEY_X + 460) continue;
    const d = sx - TURKEY_X;
    if (d < threatDist) {
      threatDist = d;
      threat = e;
    }
  }

  if (threat) {
    if (threat.kind === 'knife') {
      const eta = threatDist / speed;
      const tip = world.tipAt(threat, eta, speed);
      const dangerous = tip.y > GROUND_Y - 100 && Math.abs(tip.x - TURKEY_X) < 60;
      if (!dangerous) {
        ctrl.right = true; // blade will be high when we arrive: sprint through
      } else if (threatDist < 90 && turkey.grounded) {
        ctrl.jumpPressed = true; // too close to wait: hop over the low tip
        ctrl.right = true;
      } else {
        ctrl.left = true; // wait for the blade to swing up
      }
      return ctrl;
    }
    if (threat.kind === 'gravy') {
      if (threatDist < speed * 0.3 + 40 && turkey.grounded) ctrl.jumpPressed = true;
      ctrl.right = true;
      return ctrl;
    }
    // Solid obstacle: fence, haystack, oven.
    if (threatDist < speed * 0.3 && turkey.grounded) ctrl.jumpPressed = true;
    ctrl.right = true;
    return ctrl;
  }

  // No threat ahead: chase a high pickup when the way is clear.
  for (const e of world.entities) {
    if (e.dead) continue;
    const sx = e.x - world.cameraX;
    if (((e.kind === 'corn' && e.y >= 120) || e.kind === 'feather') && sx > TURKEY_X && sx < TURKEY_X + 200 && turkey.grounded) {
      ctrl.jumpPressed = true;
    }
  }
  ctrl.right = true;
  return ctrl;
}

// Set the game to the named scene and return. Kitchen / escaped fast-forward
// in god mode (hits cost nothing) until the run reaches that stage, then play
// a few normal seconds so the frame is a real play frame.
export function stageShot(game, name, seed) {
  game.reset(seed);
  if (name === 'title') {
    game.screen = 'title';
    game.god = true;
    for (let i = 0; i < Math.round(2.5 / STEP); i++) game.step(STEP, autopilot(game));
    game.god = false;
    return;
  }
  if (name === 'play') {
    game.screen = 'play';
    for (let i = 0; i < Math.round(16 / STEP); i++) {
      game.step(STEP, autopilot(game));
      if (game.screen !== 'play') break;
    }
    if (game.screen !== 'play') {
      // The pilot got caught: restage a shorter run.
      game.reset(seed);
      game.screen = 'play';
      for (let i = 0; i < Math.round(8 / STEP); i++) {
        game.step(STEP, autopilot(game));
        if (game.screen !== 'play') break;
      }
    }
    return;
  }
  if (name === 'kitchen') {
    game.god = true;
    let n = 0;
    while (game.world.distanceM < 1050 && n < 12000) {
      game.step(STEP, autopilot(game));
      n += 1;
    }
    game.god = false;
    game.turkey.lives = 3;
    game.farmer.gap = 20;
    game.turkey.invulnT = 1.5;
    game.screen = 'play';
    for (let i = 0; i < Math.round(4 / STEP); i++) {
      game.step(STEP, autopilot(game));
      if (game.screen !== 'play') break;
    }
    return;
  }
  if (name === 'escaped') {
    game.god = true;
    let n = 0;
    while (game.world.distanceM < GOAL_M && n < 20000) {
      game.step(STEP, autopilot(game));
      n += 1;
    }
    game.god = false;
    game.screen = 'escaped';
    game.bonus += 2000;
    if (game.score > game.best) game.best = game.score;
    return;
  }
  game.screen = 'title';
}
