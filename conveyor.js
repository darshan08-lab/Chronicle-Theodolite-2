/**
 * conveyor.js
 * Mechanical conveyor belts, direction reversal animation,
 * and continuous 2D transport physics across conveyors, platforms, and laser viaducts.
 */

export class Conveyor {
  constructor(def) {
    this.id = def.id;
    this.x1 = def.x1;
    this.y1 = def.y1;
    this.x2 = def.x2;
    this.y2 = def.y2;
    this.direction = def.direction === -1 ? -1 : 1; // 1: x1->x2, -1: x2->x1
    this.initialDirection = this.direction;
    this.speed = def.speed || 68;
    this.adjacentTheodoliteIds = Array.isArray(def.adjacentTheodoliteIds)
      ? [...def.adjacentTheodoliteIds]
      : null; // null means adjacent to all theodolites in the level
    this.inkZoneId = def.inkZoneId || null;
    this.hasLeftBumper = def.hasLeftBumper !== undefined ? def.hasLeftBumper : false;
    this.hasRightBumper = def.hasRightBumper !== undefined ? def.hasRightBumper : false;
    this.length = Math.max(1, Math.hypot(this.x2 - this.x1, this.y2 - this.y1));
    this.scrollOffset = 0;
    this.gearAngle = 0;
    this.reversalFlash = 0;
  }

  isAdjacentTo(theodoliteId) {
    if (!this.adjacentTheodoliteIds) {
      return true;
    }
    return this.adjacentTheodoliteIds.includes(theodoliteId);
  }

  isDisabled(inkZones = []) {
    if (!this.inkZoneId) return false;
    const zone = inkZones.find((z) => z.id === this.inkZoneId);
    return Boolean(zone && zone.durability <= 0);
  }

  reverse() {
    this.direction *= -1;
    this.reversalFlash = 0.9;
  }

  update(dt, inkZones = []) {
    if (this.reversalFlash > 0) {
      this.reversalFlash = Math.max(0, this.reversalFlash - dt);
    }
    if (this.isDisabled(inkZones)) return;
    const delta = this.direction * this.speed * dt;
    this.scrollOffset = (this.scrollOffset + delta) % 24;
    this.gearAngle += (delta / 14);
  }

  getPointAt(t) {
    const clamped = Math.max(0, Math.min(1, t));
    return {
      x: this.x1 + (this.x2 - this.x1) * clamped,
      y: this.y1 + (this.y2 - this.y1) * clamped
    };
  }
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function projectPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { t: 0, x: x1, y: y1, dist: dist(px, py, x1, y1) };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const x = x1 + dx * t;
  const y = y1 + dy * t;
  return { t, x, y, dist: dist(px, py, x, y) };
}

export class TransportSystem {
  constructor() {
    this.conveyors = [];
    this.cargoItems = [];
    this.vaults = [];
    this.spawners = [];
  }

  loadLevelData({ conveyors = [], cargo = [], vaults = [], spawners = [], platforms = [], viaducts = [] }) {
    this.conveyors = conveyors.map((c) => new Conveyor(c));
    this.vaults = vaults.map((v) => ({
      ...v,
      radius: v.radius || 30,
      receivedCount: 0,
      receivedByType: {},
      pulseTimer: 0
    }));
    this.spawners = spawners.map((s) => ({
      ...s,
      timer: s.initialDelay !== undefined ? s.initialDelay : 0.4,
      spawnedCount: 0
    }));
    this.cargoItems = [];

    for (const item of cargo) {
      this.spawnCargo(item, platforms, viaducts);
    }
  }

  spawnCargo(def, platforms = [], viaducts = []) {
    const item = {
      id: def.id || `cargo_${Math.random().toString(36).slice(2, 8)}`,
      type: def.type || 'goldenSeals',
      amount: def.amount || 1,
      x: def.x,
      y: def.y,
      vx: 0,
      vy: 0,
      radius: def.radius || 13,
      state: 'moving', // 'moving' | 'waiting' | 'falling' | 'collected' | 'lost'
      surfaceKind: null, // 'conveyor' | 'viaduct' | 'platform'
      surfaceId: null,
      t: 0,
      travelDir: def.direction || 1,
      justExitedViaductId: null,
      critical: def.critical !== undefined ? def.critical : true,
      targetVaultId: def.targetVaultId || null,
      bobPhase: Math.random() * Math.PI * 2
    };

    this._attachCargoToSurface(item, platforms, viaducts);
    this.cargoItems.push(item);
    return item;
  }

