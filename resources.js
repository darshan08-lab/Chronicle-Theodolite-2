/**
 * resources.js
 * Resource inventory management and physical transportable resource parcels.
 */

export const RESOURCE_META = {
  goldenSeals: {
    key: 'goldenSeals',
    label: 'Golden Seals',
    short: 'Seals',
    color: '#e6b43a',
    accent: '#8a5a10'
  },
  parchmentEnergy: {
    key: 'parchmentEnergy',
    label: 'Parchment Energy',
    short: 'Energy',
    color: '#d98a36',
    accent: '#6b3e11'
  },
  brassComponents: {
    key: 'brassComponents',
    label: 'Brass Components',
    short: 'Brass',
    color: '#b8863b',
    accent: '#4e3514'
  },
  materials: {
    key: 'materials',
    label: 'Construction Materials',
    short: 'Materials',
    color: '#7a5c43',
    accent: '#3a2614'
  },
  restorationInk: {
    key: 'restorationInk',
    label: 'Restoration Ink',
    short: 'Ink',
    color: '#6b1d2f',
    accent: '#300b14'
  }
};

export const RESOURCE_KEYS = [
  'goldenSeals',
  'parchmentEnergy',
  'brassComponents',
  'materials',
  'restorationInk'
];

export class ResourceManager {
  constructor(initial = {}) {
    this.stock = {
      goldenSeals: 0,
      parchmentEnergy: 0,
      brassComponents: 0,
      materials: 0,
      restorationInk: 0
    };
    this.consumed = {
      goldenSeals: 0,
      parchmentEnergy: 0,
      brassComponents: 0,
      materials: 0,
      restorationInk: 0
    };
    this.collected = {
      goldenSeals: 0,
      parchmentEnergy: 0,
      brassComponents: 0,
      materials: 0,
      restorationInk: 0
    };
    this.setInitial(initial);
  }

  setInitial(initial = {}) {
    for (const key of RESOURCE_KEYS) {
      this.stock[key] = Math.max(0, Number(initial[key]) || 0);
      this.consumed[key] = 0;
      this.collected[key] = 0;
    }
  }

  get(key) {
    return this.stock[key] || 0;
  }

  getAll() {
    return { ...this.stock };
  }

  getTotalRemaining() {
    let total = 0;
    for (const key of RESOURCE_KEYS) {
      total += this.stock[key];
    }
    return total;
  }

  canAfford(cost = {}) {
    for (const [key, amount] of Object.entries(cost)) {
      if ((amount || 0) > (this.stock[key] || 0)) {
        return false;
      }
    }
    return true;
  }

  getMissing(cost = {}) {
    const missing = {};
    for (const [key, amount] of Object.entries(cost)) {
      const req = amount || 0;
      const have = this.stock[key] || 0;
      if (req > have) {
        missing[key] = req - have;
      }
    }
    return missing;
  }

  consume(cost = {}) {
    if (!this.canAfford(cost)) return false;
    for (const [key, amount] of Object.entries(cost)) {
      const amt = Math.max(0, Number(amount) || 0);
      this.stock[key] -= amt;
      this.consumed[key] += amt;
    }
    return true;
  }

  add(key, amount = 1) {
    if (!Object.prototype.hasOwnProperty.call(this.stock, key)) return;
    const amt = Math.max(0, Number(amount) || 0);
    this.stock[key] += amt;
    this.collected[key] += amt;
  }
}

let nextCargoId = 1;

export class CargoItem {
  constructor(def) {
    this.id = def.id || `cargo_${nextCargoId++}`;
    this.type = def.type || 'goldenSeals';
    this.amount = def.amount || 1;
    this.x = def.x;
    this.y = def.y;
    this.vx = 0;
    this.vy = 0;
    this.radius = def.radius || 14;
    this.state = 'moving'; // 'moving' | 'idle' | 'falling' | 'collected' | 'lost'
    this.currentSurfaceId = def.surfaceId || null;
    this.direction = def.direction || 1;
    this.critical = def.critical !== undefined ? def.critical : true;
    this.targetVaultId = def.targetVaultId || null;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.collectedVaultId = null;
  }
}
