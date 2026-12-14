// ============================================================
// main.js — bootstrap & DOM wiring.
// ============================================================

import { Game } from './game/game.js';
import { Joystick } from './ui/joystick.js';
import { Controls } from './ui/controls.js';
import { HUD } from './ui/hud.js';
import { Minimap } from './ui/minimap.js';
import { Toast } from './ui/toast.js';
import { Screens, SCREEN, buildGarageCard } from './ui/screens.js';
import { icon, paintIcons } from './ui/icons.js';
import { EMBLEM } from './ui/machine-art.js';
import { Economy, MACHINES } from './game/economy.js';
import { log } from './engine/log.js';

const game = new Game();
const $ = (id) => document.getElementById(id);
const canvas = $('gl');

// ----- audio unlock — must be in a user gesture -----
const unlockAudio = () => game.audio.ensure();

// ----- UI -----
const controls = new Controls(canvas);
const screens = new Screens();
for (const name of ['title', 'garage', 'pause', 'settings', 'help']) {
  screens.register(name, $(`screen-${name}`));
}

game.attach(canvas);

// ----- joysticks -----
// left/right are big dials (excavator) or plain sticks (bulldozer);
// joy-drive is the small compact stick (excavator only)
let joyLeftOnInput = (dx, dy, active) => controls.setJoyLeft(dx, dy, active);
let joyRightOnInput = (dx, dy, active) => controls.setJoyRight(dx, dy, active);
let joyDriveOnInput = (dx, dy, active) => controls.setJoyDrive(dx, dy, active);
new Joystick({
  el: $('joy-left'), maxRadius: 48,
  onInput: (dx, dy, active) => joyLeftOnInput(dx, dy, active),
});
new Joystick({
  el: $('joy-right'), maxRadius: 48,
  onInput: (dx, dy, active) => joyRightOnInput(dx, dy, active),
});
new Joystick({
  el: $('joy-drive'), maxRadius: 32,
  onInput: (dx, dy, active) => joyDriveOnInput(dx, dy, active),
});

// ----- HUD -----
const hud = new HUD($('hud'));
const minimap = new Minimap($('minimap'));
const toast = new Toast($('toasts'));
game.setUI({ hud, minimap, toast, screens, controls });

// ----- buttons builder -----
function buildButtons(machineId) {
  const rightCol = $('buttons-right');
  const leftCol = $('buttons-left');
  rightCol.innerHTML = '';
  leftCol.innerHTML = '';
  const joysticks = $('joysticks');
  const joyLeft = $('joy-left');
  const joyRight = $('joy-right');
  if (machineId === 'excavator') {
    joysticks.classList.add('excavator');
    joyLeft.classList.add('dial');
    joyRight.classList.add('dial');
    joyLeftOnInput = (dx, dy, active) => controls.setJoyLeft(dx, dy, active);
    joyRightOnInput = (dx, dy, active) => controls.setJoyRight(dx, dy, active);
    joyDriveOnInput = (dx, dy, active) => controls.setJoyDrive(dx, dy, active);
  } else if (machineId === 'bulldozer') {
    joysticks.classList.remove('excavator');
    joyLeft.classList.remove('dial');
    joyRight.classList.remove('dial');
    joyLeftOnInput = (dx, dy, active) => controls.setJoyDrive(dx, dy, active);
    joyRightOnInput = (dx, dy, active) => controls.setJoyRight(dx, dy, active);
    joyDriveOnInput = (dx, dy, active) => {};
    rightCol.appendChild(makeBtn('Отвал', 'blade', 'btn-control btn-primary-control', (down) => { if (down) controls.press('bladeToggle', true); }));
    rightCol.appendChild(makeBtn('Auto', 'auto', 'btn-control', (down) => { if (down) controls.press('autoToggle', true); }));
    leftCol.appendChild(makeBtn('Уклон +', 'arrowUp', 'btn-control', (down) => controls.press('slopeUp', down)));
    leftCol.appendChild(makeBtn('Уклон −', 'arrowDown', 'btn-control', (down) => controls.press('slopeDown', down)));
  }
  attachZoomLabel();
}

