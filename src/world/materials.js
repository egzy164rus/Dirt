// ============================================================
// materials.js — material definitions & parameters.
// Dirt Town physics: sand sands/clings less, clay is slicker,
// gravel is compacted, rock undiggable. Bucket/carry/scrape
// logic reads these parameters — see heightfield.js.
// ============================================================

export const MAT = {
  DIRT: 0,
  SAND: 1,
  CLAY: 2,
  GRAVEL: 3,
  ROCK: 4,
  WETGRAVEL: 5,
};

export const MAT_ORDER = ['DIRT', 'SAND', 'CLAY', 'GRAVEL', 'ROCK', 'WETGRAVEL'];

// colors are [r,g,b,a] in 0..1 — terrain vertex colors.
export const MAT_COLORS = {
  [MAT.DIRT]:     [0.471, 0.318, 0.176, 1],
  [MAT.SAND]:     [0.784, 0.706, 0.475, 1],
  [MAT.CLAY]:     [0.608, 0.427, 0.235, 1],
  [MAT.GRAVEL]:   [0.532, 0.502, 0.475, 1],
  [MAT.ROCK]:     [0.435, 0.435, 0.455, 1],
  [MAT.WETGRAVEL]:[0.369, 0.341, 0.349, 1],
};

// diggability 0..1 — how fast the bucket lowers terrain.
// friction 0..1 — how strongly the machine grips (affects speed).
export const MAT_PARAMS = {
  [MAT.DIRT]:     { friction: 0.72, diggability: 1.00, color: '#7b5330', ru: 'Грунт' },
  [MAT.SAND]:     { friction: 0.45, diggability: 1.15, color: '#c8b177', ru: 'Песок' },
  [MAT.CLAY]:     { friction: 0.55, diggability: 0.78, color: '#9a6d3c', ru: 'Глина' },
  [MAT.GRAVEL]:   { friction: 0.95, diggability: 0.55, color: '#877f76', ru: 'Щебень' },
  [MAT.ROCK]:     { friction: 1.00, diggability: 0.08, color: '#6f6f74', ru: 'Скала' },
  [MAT.WETGRAVEL]:{ friction: 0.35, diggability: 0.70, color: '#5f584c', ru: 'Мокрый щебень' },
};

export function matParams(m) { return MAT_PARAMS[m] || MAT_PARAMS[MAT.DIRT]; }
