const STORAGE_KEY = 'examageddon_save_v1';

const DEFAULT_STATE = {
  highScore: 0,
  lastUsername: '',
  settings: {
    musicVolume: 0.7,
    sfxVolume: 0.85,
    muted: false
  }
};

/**
 * Handles local persistence for high scores, username preference, and audio settings.
 */
export class SaveSystem {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
    this.state = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        return structuredClone(DEFAULT_STATE);
      }
      const parsed = JSON.parse(raw);
      return {
        highScore: this._sanitizeScore(parsed?.highScore),
        lastUsername: typeof parsed?.lastUsername === 'string' ? parsed.lastUsername.slice(0, 20) : '',
        settings: {
          musicVolume: this._clampUnit(parsed?.settings?.musicVolume, DEFAULT_STATE.settings.musicVolume),
          sfxVolume: this._clampUnit(parsed?.settings?.sfxVolume, DEFAULT_STATE.settings.sfxVolume),
          muted: Boolean(parsed?.settings?.muted)
        }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }

  getHighScore() {
    return this.state.highScore;
  }

  setHighScore(score) {
    const clean = this._sanitizeScore(score);
    if (clean > this.state.highScore) {
      this.state.highScore = clean;
      this.save();
      return true;
    }
    return false;
  }

  getSettings() {
    return { ...this.state.settings };
  }

  updateSettings(partial) {
    if (partial.musicVolume !== undefined) {
      this.state.settings.musicVolume = this._clampUnit(partial.musicVolume, this.state.settings.musicVolume);
    }
    if (partial.sfxVolume !== undefined) {
      this.state.settings.sfxVolume = this._clampUnit(partial.sfxVolume, this.state.settings.sfxVolume);
    }
    if (partial.muted !== undefined) {
      this.state.settings.muted = Boolean(partial.muted);
    }
    this.save();
    return this.getSettings();
  }

  getLastUsername() {
    return this.state.lastUsername;
  }

  setLastUsername(username) {
    this.state.lastUsername = String(username || '').trim().slice(0, 20);
    this.save();
  }

  _sanitizeScore(value) {
    const num = Number(value);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  }

  _clampUnit(value, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(1, Math.max(0, num));
  }
}
