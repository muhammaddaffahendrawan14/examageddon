/**
 * Plays user-provided sound effects and background music.
 * Strictly avoids generating replacement WebAudio tones when audio assets are missing.
 */
export class AudioManager {
  constructor(assetManager, saveSystem) {
    this.assetManager = assetManager;
    this.saveSystem = saveSystem;

    const settings = this.saveSystem.getSettings();
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = settings.muted;

    this.bgmElement = null;
    this.sfxPools = new Map();
    this.unlocked = false;
    this.bgmWanted = false;
  }

  init() {
    this.sfxPools.clear();
    const bgmEntry = this.assetManager.getAudioSource('bgm');
    if (bgmEntry) {
      this.bgmElement = new Audio(bgmEntry.src);
      this.bgmElement.loop = true;
      this.bgmElement.preload = 'auto';
      this._applyBgmVolume();
    } else {
      this.bgmElement = null;
    }

    const sfxKeys = ['catch', 'negative_hit', 'game_over', 'ui_click'];
    for (const key of sfxKeys) {
      const entry = this.assetManager.getAudioSource(key);
      if (!entry) continue;
      // Small pool of 4 channels per SFX so rapid catches overlap cleanly
      const pool = Array.from({ length: 4 }, () => {
        const el = new Audio(entry.src);
        el.preload = 'auto';
        return el;
      });
      this.sfxPools.set(key, { pool, index: 0 });
    }
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.bgmWanted && this.bgmElement && !this.muted && this.bgmElement.paused) {
      this.bgmElement.play().catch(() => {});
    }
  }

  playMusic() {
    this.bgmWanted = true;
    if (!this.bgmElement) return;
    this._applyBgmVolume();
    if (this.muted) return;
    if (this.bgmElement.paused) {
      this.bgmElement.play().catch(() => {});
    }
  }

  pauseMusic() {
    if (this.bgmElement && !this.bgmElement.paused) {
      this.bgmElement.pause();
    }
  }

  stopMusic() {
    this.bgmWanted = false;
    if (this.bgmElement) {
      this.bgmElement.pause();
      this.bgmElement.currentTime = 0;
    }
  }

  playSfx(key) {
    if (this.muted || this.sfxVolume <= 0) return;
    const channel = this.sfxPools.get(key);
    if (!channel) return;

    const audio = channel.pool[channel.index];
    channel.index = (channel.index + 1) % channel.pool.length;
    audio.volume = this.sfxVolume;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  setMusicVolume(volume) {
    const saved = this.saveSystem.updateSettings({ musicVolume: volume });
    this.musicVolume = saved.musicVolume;
    this._applyBgmVolume();
  }

  setSfxVolume(volume) {
    const saved = this.saveSystem.updateSettings({ sfxVolume: volume });
    this.sfxVolume = saved.sfxVolume;
  }

  setMuted(muted) {
    const saved = this.saveSystem.updateSettings({ muted });
    this.muted = saved.muted;
    this._applyBgmVolume();
    if (this.muted) {
      this.pauseMusic();
    } else if (this.bgmWanted) {
      this.playMusic();
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  getSettings() {
    return {
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      muted: this.muted
    };
  }

  _applyBgmVolume() {
    if (!this.bgmElement) return;
    this.bgmElement.volume = this.muted ? 0 : this.musicVolume;
  }
}
