// ============================================================
// hud.js — top bar, contract tracker, machine chip, pause.
// ============================================================

import { icon } from './icons.js';

export class HUD {
  constructor(root) {
    this.root = root;
    this.moneyEl = root.querySelector('[data-hud="money"]');
    this.contractName = root.querySelector('[data-hud="contract-name"]');
    this.contractIco = root.querySelector('[data-hud="contract-ico"]');
    this.contractProgress = root.querySelector('[data-hud="contract-progress"]');
    this.contractPct = root.querySelector('[data-hud="contract-pct"]');
    this.contractReward = root.querySelector('[data-hud="contract-reward"]');
    this.machineChip = root.querySelector('[data-hud="machine"]');
    this.time = root.querySelector('[data-hud="time"]');
    this.timeStart = Date.now();
    this._lastUpdate = 0;
  }

  update(state, frameDt) {
    const now = performance.now();
    if (now - this._lastUpdate < 100) return;
    this._lastUpdate = now;

    if (this.moneyEl) this.moneyEl.textContent = '$' + formatNum(state.money);

    if (this.contractName && state.contract) {
      this.contractName.textContent = state.contract.name;
      if (this.contractIco && this._icoFor !== state.contract.iconName) {
        this._icoFor = state.contract.iconName;
        this.contractIco.innerHTML = icon(state.contract.iconName || 'target', { size: 15 });
      }
      const pct = Math.round(state.contract.progress * 100);
      this.contractProgress.style.width = pct + '%';
      if (this.contractPct) this.contractPct.textContent = pct + '%';
      this.contractReward.textContent = '$' + formatNum(state.contract.reward);
    } else if (this.contractName) {
      this.contractName.textContent = '—';
      this.contractProgress.style.width = '0%';
      this.contractProgress.textContent = '0%';
      this.contractReward.textContent = '';
    }

    if (this.machineChip) {
      this.machineChip.textContent = state.machineName ?? '';
    }

    if (this.time) {
      const sec = Math.floor((now - this.timeStart) / 1000);
      this.time.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }
  }
}

function formatNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
