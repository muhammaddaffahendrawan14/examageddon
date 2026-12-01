import { SaveSystem } from './SaveSystem.js';
import { AssetManager } from './AssetManager.js';
import { AudioManager } from './AudioManager.js';
import { InputManager } from './InputManager.js';
import { Player } from './Player.js';
import { DifficultyManager } from './DifficultyManager.js';
import { ObjectManager } from './ObjectManager.js';
import { CollisionManager } from './CollisionManager.js';
import { ScoreManager } from './ScoreManager.js';
import { LifeManager } from './LifeManager.js';
import { LeaderboardManager } from './LeaderboardManager.js';
import { UIManager } from './UIManager.js';

/**
 * Top-level game orchestrator connecting Canvas rendering, fixed-capped delta-time
 * simulation, input, audio, persistence, and UI states.
 */
export class Game {
  constructor(canvas, stageEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stageEl = stageEl;

    this.logicalHeight = 640;
    this.logicalWidth = 900;
    this.dpr = 1;

    this.state = 'loading'; // loading | menu | playing | paused | gameover
    this.runCounter = 0;
    this.lastFrameTime = 0;
    this.rafId = null;
    this.damageFlashTimer = 0;

    this.saveSystem = new SaveSystem();
    this.assetManager = new AssetManager('./assets/manifest.json');
    this.audioManager = new AudioManager(this.assetManager, this.saveSystem);
    this.leaderboardManager = new LeaderboardManager();
    this.difficultyManager = new DifficultyManager();
    this.scoreManager = new ScoreManager(this.saveSystem);
    this.lifeManager = new LifeManager(3);
    this.collisionManager = new CollisionManager();

    this.player = new Player(this.assetManager, this.logicalWidth, this.logicalHeight);
    this.objectManager = new ObjectManager(this.assetManager, this.difficultyManager);
    this.inputManager = new InputManager(this.canvas, () => this.togglePause());

    this.uiManager = new UIManager({
      audioManager: this.audioManager,
      assetManager: this.assetManager,
      leaderboardManager: this.leaderboardManager,
      saveSystem: this.saveSystem
    });

    this._boundResize = () => this.resizeCanvas();
  }

  async init() {
    this.resizeCanvas();
    window.addEventListener('resize', this._boundResize);

    const touchLeft = document.getElementById('touch-left-btn');
    const touchRight = document.getElementById('touch-right-btn');
    this.inputManager.attach(touchLeft, touchRight);

    this.uiManager.init({
      onStartGame: () => this.startGame(),
      onRestartGame: () => this.startGame(),
      onReturnMenu: () => this.returnToMenu(),
      onPauseGame: () => this.pauseGame(),
      onResumeGame: () => this.resumeGame()
    });

    this.uiManager.showScreen('loading');

    const report = await this.assetManager.preload((ratio, loaded, total) => {
      this.uiManager.setLoadingProgress(ratio, loaded, total);
    });

    this.audioManager.init();
    this.uiManager.updateAssetReport(report);
    this.uiManager.updateLives(this.lifeManager.getLives(), this.lifeManager.getMaxLives());

    this.state = 'menu';
    this.uiManager.showScreen('menu');

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  resizeCanvas() {
    const rect = this.stageEl.getBoundingClientRect();
    const cssWidth = Math.max(320, rect.width || 900);
    const cssHeight = Math.max(420, rect.height || 640);

    // Keep consistent vertical fall height (640 logical units) while adapting width to screen aspect
    this.logicalHeight = 640;
    const aspect = cssWidth / cssHeight;
    this.logicalWidth = Math.max(380, Math.min(960, Math.round(this.logicalHeight * aspect)));

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(cssWidth * this.dpr);
    this.canvas.height = Math.round(cssHeight * this.dpr);
    this.canvas.dataset.logicalWidth = String(this.logicalWidth);
    this.canvas.dataset.logicalHeight = String(this.logicalHeight);

    this.player?.resize(this.logicalWidth, this.logicalHeight);
  }

  startGame() {
    this.uiManager.closeAllModals();
    this.runCounter += 1;
    this.damageFlashTimer = 0;

    this.scoreManager.reset();
    this.lifeManager.reset();
    this.difficultyManager.reset();
    this.objectManager.reset();
    this.player.reset(this.logicalWidth, this.logicalHeight);
    this.inputManager.resetInputs();

    this.uiManager.updateScore(0, false);
    this.uiManager.updateHighScore(this.scoreManager.getHighScore());
    this.uiManager.updateLives(this.lifeManager.getLives(), this.lifeManager.getMaxLives());
    this.uiManager.updateDifficulty(1);
    this.uiManager.showScreen('playing');

    this.state = 'playing';
    this.audioManager.unlock();
    this.audioManager.playMusic();
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.inputManager.resetInputs();
    this.audioManager.pauseMusic();
    this.uiManager.showPauseOverlay();
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.uiManager.closeAllModals();
    this.uiManager.hidePauseOverlay();
    this.state = 'playing';
    this.lastFrameTime = performance.now();
    this.audioManager.playMusic();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.pauseGame();
    } else if (this.state === 'paused' && !this.uiManager.activeModal) {
      this.resumeGame();
    }
  }

