// ============================================================
// economy.js — money, rent/buy for the machines.
// Honest mechanics: buying is permanent; renting is a cheap
// one-time loan for early careers (no interest by design).
// ============================================================

export const MACHINES = {
  excavator: {
    id: 'excavator', name: 'Экскаватор «EW 04»', ru: 'Экскаватор EW 04',
    buy: 18000, rent: 1400, desc: 'Котлованы, траншеи, погрузка',
    icon: 'excavator',
  },
  bulldozer: {
    id: 'bulldozer', name: 'Бульдозер «CD 17»', ru: 'Бульдозер CD 17',
    buy: 14500, rent: 1000, desc: 'Планировка склонов, Auto-Leveling',
    icon: '🚜',
  },
};

export class Economy {
  constructor(start = 1400) {
    this.money = start;
    this.owned = {};    // id -> 'owned' | 'rented'
    this.rented = {};
    this.transactions = [];
  }

  buy(id) {
    const m = MACHINES[id];
    if (!m) throw new Error('unknown machine ' + id);
    if (this.owned[id]) throw new Error('already owned');
    if (this.money < m.buy) throw new Error('not enough money');
    this.money -= m.buy;
    this.owned[id] = 'owned';
    this.transactions.push({ type: 'buy', id, amount: m.buy });
    return true;
  }

  rent(id) {
    const m = MACHINES[id];
    if (!m) throw new Error('unknown machine ' + id);
    if (this.owned[id]) throw new Error('already owned');
    if (this.money < m.rent) throw new Error('not enough money');
    this.money -= m.rent;
    this.owned[id] = 'rented';
    this.transactions.push({ type: 'rent', id, amount: m.rent });
    return true;
  }

  earned(amount, label) {
    this.money += amount;
    this.transactions.push({ type: 'earned', amount, label });
  }

  serialize() {
    return { money: this.money, owned: { ...this.owned }, transactions: this.transactions.slice(-50) };
  }

  deserialize(data) {
    if (!data) return;
    this.money = data.money ?? this.money;
    this.owned = data.owned ? { ...data.owned } : {};
    this.transactions = data.transactions ?? [];
  }
}
