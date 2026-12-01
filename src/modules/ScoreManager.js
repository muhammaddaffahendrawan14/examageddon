/**
 * Tracks current score, updates LocalStorage high score automatically,
 * and signals new-record achievements.
 */
export class ScoreManager {
  constructor(saveSystem) {
    this.saveSystem = saveSystem;
    this.score = 0;
    this.highScore = this.saveSystem.getHighScore();
    this.beatHighScoreThisRun = false;
  }

  reset() {
    this.score = 0;
    this.highScore = this.saveSystem.getHighScore();
    this.beatHighScoreThisRun = false;
  }

  addPoints(points) {
    const delta = Math.max(0, Math.floor(Number(points) || 0));
    this.score += delta;

    let isNewRecord = false;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.saveSystem.setHighScore(this.highScore);
      if (!this.beatHighScoreThisRun && this.score > 0) {
        this.beatHighScoreThisRun = true;
        isNewRecord = true;
      }
    }

    return {
      score: this.score,
      highScore: this.highScore,
      delta,
      isNewRecord
    };
  }

  getScore() {
    return this.score;
  }

  getHighScore() {
    return this.highScore;
  }

  isNewHighScore() {
    return this.beatHighScoreThisRun;
  }
}
