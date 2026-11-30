// Player: movement, hunger/health, tool use against nodes and creatures,
// eating, and the run/hurt feedback.
import { CFG, SLOTS } from './config.js';
import { clamp, dist } from './random.js';
import { moveVector } from './input.js';
import { nearestNode, spawnChips, addFloater } from './world.js';

export function createPlayer() {
  return {
    x: 1200, y: 800,
    hp: CFG.PLAYER_HP,
    hunger: CFG.PLAYER_HUNGER,
    facing: 1, // -1 left, 1 right (drawn facing)
    aimAngle: 0,
    selected: 0, // hotbar slot index
    hasSpear: false,
    hasTorch: false,
    toolCd: 0,
    hurtFlash: 0,
    moving: false,
    running: false,
    walkPhase: 0,
    swing: 0, // tool swing animation 0..1
    eatCd: 0,
  };
}

export function updatePlayer(G, dt) {
  const p = G.player;
  const input = G.input;

  // Movement.
  const mv = moveVector(input);
  p.moving = mv.x !== 0 || mv.y !== 0;
  p.running = p.moving && input.keys.has('run') && p.hunger > 0;
  const speed = CFG.PLAYER_SPEED * (p.running ? CFG.PLAYER_RUN_MULT : 1);
  p.x = clamp(p.x + mv.x * speed * dt, 24, CFG.WORLD_W - 24);
  p.y = clamp(p.y + mv.y * speed * dt, 24, CFG.WORLD_H - 24);
  if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
  if (p.moving) p.walkPhase += dt * (p.running ? 13 : 9);

  // Aim follows the mouse (world space).
  const wx = G.cam.x + input.mouse.x;
  const wy = G.cam.y + input.mouse.y;
  p.aimAngle = Math.atan2(wy - p.y, wx - p.x);

  // Hunger drain; starving hurts.
  let drain = CFG.HUNGER_DRAIN;
  if (p.running) drain *= CFG.RUN_HUNGER_MULT;
  if (G.weather.raining) drain *= CFG.RAIN_HUNGER_MULT;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.hp -= CFG.STARVE_DPS * dt;

  p.toolCd = Math.max(0, p.toolCd - dt);
  p.eatCd = Math.max(0, p.eatCd - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt * 2.5);
  p.swing = Math.max(0, p.swing - dt * 3);

  // Hotbar selection.
  for (let i = 0; i < 6; i++) {
    if (input.pressed.has('slot' + (i + 1))) p.selected = i;
  }

  // Use tool: E or left click.
  if ((input.pressed.has('use') || input.mouse.clicked) && p.toolCd <= 0 && !G.buildMode && !G.craftOpen) {
    useTool(G);
  }

  // Eat selected food with Q.
  if (input.pressed.has('eat') && p.eatCd <= 0) eatSelected(G);

  if (p.hp <= 0) {
    p.hp = 0;
    G.state = 'dead';
  }
}

