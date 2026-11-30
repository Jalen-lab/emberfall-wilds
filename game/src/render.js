// Rendering: camera, hand-drawn canvas world, night lighting with firelight
// holes, weather, and the HUD (health, hunger, hotbar, panels, warnings).
import { CFG, SLOTS, SLOT_LABEL, SLOT_ICON_COLOR } from './config.js';
import { clamp } from './random.js';
import { darknessAlpha, phaseLabel, clockText } from './daynight.js';
import { BUILDABLES } from './crafting.js';

let lightCanvas = null;

export function render(G) {
  const ctx = G.ctx;
  const W = CFG.VIEW_W;
  const H = CFG.VIEW_H;
  updateCamera(G);
  const camX = G.cam.x + (G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0);
  const camY = G.cam.y + (G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0);
  G.shake = Math.max(0, G.shake - 30 * G.dt);

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.translate(-Math.round(camX), -Math.round(camY));

  drawGround(G, ctx);
  drawPond(G, ctx);
  drawNodes(G, ctx);
  drawFiresAndWalls(G, ctx);
  drawCreatures(G, ctx);
  drawPlayer(G, ctx);
  drawParticles(G, ctx);
  drawFloaters(G, ctx);
  drawBuildGhost(G, ctx);
  ctx.restore();

  drawLighting(G, ctx);
  drawRain(G, ctx);
  drawHUD(G, ctx);
  drawWarnings(G, ctx);
  if (G.player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,30,20,${G.player.hurtFlash * 0.22})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (G.state === 'title') drawTitle(G, ctx);
  if (G.state === 'dead') drawDeath(G, ctx);
}

function updateCamera(G) {
  const p = G.player;
  const tx = clamp(p.x - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W);
  const ty = clamp(p.y - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H);
  G.cam.x += (tx - G.cam.x) * Math.min(1, G.dt * 6);
  G.cam.y += (ty - G.cam.y) * Math.min(1, G.dt * 6);
}

