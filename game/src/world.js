// World generation: seeded scatter of trees, rocks, berry bushes, a pond,
// decorative grass, and the first boars. Also node regrowth.
import { CFG } from './config.js';
import { mulberry32, randRange, randInt } from './random.js';

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    pond: { x: 1850, y: 1150, rx: 220, ry: 130 },
    grass: [],
    stars: [],
    boars: [],
    wolves: [],
    fires: [],
    walls: [],
    particles: [],
    floaters: [],
    torches: [],
  };

  const farFromPond = (x, y, pad) => {
    const dx = (x - world.pond.x) / (world.pond.rx + pad);
    const dy = (y - world.pond.y) / (world.pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const farFromSpawn = (x, y) => {
    const dx = x - 1200;
    const dy = y - 800;
    return dx * dx + dy * dy > 200 * 200;
  };

  const scatter = (count, ok) => {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard < count * 40) {
      guard += 1;
      const x = randRange(rng, 80, CFG.WORLD_W - 80);
      const y = randRange(rng, 80, CFG.WORLD_H - 80);
      if (!farFromPond(x, y, 30) || !farFromSpawn(x, y)) continue;
      if (ok && !ok(x, y, pts)) continue;
      pts.push({ x, y });
    }
    return pts;
  };

  for (const p of scatter(CFG.NODE_COUNT.trees)) {
    world.trees.push({
      x: p.x, y: p.y, hp: CFG.TREE_HITS, maxHp: CFG.TREE_HITS,
      shake: 0, size: randRange(rng, 0.85, 1.25), sway: rng() * Math.PI * 2,
    });
  }
  for (const p of scatter(CFG.NODE_COUNT.rocks)) {
    world.rocks.push({
      x: p.x, y: p.y, hp: CFG.ROCK_HITS, maxHp: CFG.ROCK_HITS,
      shake: 0, size: randRange(rng, 0.8, 1.3), rot: rng() * Math.PI,
    });
  }
  for (const p of scatter(CFG.NODE_COUNT.bushes)) {
    world.bushes.push({
      x: p.x, y: p.y, ready: true, regrow: 0, shake: 0,
      size: randRange(rng, 0.9, 1.2),
    });
  }
  for (let i = 0; i < 260; i++) {
    world.grass.push({
      x: randRange(rng, 40, CFG.WORLD_W - 40),
      y: randRange(rng, 40, CFG.WORLD_H - 40),
      s: randRange(rng, 0.6, 1.4),
    });
  }
  for (let i = 0; i < 140; i++) {
    world.stars.push({
      x: rng(), y: rng() * 0.6, r: randRange(rng, 0.6, 1.8), tw: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 4; i++) {
    const a = rng() * Math.PI * 2;
    const r = randRange(rng, 350, 700);
    world.boars.push(makeBoar(1200 + Math.cos(a) * r, 800 + Math.sin(a) * r));
  }
  return world;
}

export function makeBoar(x, y) {
  return {
    kind: 'boar', x, y, hp: CFG.BOAR_HP, maxHp: CFG.BOAR_HP,
    angle: 0, speed: 0, state: 'graze', stateT: 0,
    nearTime: 0, chargeCd: 0, hitCd: 0, flash: 0, wanderA: 0,
  };
}

export function makeWolf(x, y) {
  return {
    kind: 'wolf', x, y, hp: CFG.WOLF_HP, maxHp: CFG.WOLF_HP,
    angle: 0, speed: 0, state: 'hunt', stateT: 0,
    biteCd: 0, flash: 0, lunge: 0, leaving: false,
  };
}

// Berry bushes regrow after CFG.BUSH_REGROW seconds.
export function updateWorld(world, dt) {
  for (const b of world.bushes) {
    if (!b.ready) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.ready = true;
    }
    b.shake = Math.max(0, b.shake - dt * 4);
  }
  for (const t of world.trees) t.shake = Math.max(0, t.shake - dt * 4);
  for (const r of world.rocks) r.shake = Math.max(0, r.shake - dt * 4);
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
}

export function spawnChips(world, x, y, color, n, spread = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * spread;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      grav: 260, life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
      color, size: 2 + Math.random() * 3,
    });
  }
}

export function addFloater(world, x, y, text, color = '#f3e9d2') {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind) => {
    for (const n of list) {
      if (kind === 'bush' && !n.ready) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = { node: n, kind, d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  return best;
}
