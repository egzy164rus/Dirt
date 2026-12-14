// ============================================================
// machine-art.js — inline vector illustrations for the garage.
// Side-view, flat-shaded, palette-matched to the game (dirt +
// safety yellow + glass). Drawn in a 200×110 box so cards can
// scale them freely. Pure SVG → works offline, no image files.
// ============================================================

const DEFS = `
  <defs>
    <linearGradient id="maYel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd75e"/><stop offset=".55" stop-color="#f0b027"/><stop offset="1" stop-color="#c9821a"/>
    </linearGradient>
    <linearGradient id="maYelDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d89a22"/><stop offset="1" stop-color="#9c6512"/>
    </linearGradient>
    <linearGradient id="maGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a8e0ee"/><stop offset=".5" stop-color="#5fa9c4"/><stop offset="1" stop-color="#2e6b86"/>
    </linearGradient>
    <linearGradient id="maSteel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8d8577"/><stop offset="1" stop-color="#4c463d"/>
    </linearGradient>
    <linearGradient id="maTrack" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a3f33"/><stop offset="1" stop-color="#241d16"/>
    </linearGradient>
    <linearGradient id="maDirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a6039"/><stop offset="1" stop-color="#5a3d22"/>
    </linearGradient>
  </defs>`;

// Shared ground shadow under every machine.
const SHADOW = '<ellipse cx="112" cy="101" rx="76" ry="6.5" fill="#000" opacity=".34"/>';

// Tracks: bogie body + road wheels + drive sprocket.
function tracks(x, y, w, h, wheels) {
  const r = h / 2;
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#maTrack)"/>`;
  out += `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="${r - 3}" fill="#33291f" opacity=".85"/>`;
  out += `<rect x="${x - 1}" y="${y + h - 4}" width="${w + 2}" height="4" rx="2" fill="#12100c" opacity=".7"/>`;
  for (const cx of wheels) {
    out += `<circle cx="${cx}" cy="${y + h / 2}" r="${r - 3.4}" fill="#5a4b3c"/>`;
    out += `<circle cx="${cx}" cy="${y + h / 2}" r="${r - 6}" fill="#2a231b"/>`;
    out += `<circle cx="${cx}" cy="${y + h / 2}" r="1.6" fill="#6f5f4d"/>`;
  }
  return out;
}

