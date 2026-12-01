export const POSITIVE_TYPES = [
  { id: 'pencil', name: 'Pencil', shortLabel: 'PENCIL', assetKey: 'obj_pencil', points: 20, baseSpeed: 195, weight: 28, size: 52 },
  { id: 'notebook', name: 'Notebook', shortLabel: 'NOTES', assetKey: 'obj_notebook', points: 30, baseSpeed: 210, weight: 24, size: 56 },
  { id: 'calculator', name: 'Calculator', shortLabel: 'CALC', assetKey: 'obj_calculator', points: 40, baseSpeed: 225, weight: 20, size: 56 },
  { id: 'study_notes', name: 'Study Notes', shortLabel: 'STUDY', assetKey: 'obj_study_notes', points: 50, baseSpeed: 240, weight: 15, size: 58 },
  { id: 'golden_exam', name: 'Golden Exam Paper', shortLabel: 'GOLD', assetKey: 'obj_golden_exam', points: 100, baseSpeed: 268, weight: 9, size: 60 },
  { id: 'perfect_badge', name: 'Perfect Score Badge', shortLabel: 'A+ BADGE', assetKey: 'obj_perfect_badge', points: 150, baseSpeed: 292, weight: 4, size: 60 }
];

export const NEGATIVE_TYPES = [
  { id: 'failed_exam', name: 'Failed Exam Paper', shortLabel: 'FAIL F', assetKey: 'obj_failed_exam', points: 0, baseSpeed: 220, weight: 24, size: 58 },
  { id: 'homework_stack', name: 'Homework Stack', shortLabel: 'HW STACK', assetKey: 'obj_homework_stack', points: 0, baseSpeed: 235, weight: 22, size: 60 },
  { id: 'broken_alarm', name: 'Broken Alarm Clock', shortLabel: 'ALARM', assetKey: 'obj_broken_alarm', points: 0, baseSpeed: 255, weight: 20, size: 56 },
  { id: 'red_warning', name: 'Red Warning Paper', shortLabel: 'WARNING', assetKey: 'obj_red_warning', points: 0, baseSpeed: 265, weight: 18, size: 58 },
  { id: 'unexpected_exam', name: 'Unexpected Exam', shortLabel: 'POP QUIZ', assetKey: 'obj_unexpected_exam', points: 0, baseSpeed: 282, weight: 16, size: 60 }
];

class FallingObject {
  constructor() {
    this.active = false;
    this.kind = 'positive'; // positive | negative
    this.spec = null;
    this.x = 0;
    this.y = 0;
    this.width = 56;
    this.height = 56;
    this.speed = 200;
    this.driftX = 0;
  }

  init(kind, spec, x, y, speed, driftX = 0) {
    this.active = true;
    this.kind = kind;
    this.spec = spec;
    this.width = spec.size;
    this.height = spec.size;
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.driftX = driftX;
  }

  getHitbox() {
    // Slightly inset hitbox for crisp, fair arcade catches and dodges
    const inset = 6;
    return {
      x: this.x + inset,
      y: this.y + inset,
      width: this.width - inset * 2,
      height: this.height - inset * 2
    };
  }
}

class FloatingFeedback {
  constructor() {
    this.active = false;
    this.text = '';
    this.color = '#16A34A';
    this.x = 0;
    this.y = 0;
    this.age = 0;
    this.duration = 0.85;
  }

  init(text, color, x, y, duration = 0.85) {
    this.active = true;
    this.text = text;
    this.color = color;
    this.x = x;
    this.y = y;
    this.age = 0;
    this.duration = duration;
  }
}

class BurstEffect {
  constructor() {
    this.active = false;
    this.assetKey = 'fx_sparkle';
    this.x = 0;
    this.y = 0;
    this.age = 0;
    this.duration = 0.42;
    this.baseSize = 68;
  }

  init(assetKey, x, y, baseSize = 68, duration = 0.42) {
    this.active = true;
    this.assetKey = assetKey;
    this.x = x;
    this.y = y;
    this.age = 0;
    this.duration = duration;
    this.baseSize = baseSize;
  }
}

/**
 * Pooled falling object spawner, updater, renderer, visual FX burst, and floating score/life feedback system.
 */
export class ObjectManager {
  constructor(assetManager, difficultyManager) {
    this.assetManager = assetManager;
    this.difficultyManager = difficultyManager;

    this.activeObjects = [];
    this.objectPool = Array.from({ length: 32 }, () => new FallingObject());

    this.activePopups = [];
    this.popupPool = Array.from({ length: 24 }, () => new FloatingFeedback());

    this.activeBursts = [];
    this.burstPool = Array.from({ length: 20 }, () => new BurstEffect());

    this.spawnTimer = 0.4;
    this.lastPositiveSpawnX = null;
    this.lastPositiveSpawnSpeed = 220;
    this.sideMargin = 18;
  }

