// ============================================================
// contracts.js — contract system: definitions, progress
// tracking, completion events, re-cycling with difficulty.
// ============================================================

import { MAT } from '../world/materials.js';

// Contract kinds (kept small, honest; see ROADMAP).
export const CONTRACT_KINDS = {
  digpit:  { name: 'Выкопать котлован',  hint: 'Снижать дно котлована', icon: 'dig' },
  fill:    { name: 'Заполнить ямку',     hint: 'Поднять дно до уровня', icon: 'dump' },
  level:   { name: 'Спланировать площадку', hint: 'Выровнять площадку', icon: 'level' },
};

export class Contracts {
  constructor() {
    this.level = 1;
    this.current = null;   // active contract
    this.completed = 0;
    this.pendingZones = [
      { x: 150, z: 55, halfW: 8, halfD: 8 },
      { x: 60,  z: 150, halfW: 10, halfD: 10 },
      { x: 130, z: 125, halfW: 9, halfD: 8 },
    ];
    this.activeZoneIndex = 0;
  }

  // Build the next contract (digpit / fill / level) for the current level.
  newContract() {
    const kind = ['digpit', 'fill', 'level'][(this.completed % 3)];
    const zone = this.pendingZones[this.activeZoneIndex % this.pendingZones.length];
    this.activeZoneIndex++;

    const target = {
      digpit: -(1.05 + this.level * 0.18),     // dig deeper than start by this much
      fill:   (1.05 + this.level * 0.18),       // fill up by this much
      level:  0.0,                             // flatten around startMean
    }[kind];

    this.current = {
      kind,
      zone: { ...zone },
      level: this.level,
      reward: Math.round((900 + this.level * 250) * (kind === 'level' ? 1.15 : 1)),
      target,
      startMean: 0,          // set by the caller (needs hf)
      startStddev: 0,
      started: false,
      progress: 0,
      complete: false,
    };
    return this.current;
  }

  begin(hf) {
    if (!this.current) this.newContract();
    const zone = this.current.zone;
    const inner = { x: zone.x, z: zone.z, halfW: 3, halfD: 3 };
    const stats = hf.zoneStats(inner);
    this.current.startMean = stats.mean;
    this.current.startStddev = stats.stddev;
    this.current.innerZone = inner;
    this.current.started = true;
    return this.current;
  }

  // Evaluate progress; returns { progress, complete, mean, stddev }
  update(hf) {
    const c = this.current;
    if (!c || !c.started) return null;
    const inner = c.innerZone || { x: c.zone.x, z: c.zone.z, halfW: 3, halfD: 3 };
    const stats = hf.zoneStats(inner);
    let progress = 0;
    if (c.kind === 'digpit') {
      // local pit depth: dig the pit down by |target| at the inner zone
      progress = clamp01((c.startMean - stats.mean) / Math.abs(c.target));
    } else if (c.kind === 'fill') {
      progress = clamp01((stats.mean - c.startMean) / Math.abs(c.target));
    } else {
      // level: closeness of mean to startMean AND flatness
      const meanErr = Math.abs(stats.mean - c.startMean - c.target) / 1.6;
      const flat = Math.max(0, 1 - stats.stddev / 1.6);
      progress = clamp01((1 - meanErr) * 0.55 + flat * 0.45);
    }
    c.progress = progress;
    const tolerance = c.kind === 'level' ? (c.startStddev * 1.7) : 0.35;
    const complete = c.progress >= 0.92 && (c.kind !== 'level' || stats.stddev < 1.1);
    return { progress, complete, mean: stats.mean, stddev: stats.stddev, tolerance: tolerance };
  }

  complete() {
    if (!this.current) return null;
    const reward = this.current.reward;
    this.completed++;
    if (this.completed % 3 === 0) this.level++;
    this.current = null;
    return reward;
  }

  beacon() { return this.current?.zone ?? null; }
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

export function contractKindRu(c) {
  if (!c) return '';
  const k = CONTRACT_KINDS[c.kind];
  return k.name;
}

// Icon name (see ui/icons.js) for the current contract kind.
export function contractKindIcon(c) {
  if (!c) return 'target';
  const k = CONTRACT_KINDS[c.kind];
  return (k && k.icon) || 'target';
}
