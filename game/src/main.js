// Gilded Tide — the game loop: state, rules, collisions and scoring.
// One job: run the game from title screen to legend or the deep.

import { CARGO, LEGEND_GOLD, SHIP, TREASURE, VIEW, WORLD, ENEMIES } from './config.js';
import { clamp, mulberry32, range } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, updateWorld, placeTreasure, nearestPort, treasureDistance, inStorm } from './world.js';
import { createShip, updateShip, canFire, fireVolley, takeHit, cargoValue } from './ship.js';
import { spawnEnemy, updateEnemy, enemyWantsToFire, enemyFire, enemyTakeHit } from './enemy.js';
import { createCannonballs, fireBroadside, aimBroadside, firingArc, updateCannonballs, ballHitsShip } from './cannon.js';
import {
  createCamera, cameraFollow, drawSea, drawIsland, drawTreasureX, drawStorm, drawBarrel,
  drawPlayerShip, drawEnemyShip, drawCannonArc, drawCannonballs, drawParticles,
  drawHud, drawBanner, drawTitle, drawEndScreen, drawTrade,
} from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const rng = mulberry32(seed);
const shotName = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const state = {
  phase: 'title', // title | play | trade | won | lost
  world: createWorld(rng),
  ship: createShip(),
  enemies: [],
  balls: createCannonballs(),
  particles: [],
  cam: createCamera(),
  score: 0,
  sunkCount: 0,
  spawnTimer: 8,
  banner: null, // { text, sub, timer }
  tradePort: null,
  time: 0,
  creakTimer: 6,
};

function scoreOf() {
  return state.ship.gold + state.sunkCount * 25;
}

function showBanner(text, sub, seconds = 3) {
  state.banner = { text, sub: sub || '', timer: seconds };
}

function burst(x, y, color, count, speed = 120, size = 4) {
  for (let i = 0; i < count; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const v = range(rng, speed * 0.3, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: range(rng, 0.5, 1.1),
      maxLife: 1.1,
      color,
      size: range(rng, size * 0.6, size * 1.4),
    });
  }
}

function screenToWorld(mx, my) {
  return {
    x: mx - VIEW.w / 2 + state.cam.x,
    y: my - VIEW.h / 2 + state.cam.y,
  };
}

function resetGame() {
  state.world = createWorld(mulberry32(seed + Math.floor(Math.random() * 100000)));
  state.ship = createShip();
  state.enemies = [];
  state.balls = createCannonballs();
  state.particles = [];
  state.sunkCount = 0;
  state.spawnTimer = 8;
  state.banner = null;
  state.phase = 'play';
  state.cam.x = state.ship.x;
  state.cam.y = state.ship.y;
}

function playerFire() {
  const ship = state.ship;
  if (!canFire(ship)) return;
  const mouse = screenToWorld(input.mouseX, input.mouseY);
  const { aim } = aimBroadside(ship, mouse.x, mouse.y);
  fireVolley(ship);
  fireBroadside(state.balls, ship, aim, SHIP.ballSpeed, SHIP.ballDamage, true);
  audio.cannon();
  burst(ship.x + Math.cos(aim) * 30, ship.y + Math.sin(aim) * 30, '#ffd25a', 8, 90, 3);
}

function enemyFireAt(enemy) {
  const spec = ENEMIES[enemy.kind];
  enemyFire(enemy);
  const toPlayer = Math.atan2(state.ship.y - enemy.y, state.ship.x - enemy.x);
  const aim = toPlayer + range(rng, -0.1, 0.1);
  fireBroadside(state.balls, enemy, aim, SHIP.ballSpeed * 0.85, spec.damage, false);
  audio.cannon();
}

