// Emberfall Wilds — all tuning numbers in one place.
export const CFG = {
  // World
  WORLD_W: 2400,
  WORLD_H: 1600,
  VIEW_W: 1280,
  VIEW_H: 720,

  // Day / night: one full cycle is 240 s.
  DAY_LENGTH: 240,
  DAY_END: 140, // 0-140 day
  DUSK_END: 160, // 140-160 dusk
  NIGHT_END: 230, // 160-230 night
  // 230-240 dawn
  NIGHT_ALPHA: 0.72,

  // Player
  PLAYER_SPEED: 165,
  PLAYER_RUN_MULT: 1.55,
  PLAYER_HP: 100,
  PLAYER_HUNGER: 100,
  HUNGER_DRAIN: 100 / 260, // ~260 s to empty
  STARVE_DPS: 1,
  RUN_HUNGER_MULT: 2,
  RAIN_HUNGER_MULT: 1.3,
  AXE_DAMAGE: 8,
  AXE_RANGE: 58,
  SPEAR_DAMAGE: 14,
  SPEAR_RANGE: 74,
  TOOL_COOLDOWN: 0.35,

  // Gathering
  TREE_HITS: 3,
  TREE_YIELD_WOOD: 3,
  ROCK_HITS: 4,
  ROCK_YIELD_STONE: 3,
  BUSH_YIELD_BERRY: 2,
  BUSH_REGROW: 60,
  NODE_COUNT: { trees: 70, rocks: 26, bushes: 18 },

  // Creatures
  BOAR_HP: 40,
  BOAR_DAMAGE: 6,
  BOAR_DROP_MEAT: 2,
  BOAR_AGGRO_RANGE: 90,
  BOAR_AGGRO_TIME: 1,
  BOAR_SPEED: 70,
  BOAR_CHARGE_SPEED: 190,
  WOLF_HP: 30,
  WOLF_DAMAGE: 8,
  WOLF_BITE_COOLDOWN: 0.9,
  WOLF_SPEED: 135,
  WOLF_SPAWN_MIN: 2,
  WOLF_SPAWN_MAX: 4,
  WOLF_DROP_MEAT: 1,
  WOLF_DROP_HIDE: 1,

  // Crafting / building
  RECIPES: {
    campfire: { wood: 5, stone: 3 },
    wall: { wood: 3 },
    spear: { wood: 4, stone: 2 },
    torch: { wood: 3 },
  },
  CAMPFIRE_LIGHT: 190,
  CAMPFIRE_LIGHT_RAIN: 130,
  TORCH_LIGHT: 120,
  COOK_RANGE: 170,

  // Food
  FOOD: {
    berry: { hunger: 15 },
    raw: { hunger: 20 },
    cooked: { hunger: 55 },
  },

  // Weather
  RAIN_CHANCE_PER_DAY: 0.25,
  RAIN_MIN: 30,
  RAIN_MAX: 50,

  // Palette
  COLORS: {
    grass: '#5d8a4a',
    grassDark: '#4c753d',
    grassLight: '#6f9c57',
    pine: '#1f4d2e',
    pineDark: '#163a22',
    trunk: '#6b4a2b',
    rock: '#8d8d94',
    rockDark: '#6e6e75',
    pond: '#3f7d8c',
    pondDeep: '#2f6372',
    dusk: '#e8823a',
    night: '#0b1026',
    hudBg: '#3a2a1a',
    hudText: '#f3e9d2',
    hudAccent: '#e8a33d',
    hp: '#d84a3a',
    hunger: '#e8a33d',
  },
};

// Hotbar slots in display order.
export const SLOTS = ['wood', 'stone', 'berry', 'raw', 'cooked', 'hide'];
export const SLOT_LABEL = {
  wood: '木头',
  stone: '石头',
  berry: '浆果',
  raw: '生肉',
  cooked: '烤肉',
  hide: '兽皮',
};
export const SLOT_ICON_COLOR = {
  wood: '#8a5a2b',
  stone: '#9a9aa2',
  berry: '#c94f6d',
  raw: '#d97b6c',
  cooked: '#a85f2a',
  hide: '#d8c49a',
};
