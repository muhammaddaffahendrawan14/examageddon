/**
 * Manages player lives (starts at 3) and triggers Game Over when lives reach zero.
 */
export class LifeManager {
  constructor(maxLives = 3) {
    this.maxLives = maxLives;
    this.lives = maxLives;
  }

  reset() {
    this.lives = this.maxLives;
  }

  loseLife(amount = 1) {
    this.lives = Math.max(0, this.lives - amount);
    return {
      lives: this.lives,
      maxLives: this.maxLives,
      isGameOver: this.lives <= 0
    };
  }

  getLives() {
    return this.lives;
  }

  getMaxLives() {
    return this.maxLives;
  }

  isAlive() {
    return this.lives > 0;
  }
}
