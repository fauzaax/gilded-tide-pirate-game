// Gilded Tide — the player's ship: helm, sails, cargo and crew.
// One job: how The Salt Wren moves and what she carries.

import { CARGO, CARGO_SPEED_PENALTY, SHIP, WORLD, WIND, windFactor } from './config.js';
import { clamp, dist } from './random.js';
import { islandAt, inStorm, windAt } from './world.js';

export function createShip() {
  return {
    x: 2100,
    y: 2900,
    heading: -Math.PI / 2, // pointing north, up the chart
    speed: 0,
    vx: 0,
    vy: 0,
    sail: 2, // 0 furled, 1 half, 2 full, 3 running rig
    hull: SHIP.hullMax,
    crew: SHIP.crewStart,
    gold: SHIP.goldStart,
    rum: SHIP.rumStart,
    silk: SHIP.silkStart,
    powder: SHIP.powderStart,
    morale: 80,
    reload: 0,
    wakeTimer: 0,
    sailAnim: 0,
    grounded: false,
  };
}

export function cargoWeight(ship) {
  return (
    ship.rum * CARGO.rum.weight +
    ship.silk * CARGO.silk.weight +
    ship.powder * CARGO.powder.weight
  );
}

export function cargoValue(ship) {
  return ship.rum * CARGO.rum.price + ship.silk * CARGO.silk.price;
}

export function updateShip(ship, input, world, dt) {
  // Helm: left and right turn the ship; the turn bites harder at speed.
  const helm = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const steerAuthority = 0.35 + 0.65 * Math.min(1, Math.abs(ship.speed) / 120);
  ship.heading += helm * SHIP.turnRate * steerAuthority * dt;

  // Sails: up and down set more or less canvas.
  if (input.up) ship.sail = 3;
  else if (input.down) ship.sail = 1;
  else if (ship.sail === 3) ship.sail = 2;
  else if (ship.sail === 1) ship.sail = 2;
  if (input.down && input.up) ship.sail = 2;

  const wind = windAt(world);
  const sailPower = [0, 0.45, 0.8, 1][ship.sail];
  const windCatch = windFactor(ship.heading, wind.angle);
  const weight = cargoWeight(ship);
  const loadPenalty = Math.max(0.55, 1 - weight * CARGO_SPEED_PENALTY);
  const stormPush = inStorm(world, ship.x, ship.y) ? 1.25 : 1;
  const target = SHIP.maxSpeed * sailPower * windCatch * wind.strength * loadPenalty * stormPush;

  // Ease toward the target speed: canvas fills, it does not snap.
  ship.speed += clamp(target - ship.speed, -90 * dt, SHIP.accel * dt);
  ship.speed *= 1 - SHIP.drag * 0.12 * dt;

  ship.vx = Math.cos(ship.heading) * ship.speed;
  ship.vy = Math.sin(ship.heading) * ship.speed;
  let nx = ship.x + ship.vx * dt;
  let ny = ship.y + ship.vy * dt;

  // Running aground: an island stops the ship and scrapes the hull.
  const isle = islandAt(world, nx, ny, 14);
  if (isle) {
    ship.grounded = true;
    ship.speed *= 0.2;
    ship.hull = Math.max(0, ship.hull - 6 * dt);
    nx = ship.x;
    ny = ship.y;
  } else {
    ship.grounded = false;
  }

  ship.x = clamp(nx, 60, WORLD.w - 60);
  ship.y = clamp(ny, 60, WORLD.h - 60);
  if (ship.x <= 60 || ship.x >= WORLD.w - 60) ship.vx = 0;
  if (ship.y <= 60 || ship.y >= WORLD.h - 60) ship.vy = 0;

  ship.reload = Math.max(0, ship.reload - dt);
  ship.sailAnim += dt * (0.6 + Math.abs(ship.speed) / 90);
  ship.wakeTimer -= dt;

  // Morale drifts toward the crew's comfort: full holds and full sails please them.
  const comfort = ship.crew >= 8 && ship.sail >= 2 ? 1 : -0.5;
  ship.morale = clamp(ship.morale + comfort * dt * 0.4, 20, 100);
}

// A volley is ready when the guns are loaded and there is powder to burn.
export function canFire(ship) {
  return ship.reload <= 0 && ship.powder >= SHIP.powderPerVolley;
}

export function reloadTime(ship) {
  const crewFactor = clamp(1.5 - ship.crew / SHIP.crewMax, 0.55, 1.2);
  const moraleFactor = 1.15 - ship.morale / 200;
  return SHIP.reloadBase * crewFactor * moraleFactor;
}

export function fireVolley(ship) {
  ship.powder -= SHIP.powderPerVolley;
  ship.reload = reloadTime(ship);
}

export function takeHit(ship, damage) {
  ship.hull = Math.max(0, ship.hull - damage);
  ship.morale = clamp(ship.morale - damage * 0.4, 0, 100);
  return ship.hull <= 0;
}

export function distanceTo(ship, x, y) {
  return dist(ship.x, ship.y, x, y);
}
