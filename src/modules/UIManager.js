import { POSITIVE_TYPES, NEGATIVE_TYPES } from './ObjectManager.js';

/**
 * Coordinates all UI screens, HUD updates, modals, Settings sliders,
 * How to Play catalog, Supabase Leaderboard views, and Asset Status reporting.
 */
export class UIManager {
  constructor({ audioManager, assetManager, leaderboardManager, saveSystem }) {
    this.audioManager = audioManager;
    this.assetManager = assetManager;
    this.leaderboardManager = leaderboardManager;
    this.saveSystem = saveSystem;

    this.callbacks = {
      onStartGame: () => {},
      onRestartGame: () => {},
      onReturnMenu: () => {},
      onPauseGame: () => {},
      onResumeGame: () => {}
    };

    this.currentRunId = 0;
    this.currentFinalScore = 0;
    this.activeModal = null;
    this._el = {};
  }

  init(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
    this._cacheElements();
    this._bindEvents();
    this._populateHowToPlay();
    this.syncSettingsUI();
    this.updateHighScore(this.saveSystem.getHighScore());
    this.updateLives(3, 3);
  }

  setLoadingProgress(ratio, loaded, total) {
    const pct = Math.round(ratio * 100);
    if (this._el.loadingBarFill) {
      this._el.loadingBarFill.style.width = `${pct}%`;
    }
    if (this._el.loadingText) {
      this._el.loadingText.textContent = `Loading assets (${loaded}/${total})...`;
    }
  }

  updateAssetReport(report) {
    this._applyUiAssets();

    if (!this._el.assetBadge || !this._el.assetList) return;

    if (report.missingCount === 0) {
      this._el.assetBadge.textContent = `All ${report.totalCount} assets loaded`;
      this._el.assetBadge.classList.remove('is-warning');
      this._el.assetBadge.classList.add('is-ready');
    } else {
      this._el.assetBadge.textContent = `${report.providedCount}/${report.totalCount} assets loaded (${report.missingCount} missing)`;
      this._el.assetBadge.classList.remove('is-ready');
      this._el.assetBadge.classList.add('is-warning');
    }

    this._el.assetList.innerHTML = '';
    if (report.missingCount === 0) {
      const li = document.createElement('li');
      li.className = 'asset-item asset-item-ok';
      li.textContent = `All ${report.totalCount} visual and audio assets in assets/manifest.json loaded cleanly.`;
      this._el.assetList.appendChild(li);
      return;
    }

    for (const item of report.missingAssets) {
      const li = document.createElement('li');
      li.className = 'asset-item';
      const statusText = item.reason === 'load-failed' ? `Failed to load (${item.src})` : 'Not provided (src: null)';

      const meta = document.createElement('div');
      meta.className = 'asset-item-meta';

      const title = document.createElement('strong');
      title.textContent = `${item.label}`;

      const keySpan = document.createElement('code');
      keySpan.textContent = item.key;

      meta.appendChild(title);
      meta.appendChild(keySpan);

      const badge = document.createElement('span');
      badge.className = 'asset-item-status';
      badge.textContent = statusText;

      li.appendChild(meta);
      li.appendChild(badge);
      this._el.assetList.appendChild(li);
    }
  }

