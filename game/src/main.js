// Boot, game loop, and state machine for The Last Lantern of Warung Senja
import { SoundEngine } from './audio.js';
import { attachInput } from './input.js';
import { createRng, parseSeedFromUrl } from './random.js';
import { GameRenderer } from './render.js';
import { applyShotOrDemoMode, createDemoRunner } from './shots.js';
import { GameWorld } from './world.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const seed = parseSeedFromUrl();
const rng = createRng(seed);
const sound = new SoundEngine();
const world = new GameWorld(sound);
const renderer = new GameRenderer(ctx, rng);
const inputState = attachInput(canvas, world);

const modeInfo = applyShotOrDemoMode(world);
const demoRunner = modeInfo.demo ? createDemoRunner(world) : null;

// Expose minimal read-only state for automated verification
window.__WARUNG_STATE__ = () => ({
  mode: world.mode,
  sceneId: world.sceneId,
  inventory: [...world.inventory],
  selectedItem: world.selectedItem,
  flags: { ...world.flags },
  speaker: world.speaker,
  dialogue: world.dialogue,
});

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (demoRunner) {
    demoRunner.update(dt);
  }
  if (!modeInfo.shot) {
    world.update(dt);
  }

  const animTime = modeInfo.shot ? 1.25 : now / 1000;
  renderer.render(world, animTime, inputState);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