const EXCAVATOR = `
<svg viewBox="28 20 170 88" class="ma" role="img" aria-label="Экскаватор EW 04">
  ${DEFS}
  ${SHADOW}
  <!-- loader arm + scoop (front / left) -->
  <path d="M62 72 L36 84" stroke="#3a2c18" stroke-width="8.4" stroke-linecap="round" opacity=".5"/>
  <path d="M62 72 L36 84" stroke="url(#maYelDark)" stroke-width="5.6" stroke-linecap="round"/>
  <path d="M36 84 l-14 3.4" stroke="url(#maYel)" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M22 84 l-8 6.6 h16 l5 -7.6 z" fill="#2f3328" stroke="#8d8577" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M22.5 87.4 h15.6" stroke="#6d6357" stroke-width="1.2"/>
  <!-- rear boom (behind house / right) -->
  <path d="M134 74 L168 36" stroke="#3a2c18" stroke-width="15" stroke-linecap="round" opacity=".55"/>
  <path d="M134 74 L168 36" stroke="url(#maYelDark)" stroke-width="11" stroke-linecap="round"/>
  <path d="M134 74 L168 36" stroke="#ffd75e" stroke-width="3.4" stroke-linecap="round" opacity=".5" transform="translate(-2.4 -1.6)"/>
  <!-- arm -->
  <path d="M168 36 L188 70" stroke="#3a2c18" stroke-width="11" stroke-linecap="round" opacity=".5"/>
  <path d="M168 36 L188 70" stroke="url(#maYel)" stroke-width="7.4" stroke-linecap="round"/>
  <!-- hydraulics -->
  <path d="M141 62 L162 47" stroke="url(#maSteel)" stroke-width="4.6" stroke-linecap="round"/>
  <path d="M158 50 L166 45" stroke="#cfc6b4" stroke-width="3" stroke-linecap="round"/>
  <path d="M178 52 L184 62" stroke="url(#maSteel)" stroke-width="3.6" stroke-linecap="round"/>
  <!-- bucket -->
  <path d="M186 68 h4 q12 2 12 11 t-10 12 h-13 q-4 0 -4 -4 v-11 q0 -8 11 -8 z" fill="url(#maYelDark)" stroke="#4b3413" stroke-width="1.5"/>
  <path d="M186 68 h4 q12 2 12 11 t-10 12 h-13 q-4 0 -4 -4 v-11 q0 -8 11 -8 z" fill="none" stroke="#ffe08a" stroke-width="1.6" opacity=".35"/>
  <path d="M178 83 h18 q-1 6 -5 7 h-13 z" fill="#241a0d" opacity=".55"/>
  <path d="M175 84 h24" stroke="#4b3413" stroke-width="1.4" opacity=".55"/>
  <path d="M176 91 l1.5 5 h3 l-1 -5 M182.5 91 l1.5 5 h3 l-1 -5 M189 91 l1.5 5 h3 l-1 -5" fill="#8b7a5f" stroke="#6b5c46" stroke-width=".8" stroke-linejoin="round"/>
  <!-- rear chassis rail -->
  <rect x="46" y="74" width="96" height="6" rx="3" fill="#2b241c"/>
  <!-- wheels -->
  <g><circle cx="70" cy="89" r="12" fill="#26201a"/><circle cx="70" cy="89" r="7" fill="#5a4b3c"/><circle cx="70" cy="89" r="3.2" fill="#c9821a"/><circle cx="70" cy="89" r="1.2" fill="#241d16"/></g>
  <g><circle cx="134" cy="89" r="12" fill="#26201a"/><circle cx="134" cy="89" r="7" fill="#5a4b3c"/><circle cx="134" cy="89" r="3.2" fill="#c9821a"/><circle cx="134" cy="89" r="1.2" fill="#241d16"/></g>
  <!-- body: deck + counterweight -->
  <rect x="50" y="54" width="88" height="22" rx="7" fill="url(#maYel)"/>
  <rect x="50" y="54" width="88" height="7" rx="3.5" fill="#ffe08a" opacity=".5"/>
  <rect x="54" y="74" width="80" height="5" rx="2.5" fill="#8a5c10" opacity=".4"/>
  <!-- exhaust + beacon -->
  <rect x="92" y="42" width="6" height="12" rx="2" fill="url(#maSteel)"/>
  <rect x="90" y="39" width="10" height="4" rx="2" fill="#6d6357"/>
  <circle cx="132" cy="51" r="3.4" fill="#ff8a3d"/>
  <circle cx="132" cy="51" r="5.6" fill="#ff8a3d" opacity=".22"/>
  <!-- cab -->
  <path d="M58 76 v-22 l5.5 -8.5 h21 v30.5 z" fill="#20323a"/>
  <path d="M60.5 74 v-19.5 l4.5 -7 h17.5 v26.5 z" fill="url(#maGlass)"/>
  <path d="M63 72 v-15.5 l3.4 -5 h6.6 v20.5 z" fill="#d9f2f8" opacity=".38"/>
  <!-- dirt heap at the front loader -->
  <path d="M160 100 q14 -12 30 0 z" fill="url(#maDirt)" opacity=".7"/>
</svg>`;

