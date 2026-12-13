// ============================================================
// saver.js — localStorage slot manager.
// - 3 manual slots + 1 autosave slot.
// - Terrain is saved as full heights array + material array
//   (sparse delta is a roadmap item — see docs/ROADMAP.md).
// - No network, fully offline. No cloud sync in this MVP.
// ============================================================

const KEY = 'dirt-town-mobile-v1';
const SLOTS = ['save-1', 'save-2', 'save-3', 'autosave'];

export class SaveManager {
  constructor(storage = null) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  }

  _read() {
    if (!this.storage) return {};
    try {
      const raw = this.storage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      console.warn('[DirtTown] save file corrupted', e);
      return {};
    }
  }

  _write(data) {
    if (!this.storage) return;
    try {
      this.storage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('[DirtTown] save failed', e);
    }
  }

  save(slot, data) {
    if (!SLOTS.includes(slot)) throw new Error('unknown slot');
    const all = this._read();
    all[slot] = { ...data, slotName: slot, savedAt: Date.now(), savedAtText: new Date().toLocaleString() };
    this._write(all);
  }

  load(slot) {
    const all = this._read();
    return all[slot] ?? null;
  }

  list() {
    const all = this._read();
    return SLOTS.map(s => ({
      slot: s,
      exists: !!all[s],
      savedAt: all[s]?.savedAtText ?? null,
      money: all[s]?.scene?.economy?.money ?? null,
    }));
  }

  delete(slot) {
    const all = this._read();
    delete all[slot];
    this._write(all);
  }
}

// ----- (de)serialization of the full game state ---------------
export function buildSaveData(game) {
  return {
    version: 1,
    seed: game.terrain?.hf?.seed ?? 1337,
    terrain: game.terrain?.hf?.toJSON() ?? null,
    economy: game.economy?.serialize() ?? null,
    contracts: {
      level: game.contracts.level,
      completed: game.contracts.completed,
      activeZoneIndex: game.contracts.activeZoneIndex,
      current: game.contracts.current ? { ...game.contracts.current } : null,
    },
    machine: machineState(game.activeMachine),
    scene: {
      name: game.activeMachine?.id ?? 'none',
      money: game.economy?.money ?? 0,
    },
  };
}

function machineState(machine) {
  if (!machine) return null;
  const base = {
    id: machine.id,
    x: machine.pos[0], z: machine.pos[2],
    yaw: machine.yaw, speed: machine.speed,
  };
  if (machine.hullYaw !== undefined) {
    return {
      ...base,
      kind: 'excavator',
      hullYaw: machine.hullYaw,
      boomAngle: machine.boomAngle,
      stickAngle: machine.stickAngle,
      bucketAngle: machine.bucketAngle,
      bucketFill: machine.bucketFill,
    };
  }
  return {
    ...base,
    kind: 'bulldozer',
    bladeEngaged: machine.bladeEngaged,
    autoLevel: machine.autoLevel,
    targetSlope: machine.targetSlope,
    bladeHeight: machine.bladeHeight,
    carry: machine.carry,
    dirtMoved: machine.dirtMoved,
  };
}

export function applyMachineState(machine, state) {
  if (!state || !machine) return;
  machine.pos[0] = state.x ?? machine.pos[0];
  machine.pos[2] = state.z ?? machine.pos[2];
  machine.yaw = state.yaw ?? machine.yaw;
  machine.speed = state.speed ?? 0;
  if (machine.hullYaw !== undefined && state.kind === 'excavator') {
    machine.hullYaw = state.hullYaw ?? 0;
    machine.boomAngle = state.boomAngle ?? 0.85;
    machine.stickAngle = state.stickAngle ?? 0.95;
    machine.bucketAngle = state.bucketAngle ?? 0.35;
    machine.bucketFill = state.bucketFill ?? 0;
  }
  if (machine.bladeEngaged !== undefined && state.kind === 'bulldozer') {
    machine.bladeEngaged = state.bladeEngaged ?? false;
    machine.autoLevel = state.autoLevel ?? false;
    machine.targetSlope = state.targetSlope ?? 0;
    machine.bladeHeight = state.bladeHeight ?? 0.9;
    machine.carry = state.carry ?? 2.5;
    machine.dirtMoved = state.dirtMoved ?? 0;
  }
}
