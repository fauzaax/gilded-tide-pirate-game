// Gilded Tide — cannonballs, firing arcs and what they hit.
// One job: a volley leaves the guns, flies, splashes or strikes home.

import { SHIP } from './config.js';
import { clamp, dist } from './random.js';

export function createCannonballs() {
  return [];
}

// A broadside toward `aimAngle`: three balls fanning across the arc.
export function fireBroadside(balls, from, aimAngle, speed, damage, friendly) {
  const spread = [-0.09, 0, 0.09];
  for (const off of spread) {
    const a = aimAngle + off;
    balls.push({
      x: from.x + Math.cos(a) * 26,
      y: from.y + Math.sin(a) * 26,
      vx: Math.cos(a) * speed + (from.vx || 0) * 0.4,
      vy: Math.sin(a) * speed + (from.vy || 0) * 0.4,
      damage,
      friendly,
      life: 1.6,
      trail: [],
    });
  }
}

// Where the player's guns point: toward the mouse, clamped to a broadside.
// Returns the aim angle and whether the shot is even possible.
export function aimBroadside(ship, mouseWorldX, mouseWorldY) {
  const toMouse = Math.atan2(mouseWorldY - ship.y, mouseWorldX - ship.x);
  // A broadside fires abeam: pick the side the mouse is on.
  const rel = ((toMouse - ship.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  const side = rel >= 0 ? 1 : -1;
  const aim = ship.heading + side * (Math.PI / 2);
  return { aim, side };
}

// The arc the HUD draws on the water: a wedge from the ship toward the aim.
export function firingArc(ship, aimAngle) {
  return {
    x: ship.x,
    y: ship.y,
    angle: aimAngle,
    halfWidth: 0.22,
    range: SHIP.cannonRange,
  };
}

export function updateCannonballs(balls, dt, onHit) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 7) b.trail.shift();
    let dead = b.life <= 0;
    if (!dead) dead = onHit(b);
    if (dead) balls.splice(i, 1);
  }
}

// Did this ball strike a ship's hull? Ships are circles of radius `radius`.
export function ballHitsShip(ball, ship, radius) {
  return dist(ball.x, ball.y, ship.x, ship.y) < radius;
}

export function clampToWorld(ball) {
  ball.x = clamp(ball.x, 0, 4200);
  ball.y = clamp(ball.y, 0, 4200);
}
