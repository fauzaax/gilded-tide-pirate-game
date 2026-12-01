// Gilded Tide — everything the eye sees: sea, ships, chart and panels.
// One job: draw the world, the ships and the HUD from the game state.

import { COLORS, SHIP, VIEW, WORLD, ENEMIES, LEGEND_GOLD } from './config.js';
import { clamp } from './random.js';

export function createCamera() {
  return { x: 2100, y: 2900 };
}

export function cameraFollow(cam, x, y, dt) {
  const k = 1 - Math.pow(0.0015, dt);
  cam.x += (x - cam.x) * k;
  cam.y += (y - cam.y) * k;
  cam.x = clamp(cam.x, VIEW.w / 2 - 200, WORLD.w - VIEW.w / 2 + 200);
  cam.y = clamp(cam.y, VIEW.h / 2 - 200, WORLD.h - VIEW.h / 2 + 200);
}

function toScreen(cam, x, y) {
  return { x: x - cam.x + VIEW.w / 2, y: y - cam.y + VIEW.h / 2 };
}

function onScreen(cam, x, y, margin = 120) {
  const s = toScreen(cam, x, y);
  return s.x > -margin && s.x < VIEW.w + margin && s.y > -margin && s.y < VIEW.h + margin;
}

export function drawSea(ctx, cam, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#146b84');
  g.addColorStop(0.5, '#0e4a60');
  g.addColorStop(1, '#0a3345');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Faint chart lines on the water: this is a charted sea.
  ctx.strokeStyle = 'rgba(232, 217, 176, 0.07)';
  ctx.lineWidth = 1;
  const step = 260;
  const ox = -((cam.x - VIEW.w / 2) % step);
  const oy = -((cam.y - VIEW.h / 2) % step);
  ctx.beginPath();
  for (let x = ox; x < VIEW.w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.h);
  }
  for (let y = oy; y < VIEW.h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.w, y);
  }
  ctx.stroke();

  // Rolling swell: long soft wave lines drifting with the wind.
  ctx.strokeStyle = 'rgba(200, 235, 245, 0.2)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const wx = ((i * 397 + time * 22) % (VIEW.w + 240)) - 120;
    const wy = (i * 173) % VIEW.h;
    const len = 60 + (i % 5) * 22;
    ctx.beginPath();
    ctx.moveTo(wx, wy + Math.sin(time * 0.9 + i) * 6);
    ctx.quadraticCurveTo(wx + len / 2, wy + Math.sin(time * 0.9 + i) * 6 - 7, wx + len, wy + Math.sin(time * 0.9 + i) * 6);
    ctx.stroke();
  }

  // Compass rose painted on the water, drifting with the chart.
  const rose = toScreen(cam, 2100, 2100);
  if (rose.x > -80 && rose.x < VIEW.w + 80 && rose.y > -80 && rose.y < VIEW.h + 80) {
    ctx.save();
    ctx.translate(rose.x, rose.y);
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#e8d9b0';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawIsland(ctx, cam, isle, time) {
  if (!onScreen(cam, isle.x, isle.y, isle.r + 40)) return;
  const s = toScreen(cam, isle.x, isle.y);
  // Sand ring, then green heart, then a palm or two.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.arc(s.x, s.y, isle.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(s.x, s.y, isle.r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.palm;
  for (let i = 0; i < 3; i++) {
    const a = (i * 2.1) + 0.6;
    const px = s.x + Math.cos(a) * isle.r * 0.4;
    const py = s.y + Math.sin(a) * isle.r * 0.4;
    ctx.beginPath();
    ctx.arc(px, py, 9 + (i % 2) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isle.port) {
    // A little dock jutting into the sea.
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(s.x - 4, s.y + isle.r * 0.55, 10, 44);
    ctx.fillStyle = '#5d4126';
    ctx.fillRect(s.x - 10, s.y + isle.r * 0.55 + 40, 22, 8);
  }
  // Name inked on the chart.
  ctx.fillStyle = 'rgba(43, 33, 24, 0.85)';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name, s.x, s.y - isle.r - 8);
}