  _attachCargoToSurface(item, platforms = [], viaducts = []) {
    // Prefer conveyor directly beneath item
    for (const conv of this.conveyors) {
      const proj = projectPointOnSegment(item.x, item.y + item.radius, conv.x1, conv.y1, conv.x2, conv.y2);
      if (proj.dist <= 28) {
        item.surfaceKind = 'conveyor';
        item.surfaceId = conv.id;
        item.t = proj.t;
        item.travelDir = conv.direction;
        item.x = proj.x;
        item.y = proj.y - item.radius;
        return true;
      }
    }
    // Check platform
    for (const plat of platforms) {
      if (
        item.x >= plat.x - 6 &&
        item.x <= plat.x + plat.w + 6 &&
        Math.abs(item.y + item.radius - plat.y) <= 28
      ) {
        item.surfaceKind = 'platform';
        item.surfaceId = plat.id;
        item.y = plat.y - item.radius;
        return true;
      }
    }
    // Check viaduct
    for (const v of viaducts) {
      const proj = projectPointOnSegment(item.x, item.y + item.radius, v.deckX1, v.deckY1, v.deckX2, v.deckY2);
      if (proj.dist <= 28) {
        item.surfaceKind = 'viaduct';
        item.surfaceId = v.id;
        item.t = proj.t;
        return true;
      }
    }
    return false;
  }

  reverseAdjacentConveyors(theodoliteId) {
    const reversed = [];
    for (const conv of this.conveyors) {
      if (conv.isAdjacentTo(theodoliteId)) {
        conv.reverse();
        reversed.push(conv);
      }
    }
    return reversed;
  }

  _tryCollectAtVault(item, events) {
    for (const vault of this.vaults) {
      if (vault.acceptTypes && !vault.acceptTypes.includes(item.type)) continue;
      if (item.targetVaultId && item.targetVaultId !== vault.id) continue;
      const d = dist(item.x, item.y, vault.x, vault.y - 10);
      if (d <= vault.radius + item.radius * 0.5) {
        item.state = 'collected';
        vault.receivedCount += item.amount;
        vault.receivedByType[item.type] = (vault.receivedByType[item.type] || 0) + item.amount;
        vault.pulseTimer = 0.7;
        events.push({ type: 'cargo_collected', item, vault });
        return true;
      }
    }
    return false;
  }

  _scoreViaductForItem(v, startT, item, viaducts, platforms, inkZones, visited = new Set()) {
    if (visited.has(v.id)) return -1;
    const nextVisited = new Set(visited);
    nextVisited.add(v.id);

    const ex = startT === 0 ? v.deckX2 : v.deckX1;
    const ey = startT === 0 ? v.deckY2 : v.deckY1;

    // 1. Direct vault at exit
    for (const vault of this.vaults) {
      if (item.targetVaultId && item.targetVaultId !== vault.id) continue;
      if (vault.acceptTypes && !vault.acceptTypes.includes(item.type)) continue;
      if (dist(ex, ey, vault.x, vault.y) <= vault.radius + 24) {
        return 1000;
      }
    }

    // 2. Platform at exit with matching vault
    const plat = this._findPlatformAt(ex, ey, platforms);
    if (plat) {
      for (const vault of this.vaults) {
        if (item.targetVaultId && item.targetVaultId !== vault.id) continue;
        if (vault.acceptTypes && !vault.acceptTypes.includes(item.type)) continue;
        if (vault.x >= plat.x - 10 && vault.x <= plat.x + plat.w + 10 && Math.abs(vault.y - plat.y) <= 40) {
          return 900;
        }
      }
    }

    // 3. Conveyor at exit or on exit platform
    for (const conv of this.conveyors) {
      if (conv.isDisabled(inkZones)) continue;
      const dStart = dist(ex, ey, conv.x1, conv.y1);
      const dEnd = dist(ex, ey, conv.x2, conv.y2);
      const onSamePlat = plat && Math.abs(conv.y1 - plat.y) <= 28 && conv.x1 >= plat.x - 15 && conv.x2 <= plat.x + plat.w + 15;
      if (dStart < 45 || dEnd < 45 || onSamePlat) {
        // Check if other end of conveyor reaches a vault or another viaduct
        const exitX = conv.direction === 1 ? conv.x2 : conv.x1;
        const exitY = conv.direction === 1 ? conv.y2 : conv.y1;
        for (const vault of this.vaults) {
          if (item.targetVaultId && item.targetVaultId !== vault.id) continue;
          if (vault.acceptTypes && !vault.acceptTypes.includes(item.type)) continue;
          if (dist(exitX, exitY, vault.x, vault.y) <= vault.radius + 35) return 800;
        }
        for (const nv of viaducts) {
          if (nextVisited.has(nv.id)) continue;
          if (dist(exitX, exitY, nv.deckX1, nv.deckY1) < 48) {
            const sub = this._scoreViaductForItem(nv, 0, item, viaducts, platforms, inkZones, nextVisited);
            if (sub > 0) return sub - 50;
          }
          if (nv.bidirectional && dist(exitX, exitY, nv.deckX2, nv.deckY2) < 48) {
            const sub = this._scoreViaductForItem(nv, 1, item, viaducts, platforms, inkZones, nextVisited);
            if (sub > 0) return sub - 50;
          }
        }
        return 200;
      }
    }

    return 10;
  }

