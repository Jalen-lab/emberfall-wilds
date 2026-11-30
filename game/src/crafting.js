// Crafting and building: recipes, build mode with a ghost preview, campfire
// and wall placement, spear/torch crafting, and cooking meat by the fire.
import { CFG } from './config.js';
import { dist } from './random.js';
import { addFloater, spawnChips } from './world.js';

export const BUILDABLES = [
  { id: 'campfire', name: '篝火', cost: CFG.RECIPES.campfire, desc: '光圈 + 烤肉点，夜里挡狼' },
  { id: 'wall', name: '木墙', cost: CFG.RECIPES.wall, desc: '挡住狼的进攻路线' },
  { id: 'spear', name: '长矛', cost: CFG.RECIPES.spear, desc: '伤害 14，攻击距离更远' },
  { id: 'torch', name: '火把', cost: CFG.RECIPES.torch, desc: '随身光圈，照亮黑夜' },
];

export function canAfford(G, cost) {
  return Object.entries(cost).every(([k, v]) => G.inv[k] >= v);
}

export function payCost(G, cost) {
  for (const [k, v] of Object.entries(cost)) G.inv[k] -= v;
}

export function updateCrafting(G) {
  const input = G.input;
  if (input.pressed.has('build')) {
    G.buildMode = !G.buildMode;
    G.craftOpen = false;
    if (G.buildMode) G.buildSel = 'campfire';
  }
  if (input.pressed.has('craft')) {
    G.craftOpen = !G.craftOpen;
    G.buildMode = false;
  }
  if (input.pressed.has('escape')) {
    G.buildMode = false;
    G.craftOpen = false;
  }
  if (G.buildMode) {
    // Cycle buildable with 1-4 keys while in build mode.
    for (let i = 0; i < BUILDABLES.length; i++) {
      if (input.pressed.has('slot' + (i + 1))) G.buildSel = BUILDABLES[i].id;
    }
    const def = BUILDABLES.find((b) => b.id === G.buildSel);
    const wx = G.cam.x + input.mouse.x;
    const wy = G.cam.y + input.mouse.y;
    G.ghost = { x: wx, y: wy, valid: canAfford(G, def.cost) && inBounds(wx, wy) };
    if (input.mouse.clicked && G.ghost.valid) placeBuildable(G, def, wx, wy);
  }
  if (G.craftOpen) {
    // Click a recipe row in the panel: handled by render's hit test via G.craftClick.
    if (G.craftClick) {
      const id = G.craftClick;
      G.craftClick = null;
      craftItem(G, id);
    }
  }
}

function inBounds(x, y) {
  return x > 60 && x < CFG.WORLD_W - 60 && y > 60 && y < CFG.WORLD_H - 60;
}

function placeBuildable(G, def, x, y) {
  payCost(G, def.cost);
  if (def.id === 'campfire') {
    G.world.fires.push({ x, y, lit: true, flicker: Math.random() * 10 });
    spawnChips(G.world, x, y, '#e8823a', 10, 80);
    addFloater(G.world, x, y - 30, '篝火点燃了', '#e8a33d');
  } else if (def.id === 'wall') {
    G.world.walls.push({ x, y });
    spawnChips(G.world, x, y, '#8a5a2b', 8, 70);
    addFloater(G.world, x, y - 30, '木墙立好了', '#e8c37a');
  }
  G.audio.craft();
}

export function craftItem(G, id) {
  const def = BUILDABLES.find((b) => b.id === id);
  if (!def) return;
  if (id === 'campfire' || id === 'wall') {
    // Buildings are placed in build mode (B), not from the panel.
    G.craftOpen = false;
    G.buildMode = true;
    G.buildSel = id;
    return;
  }
  if (!canAfford(G, def.cost)) {
    addFloater(G.world, G.player.x, G.player.y - 30, '材料不够', '#d84a3a');
    return;
  }
  payCost(G, def.cost);
  if (id === 'spear') {
    G.player.hasSpear = true;
    addFloater(G.world, G.player.x, G.player.y - 30, '造好了长矛！', '#e8a33d');
  } else if (id === 'torch') {
    G.player.hasTorch = true;
    addFloater(G.world, G.player.x, G.player.y - 30, '点起了火把', '#e8a33d');
  }
  G.audio.craft();
}

// Cook raw meat into cooked meat beside a lit campfire.
export function cookMeat(G) {
  const p = G.player;
  const nearFire = G.world.fires.some((f) => f.lit && dist(p.x, p.y, f.x, f.y) < CFG.COOK_RANGE);
  if (!nearFire) {
    addFloater(G.world, p.x, p.y - 30, '要在篝火边烤肉', '#d84a3a');
    return;
  }
  if (G.inv.raw <= 0) {
    addFloater(G.world, p.x, p.y - 30, '没有生肉可烤', '#d84a3a');
    return;
  }
  G.inv.raw -= 1;
  G.inv.cooked += 1;
  addFloater(G.world, p.x, p.y - 30, '烤好了！+1 烤肉', '#e8a33d');
  G.audio.cook();
}
