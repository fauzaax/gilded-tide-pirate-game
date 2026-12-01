// Gilded Tide — enemy ships: sloops and galleons that hunt the player.
// One job: the AI that sails them in, holds a firing line and shoots back.

import { ENEMIES, WORLD } from './config.js';
import { angleDelta, clamp, dist, range } from './random.js';
import { islandAt } from './world.js';

export function createEnemy(kind, x, y, rng) {
  const spec = ENEMIES[kind];
  return {
    kind,
    label: spec.label,
    x,
    y,
    heading: range(rng, 0, Math.PI * 2),
    speed: 0,
    hull: spec.hull,
    hullMax: spec.hull,
    reload: range(rng, 1, 2.5),
    fireFlash: 0,
    sunk: false,
    sinkTimer: 0,
    bob: range(rng, 0, Math.PI * 2),
  };
}

// Spawn just off the edge of what the player can see: a sail on the horizon.
export function spawnEnemy(enemies, player, rng, kinds, world) {
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const angle = range(rng, 0, Math.PI * 2);
  const r = range(rng, 620, 780);
  const x = clamp(player.x + Math.cos(angle) * r, 120, WORLD.w - 120);
  const y = clamp(player.y + Math.sin(angle) * r, 120, WORLD.h - 120);
  if (world && islandAt(world, x, y)) return null;
  const enemy = createEnemy(kind, x, y, rng);
  enemies.push(enemy);
  return enemy;
}

export function updateEnemy(enemy, player, dt, rng) {
  if (enemy.sunk) {
    enemy.sinkTimer += dt;
    return;
  }
  const spec = ENEMIES[enemy.kind];
  enemy.bob += dt * 1.4;
  enemy.reload = Math.max(0, enemy.reload - dt);
  enemy.fireFlash = Math.max(0, enemy.fireFlash - dt);

  const d = dist(enemy.x, enemy.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);

  // Steer: close the distance until broadside range, then hold a firing line
  // that keeps the player off the bow — a pirate fights broadside to broadside.
  let desired;
  if (d > spec.range) {
    desired = toPlayer;
  } else if (d < spec.range * 0.55) {
    desired = toPlayer + Math.PI; // too close: fall away
  } else {
    desired = toPlayer + Math.PI / 2; // hold the line, guns to the player
  }
  const turn = clamp(angleDelta(enemy.heading, desired), -1.6 * dt, 1.6 * dt);
  enemy.heading += turn;
  enemy.speed += clamp(spec.speed - enemy.speed, -60 * dt, 45 * dt);

  const nx = enemy.x + Math.cos(enemy.heading) * enemy.speed * dt;
  const ny = enemy.y + Math.sin(enemy.heading) * enemy.speed * dt;
  enemy.x = clamp(nx, 60, WORLD.w - 60);
  enemy.y = clamp(ny, 60, WORLD.h - 60);
}

// The enemy fires when the player is inside its broadside arc.
export function enemyWantsToFire(enemy, player) {
  if (enemy.sunk || enemy.reload > 0) return false;
  const spec = ENEMIES[enemy.kind];
  const d = dist(enemy.x, enemy.y, player.x, player.y);
  if (d > spec.range + 40) return false;
  const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const side = Math.abs(angleDelta(enemy.heading, toPlayer));
  // Broadside means the player is roughly abeam, not dead ahead or astern.
  return side > Math.PI / 4 && side < (Math.PI * 3) / 4;
}

export function enemyFire(enemy) {
  const spec = ENEMIES[enemy.kind];
  enemy.reload = spec.reload * (0.9 + Math.random() * 0.25);
  enemy.fireFlash = 0.25;
}

export function enemyTakeHit(enemy, damage) {
  enemy.hull = Math.max(0, enemy.hull - damage);
  if (enemy.hull <= 0 && !enemy.sunk) {
    enemy.sunk = true;
    enemy.sinkTimer = 0;
    return true;
  }
  return false;
}
