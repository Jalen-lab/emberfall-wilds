// Day/night clock and weather: a 240 s cycle (day, dusk, night, dawn),
// darkness alpha that follows it, and the daily rain roll.
import { CFG } from './config.js';
import { clamp } from './random.js';

export function createDayNight() {
  return {
    dayTime: 40, // seconds into the 240 s cycle; start mid-morning
    day: 1,
    phase: 'day',
    raining: false,
    rainTimer: 0,
    rainRolledDay: 1,
    rainToday: false,
  };
}

// Advance the clock; returns nothing, mutates G.dayPhase / G.weather.
export function updateDayNight(G, dt) {
  const dn = G.dayNight;
  dn.dayTime += dt;
  if (dn.dayTime >= CFG.DAY_LENGTH) {
    dn.dayTime -= CFG.DAY_LENGTH;
    dn.day += 1;
    G.daysSurvived = dn.day;
  }
  dn.phase = phaseOf(dn.dayTime);
  G.dayPhase = dn.phase;

  // Rain: roll once per day, ~25% chance of a 30-50 s shower.
  if (dn.day !== dn.rainRolledDay) {
    dn.rainRolledDay = dn.day;
    dn.rainToday = Math.random() < CFG.RAIN_CHANCE_PER_DAY;
    if (dn.rainToday) dn.rainTimer = CFG.RAIN_MIN + Math.random() * (CFG.RAIN_MAX - CFG.RAIN_MIN);
  }
  if (dn.rainTimer > 0) {
    dn.rainTimer -= dt;
    dn.raining = true;
    if (dn.rainTimer <= 0) dn.raining = false;
  } else {
    dn.raining = false;
  }
  G.weather.raining = dn.raining;
}

export function phaseOf(t) {
  if (t < CFG.DAY_END) return 'day';
  if (t < CFG.DUSK_END) return 'dusk';
  if (t < CFG.NIGHT_END) return 'night';
  return 'dawn';
}

// 0 in full daylight, CFG.NIGHT_ALPHA at the depth of night.
export function darknessAlpha(dayTime) {
  const t = dayTime;
  if (t < CFG.DAY_END) return 0;
  if (t < CFG.DUSK_END) return ((t - CFG.DAY_END) / (CFG.DUSK_END - CFG.DAY_END)) * CFG.NIGHT_ALPHA;
  if (t < CFG.NIGHT_END) return CFG.NIGHT_ALPHA;
  return CFG.NIGHT_ALPHA * (1 - (t - CFG.NIGHT_END) / (CFG.DAY_LENGTH - CFG.NIGHT_END));
}

export function phaseLabel(phase) {
  return { day: '白天', dusk: '黄昏', night: '夜晚', dawn: '黎明' }[phase] || phase;
}

export function clockText(dayTime) {
  // Map the 240 s cycle onto a 24 h clock: 06:00 at cycle start.
  const hours = 6 + (dayTime / CFG.DAY_LENGTH) * 24;
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
