/**
 * Computes progressive, fair difficulty parameters based on current score and elapsed survival time.
 */
export class DifficultyManager {
  constructor() {
    this.elapsedTime = 0;
    this.level = 1;
    this.speedMultiplier = 1.0;
    this.spawnIntervalMin = 0.85;
    this.spawnIntervalMax = 1.35;
    this.negativeChance = 0.28;
    this.comboWaveChance = 0.08;
  }

  reset() {
    this.elapsedTime = 0;
    this.update(0, 0);
  }

  update(dt, score) {
    this.elapsedTime += dt;

    // Combined progression index from survival duration and score
    const timeFactor = this.elapsedTime / 28; // +1 every 28s
    const scoreFactor = score / 450; // +1 every 450 pts
    const progress = timeFactor * 0.55 + scoreFactor * 0.45;

    this.level = 1 + Math.floor(progress * 1.4);

    // Smooth asymptotic speed curve capped at 2.45x so gameplay remains fair and readable
    this.speedMultiplier = 1 + 1.45 * (1 - Math.exp(-progress * 0.34));

    // Spawn interval narrows smoothly with a fair floor
    const paceDrop = Math.min(0.62, progress * 0.11);
    this.spawnIntervalMin = Math.max(0.32, 0.86 - paceDrop);
    this.spawnIntervalMax = Math.max(0.56, 1.38 - paceDrop * 1.15);

    // Negative object probability rises gently from 28% up to 44%
    this.negativeChance = Math.min(0.44, 0.28 + progress * 0.032);

    // Multi-object challenge combinations rise from 8% up to 34%
    this.comboWaveChance = Math.min(0.34, 0.08 + progress * 0.045);
  }

  getNextSpawnDelay() {
    const span = this.spawnIntervalMax - this.spawnIntervalMin;
    return this.spawnIntervalMin + Math.random() * span;
  }

  getSnapshot() {
    return {
      level: this.level,
      elapsedTime: this.elapsedTime,
      speedMultiplier: this.speedMultiplier,
      negativeChance: this.negativeChance,
      comboWaveChance: this.comboWaveChance
    };
  }
}