export function drawTreasureX(ctx, cam, treasure, time) {
  if (!treasure || treasure.found) return;
  if (!onScreen(cam, treasure.x, treasure.y, 60)) return;
  const s = toScreen(cam, treasure.x, treasure.y);
  const pulse = 1 + Math.sin(time * 3) * 0.12;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(14, 14);
  ctx.moveTo(14, -14);
  ctx.lineTo(-14, 14);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(242, 193, 78, 0.9)';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('X marks the spot', s.x, s.y + 30);
}

export function drawStorm(ctx, cam, storm, time) {
  if (!onScreen(cam, storm.x, storm.y, storm.r + 80)) return;
  const s = toScreen(cam, storm.x, storm.y);
  const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, storm.r);
  g.addColorStop(0, 'rgba(20, 24, 40, 0.5)');
  g.addColorStop(1, 'rgba(20, 24, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, storm.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const r = ((i * 97 + time * 60) % storm.r);
    const rx = s.x + Math.cos(a) * r;
    const ry = s.y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 12);
    ctx.stroke();
  }
}

export function drawBarrel(ctx, cam, barrel, time) {
  if (!onScreen(cam, barrel.x, barrel.y, 30)) return;
  const s = toScreen(cam, barrel.x, barrel.y);
  const bob = Math.sin(barrel.bob) * 2;
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.arc(s.x, s.y + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a97c50';
  ctx.beginPath();
  ctx.arc(s.x, s.y + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 245, 250, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(s.x, s.y + bob, 13, 0, Math.PI * 2);
  ctx.stroke();
}

// One ship, drawn top-down: hull, deck, masts, billowing sails, flag.
export function drawShipShape(ctx, x, y, heading, scale, sailColor, sailShade, opts = {}) {
  const bob = opts.bob || 0;
  const sailFill = opts.sailFill ?? 1; // 0 furled … 1 full canvas
  const sinking = opts.sinking || 0; // 0 afloat … 1 gone
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 1.5);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 1 - sinking * 0.85;
  if (sinking > 0) ctx.translate(0, sinking * 10);

  // Wake foam behind the stern: a soft trail, not a sail.
  if (opts.wake) {
    ctx.fillStyle = 'rgba(220, 245, 250, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-38 - opts.wake * 4, 0, 14 + opts.wake * 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hull: a long pointed shape, bow to the right.
  ctx.fillStyle = COLORS.hullDark;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(20, -13, -8, -12);
  ctx.quadraticCurveTo(-30, -10, -34, 0);
  ctx.quadraticCurveTo(-30, 10, -8, 12);
  ctx.quadraticCurveTo(20, 13, 34, 0);
  ctx.fill();
  ctx.fillStyle = COLORS.hullWood;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(18, -10, -8, -9.5);
  ctx.quadraticCurveTo(-27, -8, -30, 0);
  ctx.quadraticCurveTo(-27, 8, -8, 9.5);
  ctx.quadraticCurveTo(18, 10, 30, 0);
  ctx.fill();
  // Deck planks.
  ctx.strokeStyle = 'rgba(74, 45, 22, 0.5)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-26, i * 4);
    ctx.lineTo(26, i * 4);
    ctx.stroke();
  }

  // Masts and sails: fore, main and (on the big ships) mizzen.
  const masts = opts.masts || 2;
  const mastX = masts === 1 ? [2] : masts === 2 ? [14, -12] : [18, -2, -20];
  for (const mx of mastX) {
    // Mast.
    ctx.strokeStyle = '#3d2712';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx, -1);
    ctx.lineTo(mx, 1);
    ctx.stroke();
    if (sailFill > 0.05) {
      // Billowing sail, fuller when the wind fills it.
      const w = 20 * sailFill;
      const billow = 7 + Math.sin(bob * 1.3 + mx) * 2;
      ctx.fillStyle = sailColor;
      ctx.beginPath();
      ctx.moveTo(mx - 2, -w);
      ctx.quadraticCurveTo(mx + billow, 0, mx - 2, w);
      ctx.quadraticCurveTo(mx - 2 - billow * 0.4, 0, mx - 2, -w);
      ctx.fill();
      ctx.fillStyle = sailShade;
      ctx.beginPath();
      ctx.moveTo(mx - 2, -w);
      ctx.quadraticCurveTo(mx + billow, 0, mx - 2, w);
      ctx.lineTo(mx - 2, w * 0.4);
      ctx.lineTo(mx - 2, -w * 0.4);
      ctx.closePath();
      ctx.fill();
      // Yard.
      ctx.strokeStyle = '#3d2712';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 2, -w);
      ctx.lineTo(mx - 2, w);
      ctx.stroke();
    }
  }

  // Bowsprit.
  ctx.strokeStyle = '#3d2712';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(44, 0);
  ctx.stroke();

  // Flag on the stern mast: black, with a gold gull.
  if (!opts.noFlag) {
    ctx.fillStyle = '#14141c';
    ctx.beginPath();
    ctx.moveTo(mastX[mastX.length - 1], -1);
    ctx.lineTo(mastX[mastX.length - 1] - 12, -5);
    ctx.lineTo(mastX[mastX.length - 1] - 12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(mastX[mastX.length - 1] - 8, -1, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muzzle flash when the guns have just spoken.
  if (opts.flash > 0) {
    ctx.fillStyle = `rgba(255, 210, 90, ${opts.flash})`;
    ctx.beginPath();
    ctx.arc(10, -14, 10, 0, Math.PI * 2);
    ctx.arc(10, 14, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPlayerShip(ctx, cam, ship) {
  if (!onScreen(cam, ship.x, ship.y, 80)) return;
  const s = toScreen(cam, ship.x, ship.y);
  const sailFill = [0.08, 0.45, 0.8, 1][ship.sail];
  drawShipShape(ctx, s.x, s.y, ship.heading, 1.15, COLORS.sailWhite, COLORS.sailShade, {
    bob: ship.sailAnim,
    sailFill,
    masts: 2,
    wake: Math.abs(ship.speed) / 60,
  });
}

export function drawEnemyShip(ctx, cam, enemy) {
  if (!onScreen(cam, enemy.x, enemy.y, 90)) return;
  const s = toScreen(cam, enemy.x, enemy.y);
  const spec = ENEMIES[enemy.kind];
  const sinking = enemy.sunk ? clamp(enemy.sinkTimer / 2.2, 0, 1) : 0;
  drawShipShape(ctx, s.x, s.y, enemy.heading, spec.scale, spec.sailColor, enemy.kind === 'galleon' ? '#33203a' : '#7a241a', {
    bob: enemy.bob,
    sailFill: 0.9,
    masts: enemy.kind === 'galleon' ? 3 : 1,
    flash: enemy.fireFlash > 0 ? enemy.fireFlash * 3 : 0,
    sinking,
  });
  // Hull bar over a wounded enemy.
  if (!enemy.sunk && enemy.hull < enemy.hullMax) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(s.x - 22, s.y - 34, 44, 5);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(s.x - 21, s.y - 33, 42 * (enemy.hull / enemy.hullMax), 3);
  }
  if (enemy.sunk) {
    ctx.fillStyle = 'rgba(220, 245, 250, 0.6)';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('sunk', s.x, s.y - 26);
  }
}

export function drawCannonArc(ctx, cam, arc) {
  const s = toScreen(cam, arc.x, arc.y);
  ctx.save();
  ctx.fillStyle = COLORS.arcGold;
  ctx.strokeStyle = COLORS.arcLine;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.arc(s.x, s.y, arc.range, arc.angle - arc.halfWidth, arc.angle + arc.halfWidth);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Range ticks along the arc's edge.
  ctx.beginPath();
  ctx.arc(s.x, s.y, arc.range, arc.angle - arc.halfWidth, arc.angle + arc.halfWidth);
  ctx.stroke();
  ctx.restore();
}

export function drawCannonballs(ctx, cam, balls) {
  for (const b of balls) {
    if (!onScreen(cam, b.x, b.y, 20)) continue;
    const s = toScreen(cam, b.x, b.y);
    ctx.strokeStyle = 'rgba(240, 230, 200, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    for (const t of b.trail) {
      const ts = toScreen(cam, t.x, t.y);
      ctx.lineTo(ts.x, ts.y);
    }
    ctx.stroke();
    ctx.fillStyle = '#1c1a16';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 120, 0.8)';
    ctx.beginPath();
    ctx.arc(s.x - 1, s.y - 1, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParticles(ctx, cam, particles) {
  for (const p of particles) {
    if (!onScreen(cam, p.x, p.y, 30)) continue;
    const s = toScreen(cam, p.x, p.y);
    const t = p.life / p.maxLife;
    ctx.globalAlpha = clamp(t, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function parchmentPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(232, 217, 176, 0.93)';
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 5);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(frac, 0, 1), h - 2);
  if (label) {
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 3);
  }
}

export function drawHud(ctx, state) {
  const { ship, world, enemies, score, sunkCount } = state;
  ctx.textAlign = 'left';

  // Crew & cargo panel, top left.
  parchmentPanel(ctx, 14, 14, 218, 168);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('⚓ The Salt Wren', 26, 36);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Gold  ${ship.gold}  doubloons`, 26, 58);
  ctx.fillText(`Crew  ${ship.crew}/${24}  ·  Morale ${Math.round(ship.morale)}`, 26, 78);
  ctx.fillText(`Rum ${ship.rum} · Silk ${ship.silk} · Powder ${ship.powder}`, 26, 98);
  bar(ctx, 26, 108, 194, 12, ship.hull / 100, ship.hull > 40 ? '#2e7d4f' : '#c0392b');
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Hull ${Math.round(ship.hull)} · Sails ${['Furled', 'Half', 'Full', 'Running'][ship.sail]}`, 26, 140);
  ctx.fillText(`Ships sunk ${sunkCount} · Score ${score}`, 26, 158);

  // Objective, under the panel.
  ctx.fillStyle = 'rgba(20, 26, 34, 0.72)';
  ctx.beginPath();
  ctx.roundRect(14, 190, 330, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 13px Georgia, serif';
  const treasureHint = world.treasure && !world.treasure.found ? ' · follow the X' : '';
  ctx.fillText(`Legend at ${LEGEND_GOLD} gold — you hold ${ship.gold}${treasureHint}`, 24, 208);

  // Wind compass, top centre.
  const wx = VIEW.w / 2;
  ctx.save();
  ctx.translate(wx, 44);
  ctx.fillStyle = 'rgba(20, 26, 34, 0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  const wind = world.windAngle;
  ctx.rotate(wind);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`WIND ${Math.round((world.windStrength + world.gust) * 12)} kt`, wx, 88);

  // Chart minimap, top right: the charted sea at a glance.
  const mx = VIEW.w - 214;
  const my = 14;
  const mw = 200;
  const mh = 132;
  parchmentPanel(ctx, mx, my, mw, mh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx + 6, my + 6, mw - 12, mh - 12);
  ctx.clip();
  const sx = (mw - 12) / WORLD.w;
  const sy = (mh - 12) / WORLD.h;
  ctx.fillStyle = '#7fb8c9';
  ctx.fillRect(mx + 6, my + 6, mw - 12, mh - 12);
  for (const isle of world.islands) {
    ctx.fillStyle = isle.port ? '#8a6a42' : '#5d7a4a';
    ctx.beginPath();
    ctx.arc(mx + 6 + isle.x * sx, my + 6 + isle.y * sy, Math.max(3, isle.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.treasure && !world.treasure.found) {
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    const tx = mx + 6 + world.treasure.x * sx;
    const ty = my + 6 + world.treasure.y * sy;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty - 4);
    ctx.lineTo(tx + 4, ty + 4);
    ctx.moveTo(tx + 4, ty - 4);
    ctx.lineTo(tx - 4, ty + 4);
    ctx.stroke();
  }
  for (const e of enemies) {
    if (e.sunk) continue;
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(mx + 6 + e.x * sx, my + 6 + e.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(mx + 6 + ship.x * sx, my + 6 + ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mx + 6 + ship.x * sx, my + 6 + ship.y * sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'italic 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Chart of Blackwater Reach', mx + mw / 2, my + mh - 8);

  // Controls, bottom.
  ctx.fillStyle = 'rgba(20, 26, 34, 0.72)';
  ctx.beginPath();
  ctx.roundRect(14, VIEW.h - 34, 640, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#e8d9b0';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Steer ← → · Sails ↑ ↓ · Aim with mouse · Click / Space to fire · E to dock, dig or trade · M to hush the shanty', 24, VIEW.h - 19);
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 26, 34, 0.78)';
  const w = Math.max(420, text.length * 17);
  ctx.beginPath();
  ctx.roundRect(VIEW.w / 2 - w / 2, 190, w, sub ? 76 : 54, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(text, VIEW.w / 2, 226);
  if (sub) {
    ctx.fillStyle = '#e8d9b0';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(sub, VIEW.w / 2, 252);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8, 20, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('GILDED TIDE', VIEW.w / 2, 250);
  ctx.fillStyle = '#e8d9b0';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A pirate game of wind, cannon & cargo', VIEW.w / 2, 292);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Captain Wren Halloway · The Salt Wren · Blackwater Reach', VIEW.w / 2, 330);
  const blink = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('— Press ENTER or click to set sail —', VIEW.w / 2, 420);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e8d9b0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Steer with ← → · set sails with ↑ ↓ · aim with the mouse, click to fire', VIEW.w / 2, 480);
  ctx.fillText('Dock at a port to trade · dig where the X marks · sink ships · reach 500 gold', VIEW.w / 2, 506);
  ctx.fillText('An original game — no borrowed ships, no borrowed seas', VIEW.w / 2, 540);
}

export function drawEndScreen(ctx, won, score, sunkCount, gold) {
  ctx.fillStyle = won ? 'rgba(20, 30, 10, 0.6)' : 'rgba(20, 8, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(won ? 'PIRATE LEGEND' : 'SUNK TO THE DEEP', VIEW.w / 2, 280);
  ctx.fillStyle = '#e8d9b0';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? 'The Salt Wren sails into song — the Reach is yours.'
      : 'The Salt Wren goes down with her gold. The sea keeps its own.',
    VIEW.w / 2,
    330,
  );
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Gold ${gold} · Ships sunk ${sunkCount} · Score ${score}`, VIEW.w / 2, 380);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to sail again', VIEW.w / 2, 440);
}

export function drawTrade(ctx, ship, port) {
  ctx.fillStyle = 'rgba(8, 20, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 460;
  const h = 300;
  const x = VIEW.w / 2 - w / 2;
  const y = VIEW.h / 2 - h / 2;
  parchmentPanel(ctx, x, y, w, h);
  ctx.fillStyle = '#2b2118';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`${port.name} — Trading Post`, VIEW.w / 2, y + 40);
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = [
    `Your gold: ${ship.gold} doubloons`,
    `[1] Sell all cargo — Rum ${ship.rum} × 6g, Silk ${ship.silk} × 12g`,
    `[2] Repair the hull — 5 hull for 1 gold (hull ${Math.round(ship.hull)}/100)`,
    `[3] Hire crew — 5 gold a sailor (crew ${ship.crew}/24)`,
    `Powder is sold at sea by no one: keep ${ship.powder} shot dry.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 28, y + 78 + i * 30));
  ctx.textAlign = 'center';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('Press E or Esc to cast off', VIEW.w / 2, y + h - 22);
}

export { SHIP };