function collectBarrel(barrel) {
  const ship = state.ship;
  if (barrel.kind === 'powder') {
    ship.powder += 6;
    showBanner('Powder keg fished out!', '+6 powder', 2);
  } else if (barrel.kind === 'rum') {
    ship.rum += 4;
    showBanner('Rum adrift!', '+4 rum for the hold', 2);
  } else if (barrel.kind === 'gold') {
    ship.gold += 15;
    showBanner('Flotsam gold!', '+15 doubloons', 2);
  } else {
    ship.hull = Math.min(100, ship.hull + 10);
    showBanner('Salvaged timber', '+10 hull', 2);
  }
  audio.coin();
  burst(barrel.x, barrel.y, '#f2c14e', 14, 100, 3);
}

function digTreasure() {
  const ship = state.ship;
  const t = state.world.treasure;
  ship.gold += TREASURE.gold;
  audio.dig();
  burst(t.x, t.y, '#f2c14e', 40, 170, 4);
  burst(t.x, t.y, '#fff3c4', 20, 120, 3);
  showBanner('TREASURE!', `+${TREASURE.gold} doubloons from the deep`, 3.5);
  placeTreasure(state.world, rng);
  if (ship.gold >= LEGEND_GOLD) winGame();
}

function winGame() {
  state.phase = 'won';
  state.score = scoreOf();
  audio.victory();
  audio.stopShanty();
}

function loseGame() {
  state.phase = 'lost';
  state.score = scoreOf();
  audio.defeat();
  audio.stopShanty();
  burst(state.ship.x, state.ship.y, '#7fb8c9', 50, 150, 5);
}

function tradeAction(n) {
  const ship = state.ship;
  if (n === 1) {
    const value = cargoValue(ship);
    if (value <= 0) {
      showBanner('Hold is empty', 'Nothing to sell, Captain', 2);
      return;
    }
    ship.gold += value;
    ship.rum = 0;
    ship.silk = 0;
    audio.coin();
    showBanner('Cargo sold!', `+${value} doubloons`, 2);
  } else if (n === 2) {
    const need = Math.ceil((100 - ship.hull) / 5);
    const spend = Math.min(need, ship.gold);
    if (spend <= 0) {
      showBanner('No repairs needed', 'Or no gold to pay for them', 2);
      return;
    }
    ship.gold -= spend;
    ship.hull = Math.min(100, ship.hull + spend * 5);
    audio.coin();
    showBanner('Shipwrights at work', `+${spend * 5} hull for ${spend} gold`, 2);
  } else if (n === 3) {
    const space = 24 - ship.crew;
    const afford = Math.floor(ship.gold / 5);
    const hired = Math.min(space, afford);
    if (hired <= 0) {
      showBanner('No crew to hire', 'The tavern is empty — or your purse', 2);
      return;
    }
    ship.gold -= hired * 5;
    ship.crew += hired;
    ship.morale = clamp(ship.morale + hired * 2, 0, 100);
    audio.coin();
    showBanner(`${hired} sailors sign on!`, 'The crew grows stronger', 2);
  }
  if (ship.gold >= LEGEND_GOLD) winGame();
}