function drawGround(G, ctx) {
  const C = CFG.COLORS;
  const x0 = Math.max(0, G.cam.x - 40);
  const y0 = Math.max(0, G.cam.y - 40);
  const x1 = Math.min(CFG.WORLD_W, G.cam.x + CFG.VIEW_W + 40);
  const y1 = Math.min(CFG.WORLD_H, G.cam.y + CFG.VIEW_H + 40);
  ctx.fillStyle = C.grass;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Mown patches for texture.
  ctx.fillStyle = C.grassDark;
  for (let gx = Math.floor(x0 / 180); gx <= x1 / 180; gx++) {
    for (let gy = Math.floor(y0 / 180); gy <= y1 / 180; gy++) {
      const h = ((gx * 73 + gy * 131) % 5) / 5;
      if (h < 0.45) {
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.ellipse(gx * 180 + 90, gy * 180 + 90, 70 + h * 60, 46 + h * 40, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  // Grass tufts.
  ctx.strokeStyle = C.grassLight;
  ctx.lineWidth = 2;
  for (const g of G.world.grass) {
    if (g.x < x0 || g.x > x1 || g.y < y0 || g.y > y1) continue;
    const s = g.s * 5;
    ctx.beginPath();
    ctx.moveTo(g.x - s, g.y);
    ctx.lineTo(g.x - s * 0.6, g.y - s * 1.6);
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x, g.y - s * 1.8);
    ctx.moveTo(g.x + s, g.y);
    ctx.lineTo(g.x + s * 0.6, g.y - s * 1.5);
    ctx.stroke();
  }
}

function drawPond(G, ctx) {
  const pond = G.world.pond;
  ctx.fillStyle = CFG.COLORS.pondDeep;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CFG.COLORS.pond;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx - 14, pond.ry - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shimmer rings.
  ctx.strokeStyle = 'rgba(220,240,245,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = 30 + ((G.time * 12 + i * 55) % 150);
    ctx.globalAlpha = 0.35 * (1 - r / 180);
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawNodes(G, ctx) {
  const C = CFG.COLORS;
  // Berry bushes.
  for (const b of G.world.bushes) {
    const jx = b.shake > 0 ? (Math.random() - 0.5) * b.shake * 4 : 0;
    ctx.fillStyle = '#2e5d33';
    ctx.beginPath();
    ctx.arc(b.x + jx, b.y, 20 * b.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c7a42';
    ctx.beginPath();
    ctx.arc(b.x + jx - 8, b.y - 6, 11 * b.size, 0, Math.PI * 2);
    ctx.arc(b.x + jx + 9, b.y - 4, 10 * b.size, 0, Math.PI * 2);
    ctx.fill();
    if (b.ready) {
      ctx.fillStyle = '#c94f6d';
      for (const [ox, oy] of [[-8, -2], [4, -10], [10, 2], [-2, 6]]) {
        ctx.beginPath();
        ctx.arc(b.x + jx + ox * b.size, b.y + oy * b.size, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Rocks.
  for (const r of G.world.rocks) {
    const jx = r.shake > 0 ? (Math.random() - 0.5) * r.shake * 4 : 0;
    ctx.save();
    ctx.translate(r.x + jx, r.y);
    ctx.rotate(r.rot);
    ctx.fillStyle = C.rockDark;
    ctx.beginPath();
    ctx.moveTo(-20 * r.size, 8);
    ctx.lineTo(-12 * r.size, -14 * r.size);
    ctx.lineTo(10 * r.size, -16 * r.size);
    ctx.lineTo(20 * r.size, 2);
    ctx.lineTo(12 * r.size, 12);
    ctx.lineTo(-14 * r.size, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.rock;
    ctx.beginPath();
    ctx.moveTo(-14 * r.size, 4);
    ctx.lineTo(-8 * r.size, -10 * r.size);
    ctx.lineTo(8 * r.size, -11 * r.size);
    ctx.lineTo(14 * r.size, 0);
    ctx.lineTo(8 * r.size, 8);
    ctx.lineTo(-10 * r.size, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // HP pips while being mined.
    if (r.hp < r.maxHp) drawHpPips(ctx, r.x, r.y - 26 * r.size, r.hp, r.maxHp);
  }
  // Pine trees.
  for (const t of G.world.trees) {
    const jx = t.shake > 0 ? (Math.random() - 0.5) * t.shake * 5 : 0;
    const sway = Math.sin(G.time * 1.2 + t.sway) * 2;
    const s = t.size;
    ctx.fillStyle = C.trunk;
    ctx.fillRect(t.x + jx - 4 * s, t.y - 6, 8 * s, 14);
    ctx.fillStyle = C.pineDark;
    triangle(ctx, t.x + jx + sway, t.y - 58 * s, 34 * s, 34 * s);
    ctx.fillStyle = C.pine;
    triangle(ctx, t.x + jx + sway * 0.7, t.y - 38 * s, 40 * s, 36 * s);
    triangle(ctx, t.x + jx, t.y - 16 * s, 46 * s, 32 * s);
    if (t.hp < t.maxHp) drawHpPips(ctx, t.x, t.y - 74 * s, t.hp, t.maxHp);
  }
}

function triangle(ctx, cx, topY, halfW, h) {
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx - halfW, topY + h);
  ctx.lineTo(cx + halfW, topY + h);
  ctx.closePath();
  ctx.fill();
}

function drawHpPips(ctx, x, y, hp, maxHp) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x - 16, y, 32, 5);
  ctx.fillStyle = '#e8c37a';
  ctx.fillRect(x - 15, y + 1, 30 * (hp / maxHp), 3);
}

function drawFiresAndWalls(G, ctx) {
  for (const wall of G.world.walls) {
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(wall.x - 26, wall.y - 12, 52, 24);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(wall.x - 26, wall.y - 12, 52, 7);
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.x - 26, wall.y - 12, 52, 24);
  }
  for (const f of G.world.fires) {
    // Stone ring.
    ctx.fillStyle = '#6e6e75';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 22, f.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#4a2f1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(f.x - 12, f.y + 6);
    ctx.lineTo(f.x + 12, f.y - 4);
    ctx.moveTo(f.x + 12, f.y + 6);
    ctx.lineTo(f.x - 12, f.y - 4);
    ctx.stroke();
    // Flames, flickering.
    const fl = 1 + Math.sin(G.time * 9 + f.flicker) * 0.15;
    ctx.fillStyle = '#e8823a';
    flame(ctx, f.x, f.y - 6, 13 * fl, 26 * fl);
    ctx.fillStyle = '#f2c14e';
    flame(ctx, f.x, f.y - 2, 8 * fl, 16 * fl);
  }
}

function flame(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + w, y - h * 0.3, x + w * 0.5, y);
  ctx.quadraticCurveTo(x, y + h * 0.15, x - w * 0.5, y);
  ctx.quadraticCurveTo(x - w, y - h * 0.3, x, y - h);
  ctx.fill();
}

function drawCreatures(G, ctx) {
  for (const b of G.world.boars) drawBoar(ctx, b, G.time);
  for (const w of G.world.wolves) drawWolf(ctx, w, G);
}

function drawBoar(ctx, b, time) {
  const bob = Math.sin(time * 6 + b.x) * (b.state === 'graze' ? 1 : 0);
  ctx.save();
  ctx.translate(b.x, b.y + bob * 0.5);
  if (b.flash > 0) ctx.filter = 'brightness(2.2)';
  ctx.rotate(Math.sin(b.angle) * 0.06);
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath();
  ctx.ellipse(20, -2, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Snout + tusk.
  ctx.fillStyle = '#8a6a45';
  ctx.beginPath();
  ctx.ellipse(30, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3e9d2';
  ctx.beginPath();
  ctx.moveTo(26, 6);
  ctx.lineTo(34, 8);
  ctx.lineTo(28, 2);
  ctx.closePath();
  ctx.fill();
  // Bristle + eye.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(4, -16);
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(22, -5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (b.hp < b.maxHp) drawHpPips(ctx, b.x, b.y - 28, b.hp, b.maxHp);
}

function drawWolf(ctx, w, G) {
  const stretch = w.lunge > 0 ? 1.25 : 1;
  ctx.save();
  ctx.translate(w.x, w.y);
  if (w.flash > 0) ctx.filter = 'brightness(2.2)';
  ctx.rotate(w.angle);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));
  ctx.fillStyle = '#3c3f4a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, tail.
  ctx.beginPath();
  ctx.ellipse(22, 0, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(19, -14);
  ctx.lineTo(23, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-38, -6);
  ctx.lineTo(-36, 4);
  ctx.closePath();
  ctx.fill();
  // Snout + glowing eyes.
  ctx.fillStyle = '#2c2f38';
  ctx.beginPath();
  ctx.ellipse(32, 1, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(24, -3, 2, 0, Math.PI * 2);
  ctx.arc(24, 3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (w.hp < w.maxHp) drawHpPips(ctx, w.x, w.y - 26, w.hp, w.maxHp);
}

function drawPlayer(G, ctx) {
  const p = G.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  if (p.hurtFlash > 0) ctx.filter = 'brightness(2) sepia(1) hue-rotate(-40deg)';
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green tunic, head, hair.
  ctx.fillStyle = '#3f7a4a';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c49a';
  ctx.beginPath();
  ctx.arc(0, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f1a';
  ctx.beginPath();
  ctx.arc(0, -9, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  // Eyes look toward aim.
  const ex = Math.cos(p.aimAngle) * 3;
  const ey = Math.sin(p.aimAngle) * 2;
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-3 + ex, -6 + ey, 1.6, 0, Math.PI * 2);
  ctx.arc(3 + ex, -6 + ey, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Tool in hand, swinging.
  ctx.save();
  ctx.rotate(p.aimAngle + (p.swing > 0 ? (1 - p.swing) * -1.1 : 0));
  ctx.strokeStyle = p.hasSpear ? '#8a8a8a' : '#6b4a2b';
  ctx.lineWidth = p.hasSpear ? 3 : 4;
  ctx.beginPath();
  ctx.moveTo(10, 4);
  ctx.lineTo(p.hasSpear ? 34 : 26, 4);
  ctx.stroke();
  if (p.hasSpear) {
    ctx.fillStyle = '#cfcfd6';
    ctx.beginPath();
    ctx.moveTo(34, 4);
    ctx.lineTo(42, 1);
    ctx.lineTo(42, 7);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#9a9aa2';
    ctx.beginPath();
    ctx.moveTo(24, -2);
    ctx.lineTo(30, 4);
    ctx.lineTo(24, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawParticles(G, ctx) {
  for (const p of G.world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(G, ctx) {
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of G.world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBuildGhost(G, ctx) {
  if (!G.buildMode || !G.ghost) return;
  const g = G.ghost;
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = g.valid ? '#9ed68a' : '#d84a3a';
  ctx.lineWidth = 2;
  if (G.buildSel === 'campfire') {
    ctx.beginPath();
    ctx.arc(g.x, g.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8823a';
    flame(ctx, g.x, g.y - 4, 8, 16);
  } else {
    ctx.strokeRect(g.x - 26, g.y - 12, 52, 24);
  }
  ctx.restore();
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e9d2';
  ctx.fillText(g.valid ? '点击放置' : '材料不够', g.x, g.y - 34);
}

function drawLighting(G, ctx) {
  const alpha = darknessAlpha(G.dayNight.dayTime);
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = CFG.VIEW_W;
    lightCanvas.height = CFG.VIEW_H;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(8,12,38,${alpha})`;
  lctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  if (alpha > 0.02) {
    // Punch light holes: campfires, torch, player.
    lctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const f of G.world.fires) {
      holes.push({ x: f.x - G.cam.x, y: f.y - G.cam.y, r: G.weather.raining ? CFG.CAMPFIRE_LIGHT_RAIN : CFG.CAMPFIRE_LIGHT });
    }
    if (G.player.hasTorch) holes.push({ x: G.player.x - G.cam.x, y: G.player.y - G.cam.y, r: CFG.TORCH_LIGHT });
    holes.push({ x: G.player.x - G.cam.x, y: G.player.y - G.cam.y, r: 70 });
    for (const h of holes) {
      const grad = lctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
      grad.addColorStop(0, 'rgba(0,0,0,0.95)');
      grad.addColorStop(0.7, 'rgba(0,0,0,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      lctx.fill();
    }
  }
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm fire glow on top.
  if (G.world.fires.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of G.world.fires) {
      const sx = f.x - G.cam.x;
      const sy = f.y - G.cam.y;
      const r = (G.weather.raining ? CFG.CAMPFIRE_LIGHT_RAIN : CFG.CAMPFIRE_LIGHT) * 0.8;
      const grad = ctx.createRadialGradient(sx, sy, 6, sx, sy, r);
      grad.addColorStop(0, 'rgba(232,130,58,0.28)');
      grad.addColorStop(1, 'rgba(232,130,58,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Stars at night.
  if (alpha > 0.25) {
    ctx.save();
    ctx.globalAlpha = (alpha - 0.25) * 1.2;
    ctx.fillStyle = '#f3e9d2';
    for (const s of G.world.stars) {
      const tw = 0.5 + 0.5 * Math.sin(G.time * 2 + s.tw);
      ctx.globalAlpha = tw * (alpha - 0.25) * 1.2;
      ctx.beginPath();
      ctx.arc(s.x * CFG.VIEW_W, s.y * CFG.VIEW_H, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRain(G, ctx) {
  if (!G.weather.raining) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(180,200,220,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137.5 + G.time * 420) % (CFG.VIEW_W + 40)) - 20;
    const y = ((i * 89.3 + G.time * 900) % (CFG.VIEW_H + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHUD(G, ctx) {
  const C = CFG.COLORS;
  const p = G.player;
  // Top-left panel: health, hunger, day.
  ctx.fillStyle = 'rgba(58,42,26,0.85)';
  roundRect(ctx, 12, 12, 250, 84, 10);
  ctx.fill();
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.hudText;
  ctx.fillText(`第 ${G.dayNight.day} 天  ·  ${phaseLabel(G.dayPhase)} ${clockText(G.dayNight.dayTime)}`, 24, 34);
  bar(ctx, 24, 44, 226, 12, p.hp / CFG.PLAYER_HP, C.hp, '生命');
  bar(ctx, 24, 66, 226, 12, p.hunger / CFG.PLAYER_HUNGER, C.hunger, '饥饿');
  // Kills + weather.
  ctx.fillStyle = 'rgba(58,42,26,0.85)';
  roundRect(ctx, 12, 104, 250, 30, 8);
  ctx.fill();
  ctx.font = '13px sans-serif';
  ctx.fillStyle = C.hudText;
  ctx.fillText(`击杀 ${G.kills}   ${G.weather.raining ? '☂ 下雨 · 饥饿消耗 ↑' : ''}${p.hasSpear ? '   长矛已装备' : ''}`, 24, 124);

  // Hotbar, bottom center.
  const slotW = 58;
  const slotH = 58;
  const gap = 6;
  const total = SLOTS.length * slotW + (SLOTS.length - 1) * gap;
  const x0 = (CFG.VIEW_W - total) / 2;
  const y0 = CFG.VIEW_H - slotH - 14;
  for (let i = 0; i < SLOTS.length; i++) {
    const key = SLOTS[i];
    const x = x0 + i * (slotW + gap);
    ctx.fillStyle = i === p.selected ? 'rgba(232,163,61,0.9)' : 'rgba(58,42,26,0.85)';
    roundRect(ctx, x, y0, slotW, slotH, 8);
    ctx.fill();
    ctx.fillStyle = SLOT_ICON_COLOR[key];
    ctx.beginPath();
    ctx.arc(x + slotW / 2, y0 + 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = C.hudText;
    ctx.fillText(String(G.inv[key]), x + slotW / 2, y0 + 48);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#cbb894';
    ctx.fillText(SLOT_LABEL[key], x + slotW / 2, y0 + 13);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#8a7a5c';
    ctx.fillText(String(i + 1), x + 8, y0 + 12);
  }
  // Hints.
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(243,233,210,0.85)';
  ctx.fillText('WASD 移动 · E/左键 使用工具 · Q 吃食物 · B 建造 · C 合成', CFG.VIEW_W - 14, CFG.VIEW_H - 82);
  if (G.buildMode) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#e8a33d';
    ctx.fillText(`建造模式：${BUILDABLES.find((b) => b.id === G.buildSel).name}（1-4 切换，Esc 退出）`, CFG.VIEW_W / 2, CFG.VIEW_H - 84);
  }
  if (G.craftOpen) drawCraftPanel(G, ctx);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    roundRect(ctx, x + 1, y + 1, Math.max(4, (w - 2) * Math.max(0, frac)), h - 2, 4);
    ctx.fill();
  }
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f3e9d2';
  ctx.fillText(label, x + 4, y + h - 2.5);
}

export function drawCraftPanel(G, ctx) {
  const C = CFG.COLORS;
  const px = CFG.VIEW_W - 300;
  const py = 120;
  const pw = 280;
  const rowH = 52;
  const rows = BUILDABLES.length + 1; // +1 for cook meat
  const ph = 44 + rows * rowH + 10;
  ctx.fillStyle = 'rgba(58,42,26,0.92)';
  roundRect(ctx, px, py, pw, ph, 10);
  ctx.fill();
  ctx.strokeStyle = C.hudAccent;
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 10);
  ctx.stroke();
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.hudText;
  ctx.fillText('合成 / 建造', px + 16, py + 28);
  G.craftPanelRects = [];
  BUILDABLES.forEach((b, i) => {
    const y = py + 40 + i * rowH;
    const afford = Object.entries(b.cost).every(([k, v]) => G.inv[k] >= v);
    ctx.fillStyle = afford ? 'rgba(232,163,61,0.18)' : 'rgba(0,0,0,0.25)';
    roundRect(ctx, px + 10, y, pw - 20, rowH - 8, 6);
    ctx.fill();
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = afford ? C.hudText : '#9a8a6c';
    ctx.fillText(b.name, px + 22, y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#cbb894';
    const cost = Object.entries(b.cost).map(([k, v]) => `${SLOT_LABEL[k]}${v}`).join(' + ');
    ctx.fillText(`${cost}  ·  ${b.desc}`, px + 22, y + 38);
    G.craftPanelRects.push({ id: b.id, x: px + 10, y, w: pw - 20, h: rowH - 8 });
  });
  // Cook meat row.
  const y = py + 40 + BUILDABLES.length * rowH;
  const nearFire = G.world.fires.some((f) => Math.hypot(f.x - G.player.x, f.y - G.player.y) < 170);
  const canCook = nearFire && G.inv.raw > 0;
  ctx.fillStyle = canCook ? 'rgba(232,163,61,0.18)' : 'rgba(0,0,0,0.25)';
  roundRect(ctx, px + 10, y, pw - 20, rowH - 8, 6);
  ctx.fill();
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = canCook ? C.hudText : '#9a8a6c';
  ctx.fillText('烤肉', px + 22, y + 20);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cbb894';
  ctx.fillText(nearFire ? '生肉 1 → 烤肉 1（饱食 +55）' : '需要在篝火边', px + 22, y + 38);
  G.craftPanelRects.push({ id: 'cook', x: px + 10, y, w: pw - 20, h: rowH - 8 });
}

// Click inside the open crafting panel: returns the recipe id or null.
export function craftPanelHit(G, mx, my) {
  if (!G.craftPanelRects) return null;
  for (const r of G.craftPanelRects) {
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return r.id;
  }
  return null;
}

function drawWarnings(G, ctx) {
  // Edge arrows for wolves still outside the view: danger before it arrives.
  const view = { x0: G.cam.x, y0: G.cam.y, x1: G.cam.x + CFG.VIEW_W, y1: G.cam.y + CFG.VIEW_H };
  for (const w of G.world.wolves) {
    if (w.x > view.x0 && w.x < view.x1 && w.y > view.y0 && w.y < view.y1) continue;
    const cx = clamp(w.x, view.x0 + 30, view.x1 - 30) - view.x0;
    const cy = clamp(w.y, view.y0 + 30, view.y1 - 30) - view.y0;
    const a = Math.atan2(w.y - (view.y0 + cy), w.x - (view.x0 + cx));
    const pulse = 0.7 + 0.3 * Math.sin(G.time * 6);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawTitle(G, ctx) {
  ctx.fillStyle = 'rgba(11,16,38,0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('Emberfall Wilds', CFG.VIEW_W / 2, 210);
  ctx.fillStyle = '#f3e9d2';
  ctx.font = '20px sans-serif';
  ctx.fillText('白天采集 · 黄昏筑营 · 夜里活下去', CFG.VIEW_W / 2, 258);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cbb894';
  const lines = [
    'WASD / 方向键 移动 · Shift 疾跑 · 鼠标瞄准',
    'E / 左键 砍树采石摘浆果、攻击野兽 · 数字键 1-6 选物品 · Q 吃食物',
    'B 建造（篝火 / 木墙）· C 合成（长矛 / 火把 / 烤肉）',
    '狼只在夜里来袭 —— 篝火的光和木墙是你的命',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CFG.VIEW_W / 2, 320 + i * 30));
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 22px sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(G.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('点击开始 / 按 Enter', CFG.VIEW_W / 2, 480);
  ctx.globalAlpha = 1;
}

function drawDeath(G, ctx) {
  ctx.fillStyle = 'rgba(20,8,8,0.78)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d84a3a';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('你在荒野中倒下了', CFG.VIEW_W / 2, 280);
  ctx.fillStyle = '#f3e9d2';
  ctx.font = '22px sans-serif';
  ctx.fillText(`活过了 ${G.dayNight.day} 天 · 击杀 ${G.kills} 只野兽`, CFG.VIEW_W / 2, 340);
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('按 R 重新开始', CFG.VIEW_W / 2, 400);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