// pill buttons (excavator): reset pose + dump bucket
$('btn-reset-pose').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (game.activeMachine && game.activeMachine.resetPose) game.activeMachine.resetPose();
});
$('btn-dump').addEventListener('pointerdown', (e) => { e.preventDefault(); controls.press('dump', true); });
$('btn-dump').addEventListener('pointerup', () => controls.press('dump', false));
$('btn-dump').addEventListener('pointercancel', () => controls.press('dump', false));

function attachZoomLabel() { /* pinch hint — intentionally silent */ }

function makeBtn(label, iconName, cls, handler) {
  const btn = document.createElement('button');
  btn.className = cls;
  btn.innerHTML = `${icon(iconName || 'gear', { size: 22 })}${label ? `<span class="btn-label">${label}</span>` : ''}`;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); btn.classList.add('active'); handler(true); });
  btn.addEventListener('pointerup', (e) => { btn.classList.remove('active'); handler(false); });
  btn.addEventListener('pointercancel', () => { btn.classList.remove('active'); handler(false); });
  return btn;
}

// ----- screen transitions -----
let previousScreen = SCREEN.TITLE;
let screenCaller = 'game';
function go(screen, opts = {}) {
  if (screen !== 'settings' && screen !== 'help') previousScreen = screen;
  screens.show(screen === 'game' ? 'game' : screen);
  game.setPaused(screen !== 'game');
  if (screen === 'game') game.audio.setEngine(0);
  if (screen === 'garage') refreshGarage();
  if (screen === 'settings') refreshSettings();
  if (screen === 'help') refreshHelp();
  if (screen === 'game') lockOrientation();
}

function goBack() {
  if (previousScreen === 'settings' || previousScreen === 'help') previousScreen = 'title';
  screens.show(previousScreen);
  game.setPaused(previousScreen !== 'game');
  if (previousScreen === 'settings') refreshSettings();
  if (previousScreen === 'help') refreshHelp();
  if (previousScreen === 'garage') refreshGarage();
}

function lockOrientation() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (_) {}
}

// ----- garage -----
function refreshGarage() {
  const list = $('garage-list');
  list.innerHTML = '';
  const moneyEl = document.querySelector('[data-hud="money-garage"]');
  if (moneyEl) moneyEl.textContent = '$' + game.economy.money.toLocaleString('en-US');
  const machineIds = Object.keys(MACHINES);
  for (const id of machineIds) {
    const machine = MACHINES[id];
    const card = buildGarageCard(machine, game.economy, {
      rent: (mId) => {
        try {
          game.economy.rent(mId);
          game.audio.beep(700, 0.06, 0.1);
          toast.success(`Арендовано: ${MACHINES[mId].name}`);
          refreshGarage();
        } catch (e) { toast.warn(e.message); }
      },
      buy: (mId) => {
        try {
          game.economy.buy(mId);
          game.audio.beep(700, 0.06, 0.1);
          toast.success(`Куплено: ${MACHINES[mId].name}`);
          refreshGarage();
        } catch (e) { toast.warn(e.message); }
      },
    });
    card.classList.add('clickable');
    card.addEventListener('click', () => {
      if (game.economy.owned[id]) {
        game.spawnMachine(id);
        buildButtons(id);
        go('game');
      }
    });
    list.appendChild(card);
  }
}

function refreshSettings() {
  const soundBtn = $('toggle-sound');
  soundBtn.textContent = game.audio.enabled ? 'Вкл' : 'Выкл';
  soundBtn.classList.toggle('active', game.audio.enabled);
  const autosaveBtn = $('toggle-autosave');
  autosaveBtn.textContent = game._autosaveEnabled !== false ? 'Вкл' : 'Выкл';
  autosaveBtn.classList.toggle('active', game._autosaveEnabled !== false);
}

function refreshHelp() {}