function update(dt) {
  const pressed = input.consume();
  state.time += dt;

  if (pressed.muteToggle) {
    audio.muted = !audio.muted;
    if (audio.muted) audio.stopShanty();
    else if (state.phase === 'play') audio.startShanty();
  }

  if (state.phase === 'title') {
    // The sea lives behind the title: drift the camera in a slow circle.
    state.cam.x = 2100 + Math.cos(state.time * 0.05) * 260;
    state.cam.y = 2600 + Math.sin(state.time * 0.04) * 180;
    updateWorld(state.world, dt, rng, state.ship);
    if (pressed.anyKey) {
      audio.unlock();
      audio.startShanty();
      state.phase = 'play';
      showBanner('Set sail!', 'Reach 500 gold to become a Pirate Legend', 3.5);
    }
    return;
  }

  if (state.phase === 'won' || state.phase === 'lost') {
    updateWorld(state.world, dt, rng, state.ship);
    updateParticles(dt);
    if (pressed.anyKey) resetGame();
    return;
  }

  if (state.phase === 'trade') {
    if (pressed.trade) tradeAction(pressed.trade);
    if (pressed.interact || pressed.escape) state.phase = 'play';
    return;
  }

  // --- play ---
  const ship = state.ship;
  updateShip(ship, input, state.world, dt);
  updateWorld(state.world, dt, rng, ship);

  // Wake foam while under way.
  if (Math.abs(ship.speed) > 40 && ship.wakeTimer <= 0) {
    ship.wakeTimer = 0.12;
    state.particles.push({
      x: ship.x - Math.cos(ship.heading) * 34 + range(rng, -6, 6),
      y: ship.y - Math.sin(ship.heading) * 34 + range(rng, -6, 6),
      vx: 0, vy: 0, life: 0.9, maxLife: 0.9, color: 'rgba(220, 245, 250, 0.5)', size: 5,
    });
  }

  // A sailor's creak now and then.
  state.creakTimer -= dt;
  if (state.creakTimer <= 0) {
    state.creakTimer = range(rng, 9, 18);
    audio.creak();
  }

  // Enemy sails on the horizon: keep the pressure on, but never a fleet.
  state.spawnTimer -= dt;
  const cap = 2 + (state.sunkCount >= 4 ? 1 : 0);
  const alive = state.enemies.filter((e) => !e.sunk).length;
  if (state.spawnTimer <= 0 && alive < cap) {
    state.spawnTimer = range(rng, 10, 16);
    const kinds = state.sunkCount >= 2 ? ['sloop', 'sloop', 'galleon'] : ['sloop'];
    spawnEnemy(state.enemies, ship, rng, kinds, state.world);
  }
  for (const enemy of state.enemies) {
    updateEnemy(enemy, ship, dt, rng);
    if (enemyWantsToFire(enemy, ship)) enemyFireAt(enemy);
  }
  state.enemies = state.enemies.filter((e) => !e.sunk || e.sinkTimer < 2.5);

  // Cannonballs: splashes, strikes, sinkings.
  updateCannonballs(state.balls, dt, (ball) => {
    if (ball.life <= 0) {
      burst(ball.x, ball.y, 'rgba(220, 245, 250, 0.8)', 6, 60, 3);
      audio.splash();
      return true;
    }
    if (ball.friendly) {
      for (const enemy of state.enemies) {
        if (enemy.sunk) continue;
        const spec = ENEMIES[enemy.kind];
        if (ballHitsShip(ball, enemy, 30 * spec.scale)) {
          const sunk = enemyTakeHit(enemy, ball.damage);
          burst(ball.x, ball.y, '#ff9a3c', 12, 130, 4);
          burst(ball.x, ball.y, '#5a5a5a', 8, 60, 5);
          audio.hit();
          if (sunk) {
            state.sunkCount += 1;
            ship.gold += spec.gold;
            ship.morale = clamp(ship.morale + 8, 0, 100);
            showBanner(`${spec.label} sunk!`, `+${spec.gold} gold · crew cheers`, 3);
            audio.coin();
            burst(enemy.x, enemy.y, '#f2c14e', 26, 150, 4);
            // The wreck leaves something floating.
            state.world.barrels.push({
              x: enemy.x, y: enemy.y, kind: 'gold', bob: 0,
            });
            if (ship.gold >= LEGEND_GOLD) winGame();
          }
          return true;
        }
      }
    } else if (ballHitsShip(ball, ship, 30)) {
      const sunk = takeHit(ship, ball.damage);
      burst(ball.x, ball.y, '#ff9a3c', 10, 120, 4);
      audio.hit();
      if (sunk) loseGame();
      return true;
    }
    return false;
  });

  // Floating barrels: sail over one to pick it up.
  for (let i = state.world.barrels.length - 1; i >= 0; i--) {
    const b = state.world.barrels[i];
    if (Math.hypot(b.x - ship.x, b.y - ship.y) < 36) {
      state.world.barrels.splice(i, 1);
      collectBarrel(b);
    }
  }

  // Fire when the Captain says so.
  if (pressed.fire && canFire(ship)) playerFire();

  // Dig where the X marks, or dock at a port.
  const port = nearestPort(state.world, ship.x, ship.y, 170);
  if (pressed.interact) {
    if (treasureDistance(state.world, ship.x, ship.y) < TREASURE.digRadius) {
      digTreasure();
    } else if (port) {
      state.tradePort = port;
      state.phase = 'trade';
    }
  }

  // Storm shove: the storm drags a ship caught inside it.
  if (inStorm(state.world, ship.x, ship.y)) {
    ship.x += Math.cos(state.world.windAngle) * 26 * dt;
    ship.y += Math.sin(state.world.windAngle) * 26 * dt;
  }

  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  updateParticles(dt);
  cameraFollow(state.cam, ship.x, ship.y, dt);
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

function render() {
  const { world, ship, cam } = state;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawSea(ctx, cam, world, state.time);
  for (const isle of world.islands) drawIsland(ctx, cam, isle, state.time);
  drawTreasureX(ctx, cam, world.treasure, state.time);
  drawStorm(ctx, cam, world.storm, state.time);
  for (const b of world.barrels) drawBarrel(ctx, cam, b, state.time);

  // The cannon arc, drawn on the water while the guns are ready.
  if (state.phase === 'play' && ship.powder > 0) {
    const mouse = screenToWorld(input.mouseX, input.mouseY);
    const { aim } = aimBroadside(ship, mouse.x, mouse.y);
    drawCannonArc(ctx, cam, firingArc(ship, aim));
  }

  for (const enemy of state.enemies) drawEnemyShip(ctx, cam, enemy);
  drawPlayerShip(ctx, cam, ship);
  drawCannonballs(ctx, cam, state.balls);
  drawParticles(ctx, cam, state.particles);

  if (state.phase === 'title') {
    drawTitle(ctx, state.time);
  } else {
    drawHud(ctx, { ship, world, enemies: state.enemies, score: scoreOf(), sunkCount: state.sunkCount });
    const port = state.phase === 'play' ? nearestPort(world, ship.x, ship.y, 170) : null;
    if (port && state.phase === 'play') {
      ctx.fillStyle = 'rgba(20, 26, 34, 0.78)';
      ctx.beginPath();
      ctx.roundRect(VIEW.w / 2 - 150, VIEW.h - 66, 300, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#f2c14e';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Press E to dock at ${port.name}`, VIEW.w / 2, VIEW.h - 50);
    }
    if (treasureDistance(world, ship.x, ship.y) < TREASURE.digRadius && state.phase === 'play') {
      ctx.fillStyle = 'rgba(20, 26, 34, 0.78)';
      ctx.beginPath();
      ctx.roundRect(VIEW.w / 2 - 150, VIEW.h - 66, 300, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#f2c14e';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press E to dig for treasure!', VIEW.w / 2, VIEW.h - 50);
    }
    if (state.banner) {
      const alpha = clamp(state.banner.timer, 0, 1);
      drawBanner(ctx, state.banner.text, state.banner.sub, alpha);
    }
    if (state.phase === 'trade' && state.tradePort) drawTrade(ctx, ship, state.tradePort);
    if (state.phase === 'won') drawEndScreen(ctx, true, state.score, state.sunkCount, ship.gold);
    if (state.phase === 'lost') drawEndScreen(ctx, false, state.score, state.sunkCount, ship.gold);
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// Staged scenes for screenshots: the same game, the same renderer,
// just a moment chosen in advance (?shot=play, battle, treasure, start).
if (shotName) {
  applyShot(state, shotName, input, rng, { showBanner, burst });
}

requestAnimationFrame(frame);
