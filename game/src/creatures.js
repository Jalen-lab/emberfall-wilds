// Creatures: boars graze by day and charge when crowded; wolves spawn at
// night, hunt the player, and retreat at dawn. Walls block wolves.
import { CFG } from './config.js';
import { clamp, dist, randRange } from './random.js';
import { makeWolf } from './world.js';
import { hurtPlayer } from './player.js';

export function updateCreatures(G, dt) {
  const world = G.world;
  const p = G.player;
  for (const b of world.boars) updateBoar(G, b, dt);
  for (const w of [...world.wolves]) updateWolf(G, w, dt);
  // Night spawn: when night begins, wolves slip in from the world edge.
  if (G.dayPhase === 'night' && !G.wolvesSpawnedTonight) {
    G.wolvesSpawnedTonight = true;
    spawnWolves(G);
  }
  if (G.dayPhase !== 'night') G.wolvesSpawnedTonight = false;
}

function updateBoar(G, b, dt) {
  const p = G.player;
  b.flash = Math.max(0, b.flash - dt);
  b.hitCd = Math.max(0, b.hitCd - dt);
  b.stateT -= dt;
  const d = dist(b.x, b.y, p.x, p.y);

  if (b.state === 'graze') {
    if (d < CFG.BOAR_AGGRO_RANGE) {
      b.nearTime += dt;
      if (b.nearTime > CFG.BOAR_AGGRO_TIME) {
        b.state = 'charge';
        b.stateT = 1.6;
      }
    } else {
      b.nearTime = 0;
    }
    if (b.stateT <= 0) {
      b.stateT = randRange(Math.random, 2, 5);
      b.wanderA = Math.random() * Math.PI * 2;
    }
    b.x += Math.cos(b.wanderA) * 22 * dt;
    b.y += Math.sin(b.wanderA) * 22 * dt;
    b.angle = b.wanderA;
  } else if (b.state === 'charge') {
    const a = Math.atan2(p.y - b.y, p.x - b.x);
    b.angle = a;
    b.x += Math.cos(a) * CFG.BOAR_CHARGE_SPEED * dt;
    b.y += Math.sin(a) * CFG.BOAR_CHARGE_SPEED * dt;
    if (d < 30 && b.hitCd <= 0) {
      b.hitCd = 1;
      hurtPlayer(G, CFG.BOAR_DAMAGE);
    }
    if (b.stateT <= 0 || d > 320) {
      b.state = 'graze';
      b.stateT = 2;
      b.nearTime = 0;
    }
  }
  b.x = clamp(b.x, 30, CFG.WORLD_W - 30);
  b.y = clamp(b.y, 30, CFG.WORLD_H - 30);
}

function updateWolf(G, w, dt) {
  const p = G.player;
  w.flash = Math.max(0, w.flash - dt);
  w.biteCd = Math.max(0, w.biteCd - dt);
  w.lunge = Math.max(0, w.lunge - dt);
  const d = dist(w.x, w.y, p.x, p.y);

  if (w.leaving || G.dayPhase !== 'night') {
    // Dawn retreat: run for the nearest edge and vanish.
    w.leaving = true;
    const cx = CFG.WORLD_W / 2;
    const cy = CFG.WORLD_H / 2;
    const a = Math.atan2(w.y - cy, w.x - cx);
    w.angle = a;
    w.x += Math.cos(a) * CFG.WOLF_SPEED * 1.2 * dt;
    w.y += Math.sin(a) * CFG.WOLF_SPEED * 1.2 * dt;
    if (w.x < 20 || w.x > CFG.WORLD_W - 20 || w.y < 20 || w.y > CFG.WORLD_H - 20) {
      G.world.wolves.splice(G.world.wolves.indexOf(w), 1);
    }
    return;
  }

  // A campfire's light pushes wolves back; walls stop them cold.
  const nearFire = G.world.fires.some((f) => dist(w.x, w.y, f.x, f.y) < 150);
  const blockedByWall = G.world.walls.some((wall) => dist(w.x, w.y, wall.x, wall.y) < 34);
  if (nearFire && d < 170) {
    // Circle the firelight, looking for a gap.
    const fire = G.world.fires[0];
    const a = Math.atan2(w.y - fire.y, w.x - fire.x) + dt * 0.5;
    w.x = fire.x + Math.cos(a) * 165;
    w.y = fire.y + Math.sin(a) * 165;
    w.angle = Math.atan2(p.y - w.y, p.x - w.x);
    return;
  }

  const a = Math.atan2(p.y - w.y, p.x - w.x);
  w.angle = a;
  let speed = CFG.WOLF_SPEED;
  if (d < 120) {
    // Lunge in for the bite.
    if (w.lunge <= 0 && w.biteCd <= 0) w.lunge = 0.28;
    speed = w.lunge > 0 ? CFG.WOLF_SPEED * 2.1 : CFG.WOLF_SPEED * 0.7;
  }
  if (!blockedByWall) {
    w.x += Math.cos(a) * speed * dt;
    w.y += Math.sin(a) * speed * dt;
  }
  if (d < 30 && w.biteCd <= 0) {
    w.biteCd = CFG.WOLF_BITE_COOLDOWN;
    hurtPlayer(G, CFG.WOLF_DAMAGE);
  }
  w.x = clamp(w.x, 20, CFG.WORLD_W - 20);
  w.y = clamp(w.y, 20, CFG.WORLD_H - 20);
}

function spawnWolves(G) {
  const n = CFG.WOLF_SPAWN_MIN + Math.floor(Math.random() * (CFG.WOLF_SPAWN_MAX - CFG.WOLF_SPAWN_MIN + 1));
  for (let i = 0; i < n; i++) {
    const edge = Math.floor(Math.random() * 4);
    let x;
    let y;
    if (edge === 0) { x = Math.random() * CFG.WORLD_W; y = 30; }
    else if (edge === 1) { x = Math.random() * CFG.WORLD_W; y = CFG.WORLD_H - 30; }
    else if (edge === 2) { x = 30; y = Math.random() * CFG.WORLD_H; }
    else { x = CFG.WORLD_W - 30; y = Math.random() * CFG.WORLD_H; }
    G.world.wolves.push(makeWolf(x, y));
  }
}
