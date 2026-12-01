/**
 * Performs AABB hitbox collision checks between the player and falling objects.
 */
export class CollisionManager {
  /**
   * Tests overlap between two axis-aligned rectangles { x, y, width, height }.
   */
  intersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  /**
   * Resolves all active objects against the player's catch hitbox.
   */
  checkPlayerCollisions(playerHitbox, activeObjects, onCatch) {
    for (let i = activeObjects.length - 1; i >= 0; i -= 1) {
      const obj = activeObjects[i];
      const objBox = obj.getHitbox();
      if (this.intersects(playerHitbox, objBox)) {
        onCatch(obj, i);
      }
    }
  }
}
