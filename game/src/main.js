// Emberfall Wilds — boot, main loop, and the title / play / dead state machine.
import { CFG } from './config.js';
import { createInput, endFrame } from './input.js';
import { generateWorld, updateWorld } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { updateCreatures } from './creatures.js';
import { updateCrafting, cookMeat } from './crafting.js';
import { createDayNight, updateDayNight } from './daynight.js';
import { createAudio } from './audio.js';
import { render, craftPanelHit } from './render.js';
import { parseShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.VIEW_W;
canvas.height = CFG.VIEW_H;

const shot = parseShot();
const seed = shot ? shot.seed : (Number(new URLSearchParams(window.location.search).get('seed')) || (Math.random() * 1e9) | 0);

const G = {
  ctx,
  dt: 1 / 60,
  time: 0,
  state: shot ? 'play' : 'title',
  shotMode: false,
  input: createInput(canvas),
  audio: createAudio(),
  world: generateWorld(seed),
  player: createPlayer(),
  dayNight: createDayNight(),
  dayPhase: 'day',
  weather: { raining: false },
  inv: { wood: 0, stone: 0, berry: 0, raw: 0, cooked: 0, hide: 0 },
  cam: { x: 1200 - CFG.VIEW_W / 2, y: 800 - CFG.VIEW_H / 2 },
  buildMode: false,
  buildSel: 'campfire',
  ghost: null,
  craftOpen: false,
  craftClick: null,
  craftPanelRects: null,
  kills: 0,
  daysSurvived: 1,
  wolvesSpawnedTonight: false,
  shake: 0,
  lastPhase: 'day',
};

if (shot) {
  stageShot(G, shot.shot);
  // Screenshots are exactly the canvas: hide the page hint bar.
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
}

function resetGame() {
  const world = generateWorld(seed);
  G.world = world;
  G.player = createPlayer();
  G.dayNight = createDayNight();
  G.dayPhase = 'day';
  G.weather = { raining: false };
  G.inv = { wood: 0, stone: 0, berry: 0, raw: 0, cooked: 0, hide: 0 };
  G.buildMode = false;
  G.craftOpen = false;
  G.kills = 0;
  G.daysSurvived = 1;
  G.wolvesSpawnedTonight = false;
  G.state = 'play';
  G.lastPhase = 'day';
}

function startGame() {
  G.audio.ensure();
  if (G.state === 'title') {
    resetGame();
  }
}

canvas.addEventListener('click', () => {
  if (G.state === 'title') startGame();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && G.state === 'title') startGame();
  if (e.code === 'KeyR' && G.state === 'dead') resetGame();
});

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.dt = dt;
  G.time += dt;

  if (G.state === 'play') {
    if (G.shotMode) {
      // Frozen for the screenshot: particles and fire flicker, the clock holds.
      updateWorld(G.world, dt);
    } else {
      updateDayNight(G, dt);
      if (G.dayPhase === 'night' && G.lastPhase !== 'night') G.audio.night();
      G.lastPhase = G.dayPhase;
      updatePlayer(G, dt);
      updateCreatures(G, dt);
      updateWorld(G.world, dt);
      updateCrafting(G);
      // Crafting panel clicks.
      if (G.craftOpen && G.input.mouse.clicked) {
        const hit = craftPanelHit(G, G.input.mouse.x, G.input.mouse.y);
        if (hit === 'cook') cookMeat(G);
        else if (hit) G.craftClick = hit;
      }
      if (G.input.pressed.has('restart') && G.state === 'dead') resetGame();
    }
  } else if (G.state === 'dead') {
    if (G.input.pressed.has('restart')) resetGame();
  }

  render(G);
  endFrame(G.input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
