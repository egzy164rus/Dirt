// ============================================================
// screens.js — game chrome: title, garage, pause, settings,
// help. All screens are DOM; the Game state machine drives
// visibility. No routing library — this is a single-page game.
// ============================================================

export const SCREEN = {
  TITLE: 'title',
  GARAGE: 'garage',
  GAME: 'game',
  PAUSE: 'pause',
  SETTINGS: 'settings',
  HELP: 'help',
  GAME_WIN: 'game_win',
};

export class Screens {
  constructor() {
    this.registry = new Map();
    this.current = SCREEN.TITLE;
  }

  // Register a DOM element as a named screen.
  register(name, el) { this.registry.set(name, el); }

  show(name) {
    // hide all screens, show requested
    for (const el of this.registry.values()) el.classList.remove('visible');
    const el = this.registry.get(name);
    if (el) el.classList.add('visible');
    this.current = name;
    const hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('visible', name === SCREEN.GAME);
    const joy = document.getElementById('joysticks');
    if (joy) joy.classList.toggle('visible', name === SCREEN.GAME);
  }

  showGarage() { this.show(SCREEN.GARAGE); }
  showTitle() { this.show(SCREEN.TITLE); }
  showGame() { this.show(SCREEN.GAME); }
  showPause() { this.show(SCREEN.PAUSE); }
  showSettings() { this.show(SCREEN.SETTINGS); }
  showHelp() { this.show(SCREEN.HELP); }
}

// Garage machine card builder
import { machineArt } from './machine-art.js';
import { icon } from './icons.js';

export function buildGarageCard(machine, state, actions) {
  const card = document.createElement('div');
  card.className = 'garage-card';
  const owned = state.owned[machine.id];

  const kind = owned === 'owned' ? 'Куплено' : owned === 'rented' ? 'Аренда' : 'Не арендовано';
  const kindClass = owned === 'owned' ? 'owned' : owned === 'rented' ? 'rent' : 'none';

  card.innerHTML = `
    <div class="garage-art">${machineArt(machine.id)}</div>
    <div class="garage-card-body">
      <div class="garage-card-title">${machine.name}</div>
      <div class="garage-card-desc">${machine.desc}</div>
      <div class="garage-card-status ${kindClass}">${kind}</div>
    </div>
    <div class="garage-card-actions"></div>
  `;
  const actionsEl = card.querySelector('.garage-card-actions');
  if (owned) {
    const note = document.createElement('div');
    note.className = 'garage-owned';
    note.innerHTML = `${icon('check', { size: 14 })}<span>${owned === 'owned' ? 'В гараже' : 'Арендован'}</span>`;
    actionsEl.appendChild(note);
  } else {
    const rentBtn = document.createElement('button');
    rentBtn.className = 'btn btn-rent';
    rentBtn.innerHTML = `<span>Арендовать</span><span class="price">$${machine.rent.toLocaleString('en-US')}</span>`;
    rentBtn.addEventListener('click', (e) => { e.stopPropagation(); actions.rent(machine.id); });
    actionsEl.appendChild(rentBtn);

    const buyBtn = document.createElement('button');
    buyBtn.className = 'btn btn-buy';
    buyBtn.innerHTML = `<span>Купить</span><span class="price">$${machine.buy.toLocaleString('en-US')}</span>`;
    buyBtn.addEventListener('click', (e) => { e.stopPropagation(); actions.buy(machine.id); });
    actionsEl.appendChild(buyBtn);
  }
  return card;
}