// ----- bindings -----
$('btn-play').addEventListener('click', () => { unlockAudio(); game.newGame(); buildButtons('excavator'); go('garage'); });
$('btn-continue').addEventListener('click', () => {
  unlockAudio();
  const data = game.saves.load('autosave');
  if (!data) { toast.warn('Сохранение не найдено — начните заново'); go('garage'); return; }
  game.applySave(data);
  if (game.activeMachine) buildButtons(game.activeMachine.id);
  go('game');
});
$('btn-help').addEventListener('click', () => { unlockAudio(); screenCaller = 'title'; previousScreen = 'title'; go('help'); });
$('btn-settings').addEventListener('click', () => { unlockAudio(); screenCaller = 'title'; previousScreen = 'title'; go('settings'); });
$('btn-garage-back').addEventListener('click', () => go('title'));
$('btn-spawn').addEventListener('click', () => {
  const owned = Object.keys(MACHINES).find(id => game.economy.owned[id]);
  if (!owned) { toast.warn('Сначала арендуйте или купите машину'); return; }
  game.spawnMachine(owned);
  buildButtons(owned);
  go('game');
});
$('btn-resume').addEventListener('click', () => go('game'));
$('btn-save').addEventListener('click', () => {
  try {
    game.saves.save('autosave', game.collectSaveData());
    toast.success('Сохранено ✓');
    game.audio.beep(900, 0.07, 0.12);
  } catch (e) { toast.warn('Не удалось сохранить'); }
});
$('btn-settings-2').addEventListener('click', () => { screenCaller = 'pause'; previousScreen = 'pause'; go('settings'); });
$('btn-quit').addEventListener('click', () => { game.setPaused(true); go('title'); });

$('btn-settings-back').addEventListener('click', () => goBack());
$('btn-help-back').addEventListener('click', () => goBack());

$('toggle-sound').addEventListener('click', () => {
  game.audio.toggle(!game.audio.enabled);
  refreshSettings();
});
$('toggle-music').addEventListener('click', () => {
  game.audio.toggleMusic?.();
  $('toggle-music').textContent = game.audio.musicEnabled ? 'Вкл' : 'Выкл';
});
$('toggle-autosave').addEventListener('click', () => {
  game._autosaveEnabled = game._autosaveEnabled === false ? true : false;
  refreshSettings();
});
$('seg-quality').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-q]');
  if (!btn) return;
  game._quality = btn.dataset.q;
  for (const b of $('seg-quality').querySelectorAll('button')) b.classList.toggle('active', b === btn);
  game.resize();
});

$('btn-reset').addEventListener('click', () => {
  if (confirm('Сбросить весь прогресс (деньги, машины, контракты)?')) {
    try {
      localStorage.removeItem('dirt-town-mobile-v1');
      game.newGame();
      toast.warn('Прогресс сброшен');
      go('garage');
    } catch (e) { toast.warn('Не удалось сбросить'); }
  }
});

// HUD buttons
$('btn-camera').addEventListener('click', () => { if (game.activeMachine) { const modes = ['orbit', 'cab', 'cinematic']; const next = (game._camModeIdx + 1) % 3; game.camera.mode = modes[next]; game._camModeIdx = next; } });
$('btn-pause').addEventListener('click', () => {
  if (game.activeMachine) { go('pause'); }
});

// camera buttons on pause behavior:
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.activeMachine && !game._paused) go('pause');
});

// keyboard esc
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && game.activeMachine) {
    if (screens.current === 'game') go('pause');
    else if (screens.current === 'pause') go('game');
  }
});

// ----- resize -----
window.addEventListener('resize', () => game.resize());

// ----- landscape lock & fullscreen attempt on first touch -----
function requestFullscreen() {
  try {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } catch (_) {}
}

// ----- boot UI -----
paintIcons();
for (const id of ['title-emblem', 'splash-emblem']) {
  const el = $(id);
  if (el) el.innerHTML = EMBLEM;
}
refreshGarage();
screens.show('title');

// splash hide — tied to the first successful frame render (no timers)
const splash = $('splash');
window.addEventListener('dirtree', () => splash.classList.add('hidden'));
document.addEventListener('DOMContentLoaded', () => {
  if (!window.dirT || !window.dirT.renderer) return;
});

// register service worker (offline PWA)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e) => log.warn('SW failed:', e));
}

// start loop
game.startLoop();

// register the garage action buttons every time the screen shows
function ensureGarage() {}

// landscape hint on portrait — show via CSS media query
window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 200));

// kick off the engine audio on first user interaction
window.addEventListener('pointerdown', () => { unlockAudio(); requestFullscreen(); }, { once: true });

// expose for debugging
window.dirT = game;
