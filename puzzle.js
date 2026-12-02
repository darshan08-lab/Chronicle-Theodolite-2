/**
 * puzzle.js
 * Fading marginalia ink zones, puzzle state & objective evaluator,
 * third-activation reversal coordinator, and scoring calculator.
 */

import { Theodolite } from './theodolite.js';
import { LaserViaduct, evaluateSightRay } from './laser.js';
import { TransportSystem } from './conveyor.js';
import { ResourceManager } from './resources.js';

export class InkZone {
  constructor(def) {
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.w = def.w || 140;
    this.h = def.h || 110;
    this.label = def.label || 'Marginalia Route';
    this.maxDurability = def.maxDurability || 100;
    this.durability = def.initialDurability !== undefined ? def.initialDurability : this.maxDurability;
    this.fadeRate = def.fadeRate !== undefined ? def.fadeRate : 4.5; // per second
    this.warningThreshold = def.warningThreshold || 30;
    this.linkedEndpointIds = Array.isArray(def.linkedEndpointIds) ? [...def.linkedEndpointIds] : [];
    this.linkedConveyorIds = Array.isArray(def.linkedConveyorIds) ? [...def.linkedConveyorIds] : [];
    this.warned = false;
    this.expired = this.durability <= 0;
    this.restoreFlash = 0;
    this.restoreCount = 0;
  }

  getRatio() {
    return Math.max(0, Math.min(1, this.durability / this.maxDurability));
  }

  isWarning() {
    return this.durability > 0 && this.durability <= this.warningThreshold;
  }

  isExpired() {
    return this.durability <= 0;
  }

  restore() {
    this.durability = this.maxDurability;
    this.warned = false;
    this.expired = false;
    this.restoreFlash = 0.85;
    this.restoreCount += 1;
  }

  update(dt) {
    if (this.restoreFlash > 0) {
      this.restoreFlash = Math.max(0, this.restoreFlash - dt);
    }
    if (this.durability <= 0) {
      this.expired = true;
      return null;
    }
    this.durability = Math.max(0, this.durability - this.fadeRate * dt);
    if (!this.warned && this.durability > 0 && this.durability <= this.warningThreshold) {
      this.warned = true;
      return 'warning';
    }
    if (!this.expired && this.durability <= 0) {
      this.expired = true;
      return 'expired';
    }
    return null;
  }
}

export class PuzzleSession {
  constructor(levelDef) {
    this.levelDef = levelDef;
    this.levelId = levelDef.id;
    this.title = levelDef.title;
    this.subtitle = levelDef.subtitle || '';
    this.folioRoman = levelDef.folioRoman || `FOLIO ${levelDef.id}`;
    this.hint = levelDef.hint || '';
    this.parTime = levelDef.parTime || 90;
    this.timeLimit = levelDef.timeLimit || null;

    this.platforms = (levelDef.platforms || []).map((p) => ({ ...p }));
    this.obstacles = (levelDef.obstacles || []).map((o) => ({ ...o }));
    this.endpoints = (levelDef.endpoints || []).map((e) => ({ ...e }));
    this.decorations = (levelDef.decorations || []).map((d) => ({ ...d }));

    this.theodolites = (levelDef.theodolites || []).map((t, i) => new Theodolite({
      ...t,
      selected: i === 0
    }));
    this.selectedTheodoliteId = this.theodolites[0] ? this.theodolites[0].id : null;

    this.inkZones = (levelDef.inkZones || []).map((z) => new InkZone(z));
    this.resources = new ResourceManager(levelDef.startingResources || {});
    this.transport = new TransportSystem();
    this.viaducts = [];

    this.transport.loadLevelData({
      conveyors: levelDef.conveyors || [],
      cargo: levelDef.cargo || [],
      vaults: levelDef.vaults || [],
      spawners: levelDef.spawners || [],
      platforms: this.platforms,
      viaducts: this.viaducts
    });

    this.activationCount = 0;
    this.failedActivations = 0;
    this.inkRestorations = 0;
    this.elapsedTime = 0;
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
    this.lossReason = '';
    this.lastSightEval = null;
    this.reversalBannerTimer = 0;
    this.objectives = (levelDef.objectives || []).map((o) => ({ ...o }));

    this.refreshEndpointStates();
    this.evaluateCurrentSight();
  }

