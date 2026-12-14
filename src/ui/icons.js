// ============================================================
// icons.js — hand-drawn line-icon set (24×24, stroke = currentColor).
// Replaces emoji in chrome: emoji render differently on every device
// and read as flat squares. These are vector, crisp, and offline.
// ============================================================

const P = {
  play: '<path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.4-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2Z" fill="currentColor" stroke="none"/>',
  resume: '<path d="M4.2 12a7.8 7.8 0 1 0 2.5-5.7"/><path d="M4.2 4.2v4.4h4.4"/>',
  back: '<path d="M10 5 3.5 12 10 19" /><path d="M3.5 12H16a4.5 4.5 0 0 0 0-9h-2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4 2.7c-.9.4-1.2 1.1-1.2 2"/><circle cx="12" cy="17.3" r=".9" fill="currentColor" stroke="none"/>',
  gear: '<path d="M7 4v3.6M7 12v8M12 4v7.6M12 16v4M17 4v1.6M17 10v10"/><rect x="4.5" y="7.6" width="5" height="4.4" rx="1.5" fill="currentColor" stroke="none"/><rect x="9.5" y="11.6" width="5" height="4.4" rx="1.5" fill="currentColor" stroke="none"/><rect x="14.5" y="5.6" width="5" height="4.4" rx="1.5" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5" width="3.6" height="14" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.4" fill="currentColor" stroke="none"/>',
  camera: '<path d="M3 8.4A2 2 0 0 1 5 6.4h1.6l1.1-2h6.6l1.1 2H19a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="12" cy="12.6" r="3.4"/>',
  save: '<path d="M5 4.6h9.6L19 9v10.4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z"/><path d="M8.4 4.6v4.8h6V4.6"/><rect x="8.2" y="13.4" width="7.6" height="7" rx=".8"/>',
  exit: '<path d="M14.5 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7.5"/><path d="M17 8.5 20.5 12 17 15.5"/><path d="M20 12H10.6"/>',
  check: '<path d="m5 12.6 4.6 4.6L19.2 7"/>',
  trash: '<path d="M4.6 6.8h14.8"/><path d="M9.4 6.8V4.9a1 1 0 0 1 1-1h3.2a1 1 0 0 1 1 1v1.9"/><path d="M6.6 6.8l.9 12.1a1.7 1.7 0 0 0 1.7 1.6h5.6a1.7 1.7 0 0 0 1.7-1.6l.9-12.1"/>',
  truck: '<path d="M2.6 16.4V8.2h8.2v8.2"/><path d="M10.8 10.2h3.7l3.2 3.1v3.1"/><circle cx="6.6" cy="17.6" r="1.9"/><circle cx="16.4" cy="17.6" r="1.9"/><path d="M8.5 17.6h5.9"/>',
  coin: '<ellipse cx="12" cy="8.2" rx="6.4" ry="3.2"/><path d="M5.6 8.2v4.4c0 1.8 2.9 3.2 6.4 3.2s6.4-1.4 6.4-3.2V8.2"/><path d="M5.6 12.6v3.2c0 1.8 2.9 3.2 6.4 3.2s6.4-1.4 6.4-3.2v-3.2"/>',
  weight: '<path d="M6.4 9.4h11.2l2.2 9.2a1 1 0 0 1-1 1.2H5.2a1 1 0 0 1-1-1.2Z"/><circle cx="12" cy="6.4" r="2.6"/>',
  reset: '<path d="M4.2 12a7.8 7.8 0 1 0 2.5-5.7"/><path d="M4.2 4.2v4.4h4.4"/>',
  dump: '<path d="M4.6 15.6V9.2h8.8v6.4"/><path d="M13.4 11h3.4l2.6 2.8v1.8"/><circle cx="7.6" cy="16.6" r="1.7"/><circle cx="16.6" cy="16.6" r="1.7"/><path d="M9.4 16.6h5.4"/><path d="M7 6.4 4.6 4.2"/>',
  wrench: '<path d="M15.8 3.6a4.8 4.8 0 0 0-6 6L4 15.4a1.9 1.9 0 0 0 2.7 2.7l5.8-5.8a4.8 4.8 0 0 0 6-6l-2.9 2.9-2.7-.6-.6-2.7Z"/>',
  mountain: '<path d="M2.6 18.4 9 7.2l4 6.6 2.1-3.3 6.3 7.9Z"/>',
  target: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/>',
  lock: '<rect x="4.6" y="10.4" width="14.8" height="9.6" rx="2.2"/><path d="M8.2 10.4V7.8a3.8 3.8 0 0 1 7.6 0v2.6"/>',
  key: '<circle cx="8" cy="8" r="4.2"/><path d="m11.2 11.2 7.4 7.4"/><path d="m16.2 16.2-2 2M18.6 18.6l-2 2"/>',
  tag: '<path d="M11.6 3.4H4.6a1.2 1.2 0 0 0-1.2 1.2v7l8.8 8.8a1.6 1.6 0 0 0 2.3 0l5.9-5.9a1.6 1.6 0 0 0 0-2.3Z"/><circle cx="8" cy="8" r="1.5"/>',
  star: '<path d="m12 3.6 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 10l6-.9Z"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5.6 11.4 6.4-6.4 6.4 6.4"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m5.6 12.6 6.4 6.4 6.4-6.4"/>',
  level: '<path d="M3 15h18"/><path d="M6.4 15V9.4h11.2V15"/><path d="M12 9.4V5.6"/><circle cx="12" cy="4.6" r="1.1" fill="currentColor" stroke="none"/>',
  wheel: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3"/><path d="M12 3.6v5.4M12 15v5.4M3.6 12H9M15 12h5.4"/>',
  dig: '<path d="M3.6 7.8h9.8l1.6 5.6a1.7 1.7 0 0 1-1.6 2.2H5.2a1.7 1.7 0 0 1-1.7-1.5Z"/><path d="M6 7.8 7.6 4h8.8l1.8 7.4"/><path d="M5 18.8h6.2"/><path d="M8.2 16.2v2.6"/>',
  rotL: '<path d="M5.2 12a6.8 6.8 0 1 1 2 4.8"/><path d="M5.2 8.4v3.8h3.8"/>',
  rotR: '<path d="M18.8 12a6.8 6.8 0 1 0-2 4.8"/><path d="M18.8 8.4v3.8h-3.8"/>',
  blade: '<path d="M4.6 5.4h3.2l.8 13.2H4.6Z"/><path d="M8.6 12h9.8"/><path d="M18.4 6.6 21 10l-2.6 3.4"/>',
  auto: '<path d="M3.4 17.4 12 4.6l8.6 12.8"/><path d="M7.4 17.4h9.2"/><circle cx="12" cy="13.4" r="1.3" fill="currentColor" stroke="none"/>',
  volume: '<path d="M4.2 9.4h3.2l4.4-3.6v12.4L7.4 14.6H4.2a.8.8 0 0 1-.8-.8V10.2a.8.8 0 0 1 .8-.8Z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  music: '<circle cx="7" cy="17.6" r="2.6"/><circle cx="17.6" cy="15.4" r="2.6"/><path d="M9.6 17.6V7.2l10.6-2.4v10.6"/>',
  phone: '<rect x="6.4" y="2.6" width="11.2" height="18.8" rx="2.6"/><path d="M10.4 18.4h3.2"/>',
  slidersH: '<path d="M3 8h18M3 16h18"/><circle cx="9" cy="8" r="2.4" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="2.4" fill="currentColor" stroke="none"/>',
};

export function icon(name, opts = {}) {
  const body = P[name] || P.gear;
  const size = opts.size || 24;
  const cls = opts.class ? ` class="${opts.class}"` : '';
  const sw = opts.stroke || 1.9;
  return `<svg${cls} viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

// Replace every [data-ico="name"] element's content with an inline SVG.
// Called once at boot; idempotent.
export function paintIcons(root = document) {
  for (const el of root.querySelectorAll('[data-ico]')) {
    if (el.dataset.icoPainted === '1') continue;
    const size = Number(el.dataset.icoSize || 20);
    el.innerHTML = icon(el.dataset.ico, { size });
    el.dataset.icoPainted = '1';
  }
}