  reset() {
    while (this.activeObjects.length > 0) {
      const obj = this.activeObjects.pop();
      obj.active = false;
      this.objectPool.push(obj);
    }
    while (this.activePopups.length > 0) {
      const popup = this.activePopups.pop();
      popup.active = false;
      this.popupPool.push(popup);
    }
    while (this.activeBursts.length > 0) {
      const burst = this.activeBursts.pop();
      burst.active = false;
      this.burstPool.push(burst);
    }
    this.spawnTimer = 0.45;
    this.lastPositiveSpawnX = null;
  }

  update(dt, logicalWidth, logicalHeight, playerMaxSpeed, onMissedPositive) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnWave(logicalWidth, logicalHeight, playerMaxSpeed);
      this.spawnTimer = this.difficultyManager.getNextSpawnDelay();
    }

    for (let i = this.activeObjects.length - 1; i >= 0; i -= 1) {
      const obj = this.activeObjects[i];
      obj.y += obj.speed * dt;
      obj.x += obj.driftX * dt;

      if (obj.x < this.sideMargin) {
        obj.x = this.sideMargin;
        obj.driftX = Math.abs(obj.driftX);
      } else if (obj.x + obj.width > logicalWidth - this.sideMargin) {
        obj.x = logicalWidth - this.sideMargin - obj.width;
        obj.driftX = -Math.abs(obj.driftX);
      }

      if (obj.y > logicalHeight) {
        const missed = obj.kind === 'positive';
        const missX = obj.x + obj.width / 2;
        this.releaseObjectAt(i);
        if (missed && typeof onMissedPositive === 'function') {
          onMissedPositive(missX, logicalHeight - 28);
        }
      }
    }

    for (let i = this.activePopups.length - 1; i >= 0; i -= 1) {
      const p = this.activePopups[i];
      p.age += dt;
      p.y -= 48 * dt;
      if (p.age >= p.duration) {
        this.activePopups.splice(i, 1);
        p.active = false;
        this.popupPool.push(p);
      }
    }

    for (let i = this.activeBursts.length - 1; i >= 0; i -= 1) {
      const b = this.activeBursts[i];
      b.age += dt;
      if (b.age >= b.duration) {
        this.activeBursts.splice(i, 1);
        b.active = false;
        this.burstPool.push(b);
      }
    }
  }

  releaseObjectAt(index) {
    const obj = this.activeObjects[index];
    if (!obj) return;
    this.activeObjects.splice(index, 1);
    obj.active = false;
    this.objectPool.push(obj);
  }

  spawnPopup(text, color, x, y, duration = 0.85) {
    const popup = this.popupPool.pop() || new FloatingFeedback();
    popup.init(text, color, x, y, duration);
    this.activePopups.push(popup);
  }

  spawnBurst(assetKey, x, y, baseSize = 72, duration = 0.38) {
    const burst = this.burstPool.pop() || new BurstEffect();
    burst.init(assetKey, x, y, baseSize, duration);
    this.activeBursts.push(burst);
  }

  render(ctx) {
    for (let i = 0; i < this.activeObjects.length; i += 1) {
      this._renderObject(ctx, this.activeObjects[i]);
    }

    for (let i = 0; i < this.activeBursts.length; i += 1) {
      const b = this.activeBursts[i];
      const img = this.assetManager.getImage(b.assetKey);
      if (!img) continue;
      const t = Math.min(1, b.age / b.duration);
      const scale = 0.65 + t * 0.75;
      const size = b.baseSize * scale;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.drawImage(img, b.x - size / 2, b.y - size / 2, size, size);
      ctx.restore();
    }

    for (let i = 0; i < this.activePopups.length; i += 1) {
      const p = this.activePopups[i];
      const alpha = Math.max(0, 1 - p.age / p.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  _spawnWave(logicalWidth, logicalHeight, playerMaxSpeed) {
    const diff = this.difficultyManager.getSnapshot();
    const isNegative = Math.random() < diff.negativeChance;

    if (isNegative) {
      const negSpec = this._pickWeighted(NEGATIVE_TYPES);
      const negObj = this._acquireObject();
      const x = this._randomX(logicalWidth, negSpec.size);
      const speed = negSpec.baseSpeed * diff.speedMultiplier * (0.94 + Math.random() * 0.14);
      negObj.init('negative', negSpec, x, -negSpec.size, speed, 0);
      this.activeObjects.push(negObj);

      // Challenging combination: occasionally pair a hazard with a distant positive item
      if (Math.random() < diff.comboWaveChance) {
        const posSpec = this._pickWeighted(POSITIVE_TYPES);
        const posX = this._pickFairPositiveX(logicalWidth, logicalHeight, posSpec, playerMaxSpeed, x);
        const posSpeed = posSpec.baseSpeed * diff.speedMultiplier;
        const posObj = this._acquireObject();
        posObj.init('positive', posSpec, posX, -posSpec.size - 32, posSpeed, 0);
        this.activeObjects.push(posObj);
        this.lastPositiveSpawnX = posX;
        this.lastPositiveSpawnSpeed = posSpeed;
      }
      return;
    }

    const posSpec = this._pickWeighted(POSITIVE_TYPES);
    const posX = this._pickFairPositiveX(logicalWidth, logicalHeight, posSpec, playerMaxSpeed, null);
    const posSpeed = posSpec.baseSpeed * diff.speedMultiplier * (0.95 + Math.random() * 0.1);
    const posObj = this._acquireObject();
    posObj.init('positive', posSpec, posX, -posSpec.size, posSpeed, 0);
    this.activeObjects.push(posObj);
    this.lastPositiveSpawnX = posX;
    this.lastPositiveSpawnSpeed = posSpeed;

    // Combo wave: flank with a non-overlapping negative hazard
    if (Math.random() < diff.comboWaveChance) {
      const negSpec = this._pickWeighted(NEGATIVE_TYPES);
      const negX = this._pickSeparatedX(logicalWidth, negSpec.size, posX, posSpec.size + 46);
      if (negX !== null) {
        const negSpeed = negSpec.baseSpeed * diff.speedMultiplier;
        const negObj = this._acquireObject();
        negObj.init('negative', negSpec, negX, -negSpec.size - 16, negSpeed, 0);
        this.activeObjects.push(negObj);
      }
    }
  }

  _pickFairPositiveX(logicalWidth, logicalHeight, spec, playerMaxSpeed, avoidX) {
    const minX = this.sideMargin;
    const maxX = Math.max(minX, logicalWidth - this.sideMargin - spec.size);

    let candidate = minX + Math.random() * (maxX - minX);

    // Ensure the player can physically travel from the last mandatory positive object in time
    if (this.lastPositiveSpawnX !== null) {
      const fallDistance = Math.max(320, logicalHeight - 110);
      const timeBudget = fallDistance / Math.max(180, spec.baseSpeed * this.difficultyManager.speedMultiplier);
      const maxReachableShift = playerMaxSpeed * timeBudget * 0.72;
      const clampedMin = Math.max(minX, this.lastPositiveSpawnX - maxReachableShift);
      const clampedMax = Math.min(maxX, this.lastPositiveSpawnX + maxReachableShift);
      candidate = clampedMin + Math.random() * Math.max(1, clampedMax - clampedMin);
    }

    if (avoidX !== null && Math.abs(candidate - avoidX) < spec.size + 36) {
      const shiftedRight = avoidX + spec.size + 48;
      const shiftedLeft = avoidX - spec.size - 48;
      if (shiftedRight <= maxX) candidate = shiftedRight;
      else if (shiftedLeft >= minX) candidate = shiftedLeft;
    }

    return Math.max(minX, Math.min(maxX, candidate));
  }

  _pickSeparatedX(logicalWidth, size, avoidX, minGap) {
    const minX = this.sideMargin;
    const maxX = Math.max(minX, logicalWidth - this.sideMargin - size);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const x = minX + Math.random() * (maxX - minX);
      if (Math.abs(x - avoidX) >= minGap) return x;
    }
    return null;
  }

  _randomX(logicalWidth, size) {
    const minX = this.sideMargin;
    const maxX = Math.max(minX, logicalWidth - this.sideMargin - size);
    return minX + Math.random() * (maxX - minX);
  }

  _pickWeighted(list) {
    let total = 0;
    for (let i = 0; i < list.length; i += 1) total += list[i].weight;
    let roll = Math.random() * total;
    for (let i = 0; i < list.length; i += 1) {
      roll -= list[i].weight;
      if (roll <= 0) return list[i];
    }
    return list[0];
  }

  _acquireObject() {
    return this.objectPool.pop() || new FallingObject();
  }

  _renderObject(ctx, obj) {
    const img = this.assetManager.getImage(obj.spec.assetKey);
    if (img) {
      // Preserve original proportions cleanly
      const scale = Math.min(obj.width / img.naturalWidth, obj.height / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const drawX = obj.x + (obj.width - drawW) / 2;
      const drawY = obj.y + (obj.height - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      return;
    }

    // Minimal diagnostic hitbox token rendered only while user image asset is unprovided
    const isPositive = obj.kind === 'positive';
    const isHighValue = obj.spec.points >= 100;
    const stroke = isPositive ? (isHighValue ? '#F59E0B' : '#22C55E') : '#EF4444';
    const fill = isPositive
      ? isHighValue
        ? 'rgba(245, 158, 11, 0.2)'
        : 'rgba(34, 197, 94, 0.18)'
      : 'rgba(239, 68, 68, 0.22)';

    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(obj.x, obj.y, obj.width, obj.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(obj.spec.shortLabel, obj.x + obj.width / 2, obj.y + obj.height / 2 - 7);

    ctx.fillStyle = stroke;
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(isPositive ? `+${obj.spec.points}` : '-1 LIFE', obj.x + obj.width / 2, obj.y + obj.height / 2 + 9);
    ctx.restore();
  }
}
