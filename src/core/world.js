// ============================================================
// world.js — a compact ECS-lite.
// Each entity is a plain object with a Transform + optional
// components (machine, props). Systems are functions (world, dt).
// Kept deliberately simple: an archetype-based ECS would only
// add indirection for the small fixed entity counts in this game.
// Honest trade-off documented in ARCHITECTURE.md.
// ============================================================

export class World {
  constructor() {
    this.entities = [];
    this.systems = [];
    this._nextId = 1;
  }

  addEntity(name, transform = null, extra = {}) {
    const entity = {
      id: this._nextId++,
      name,
      transform: transform || { position: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, scale: [1, 1, 1] },
      ...extra,
    };
    this.entities.push(entity);
    return entity;
  }

  removeEntity(entity) {
    const i = this.entities.indexOf(entity);
    if (i >= 0) this.entities.splice(i, 1);
  }

  findAll(predicate) { return this.entities.filter(predicate); }

  addSystem(name, fn) { this.systems.push({ name, fn }); }

  tick(dt) {
    for (const { fn } of this.systems) fn(this, dt);
  }
}

export function addTransform(entity, x = 0, y = 0, z = 0, yaw = 0) {
  entity.transform.position = [x, y, z];
  entity.transform.yaw = yaw;
  return entity;
}