  showScreen(screenName) {
    const screens = {
      loading: this._el.loadingScreen,
      menu: this._el.menuScreen,
      playing: this._el.hudLayer,
      gameover: this._el.gameOverScreen
    };

    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('is-hidden', key !== screenName);
    });

    if (this._el.touchControls) {
      this._el.touchControls.classList.toggle('is-hidden', screenName !== 'playing');
    }

    if (screenName !== 'playing') {
      this.hidePauseOverlay();
    }

    if (screenName === 'menu') {
      this._applyMenuBackground();
      this.updateHighScore(this.saveSystem.getHighScore());
    }
  }

  showPauseOverlay() {
    if (this._el.pauseOverlay) {
      this._el.pauseOverlay.classList.remove('is-hidden');
    }
  }

  hidePauseOverlay() {
    if (this._el.pauseOverlay) {
      this._el.pauseOverlay.classList.add('is-hidden');
    }
  }

  showGameOver({ score, highScore, isNewHighScore, runId }) {
    this.currentRunId = runId;
    this.currentFinalScore = score;

    if (this._el.finalScore) {
      this._el.finalScore.textContent = score.toLocaleString();
    }
    if (this._el.finalHighScore) {
      this._el.finalHighScore.textContent = highScore.toLocaleString();
    }
    if (this._el.newRecordBadge) {
      this._el.newRecordBadge.classList.toggle('is-hidden', !isNewHighScore);
    }

    if (this._el.usernameInput) {
      this._el.usernameInput.value = this.saveSystem.getLastUsername();
    }

    this._resetSubmissionUI(score);
    this.showScreen('gameover');
  }

  updateScore(score, animate = false) {
    if (!this._el.hudScore) return;
    this._el.hudScore.textContent = score.toLocaleString();
    if (animate) {
      this._el.hudScore.classList.remove('is-bump');
      void this._el.hudScore.offsetWidth;
      this._el.hudScore.classList.add('is-bump');
    }
  }

  updateHighScore(highScore) {
    if (this._el.hudHighScore) {
      this._el.hudHighScore.textContent = highScore.toLocaleString();
    }
    if (this._el.menuHighScore) {
      this._el.menuHighScore.textContent = highScore.toLocaleString();
    }
  }

  updateLives(lives, maxLives = 3) {
    if (!this._el.hudLives) return;
    const fullImg = this.assetManager.getImage('ui_life_full');
    const emptyImg = this.assetManager.getImage('ui_life_empty');

    this._el.hudLives.innerHTML = '';
    for (let i = 0; i < maxLives; i += 1) {
      const isFull = i < lives;
      const slot = document.createElement('span');
      slot.className = `life-slot ${isFull ? 'is-full' : 'is-empty'}`;
      slot.setAttribute('aria-label', isFull ? 'Remaining life' : 'Lost life');

      const assetImg = isFull ? fullImg : emptyImg;
      if (assetImg) {
        const img = document.createElement('img');
        img.src = assetImg.src;
        img.alt = isFull ? 'Life' : 'Lost life';
        img.className = 'life-asset-img';
        slot.appendChild(img);
      } else {
        slot.innerHTML = this._heartSvg(isFull);
      }

      this._el.hudLives.appendChild(slot);
    }
  }

  updateDifficulty(level) {
    if (this._el.hudLevel) {
      this._el.hudLevel.textContent = `Wave ${level}`;
    }
  }

  syncSettingsUI() {
    const settings = this.audioManager.getSettings();
    if (this._el.musicSlider) {
      this._el.musicSlider.value = String(Math.round(settings.musicVolume * 100));
      this._el.musicValue.textContent = `${this._el.musicSlider.value}%`;
    }
    if (this._el.sfxSlider) {
      this._el.sfxSlider.value = String(Math.round(settings.sfxVolume * 100));
      this._el.sfxValue.textContent = `${this._el.sfxSlider.value}%`;
    }
    if (this._el.muteToggleBtn) {
      this._el.muteToggleBtn.textContent = settings.muted ? 'Audio: Muted' : 'Audio: Unmuted';
      this._el.muteToggleBtn.setAttribute('aria-pressed', String(settings.muted));
      this._el.muteToggleBtn.classList.toggle('is-muted', settings.muted);
    }
  }

  openModal(modalId) {
    this.closeAllModals();
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('is-hidden');
    this.activeModal = modalId;

    if (modalId === 'leaderboard-modal') {
      this.refreshLeaderboard();
    }
  }

  closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((el) => {
      el.classList.add('is-hidden');
    });
    this.activeModal = null;
  }

  async refreshLeaderboard() {
    if (!this._el.leaderboardStatus || !this._el.leaderboardList) return;

    this._el.leaderboardList.innerHTML = '';
    this._el.leaderboardRetryBtn?.classList.add('is-hidden');
    this._el.leaderboardSetupGuide?.classList.add('is-hidden');

    if (!this.leaderboardManager.isConfigured()) {
      this._el.leaderboardStatus.className = 'leaderboard-status is-warning';
      this._el.leaderboardStatus.textContent =
        'Online leaderboard is not configured yet. Add your Supabase URL and anon key in src/config/supabaseConfig.js.';
      this._el.leaderboardSetupGuide?.classList.remove('is-hidden');
      return;
    }

    this._el.leaderboardStatus.className = 'leaderboard-status is-loading';
    this._el.leaderboardStatus.textContent = 'Loading top 10 scores from Supabase...';

    const result = await this.leaderboardManager.fetchTopScores(10);

    if (result.status === 'error') {
      this._el.leaderboardStatus.className = 'leaderboard-status is-error';
      this._el.leaderboardStatus.textContent = result.error;
      this._el.leaderboardRetryBtn?.classList.remove('is-hidden');
      return;
    }

    if (result.status === 'empty') {
      this._el.leaderboardStatus.className = 'leaderboard-status';
      this._el.leaderboardStatus.textContent = 'No scores have been recorded yet. Finish a run to set the first record!';
      return;
    }

    this._el.leaderboardStatus.className = 'leaderboard-status is-hidden';
    result.entries.forEach((entry, idx) => {
      const row = document.createElement('li');
      row.className = `leaderboard-row ${idx < 3 ? `rank-${idx + 1}` : ''}`;

      const rankEl = document.createElement('span');
      rankEl.className = 'lb-rank';
      rankEl.textContent = `#${idx + 1}`;

      const nameEl = document.createElement('span');
      nameEl.className = 'lb-name';
      nameEl.textContent = entry.username || 'Anonymous';

      const scoreEl = document.createElement('span');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = Number(entry.score || 0).toLocaleString();

      row.appendChild(rankEl);
      row.appendChild(nameEl);
      row.appendChild(scoreEl);
      this._el.leaderboardList.appendChild(row);
    });
  }

  _cacheElements() {
    const id = (s) => document.getElementById(s);
    this._el = {
      loadingScreen: id('loading-screen'),
      loadingBarFill: id('loading-bar-fill'),
      loadingText: id('loading-text'),
      menuScreen: id('menu-screen'),
      menuHighScore: id('menu-high-score'),
      menuScoreBadge: id('menu-score-badge'),
      assetBadge: id('asset-status-btn'),
      assetList: id('asset-missing-list'),

      hudLayer: id('hud-layer'),
      hudScore: id('hud-score'),
      hudScoreBadge: id('hud-score-badge'),
      hudHighScore: id('hud-high-score'),
      hudLives: id('hud-lives'),
      hudLevel: id('hud-level'),
      touchControls: id('touch-controls'),

      pauseOverlay: id('pause-overlay'),
      gameOverScreen: id('gameover-screen'),
      gameOverBannerImg: id('gameover-banner-img'),
      finalScore: id('final-score'),
      finalHighScore: id('final-high-score'),
      newRecordBadge: id('new-record-badge'),

      usernameInput: id('lb-username-input'),
      submitScoreBtn: id('lb-submit-btn'),
      submitStatus: id('lb-submit-status'),

      leaderboardStatus: id('leaderboard-status'),
      leaderboardList: id('leaderboard-list'),
      leaderboardRetryBtn: id('leaderboard-retry-btn'),
      leaderboardSetupGuide: id('leaderboard-setup-guide'),

      musicSlider: id('music-volume-slider'),
      musicValue: id('music-volume-value'),
      sfxSlider: id('sfx-volume-slider'),
      sfxValue: id('sfx-volume-value'),
      muteToggleBtn: id('mute-toggle-btn'),

      positiveGuideList: id('positive-guide-list'),
      negativeGuideList: id('negative-guide-list')
    };
  }

  _bindEvents() {
    const bindClick = (elId, handler) => {
      const el = document.getElementById(elId);
      if (!el) return;
      el.addEventListener('click', () => {
        this.audioManager.unlock();
        this.audioManager.playSfx('ui_click');
        handler();
      });
    };

    bindClick('play-btn', () => this.callbacks.onStartGame());
    bindClick('how-to-play-btn', () => this.openModal('howto-modal'));
    bindClick('leaderboard-btn', () => this.openModal('leaderboard-modal'));
    bindClick('settings-btn', () => this.openModal('settings-modal'));
    bindClick('asset-status-btn', () => this.openModal('assets-modal'));

    bindClick('pause-btn', () => this.callbacks.onPauseGame());
    bindClick('resume-btn', () => this.callbacks.onResumeGame());
    bindClick('pause-settings-btn', () => this.openModal('settings-modal'));
    bindClick('pause-restart-btn', () => this.callbacks.onRestartGame());
    bindClick('pause-menu-btn', () => this.callbacks.onReturnMenu());

    bindClick('play-again-btn', () => this.callbacks.onRestartGame());
    bindClick('gameover-menu-btn', () => this.callbacks.onReturnMenu());
    bindClick('gameover-leaderboard-btn', () => this.openModal('leaderboard-modal'));

    bindClick('leaderboard-retry-btn', () => this.refreshLeaderboard());

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audioManager.unlock();
        this.audioManager.playSfx('ui_click');
        this.closeAllModals();
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.audioManager.playSfx('ui_click');
          this.closeAllModals();
        }
      });
    });

    this._el.musicSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.audioManager.setMusicVolume(val);
      this.syncSettingsUI();
    });

    this._el.sfxSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.audioManager.setSfxVolume(val);
      this.syncSettingsUI();
    });

    this._el.muteToggleBtn?.addEventListener('click', () => {
      this.audioManager.unlock();
      this.audioManager.toggleMute();
      this.audioManager.playSfx('ui_click');
      this.syncSettingsUI();
    });

    const submitForm = document.getElementById('lb-submit-form');
    submitForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.audioManager.unlock();
      this.audioManager.playSfx('ui_click');
      await this._handleScoreSubmit();
    });
  }

  async _handleScoreSubmit() {
    if (!this._el.usernameInput || !this._el.submitStatus || !this._el.submitScoreBtn) return;

    const username = this._el.usernameInput.value;
    const nameCheck = this.leaderboardManager.validateUsername(username);
    if (!nameCheck.valid) {
      this._el.submitStatus.className = 'submit-status is-error';
      this._el.submitStatus.textContent = nameCheck.message;
      return;
    }

    this.saveSystem.setLastUsername(nameCheck.username);

    this._el.submitScoreBtn.disabled = true;
    this._el.submitStatus.className = 'submit-status is-loading';
    this._el.submitStatus.textContent = 'Submitting score to Supabase...';

    const result = await this.leaderboardManager.submitScore(
      nameCheck.username,
      this.currentFinalScore,
      this.currentRunId
    );

    if (result.ok) {
      this._el.submitStatus.className = 'submit-status is-success';
      this._el.submitStatus.textContent = result.message;
    } else {
      this._el.submitScoreBtn.disabled = result.status === 'duplicate';
      this._el.submitStatus.className =
        result.status === 'unconfigured' ? 'submit-status is-warning' : 'submit-status is-error';
      this._el.submitStatus.textContent = result.message;
    }
  }

  _resetSubmissionUI(score) {
    if (!this._el.submitScoreBtn || !this._el.submitStatus) return;

    if (!this.leaderboardManager.isConfigured()) {
      this._el.submitScoreBtn.disabled = true;
      this._el.submitStatus.className = 'submit-status is-warning';
      this._el.submitStatus.textContent =
        'Online leaderboard requires Supabase configuration (src/config/supabaseConfig.js).';
      return;
    }

    if (score <= 0) {
      this._el.submitScoreBtn.disabled = true;
      this._el.submitStatus.className = 'submit-status';
      this._el.submitStatus.textContent = 'Score more than 0 points to submit to the online leaderboard.';
      return;
    }

    this._el.submitScoreBtn.disabled = false;
    this._el.submitStatus.className = 'submit-status';
    this._el.submitStatus.textContent = 'Enter a username (2–20 chars) to post your score.';
  }

  _populateHowToPlay() {
    if (this._el.positiveGuideList) {
      this._el.positiveGuideList.innerHTML = '';
      for (const item of POSITIVE_TYPES) {
        const li = document.createElement('li');
        li.innerHTML = `<span>${item.name}</span><strong class="guide-pts-pos">+${item.points} pts</strong>`;
        this._el.positiveGuideList.appendChild(li);
      }
    }
    if (this._el.negativeGuideList) {
      this._el.negativeGuideList.innerHTML = '';
      for (const item of NEGATIVE_TYPES) {
        const li = document.createElement('li');
        li.innerHTML = `<span>${item.name}</span><strong class="guide-pts-neg">-1 Life</strong>`;
        this._el.negativeGuideList.appendChild(li);
      }
    }
  }

  _applyUiAssets() {
    const scoreBadge = this.assetManager.getImage('ui_score_badge');
    if (scoreBadge) {
      if (this._el.menuScoreBadge) {
        this._el.menuScoreBadge.src = scoreBadge.src;
        this._el.menuScoreBadge.classList.remove('is-hidden');
      }
      if (this._el.hudScoreBadge) {
        this._el.hudScoreBadge.src = scoreBadge.src;
        this._el.hudScoreBadge.classList.remove('is-hidden');
      }
    }

    const gameOverBanner = this.assetManager.getImage('ui_gameover_banner');
    if (gameOverBanner && this._el.gameOverBannerImg) {
      this._el.gameOverBannerImg.src = gameOverBanner.src;
      this._el.gameOverBannerImg.classList.remove('is-hidden');
    }

    const btnPrimary = this.assetManager.getImage('ui_button_primary');
    if (btnPrimary) {
      document.documentElement.style.setProperty('--ui-btn-primary-img', `url("${btnPrimary.src}")`);
      document.querySelectorAll('.btn-primary').forEach((b) => b.classList.add('has-arcade-art'));
    }

    const btnSecondary = this.assetManager.getImage('ui_button_secondary');
    if (btnSecondary) {
      document.documentElement.style.setProperty('--ui-btn-secondary-img', `url("${btnSecondary.src}")`);
      document.querySelectorAll('.btn-secondary').forEach((b) => b.classList.add('has-arcade-art'));
    }
  }

  _applyMenuBackground() {
    const bg = this.assetManager.getImage('bg_menu');
    if (this._el.menuScreen && bg) {
      this._el.menuScreen.style.backgroundImage = `url("${bg.src}")`;
      this._el.menuScreen.style.backgroundSize = 'cover';
      this._el.menuScreen.style.backgroundPosition = 'center';
    }
  }

  _heartSvg(filled) {
    if (filled) {
      return '<svg viewBox="0 0 24 24" class="life-svg" aria-hidden="true"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" class="life-svg" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 20.5l-1.2-1.1C5.9 15 2.8 12.1 2.8 8.6 2.8 6 4.9 4 7.5 4c1.6 0 3.1.8 4 2l.5.7.5-.7c.9-1.2 2.4-2 4-2 2.6 0 4.7 2 4.7 4.6 0 3.5-3.1 6.4-8 10.8L12 20.5z"/></svg>';
  }
}
