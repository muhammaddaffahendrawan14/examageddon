/**
 * Controls the student character: smooth horizontal movement, boundary clamping,
 * sprite-sheet animation playback, and responsive catch/hit feedback.
 */
export class Player {
  constructor(assetManager, logicalWidth, logicalHeight) {
    this.assetManager = assetManager;

    this.width = 92;
    this.height = 96;
    this.floorMargin = 16;
    this.sidePadding = 12;

    this.maxSpeed = 540;
    this.accel = 3600;
    this.friction = 2800;

    this.x = (logicalWidth - this.width) / 2;
    this.y = logicalHeight - this.height - this.floorMargin;
    this.vx = 0;

    this.state = 'idle'; // idle | move_left | move_right | catch | hit
    this.actionTimer = 0;
    this.invulnerableTimer = 0;
    this.animTime = 0;
    this.facing = 1;
  }

  reset(logicalWidth, logicalHeight) {
    this.x = (logicalWidth - this.width) / 2;
    this.y = logicalHeight - this.height - this.floorMargin;
    this.vx = 0;
    this.state = 'idle';
    this.actionTimer = 0;
    this.invulnerableTimer = 0;
    this.animTime = 0;
    this.facing = 1;
  }

  resize(logicalWidth, logicalHeight) {
    this.y = logicalHeight - this.height - this.floorMargin;
    this.x = this._clampX(this.x, logicalWidth);
  }

  triggerCatch() {
    this.state = 'catch';
    this.actionTimer = 0.22;
    this.animTime = 0;
  }

  triggerHit() {
    this.state = 'hit';
    this.actionTimer = 0.35;
    this.invulnerableTimer = 0.65;
    this.animTime = 0;
  }

  update(dt, input, logicalWidth) {
    this.animTime += dt;

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }

    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      if (this.actionTimer === 0) {
        this.state = 'idle';
      }
    }

    if (input.axis !== 0) {
      this.vx += input.axis * this.accel * dt;
      this.vx = Math.max(-this.maxSpeed, Math.min(this.maxSpeed, this.vx));
      this.facing = input.axis > 0 ? 1 : -1;
    } else if (input.targetX !== null) {
      const centerX = this.x + this.width / 2;
      const diff = input.targetX - centerX;
      if (Math.abs(diff) > 3) {
        const desiredVx = Math.max(-this.maxSpeed * 1.15, Math.min(this.maxSpeed * 1.15, diff * 14));
        this.vx = desiredVx;
        this.facing = diff > 0 ? 1 : -1;
      } else {
        this.vx = 0;
      }
    } else {
      const drop = this.friction * dt;
      if (Math.abs(this.vx) <= drop) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * drop;
      }
    }

    this.x += this.vx * dt;
    const clampedX = this._clampX(this.x, logicalWidth);
    if (clampedX !== this.x) {
      this.x = clampedX;
      this.vx = 0;
    }

    if (this.actionTimer === 0) {
      if (this.vx < -25) {
        this.state = 'move_left';
      } else if (this.vx > 25) {
        this.state = 'move_right';
      } else {
        this.state = 'idle';
      }
    }
  }

  getHitbox() {
    return {
      x: this.x + 8,
      y: this.y + 8,
      width: this.width - 16,
      height: this.height - 12
    };
  }

  render(ctx) {
    ctx.save();

    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 18) % 2 === 1) {
      ctx.globalAlpha = 0.5;
    }

    const assetKey = this._resolveSpriteKey();
    const img = this.assetManager.getImage(assetKey) || this.assetManager.getImage('player_idle');

    if (img) {
      const meta = this.assetManager.getImageMeta(img === this.assetManager.getImage(assetKey) ? assetKey : 'player_idle');
      this._drawSprite(ctx, img, meta);
    } else {
      this._drawUnskinnedMarker(ctx);
    }

    ctx.restore();
  }

  _resolveSpriteKey() {
    if (this.state === 'hit') return 'player_hit';
    if (this.state === 'catch') return 'player_catch';
    if (this.state === 'move_left') return 'player_move_left';
    if (this.state === 'move_right') return 'player_move_right';
    return 'player_idle';
  }

  _drawSprite(ctx, img, meta) {
    const frames = meta?.frames > 1 ? meta.frames : 1;
    const sw = meta?.frameWidth > 0 ? meta.frameWidth : Math.floor(img.naturalWidth / frames);
    const sh = meta?.frameHeight > 0 ? meta.frameHeight : img.naturalHeight;
    const fps = meta?.fps || 8;
    const frameIndex = frames > 1 ? Math.floor(this.animTime * fps) % frames : 0;
    const sx = frameIndex * sw;

    // Preserve original aspect ratio inside the player's logical slot
    const scale = Math.min(this.width / sw, this.height / sh);
    const drawW = sw * scale;
    const drawH = sh * scale;
    const drawX = this.x + (this.width - drawW) / 2;
    const drawY = this.y + (this.height - drawH);

    ctx.drawImage(img, sx, 0, sw, sh, drawX, drawY, drawW, drawH);
  }

  _drawUnskinnedMarker(ctx) {
    // Minimal diagnostic hitbox marker rendered only while user sprite assets are unprovided
    const borderColor =
      this.state === 'hit' ? '#DC2626' : this.state === 'catch' ? '#16A34A' : '#E2E8F0';
    const fillColor =
      this.state === 'hit' ? 'rgba(220, 38, 38, 0.22)' : 'rgba(15, 23, 42, 0.72)';

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;

    this._roundRect(ctx, this.x, this.y, this.width, this.height, 10);
    ctx.fill();
    ctx.stroke();

    // Catch bar indicator at top edge of player box
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(this.x + 10, this.y + 6, this.width - 20, 4);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STUDENT', this.x + this.width / 2, this.y + this.height / 2 - 4);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText(this.facing > 0 ? '>>' : '<<', this.x + this.width / 2, this.y + this.height / 2 + 14);
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  _clampX(x, logicalWidth) {
    const minX = this.sidePadding;
    const maxX = Math.max(minX, logicalWidth - this.width - this.sidePadding);
    return Math.max(minX, Math.min(maxX, x));
  }
}
