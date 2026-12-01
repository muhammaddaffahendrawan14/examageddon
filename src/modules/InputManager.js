/**
 * Manages desktop keyboard and mobile touch inputs for smooth horizontal movement and pause actions.
 */
export class InputManager {
  constructor(canvas, onPauseToggle = null) {
    this.canvas = canvas;
    this.onPauseToggle = onPauseToggle;

    this.keys = {
      left: false,
      right: false
    };

    this.touchButtons = {
      left: false,
      right: false
    };

    this.pointerActive = false;
    this.pointerTargetX = null;

    this._boundKeyDown = (e) => this._handleKeyDown(e);
    this._boundKeyUp = (e) => this._handleKeyUp(e);
    this._boundBlur = () => this.resetInputs();
    this._boundPointerDown = (e) => this._handlePointerDown(e);
    this._boundPointerMove = (e) => this._handlePointerMove(e);
    this._boundPointerUp = (e) => this._handlePointerUp(e);

    this.touchBtnLeftEl = null;
    this.touchBtnRightEl = null;
    this._boundTouchLeftStart = null;
    this._boundTouchLeftEnd = null;
    this._boundTouchRightStart = null;
    this._boundTouchRightEnd = null;
  }

  attach(touchLeftBtn = null, touchRightBtn = null) {
    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);

    this.canvas.addEventListener('pointerdown', this._boundPointerDown);
    window.addEventListener('pointermove', this._boundPointerMove);
    window.addEventListener('pointerup', this._boundPointerUp);
    window.addEventListener('pointercancel', this._boundPointerUp);

    if (touchLeftBtn && touchRightBtn) {
      this.touchBtnLeftEl = touchLeftBtn;
      this.touchBtnRightEl = touchRightBtn;

      this._boundTouchLeftStart = (e) => {
        e.preventDefault();
        this.touchButtons.left = true;
        this.pointerTargetX = null;
      };
      this._boundTouchLeftEnd = (e) => {
        e.preventDefault();
        this.touchButtons.left = false;
      };
      this._boundTouchRightStart = (e) => {
        e.preventDefault();
        this.touchButtons.right = true;
        this.pointerTargetX = null;
      };
      this._boundTouchRightEnd = (e) => {
        e.preventDefault();
        this.touchButtons.right = false;
      };

      touchLeftBtn.addEventListener('pointerdown', this._boundTouchLeftStart);
      touchLeftBtn.addEventListener('pointerup', this._boundTouchLeftEnd);
      touchLeftBtn.addEventListener('pointerleave', this._boundTouchLeftEnd);
      touchLeftBtn.addEventListener('pointercancel', this._boundTouchLeftEnd);

      touchRightBtn.addEventListener('pointerdown', this._boundTouchRightStart);
      touchRightBtn.addEventListener('pointerup', this._boundTouchRightEnd);
      touchRightBtn.addEventListener('pointerleave', this._boundTouchRightEnd);
      touchRightBtn.addEventListener('pointercancel', this._boundTouchRightEnd);
    }
  }

  detach() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);

    this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
    window.removeEventListener('pointermove', this._boundPointerMove);
    window.removeEventListener('pointerup', this._boundPointerUp);
    window.removeEventListener('pointercancel', this._boundPointerUp);

    if (this.touchBtnLeftEl && this._boundTouchLeftStart) {
      this.touchBtnLeftEl.removeEventListener('pointerdown', this._boundTouchLeftStart);
      this.touchBtnLeftEl.removeEventListener('pointerup', this._boundTouchLeftEnd);
      this.touchBtnLeftEl.removeEventListener('pointerleave', this._boundTouchLeftEnd);
      this.touchBtnLeftEl.removeEventListener('pointercancel', this._boundTouchLeftEnd);
    }
    if (this.touchBtnRightEl && this._boundTouchRightStart) {
      this.touchBtnRightEl.removeEventListener('pointerdown', this._boundTouchRightStart);
      this.touchBtnRightEl.removeEventListener('pointerup', this._boundTouchRightEnd);
      this.touchBtnRightEl.removeEventListener('pointerleave', this._boundTouchRightEnd);
      this.touchBtnRightEl.removeEventListener('pointercancel', this._boundTouchRightEnd);
    }
  }

  resetInputs() {
    this.keys.left = false;
    this.keys.right = false;
    this.touchButtons.left = false;
    this.touchButtons.right = false;
    this.pointerActive = false;
    this.pointerTargetX = null;
  }

  /**
   * Returns movement direction (-1..1) and optional pointer target X in logical canvas coordinates.
   */
  getMovementInput(logicalWidth) {
    let axis = 0;
    if (this.keys.left || this.touchButtons.left) axis -= 1;
    if (this.keys.right || this.touchButtons.right) axis += 1;

    if (axis !== 0) {
      this.pointerTargetX = null;
      return { axis, targetX: null };
    }

    if (this.pointerActive && this.pointerTargetX !== null) {
      return {
        axis: 0,
        targetX: Math.max(0, Math.min(logicalWidth, this.pointerTargetX))
      };
    }

    return { axis: 0, targetX: null };
  }

  _handleKeyDown(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    const key = (e.key || '').toLowerCase();

    if (code === 'ArrowLeft' || code === 'KeyA' || key === 'a') {
      this.keys.left = true;
    } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'd') {
      this.keys.right = true;
    } else if ((code === 'Escape' || code === 'KeyP' || key === 'p') && !e.repeat) {
      if (typeof this.onPauseToggle === 'function') {
        this.onPauseToggle();
      }
    }
  }

  _handleKeyUp(e) {
    const code = e.code;
    const key = (e.key || '').toLowerCase();

    if (code === 'ArrowLeft' || code === 'KeyA' || key === 'a') {
      this.keys.left = false;
    } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'd') {
      this.keys.right = false;
    }
  }

  _handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    // Allow direct touch/drag steering on canvas (primarily for mobile & pointer play)
    if (e.pointerType === 'mouse') return;
    this.pointerActive = true;
    this._updatePointerX(e);
  }

  _handlePointerMove(e) {
    if (!this.pointerActive || e.pointerType === 'mouse') return;
    this._updatePointerX(e);
  }

  _handlePointerUp(e) {
    if (e.pointerType === 'mouse') return;
    this.pointerActive = false;
    this.pointerTargetX = null;
  }

  _updatePointerX(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const logicalWidth = Number(this.canvas.dataset.logicalWidth) || rect.width;
    const normX = (e.clientX - rect.left) / rect.width;
    this.pointerTargetX = normX * logicalWidth;
  }
}