  getSelectedTheodolite() {
    return this.theodolites.find((t) => t.id === this.selectedTheodoliteId) || this.theodolites[0] || null;
  }

  selectTheodolite(id) {
    const found = this.theodolites.find((t) => t.id === id);
    if (!found) return false;
    this.selectedTheodoliteId = found.id;
    for (const t of this.theodolites) {
      t.selected = t.id === found.id;
    }
    this.evaluateCurrentSight();
    return true;
  }

  refreshEndpointStates() {
    for (const ep of this.endpoints) {
      if (ep.inkZoneId) {
        const zone = this.inkZones.find((z) => z.id === ep.inkZoneId);
        ep.disabled = Boolean(zone && zone.durability <= 0);
      } else {
        ep.disabled = false;
      }
      ep.built = this.viaducts.some((v) => v.endpointId === ep.id);
    }
  }

  evaluateCurrentSight() {
    const theo = this.getSelectedTheodolite();
    if (!theo) {
      this.lastSightEval = null;
      return null;
    }
    this.refreshEndpointStates();
    this.lastSightEval = evaluateSightRay({
      theodolite: theo,
      obstacles: this.obstacles,
      endpoints: this.endpoints,
      inkZones: this.inkZones,
      viaducts: this.viaducts,
      resources: this.resources
    });
    return this.lastSightEval;
  }

  aimSelectedAt(wx, wy, aimAssist = true) {
    const theo = this.getSelectedTheodolite();
    if (!theo || this.status !== 'playing') return false;
    const changed = theo.aimToward(wx, wy, this.endpoints, aimAssist);
    this.evaluateCurrentSight();
    return changed;
  }

  nudgeSelected(deltaDeg) {
    const theo = this.getSelectedTheodolite();
    if (!theo || this.status !== 'playing') return false;
    const changed = theo.nudgeDegrees(deltaDeg);
    this.evaluateCurrentSight();
    return changed;
  }

  /**
   * Attempt to activate the selected theodolite and construct a laser viaduct.
   * Only successful activations increment activationCount and trigger the 3rd-activation reversal!
   */
  activateSelected() {
    if (this.status !== 'playing') {
      return { success: false, reason: 'Game not active' };
    }
    const theo = this.getSelectedTheodolite();
    if (!theo) {
      return { success: false, reason: 'No theodolite selected' };
    }

    const evalRes = this.evaluateCurrentSight();
    if (!evalRes || !evalRes.canBuild) {
      // Unsuccessful attempt NEVER increments activation counter or reverses conveyors
      this.failedActivations += 1;
      return {
        success: false,
        status: evalRes ? evalRes.status : 'NO_TARGET',
        reason: evalRes ? evalRes.reason : 'Cannot activate'
      };
    }

    const ep = evalRes.endpoint;
    const cost = ep.cost || {};
    if (!this.resources.consume(cost)) {
      this.failedActivations += 1;
      return {
        success: false,
        status: 'INSUFFICIENT_RESOURCES',
        reason: 'Insufficient resources'
      };
    }

    const pivot = theo.getPivot();
    const viaduct = new LaserViaduct({
      id: `viaduct_${this.viaducts.length + 1}`,
      theodoliteId: theo.id,
      endpointId: ep.id,
      x1: pivot.x,
      y1: pivot.y,
      x2: ep.x,
      y2: ep.y,
      deckX1: ep.deckX1 !== undefined ? ep.deckX1 : theo.x,
      deckY1: ep.deckY1 !== undefined ? ep.deckY1 : theo.y,
      deckX2: ep.deckX2 !== undefined ? ep.deckX2 : ep.x,
      deckY2: ep.deckY2 !== undefined ? ep.deckY2 : ep.deckY !== undefined ? ep.deckY : ep.y + 26,
      bidirectional: ep.bidirectional !== undefined ? ep.bidirectional : true,
      accuracy: evalRes.accuracy
    });

    this.viaducts.push(viaduct);
    theo.triggerRecoil();
    this.activationCount += 1;

    // Reward any endpoint bonus resources
    if (ep.reward) {
      for (const [k, amt] of Object.entries(ep.reward)) {
        this.resources.add(k, amt);
      }
    }

    // SPECIAL GAME MECHANIC: Every 3rd successful activation reverses adjacent conveyors!
    let reversedConveyors = [];
    if (this.activationCount % 3 === 0) {
      reversedConveyors = this.transport.reverseAdjacentConveyors(theo.id);
      if (reversedConveyors.length > 0) {
        this.reversalBannerTimer = 2.6;
      }
    }

    this.refreshEndpointStates();
    this.evaluateCurrentSight();

    return {
      success: true,
      viaduct,
      endpoint: ep,
      activationCount: this.activationCount,
      reversedConveyors,
      didReverse: reversedConveyors.length > 0
    };
  }

