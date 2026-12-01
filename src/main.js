import { Game } from './modules/Game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const stage = document.getElementById('game-stage');
  if (!canvas || !stage) {
    console.error('[EXAMAGEDDON] Missing #game-canvas or #game-stage element.');
    return;
  }

  const game = new Game(canvas, stage);
  window.__EXAMAGEDDON__ = game;
  game.init().catch((err) => {
    console.error('[EXAMAGEDDON] Initialization failed:', err);
  });
});
