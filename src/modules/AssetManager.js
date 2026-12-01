import { DEFAULT_ASSET_SLOTS } from '../config/assetManifest.js';

/**
 * Loads and caches user-provided visual and audio asset references from assets/manifest.json.
 * Never generates, redesigns, or replaces missing assets; instead reports missing slots clearly.
 */
export class AssetManager {
  constructor(manifestUrl = './assets/manifest.json') {
    this.manifestUrl = manifestUrl;
    this.images = new Map();
    this.imageMeta = new Map();
    this.audioSources = new Map();
    this.missingAssets = [];
    this.loadErrors = [];
    this.totalSlots = 0;
    this.loadedSlots = 0;
  }

  async preload(onProgress = null) {
    this.images.clear();
    this.imageMeta.clear();
    this.audioSources.clear();
    this.missingAssets = [];
    this.loadErrors = [];

    const merged = await this._loadManifest();
    const imageEntries = Object.entries(merged.images);
    const audioEntries = Object.entries(merged.audio);

    this.totalSlots = imageEntries.length + audioEntries.length;
    this.loadedSlots = 0;

    const reportProgress = () => {
      if (typeof onProgress === 'function') {
        const ratio = this.totalSlots > 0 ? this.loadedSlots / this.totalSlots : 1;
        onProgress(ratio, this.loadedSlots, this.totalSlots);
      }
    };

    const imageTasks = imageEntries.map(async ([key, slot]) => {
      const src = typeof slot.src === 'string' && slot.src.trim() ? slot.src.trim() : null;
      this.imageMeta.set(key, {
        label: slot.label,
        category: slot.category,
        frames: Math.max(1, Number(slot.frames) || 1),
        frameWidth: Math.max(0, Number(slot.frameWidth) || 0),
        frameHeight: Math.max(0, Number(slot.frameHeight) || 0),
        fps: Math.max(1, Number(slot.fps) || 8),
        src
      });

      if (!src) {
        this.missingAssets.push({ key, label: slot.label, category: slot.category, type: 'image', reason: 'not-provided' });
        this.loadedSlots += 1;
        reportProgress();
        return;
      }

      try {
        const img = await this._loadImage(src);
        this.images.set(key, img);
      } catch (err) {
        this.loadErrors.push({ key, src, error: err.message });
        this.missingAssets.push({ key, label: slot.label, category: slot.category, type: 'image', reason: 'load-failed', src });
      } finally {
        this.loadedSlots += 1;
        reportProgress();
      }
    });

    const audioTasks = audioEntries.map(async ([key, slot]) => {
      const src = typeof slot.src === 'string' && slot.src.trim() ? slot.src.trim() : null;
      if (!src) {
        this.missingAssets.push({ key, label: slot.label, category: slot.category, type: 'audio', reason: 'not-provided' });
        this.loadedSlots += 1;
        reportProgress();
        return;
      }

      const verified = await this._probeAudio(src);
      if (verified) {
        this.audioSources.set(key, { src, loop: Boolean(slot.loop), label: slot.label });
      } else {
        this.loadErrors.push({ key, src, error: 'Audio file could not be loaded or decoded.' });
        this.missingAssets.push({ key, label: slot.label, category: slot.category, type: 'audio', reason: 'load-failed', src });
      }
      this.loadedSlots += 1;
      reportProgress();
    });

    await Promise.all([...imageTasks, ...audioTasks]);
    reportProgress();

    if (this.missingAssets.length > 0) {
      console.warn(
        `[EXAMAGEDDON AssetManager] ${this.missingAssets.length} user asset(s) missing or unmapped in assets/manifest.json. No replacement assets were generated.`,
        this.missingAssets
      );
    }

    return this.getReport();
  }

  getImage(key) {
    return this.images.get(key) || null;
  }

  getImageMeta(key) {
    return this.imageMeta.get(key) || null;
  }

  getAudioSource(key) {
    return this.audioSources.get(key) || null;
  }

  getReport() {
    const providedCount = this.images.size + this.audioSources.size;
    return {
      totalCount: this.totalSlots,
      providedCount,
      missingCount: this.missingAssets.length,
      missingAssets: [...this.missingAssets],
      loadErrors: [...this.loadErrors]
    };
  }

  async _loadManifest() {
    const merged = {
      images: structuredClone(DEFAULT_ASSET_SLOTS.images),
      audio: structuredClone(DEFAULT_ASSET_SLOTS.audio)
    };

    try {
      const response = await fetch(this.manifestUrl, { cache: 'no-cache' });
      if (!response.ok) return merged;
      const custom = await response.json();

      if (custom?.images && typeof custom.images === 'object') {
        for (const [key, value] of Object.entries(custom.images)) {
          if (merged.images[key] && value && typeof value === 'object') {
            merged.images[key] = { ...merged.images[key], ...value };
          }
        }
      }
      if (custom?.audio && typeof custom.audio === 'object') {
        for (const [key, value] of Object.entries(custom.audio)) {
          if (merged.audio[key] && value && typeof value === 'object') {
            merged.audio[key] = { ...merged.audio[key], ...value };
          }
        }
      }
    } catch {
      // Manifest fetch failed (e.g. file:// protocol or missing file); retain null slots.
    }

    return merged;
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  _probeAudio(src) {
    return new Promise((resolve) => {
      const audio = new Audio();
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        audio.removeEventListener('canplaythrough', onReady);
        audio.removeEventListener('loadedmetadata', onReady);
        audio.removeEventListener('error', onError);
        audio.src = '';
        resolve(ok);
      };
      const onReady = () => finish(true);
      const onError = () => finish(false);

      audio.preload = 'metadata';
      audio.addEventListener('canplaythrough', onReady, { once: true });
      audio.addEventListener('loadedmetadata', onReady, { once: true });
      audio.addEventListener('error', onError, { once: true });
      audio.src = src;
      setTimeout(() => finish(false), 4000);
    });
  }
}