  restoreInkZone(zoneId) {
    if (this.status !== 'playing') return { success: false, reason: 'Inactive' };
    const zone = this.inkZones.find((z) => z.id === zoneId);
    if (!zone) return { success: false, reason: 'Ink zone not found' };
    if (zone.durability >= zone.maxDurability * 0.98) {
      return { success: false, reason: 'Ink is already fresh' };
    }
    if (!this.resources.canAfford({ restorationInk: 1 })) {
      return { success: false, reason: 'No Restoration Ink remaining' };
    }

    this.resources.consume({ restorationInk: 1 });
    zone.restore();
    this.inkRestorations += 1;
    this.refreshEndpointStates();
    this.evaluateCurrentSight();
    return { success: true, zone };
  }

  getNextReversalCount() {
    const mod = this.activationCount % 3;
    return mod; // 0, 1, 2 (when 2 -> next activation triggers reversal!)
  }

  getObjectiveProgress() {
    return this.objectives.map((obj) => {
      let current = 0;
      let target = obj.count || 1;
      let done = false;

      if (obj.type === 'build_viaducts') {
        current = this.viaducts.length;
        done = current >= target;
      } else if (obj.type === 'connect_endpoints') {
        const ids = obj.endpointIds || [];
        target = ids.length;
        current = ids.filter((id) => this.viaducts.some((v) => v.endpointId === id)).length;
        done = current >= target;
      } else if (obj.type === 'deliver_cargo') {
        const cType = obj.cargoType || 'goldenSeals';
        for (const v of this.transport.vaults) {
          if (obj.vaultId && v.id !== obj.vaultId) continue;
          if (cType === 'any') {
            current += v.receivedCount;
          } else {
            current += v.receivedByType[cType] || 0;
          }
        }
        done = current >= target;
      } else if (obj.type === 'activations') {
        current = this.activationCount;
        done = current >= target;
      } else if (obj.type === 'restore_ink') {
        current = this.inkRestorations;
        done = current >= target;
      }

      return {
        ...obj,
        current: Math.min(target, current),
        target,
        done
      };
    });
  }

  getLowestInkRatio() {
    if (this.inkZones.length === 0) return 1;
    let lowest = 1;
    for (const z of this.inkZones) {
      lowest = Math.min(lowest, z.getRatio());
    }
    return lowest;
  }

