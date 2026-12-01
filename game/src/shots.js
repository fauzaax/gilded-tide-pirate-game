// Gilded Tide — staged scenes for screenshots (?shot=<name>).
// One job: pick a moment worth picturing, using only the game's own state.
// The screenshots are real renders of the game's code: the same loop, the
// same renderer, just a chosen position, crew and weather.

import { ENEMIES, VIEW } from './config.js';
import { createEnemy } from './enemy.js';

function screenPosOf(state, wx, wy) {
  return {
    x: wx - state.cam.x + VIEW.w / 2,
    y: wy - state.cam.y + VIEW.h / 2,
  };
}

export function applyShot(state, name, input, rng, fx) {
  const ship = state.ship;
  const world = state.world;

  if (name === 'start') {
    // Title screen over a living sea: our ship under sail, an enemy sail on
    // the horizon, the charted water beneath.
    state.phase = 'title';
    ship.x = 2100;
    ship.y = 2650;
    ship.heading = -0.6;
    ship.sail = 2;
    ship.speed = 90;
    state.cam.x = ship.x;
    state.cam.y = ship.y;
    const foe = createEnemy('sloop', ship.x + 560, ship.y - 260, rng);
    foe.heading = Math.PI * 0.75;
    state.enemies = [foe];
    return;
  }

  // Every other shot is live play, with the HUD, panels and arc on show.
  state.phase = 'play';
  audioUnlock();

  if (name === 'play') {
    // Sailing the chart: wind at our back, a sloop on the horizon, the X
    // on the chart, barrels adrift.
    ship.x = 2100;
    ship.y = 2600;
    ship.heading = -0.5;
    ship.sail = 2;
    ship.speed = 120;
    ship.gold = 148;
    ship.rum = 9;
    ship.silk = 4;
    ship.powder = 14;
    ship.crew = 14;
    ship.hull = 92;
    world.treasure = { x: ship.x + 350, y: ship.y - 250, found: false };
    const foe = createEnemy('sloop', ship.x + 520, ship.y - 300, rng);
    foe.heading = Math.PI * 0.8;
    state.enemies = [foe];
    world.barrels = [
      { x: ship.x + 260, y: ship.y + 180, kind: 'gold', bob: 0 },
      { x: ship.x - 320, y: ship.y + 120, kind: 'rum', bob: 1 },
    ];
    state.cam.x = ship.x;
    state.cam.y = ship.y;
    return;
  }

  if (name === 'battle') {
    // Broadside to broadside: the cannon arc drawn on the water toward a
    // Black Galleon, balls already in the air, splashes rising.
    ship.x = 2100;
    ship.y = 2600;
    ship.heading = -Math.PI / 2;
    ship.sail = 2;
    ship.speed = 60;
    ship.gold = 210;
    ship.rum = 8;
    ship.silk = 3;
    ship.powder = 12;
    ship.crew = 16;
    ship.hull = 82;
    ship.morale = 88;
    const foe = createEnemy('galleon', ship.x + 330, ship.y - 190, rng);
    foe.heading = Math.PI * 0.15;
    foe.hull = 52;
    state.enemies = [foe];
    state.cam.x = ship.x;
    state.cam.y = ship.y;
    // Aim the guns at the galleon so the arc points at it.
    const sp = screenPosOf(state, foe.x, foe.y);
    input.mouseX = sp.x;
    input.mouseY = sp.y;
    // Balls mid-flight and a splash where one just landed.
    state.balls = [
      { x: ship.x + 120, y: ship.y - 70, vx: 320, vy: -180, damage: 9, friendly: true, life: 1.2, trail: [] },
      { x: ship.x + 150, y: ship.y - 40, vx: 320, vy: -150, damage: 9, friendly: true, life: 1.2, trail: [] },
      { x: ship.x + 100, y: ship.y - 95, vx: 320, vy: -210, damage: 9, friendly: true, life: 1.2, trail: [] },
    ];
    fx.burst(foe.x - 60, foe.y + 40, 'rgba(220, 245, 250, 0.8)', 14, 90, 4);
    fx.burst(foe.x, foe.y - 30, '#ff9a3c', 8, 100, 4);
    fx.showBanner('Broadside!', 'The Black Galleon answers', 6);
    return;
  }

  if (name === 'treasure') {
    // The X, the gold, the crew's cheer: the dig just struck it rich.
    ship.x = 2400;
    ship.y = 2300;
    ship.heading = -0.9;
    ship.sail = 1;
    ship.speed = 30;
    ship.gold = 380;
    ship.rum = 5;
    ship.silk = 6;
    ship.powder = 10;
    ship.crew = 18;
    ship.hull = 95;
    ship.morale = 96;
    world.treasure = { x: ship.x + 40, y: ship.y - 30, found: false };
    state.cam.x = ship.x;
    state.cam.y = ship.y;
    fx.burst(world.treasure.x, world.treasure.y, '#f2c14e', 46, 180, 4);
    fx.burst(world.treasure.x, world.treasure.y, '#fff3c4', 24, 130, 3);
    fx.showBanner('TREASURE!', '+120 doubloons from the deep', 6);
    return;
  }

  // Unknown shot name: plain play.
  state.cam.x = ship.x;
  state.cam.y = ship.y;
}

function audioUnlock() {
  // Screenshots run silent; nothing to unlock here.
}