function useTool(G) {
  const p = G.player;
  const world = G.world;
  p.toolCd = CFG.TOOL_COOLDOWN;
  p.swing = 1;
  const dmg = p.hasSpear ? CFG.SPEAR_DAMAGE : CFG.AXE_DAMAGE;
  const range = p.hasSpear ? CFG.SPEAR_RANGE : CFG.AXE_RANGE;

  // Nearest creature inside range, in front of the aim.
  let target = null;
  let targetD = range + 26;
  for (const c of [...world.boars, ...world.wolves]) {
    const d = dist(p.x, p.y, c.x, c.y);
    if (d > targetD) continue;
    const a = Math.atan2(c.y - p.y, c.x - p.x);
    let diff = Math.abs(a - p.aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.2) continue;
    target = c;
    targetD = d;
  }
  if (target) {
    target.hp -= dmg;
    target.flash = 0.25;
    const kx = Math.cos(p.aimAngle) * 60;
    const ky = Math.sin(p.aimAngle) * 60;
    target.x += kx * 0.12;
    target.y += ky * 0.12;
    spawnChips(world, target.x, target.y, '#d84a3a', 6, 70);
    G.audio.hit();
    if (target.hp <= 0) killCreature(G, target);
    return;
  }

  // Otherwise the nearest gather node.
  const hit = nearestNode(world, p.x, p.y, range + 26);
  if (!hit) {
    G.audio.swing();
    return;
  }
  const { node, kind } = hit;
  node.shake = 1;
  if (kind === 'tree') {
    node.hp -= 1;
    spawnChips(world, node.x, node.y - 10, '#8a5a2b', 8);
    G.audio.chop();
    if (node.hp <= 0) {
      world.trees.splice(world.trees.indexOf(node), 1);
      addWood(G, CFG.TREE_YIELD_WOOD, node.x, node.y);
      spawnChips(world, node.x, node.y, '#5d8a4a', 14, 130);
    }
  } else if (kind === 'rock') {
    node.hp -= 1;
    spawnChips(world, node.x, node.y - 6, '#9a9aa2', 8);
    G.audio.mine();
    if (node.hp <= 0) {
      world.rocks.splice(world.rocks.indexOf(node), 1);
      addStone(G, CFG.ROCK_YIELD_STONE, node.x, node.y);
      spawnChips(world, node.x, node.y, '#8d8d94', 12, 120);
    }
  } else if (kind === 'bush') {
    node.ready = false;
    node.regrow = CFG.BUSH_REGROW;
    spawnChips(world, node.x, node.y - 8, '#c94f6d', 8);
    G.audio.pickup();
    addBerries(G, CFG.BUSH_YIELD_BERRY, node.x, node.y);
  }
}

function addWood(G, n, x, y) {
  G.inv.wood += n;
  addFloater(G.world, x, y - 24, `+${n} 木头`, '#e8c37a');
  G.audio.pickup();
}
function addStone(G, n, x, y) {
  G.inv.stone += n;
  addFloater(G.world, x, y - 24, `+${n} 石头`, '#cfcfd6');
  G.audio.pickup();
}
function addBerries(G, n, x, y) {
  G.inv.berry += n;
  addFloater(G.world, x, y - 24, `+${n} 浆果`, '#e88aa5');
}

function eatSelected(G) {
  const p = G.player;
  const key = SLOTS[p.selected];
  const food = CFG.FOOD[key];
  if (!food || G.inv[key] <= 0) return;
  G.inv[key] -= 1;
  p.hunger = Math.min(CFG.PLAYER_HUNGER, p.hunger + food.hunger);
  p.eatCd = 0.4;
  addFloater(G.world, p.x, p.y - 30, `+${food.hunger} 饱食`, '#9ed68a');
  G.audio.eat();
}

function killCreature(G, c) {
  const world = G.world;
  G.kills += 1;
  spawnChips(world, c.x, c.y, '#7a3b2e', 16, 150);
  if (c.kind === 'boar') {
    G.inv.raw += CFG.BOAR_DROP_MEAT;
    addFloater(world, c.x, c.y - 24, `+${CFG.BOAR_DROP_MEAT} 生肉`, '#d97b6c');
    world.boars.splice(world.boars.indexOf(c), 1);
  } else {
    G.inv.raw += CFG.WOLF_DROP_MEAT;
    G.inv.hide += CFG.WOLF_DROP_HIDE;
    addFloater(world, c.x, c.y - 24, `+${CFG.WOLF_DROP_MEAT} 生肉 +${CFG.WOLF_DROP_HIDE} 兽皮`, '#d8c49a');
    world.wolves.splice(world.wolves.indexOf(c), 1);
  }
  G.audio.kill();
}

export function hurtPlayer(G, dmg) {
  const p = G.player;
  if (G.state !== 'play') return;
  p.hp -= dmg;
  p.hurtFlash = 1;
  G.shake = Math.max(G.shake, 6);
  G.audio.hurt();
}