  returnToMenu() {
    this.uiManager.closeAllModals();
    this.uiManager.hidePauseOverlay();
    this.objectManager.reset();
    this.inputManager.resetInputs();
    this.audioManager.stopMusic();
    this.state = 'menu';
    this.uiManager.showScreen('menu');
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (this.state === 'playing') {
      this._update(dt);
    }

    this._render();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  _update(dt) {
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    }

    this.difficultyManager.update(dt, this.scoreManager.getScore());
    this.uiManager.updateDifficulty(this.difficultyManager.level);

    const input = this.inputManager.getMovementInput(this.logicalWidth);
    this.player.update(dt, input, this.logicalWidth);

    this.objectManager.update(
      dt,
      this.logicalWidth,
      this.logicalHeight,
      this.player.maxSpeed,
      (missX, missY) => this._handleMissedPositive(missX, missY)
    );

    if (this.state !== 'playing') return;

    this.collisionManager.checkPlayerCollisions(
      this.player.getHitbox(),
      this.objectManager.activeObjects,
      (obj, index) => this._handleCatchOrHit(obj, index)
    );
  }

  _handleCatchOrHit(obj, index) {
    const centerX = obj.x + obj.width / 2;
    const centerY = obj.y + obj.height / 2;
    this.objectManager.releaseObjectAt(index);

    if (obj.kind === 'positive') {
      this.player.triggerCatch();
      this.audioManager.playSfx('catch');
      const result = this.scoreManager.addPoints(obj.spec.points);
      this.uiManager.updateScore(result.score, true);
      this.uiManager.updateHighScore(result.highScore);
      this.objectManager.spawnBurst('fx_sparkle', centerX, centerY, result.delta >= 100 ? 96 : 74);
      this.objectManager.spawnPopup(
        `+${result.delta}`,
        result.delta >= 100 ? '#F59E0B' : '#22C55E',
        centerX,
        centerY
      );
      return;
    }

    this.player.triggerHit();
    this.audioManager.playSfx('negative_hit');
    this.objectManager.spawnBurst('fx_hit_burst', centerX, centerY, 84);
    this.objectManager.spawnPopup('-1 LIFE', '#EF4444', centerX, centerY);
    this._applyLifeLoss();
  }

  _handleMissedPositive(missX, missY) {
    if (this.state !== 'playing') return;
    this.audioManager.playSfx('negative_hit');
    this.objectManager.spawnBurst('fx_hit_burst', missX, missY, 72);
    this.objectManager.spawnPopup('MISSED! -1 LIFE', '#FB7185', missX, missY, 0.95);
    this._applyLifeLoss();
  }

  _applyLifeLoss() {
    this.damageFlashTimer = 0.28;
    const lifeResult = this.lifeManager.loseLife(1);
    this.uiManager.updateLives(lifeResult.lives, lifeResult.maxLives);

    if (lifeResult.isGameOver) {
      this._triggerGameOver();
    }
  }

  _triggerGameOver() {
    this.state = 'gameover';
    this.inputManager.resetInputs();
    this.audioManager.stopMusic();
    this.audioManager.playSfx('game_over');

    this.uiManager.showGameOver({
      score: this.scoreManager.getScore(),
      highScore: this.scoreManager.getHighScore(),
      isNewHighScore: this.scoreManager.isNewHighScore(),
      runId: this.runCounter
    });
  }

  _render() {
    const ctx = this.ctx;
    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    this._renderBackground(ctx);

    if (this.state === 'playing' || this.state === 'paused' || this.state === 'gameover') {
      this.objectManager.render(ctx);
      this.player.render(ctx);
    }

    if (this.damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.28, this.damageFlashTimer)})`;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    ctx.restore();
  }

  _renderBackground(ctx) {
    const bg = this.assetManager.getImage('bg_gameplay');
    if (bg) {
      // Draw user background with cover aspect preservation (no distortion)
      const imgRatio = bg.naturalWidth / bg.naturalHeight;
      const stageRatio = this.logicalWidth / this.logicalHeight;
      let drawW = this.logicalWidth;
      let drawH = this.logicalHeight;
      let drawX = 0;
      let drawY = 0;

      if (imgRatio > stageRatio) {
        drawH = this.logicalHeight;
        drawW = drawH * imgRatio;
        drawX = (this.logicalWidth - drawW) / 2;
      } else {
        drawW = this.logicalWidth;
        drawH = drawW / imgRatio;
        drawY = (this.logicalHeight - drawH) / 2;
      }

      ctx.drawImage(bg, drawX, drawY, drawW, drawH);
      return;
    }

    // Minimal clean chalkboard-slate playfield surface when bg_gameplay is not yet provided
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const grid = 40;
    for (let x = grid; x < this.logicalWidth; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.logicalHeight);
      ctx.stroke();
    }
    for (let y = grid; y < this.logicalHeight; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.logicalWidth, y);
      ctx.stroke();
    }

    // Floor baseline indicator
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillRect(0, this.logicalHeight - 16, this.logicalWidth, 2);
  }
}
