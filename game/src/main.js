// Embermere's front door: size the stage to the window, wire the keyboard and mouse, then either
// play the moor or paint one of the screenshot scenes named in ?shot=.

import { Game } from './game.js';
import { createInput } from './input.js';
import { createHud } from './render/hud.js';
import { setupShot } from './scenes/shots.js';
import { playSound } from './audio.js';
import { VIEW } from './config.js';

/** Boot Embermere: fit the stage to the window, wire the satchel and workshop to the mouse, then
 * play the moor — or paint the one scene a ?shot= query names and say the frame is ready. */
export function startMoor() {
  /** Scale the fixed 1280×480 stage into whatever window holds it, never cropping the frame. */
  function fitStageToWindow() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    stage.style.transform = `scale(${scale.toFixed(4)})`;
  }

  const stage = document.querySelector('#stage');
  const canvas = document.querySelector('#world');
  const ctx = canvas.getContext('2d');
  const hud = createHud(document);
  const query = new URLSearchParams(location.search);
  const shot = query.get('shot');
  const seed = Number(query.get('seed') ?? '7') || 7;

  fitStageToWindow();
  window.addEventListener('resize', fitStageToWindow);

  const input = createInput(window);
  const scene = shot === null ? null : setupShot(shot, seed);
  const game = scene === null ? new Game(seed) : scene.game;
  const hudInput = scene === null ? input : scene.input;

  // Clicking a satchel slot picks it up; clicking a recipe makes it. The keyboard does both too.
  document.querySelectorAll('#inventory .slot').forEach((cell, index) => {
    cell.style.pointerEvents = 'auto';
    cell.addEventListener('click', () => game.selectSlot(index));
  });
  const RECIPE_ORDER = ['torch', 'spear', 'ration', 'campfire', 'fence', 'leanto'];
  document.querySelectorAll('#recipe-list li').forEach((row, index) => {
    row.style.pointerEvents = 'auto';
    row.addEventListener('click', () => {
      const made = game.craft(RECIPE_ORDER[index] ?? 'torch');
      if (made) playSound('craft');
    });
  });

  function drainEvents() {
    if (game.events === undefined) return;
    while (game.events.length > 0) playSound(game.events.pop());
  }

  function paint() {
    game.draw(ctx);
    hud.sync(game.hudState());
    if (shot !== null && game.promptText !== undefined) {
      // A scene fixes its hint line; keep the HUD showing exactly that.
      hud.sync({ ...game.hudState(), promptText: game.promptText, toastText: game.toast });
    }
  }

  window.__game = game;

  if (shot !== null) {
    paint();
    window.__shotReady = true;
  } else {
    let last = performance.now();
    let touched = false;
    const touch = () => {
      touched = true;
    };
    window.addEventListener('pointerdown', touch, { once: true });
    window.addEventListener('keydown', touch, { once: true });
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.0005, (now - last) / 1000));
      last = now;
      game.update(dt, hudInput);
      drainEvents();
      paint();
      hudInput.endFrame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    void touched;
  }
}

startMoor();
