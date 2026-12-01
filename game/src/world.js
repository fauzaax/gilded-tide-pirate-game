// Gilded Tide — the sea itself: wind, islands, treasure, storm and drift.
// One job: everything about the world that is not a ship.

import { ISLANDS, TREASURE, WIND, WORLD } from './config.js';
import { clamp, dist, range } from './random.js';

export function createWorld(rng) {
  const world = {
    windAngle: range(rng, 0, Math.PI * 2),
    windTarget: 0,
    windStrength: 0.9,
    windTimer: 0,
    gustPhase: 0,
    gust: 0,
    time: 0,
    treasure: null,
    storm: { x: 2900, y: 1500, r: 320, vx: 14, vy: 9 },
    barrels: [],
    barrelTimer: 4,
    islands: ISLANDS.map((isle) => ({ ...isle })),
  };
  world.windTarget = world.windAngle;
  placeTreasure(world, rng);
  return world;
}

export function placeTreasure(world, rng) {
  for (let tries = 0; tries < 40; tries++) {
    const x = range(rng, 500, WORLD.w - 500);
    const y = range(rng, 500, WORLD.h - 500);
    const clear = world.islands.every((isle) => dist(x, y, isle.x, isle.y) > isle.r + 260);
    if (clear) {
      world.treasure = { x, y, found: false };
      return;
    }
  }
  world.treasure = { x: 2100, y: 2600, found: false };
}

export function updateWorld(world, dt, rng, player) {
  world.time += dt;
  world.windTimer -= dt;
  if (world.windTimer <= 0) {
    world.windTimer = WIND.shiftSeconds * range(rng, 0.7, 1.3);
    world.windTarget = world.windAngle + range(rng, -1.1, 1.1);
  }
  // Veer gently toward the target heading.
  let d = world.windTarget - world.windAngle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  world.windAngle += clamp(d, -0.12 * dt, 0.12 * dt);
  world.windStrength = clamp(
    world.windStrength + range(rng, -0.25, 0.25) * dt,
    WIND.strengthMin,
    WIND.strengthMax,
  );
  world.gustPhase += dt;
  world.gust = Math.max(0, Math.sin(world.gustPhase * ((Math.PI * 2) / WIND.gustSeconds))) * WIND.gustBoost;

  // The storm drifts and bounces off the chart's edges.
  const s = world.storm;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < 300 || s.x > WORLD.w - 300) s.vx *= -1;
  if (s.y < 300 || s.y > WORLD.h - 300) s.vy *= -1;

  // Floating barrels drift with the wind; a new one washes in now and then.
  world.barrelTimer -= dt;
  if (world.barrelTimer <= 0 && world.barrels.length < 9) {
    world.barrelTimer = range(rng, 5, 11);
    const kinds = ['powder', 'rum', 'gold', 'repair'];
    world.barrels.push({
      x: clamp(player.x + range(rng, -900, 900), 120, WORLD.w - 120),
      y: clamp(player.y + range(rng, -900, 900), 120, WORLD.h - 120),
      kind: kinds[Math.floor(rng() * kinds.length)],
      bob: range(rng, 0, Math.PI * 2),
    });
  }
  for (const b of world.barrels) {
    b.bob += dt * 1.6;
    b.x += Math.cos(world.windAngle) * 6 * dt;
    b.y += Math.sin(world.windAngle) * 6 * dt;
  }
}

export function windAt(world) {
  return {
    angle: world.windAngle,
    strength: world.windStrength + world.gust,
  };
}

// Is the point on dry land? Ships that touch an island run aground and stop.
export function islandAt(world, x, y, pad = 0) {
  for (const isle of world.islands) {
    if (dist(x, y, isle.x, isle.y) < isle.r - 8 + pad) return isle;
  }
  return null;
}

export function nearestPort(world, x, y, maxDist = 150) {
  let best = null;
  let bestD = maxDist;
  for (const isle of world.islands) {
    if (!isle.port) continue;
    const d = dist(x, y, isle.x, isle.y) - isle.r;
    if (d < bestD) {
      bestD = d;
      best = isle;
    }
  }
  return best;
}

export function treasureDistance(world, x, y) {
  if (!world.treasure || world.treasure.found) return Infinity;
  return dist(x, y, world.treasure.x, world.treasure.y);
}

export function inStorm(world, x, y) {
  return dist(x, y, world.storm.x, world.storm.y) < world.storm.r;
}

export { TREASURE };