  update(dt) {
    if (this.status !== 'playing') return [];

    const events = [];
    this.elapsedTime += dt;

    if (this.reversalBannerTimer > 0) {
      this.reversalBannerTimer = Math.max(0, this.reversalBannerTimer - dt);
    }

    for (const theo of this.theodolites) {
      theo.update(dt);
    }

    for (const v of this.viaducts) {
      v.update(dt);
    }

    // Update fading marginalia ink
    let inkStateChanged = false;
    for (const z of this.inkZones) {
      const inkEvt = z.update(dt);
      if (inkEvt === 'warning') {
        events.push({ type: 'ink_warning', zone: z });
      } else if (inkEvt === 'expired') {
        inkStateChanged = true;
        events.push({ type: 'ink_expired', zone: z });
      }
    }
    if (inkStateChanged) {
      this.refreshEndpointStates();
      this.evaluateCurrentSight();
    }

    // Update conveyors & cargo transport
    const transportEvents = this.transport.update(dt, {
      platforms: this.platforms,
      viaducts: this.viaducts,
      inkZones: this.inkZones
    });

    for (const ev of transportEvents) {
      events.push(ev);
      if (ev.type === 'cargo_collected') {
        // Vaults with rewardToInventory=true (default true) add resources to player stock
        if (ev.vault.rewardToInventory !== false) {
          this.resources.add(ev.item.type, ev.item.amount);
          this.evaluateCurrentSight();
        }
      } else if (ev.type === 'cargo_lost') {
        if (ev.item.critical) {
          this.status = 'lost';
          this.lossReason = 'Critical cargo fell into the chasm!';
          events.push({ type: 'level_lost', reason: this.lossReason });
          return events;
        }
      }
    }

    // Check timed challenge limit
    if (this.timeLimit !== null && this.elapsedTime >= this.timeLimit) {
      this.status = 'lost';
      this.lossReason = 'The hourglass has run out of sand!';
      events.push({ type: 'level_lost', reason: this.lossReason });
      return events;
    }

    // Check victory
    const objProgress = this.getObjectiveProgress();
    if (objProgress.length > 0 && objProgress.every((o) => o.done)) {
      this.status = 'won';
      const scoreSummary = this.calculateScore();
      events.push({ type: 'level_won', summary: scoreSummary });
    }

    return events;
  }

  calculateScore() {
    const basePoints = 500 + this.levelId * 100;
    const constructionPoints = this.viaducts.length * 160;

    let avgAccuracy = 100;
    if (this.viaducts.length > 0) {
      const sumAcc = this.viaducts.reduce((acc, v) => acc + (v.accuracy || 100), 0);
      avgAccuracy = Math.round(sumAcc / this.viaducts.length);
    }
    const accuracyBonus = Math.round(avgAccuracy * 3);
    const resourceBonus = this.resources.getTotalRemaining() * 40;
    const timeBonus = Math.max(0, Math.round((this.parTime - this.elapsedTime) * 8));

    let inkBonus = 0;
    if (this.inkZones.length > 0) {
      const avgInk =
        this.inkZones.reduce((acc, z) => acc + z.getRatio(), 0) / this.inkZones.length;
      inkBonus = Math.round(avgInk * 250);
    }

    const penalty = this.failedActivations * 40;
    const score = Math.max(
      100,
      basePoints + constructionPoints + accuracyBonus + resourceBonus + timeBonus + inkBonus - penalty
    );

    // 3-star threshold based on level expectations
    const threeStarTarget = basePoints + constructionPoints + 240;
    const twoStarTarget = basePoints + constructionPoints + 80;
    const stars = score >= threeStarTarget ? 3 : score >= twoStarTarget ? 2 : 1;

    return {
      levelId: this.levelId,
      score,
      stars,
      timeSeconds: Math.round(this.elapsedTime * 10) / 10,
      accuracy: avgAccuracy,
      remainingResources: this.resources.getTotalRemaining(),
      breakdown: {
        basePoints,
        constructionPoints,
        accuracyBonus,
        resourceBonus,
        timeBonus,
        inkBonus,
        penalty
      }
    };
  }
}