  _findConnectingViaduct(bx, by, viaducts, excludeId = null, item = null, platforms = [], inkZones = []) {
    const candidates = [];
    for (const v of viaducts) {
      if (v.id === excludeId) continue;
      const d1 = dist(bx, by, v.deckX1, v.deckY1);
      if (d1 < 48) {
        candidates.push({ viaduct: v, startT: 0, dir: 1, d: d1 });
      }
      if (v.bidirectional) {
        const d2 = dist(bx, by, v.deckX2, v.deckY2);
        if (d2 < 48) {
          candidates.push({ viaduct: v, startT: 1, dir: -1, d: d2 });
        }
      }
    }
    if (candidates.length === 0) return null;
    if (candidates.length === 1 && !item) return candidates[0];

    let best = null;
    let bestScore = -Infinity;
    for (const cand of candidates) {
      const routeScore = item
        ? this._scoreViaductForItem(cand.viaduct, cand.startT, item, viaducts, platforms, inkZones)
        : 10;
      const totalScore = routeScore * 100 - cand.d;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        best = cand;
      }
    }
    return best;
  }

  _findConnectingConveyor(bx, by, currentDir, conveyors, excludeId = null, inkZones = []) {
    for (const conv of conveyors) {
      if (conv.id === excludeId) continue;
      if (conv.isDisabled(inkZones)) continue;
      const dStart = dist(bx, by, conv.x1, conv.y1);
      const dEnd = dist(bx, by, conv.x2, conv.y2);
      if (dStart < 40 && conv.direction === 1) {
        return { conveyor: conv, startT: 0.02 };
      }
      if (dEnd < 40 && conv.direction === -1) {
        return { conveyor: conv, startT: 0.98 };
      }
      // Also allow stepping onto an idle/opposing conveyor if moving into it
      if (dStart < 34 && currentDir > 0) {
        return { conveyor: conv, startT: 0.02 };
      }
      if (dEnd < 34 && currentDir < 0) {
        return { conveyor: conv, startT: 0.98 };
      }
    }
    return null;
  }

  _findPlatformAt(bx, by, platforms) {
    for (const plat of platforms) {
      if (bx >= plat.x - 10 && bx <= plat.x + plat.w + 10 && Math.abs(by - plat.y) <= 32) {
        return plat;
      }
    }
    return null;
  }

  update(dt, { platforms = [], viaducts = [], inkZones = [], worldHeight = 720 } = {}) {
    const events = [];

    // Update conveyors
    for (const conv of this.conveyors) {
      conv.update(dt, inkZones);
    }

    // Update vault pulses
    for (const vault of this.vaults) {
      if (vault.pulseTimer > 0) {
        vault.pulseTimer = Math.max(0, vault.pulseTimer - dt);
      }
    }

    // Update spawners
    for (const sp of this.spawners) {
      if (sp.maxCount && sp.spawnedCount >= sp.maxCount) continue;
      sp.timer -= dt;
      if (sp.timer <= 0) {
        sp.timer = sp.interval || 4.0;
        sp.spawnedCount += 1;
        this.spawnCargo(
          {
            type: sp.cargoType || 'goldenSeals',
            amount: sp.amount || 1,
            x: sp.x,
            y: sp.y,
            direction: sp.direction || 1,
            critical: sp.critical !== undefined ? sp.critical : false,
            targetVaultId: sp.targetVaultId || null
          },
          platforms,
          viaducts
        );
        events.push({ type: 'cargo_spawned', spawner: sp });
      }
    }

    // Update cargo items
    for (const item of this.cargoItems) {
      if (item.state === 'collected' || item.state === 'lost') continue;
      item.bobPhase += dt * 4;

      if (item.state === 'falling') {
        item.vy += 540 * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (item.y > worldHeight + 50) {
          item.state = 'lost';
          events.push({ type: 'cargo_lost', item });
        }
        continue;
      }

      if (this._tryCollectAtVault(item, events)) continue;

      if (item.surfaceKind === 'conveyor') {
        const conv = this.conveyors.find((c) => c.id === item.surfaceId);
        if (!conv || conv.isDisabled(inkZones)) {
          item.state = 'waiting';
          continue;
        }
        item.state = 'moving';
        item.travelDir = conv.direction;
        item.t += (conv.direction * conv.speed * dt) / conv.length;

        if (item.t >= 1 || item.t <= 0) {
          const atEnd = item.t >= 1;
          item.t = atEnd ? 1 : 0;
          const pt = conv.getPointAt(item.t);
          item.x = pt.x;
          item.y = pt.y - item.radius;

          if (this._tryCollectAtVault(item, events)) continue;

          // Check viaduct connection
          const vConn = this._findConnectingViaduct(pt.x, pt.y, viaducts, null, item, platforms, inkZones);
          if (vConn) {
            item.surfaceKind = 'viaduct';
            item.surfaceId = vConn.viaduct.id;
            item.t = vConn.startT;
            item.travelDir = vConn.dir;
            events.push({ type: 'cargo_entered_viaduct', item, viaduct: vConn.viaduct });
            continue;
          }

          // Check next conveyor
          const cConn = this._findConnectingConveyor(pt.x, pt.y, conv.direction, this.conveyors, conv.id, inkZones);
          if (cConn) {
            item.surfaceKind = 'conveyor';
            item.surfaceId = cConn.conveyor.id;
            item.t = cConn.startT;
            continue;
          }

          // Check bumper
          if ((!atEnd && conv.hasLeftBumper) || (atEnd && conv.hasRightBumper)) {
            item.state = 'waiting';
            continue;
          }

          // Check stone platform continuation
          const plat = this._findPlatformAt(pt.x + conv.direction * 14, pt.y, platforms);
          if (plat) {
            item.surfaceKind = 'platform';
            item.surfaceId = plat.id;
            item.x = pt.x + conv.direction * 12;
            item.y = plat.y - item.radius;
            continue;
          }

          // Otherwise fall into chasm!
          item.state = 'falling';
          item.surfaceKind = null;
          item.vx = conv.direction * 42;
          item.vy = -15;
          continue;
        }

        const pt = conv.getPointAt(item.t);
        item.x = pt.x;
        item.y = pt.y - item.radius;
      } else if (item.surfaceKind === 'viaduct') {
        const v = viaducts.find((vd) => vd.id === item.surfaceId);
        if (!v) {
          item.state = 'falling';
          continue;
        }
        item.state = 'moving';
        const vSpeed = 108;
        item.t += (item.travelDir * vSpeed * dt) / Math.max(1, v.length);

        if (item.t >= 1 || item.t <= 0) {
          const atEnd = item.t >= 1;
          item.t = atEnd ? 1 : 0;
          const ex = atEnd ? v.deckX2 : v.deckX1;
          const ey = atEnd ? v.deckY2 : v.deckY1;
          item.x = ex;
          item.y = ey - item.radius;

          if (this._tryCollectAtVault(item, events)) continue;

          // Check next viaduct
          const nextV = this._findConnectingViaduct(ex, ey, viaducts, v.id, item, platforms, inkZones);
          if (nextV && this._scoreViaductForItem(nextV.viaduct, nextV.startT, item, viaducts, platforms, inkZones) >= 200) {
            item.surfaceKind = 'viaduct';
            item.surfaceId = nextV.viaduct.id;
            item.t = nextV.startT;
            item.travelDir = nextV.dir;
            continue;
          }

          // Check conveyor at exit
          const cConn = this._findConnectingConveyor(ex, ey, item.travelDir, this.conveyors, null, inkZones);
          if (cConn) {
            item.surfaceKind = 'conveyor';
            item.surfaceId = cConn.conveyor.id;
            item.t = cConn.startT;
            item.justExitedViaductId = null;
            continue;
          }

          // Check platform at exit
          const plat = this._findPlatformAt(ex, ey, platforms);
          if (plat) {
            item.surfaceKind = 'platform';
            item.surfaceId = plat.id;
            item.y = plat.y - item.radius;
            item.justExitedViaductId = v.id;
            continue;
          }

          // No platform or receiver — stay perched or fall
          item.state = 'waiting';
          continue;
        }

        item.x = v.deckX1 + (v.deckX2 - v.deckX1) * item.t;
        item.y = v.deckY1 + (v.deckY2 - v.deckY1) * item.t - item.radius * 0.85;
      } else if (item.surfaceKind === 'platform') {
        const plat = platforms.find((p) => p.id === item.surfaceId);
        if (!plat) {
          item.state = 'falling';
          continue;
        }

        // Check nearby viaduct entry (excluding the viaduct we just exited)
        const vConn = this._findConnectingViaduct(item.x, plat.y, viaducts, item.justExitedViaductId, item, platforms, inkZones);
        if (vConn && this._scoreViaductForItem(vConn.viaduct, vConn.startT, item, viaducts, platforms, inkZones) >= 200) {
          item.surfaceKind = 'viaduct';
          item.surfaceId = vConn.viaduct.id;
          item.t = vConn.startT;
          item.travelDir = vConn.dir;
          item.justExitedViaductId = null;
          events.push({ type: 'cargo_entered_viaduct', item, viaduct: vConn.viaduct });
          continue;
        }

        // Check nearby conveyor
        const cConn = this._findConnectingConveyor(item.x, plat.y, item.travelDir, this.conveyors, null, inkZones);
        if (cConn) {
          item.surfaceKind = 'conveyor';
          item.surfaceId = cConn.conveyor.id;
          item.t = cConn.startT;
          item.justExitedViaductId = null;
          continue;
        }

        // Roll gently toward a vault, conveyor, or goal-leading viaduct on the same platform
        let targetX = null;
        for (const vault of this.vaults) {
          if (item.targetVaultId && item.targetVaultId !== vault.id) continue;
          if (vault.x >= plat.x - 10 && vault.x <= plat.x + plat.w + 10 && Math.abs(vault.y - plat.y) <= 40) {
            if (!vault.acceptTypes || vault.acceptTypes.includes(item.type)) {
              targetX = vault.x;
              break;
            }
          }
        }
        if (targetX === null) {
          // Check if there is a conveyor entry on this platform
          for (const conv of this.conveyors) {
            if (conv.isDisabled(inkZones)) continue;
            if (Math.abs(conv.y1 - plat.y) <= 28 && conv.x1 >= plat.x - 15 && conv.x2 <= plat.x + plat.w + 15) {
              targetX = conv.direction === 1 ? conv.x1 : conv.x2;
              break;
            }
          }
        }
        if (targetX === null) {
          let bestScore = 199;
          for (const v of viaducts) {
            if (v.id === item.justExitedViaductId) continue;
            if (Math.abs(v.deckY1 - plat.y) <= 34 && v.deckX1 >= plat.x - 15 && v.deckX1 <= plat.x + plat.w + 15) {
              const sc = this._scoreViaductForItem(v, 0, item, viaducts, platforms, inkZones);
              if (sc > bestScore) {
                bestScore = sc;
                targetX = v.deckX1;
              }
            }
            if (v.bidirectional && Math.abs(v.deckY2 - plat.y) <= 34 && v.deckX2 >= plat.x - 15 && v.deckX2 <= plat.x + plat.w + 15) {
              const sc = this._scoreViaductForItem(v, 1, item, viaducts, platforms, inkZones);
              if (sc > bestScore) {
                bestScore = sc;
                targetX = v.deckX2;
              }
            }
          }
        }

        if (targetX !== null && Math.abs(targetX - item.x) > 3) {
          item.state = 'moving';
          const dir = targetX > item.x ? 1 : -1;
          item.travelDir = dir;
          item.x += dir * 64 * dt;
          item.y = plat.y - item.radius;
        } else {
          item.state = 'waiting';
          item.y = plat.y - item.radius;
        }
      } else {
        // Fallback attach
        if (!this._attachCargoToSurface(item, platforms, viaducts)) {
          item.state = 'falling';
        }
      }
    }

    return events;
  }
}