const BULLDOZER = `
<svg viewBox="28 20 170 88" class="ma" role="img" aria-label="Бульдозер">
  ${DEFS}
  ${SHADOW}
  <!-- blade arms -->
  <path d="M126 70 L150 62" stroke="#3a2c18" stroke-width="12" stroke-linecap="round" opacity=".5"/>
  <path d="M126 70 L150 62" stroke="url(#maYelDark)" stroke-width="8" stroke-linecap="round"/>
  <path d="M126 84 L148 82" stroke="#3a2c18" stroke-width="10" stroke-linecap="round" opacity=".5"/>
  <path d="M126 84 L148 82" stroke="url(#maYelDark)" stroke-width="6.4" stroke-linecap="round"/>
  <!-- hydraulic rams -->
  <path d="M118 60 L142 55" stroke="url(#maSteel)" stroke-width="4.6" stroke-linecap="round"/>
  <path d="M138 57 L146 54" stroke="#cfc6b4" stroke-width="3" stroke-linecap="round"/>
  <!-- blade: curved moldboard, dark cutting edge, visible ribs -->
  <path d="M149 41 q14 4 14 18 v22 q0 8 -3 12 h-13 q-2 -6 -2 -14 V55 q0 -12 4 -14 z" fill="url(#maYel)"/>
  <path d="M149 41 q14 4 14 18 v22 q0 8 -3 12 h-13 q-2 -6 -2 -14 V55 q0 -12 4 -14 z" fill="none" stroke="#7d5210" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M152 47 q9 4 9 14 v20" fill="none" stroke="#ffe08a" stroke-width="2.2" opacity=".45"/>
  <path d="M156 44 q10 5 10 16 v20" fill="none" stroke="#ffe08a" stroke-width="1.2" opacity=".28"/>
  <path d="M147 82 h18 l-1 6 h-16 z" fill="#5f5749"/>
  <path d="M147 86.5 h17.4 l-1.2 5.4 h-15.4 z" fill="#33302a"/>
  <path d="M145 93 h21 l-2 4 h-17 z" fill="#8d8577" opacity=".85"/>
  <!-- tracks -->
  ${tracks(44, 78, 88, 22, [55, 72, 89, 106, 122])}
  <!-- body -->
  <rect x="52" y="50" width="76" height="32" rx="9" fill="url(#maYel)"/>
  <rect x="52" y="50" width="76" height="8" rx="4" fill="#ffe08a" opacity=".5"/>
  <rect x="56" y="76" width="68" height="5" rx="2.5" fill="#8a5c10" opacity=".45"/>
  <!-- cab -->
  <path d="M78 78 v-26 a3 3 0 0 1 3 -3 h26 a3 3 0 0 1 3 3 v26 z" fill="#20323a"/>
  <path d="M81 76 v-23 a1.6 1.6 0 0 1 1.6 -1.6 h22.8 a1.6 1.6 0 0 1 1.6 1.6 v23 z" fill="url(#maGlass)"/>
  <path d="M85 74 v-19 h8 v19 z" fill="#d9f2f8" opacity=".38"/>
  <path d="M96 52 v26" stroke="#20323a" stroke-width="1.6" opacity=".8"/>
  <!-- exhaust + beacon -->
  <rect x="62" y="36" width="7" height="16" rx="2.4" fill="url(#maSteel)"/>
  <rect x="61" y="34" width="9" height="4" rx="2" fill="#6d6357"/>
  <circle cx="116" cy="45" r="3.4" fill="#ff8a3d"/>
  <circle cx="116" cy="45" r="5.6" fill="#ff8a3d" opacity=".22"/>
  <!-- dirt pushed ahead -->
  <path d="M160 100 q16 -14 34 0 z" fill="url(#maDirt)" opacity=".8"/>
</svg>`;

// Line-art silhouette used for the title emblem.
export const EMBLEM = `
<svg viewBox="0 0 64 64" class="emblem-art" aria-hidden="true">
  <defs>
    <linearGradient id="emG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe98a"/><stop offset=".5" stop-color="#ffc22e"/><stop offset="1" stop-color="#c9821a"/>
    </linearGradient>
    <linearGradient id="emD" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a97a46"/><stop offset="1" stop-color="#5a3d22"/>
    </linearGradient>
  </defs>
  <path d="M32 3 57 18v28L32 61 7 46V18Z" fill="#1b140d" stroke="url(#emG)" stroke-width="2"/>
  <path d="M32 8.5 52.5 20.4v23.2L32 55.5 11.5 43.6V20.4Z" fill="none" stroke="url(#emG)" stroke-width=".8" opacity=".45"/>
  <!-- machine silhouette -->
  <g fill="url(#emG)">
    <rect x="15" y="39" width="24" height="7" rx="3.5"/>
    <rect x="18.5" y="30" width="16" height="10" rx="2.4"/>
    <path d="M18.5 30 v-6.5 a1 1 0 0 1 1 -1 h6 a1 1 0 0 1 1 1 V30 z" fill="#2a1f10"/>
    <path d="M35.5 35 43 21.5" stroke="url(#emG)" stroke-width="4.6" stroke-linecap="round" fill="none"/>
    <path d="M43.4 23 48.2 32.4" stroke="url(#emG)" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <path d="M45.6 31.6 h4.2 q4.6 1 4.6 5.2 t-3.4 5.4 h-6.4 q-1.4 0 -1.4 -1.8 v-5.8 q0 -3 2.4 -3 z"/>
    <path d="M43.5 43.5 l1 3 h2 l-.6 -3 M48 43.5 l1 3 h2 l-.6 -3" stroke="#8b6a2a" stroke-width="1"/>
  </g>
  <!-- dirt -->
  <path d="M13 53.8c4.2-3.8 9.4-4.2 13.8-1.4 3.6-2.4 8.4-1.8 11 1.6 3.2-.8 6.4.4 8.4 2.8H13z" fill="url(#emD)"/>
  <path d="M13 53.8c4.2-3.8 9.4-4.2 13.8-1.4" fill="none" stroke="#c99a5f" stroke-width=".9" opacity=".55"/>
</svg>`;

const ART = { excavator: EXCAVATOR, bulldozer: BULLDOZER };

export function machineArt(id) {
  return ART[id] || BULLDOZER;
}
