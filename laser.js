/**
 * laser.js
 * Straight-line raycasting, obstacle & endpoint intersection,
 * live trajectory preview evaluation, and constructed LaserViaduct bridges.
 */

export function intersectRayRect(ox, oy, dx, dy, rect) {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) < 1e-8) {
    if (ox < rect.x || ox > rect.x + rect.w) return null;
  } else {
    const invD = 1 / dx;
    let t1 = (rect.x - ox) * invD;
    let t2 = (rect.x + rect.w - ox) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dy) < 1e-8) {
    if (oy < rect.y || oy > rect.y + rect.h) return null;
  } else {
    const invD = 1 / dy;
    let t1 = (rect.y - oy) * invD;
    let t2 = (rect.y + rect.h - oy) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (tmax < 2) return null;
  const hitT = tmin >= 2 ? tmin : tmax;
  if (hitT < 2) return null;
  return {
    t: hitT,
    x: ox + dx * hitT,
    y: oy + dy * hitT
  };
}

export function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;
  const t = t1 > 4 ? t1 : t2 > 4 ? t2 : null;
  if (t === null) return null;

  // Closest distance from ray to center for accuracy scoring
  const proj = -(fx * dx + fy * dy);
  const px = ox + dx * proj;
  const py = oy + dy * proj;
  const perpDist = Math.hypot(px - cx, py - cy);

  return {
    t,
    centerT: Math.max(4, proj),
    perpDist,
    x: ox + dx * t,
    y: oy + dy * t
  };
}

export class LaserViaduct {
  constructor(def) {
    this.id = def.id;
    this.theodoliteId = def.theodoliteId;
    this.endpointId = def.endpointId;
    // Visual beam endpoints (scope pivot -> anchor)
    this.x1 = def.x1;
    this.y1 = def.y1;
    this.x2 = def.x2;
    this.y2 = def.y2;
    // Traversable deck entry & exit points
    this.deckX1 = def.deckX1 !== undefined ? def.deckX1 : def.x1;
    this.deckY1 = def.deckY1 !== undefined ? def.deckY1 : def.y1;
    this.deckX2 = def.deckX2 !== undefined ? def.deckX2 : def.x2;
    this.deckY2 = def.deckY2 !== undefined ? def.deckY2 : def.y2;
    this.bidirectional = def.bidirectional !== undefined ? def.bidirectional : true;
    this.length = Math.hypot(this.x2 - this.x1, this.y2 - this.y1);
    this.buildAnim = 0; // 0 -> 1 build animation progress
    this.accuracy = def.accuracy !== undefined ? def.accuracy : 100;
  }

  update(dt) {
    if (this.buildAnim < 1) {
      this.buildAnim = Math.min(1, this.buildAnim + dt * 2.8);
    }
  }
}

/**
 * Evaluate the current sight ray from a theodolite against obstacles,
 * endpoints, ink zones, existing viaducts, and player resources.
 */
export function evaluateSightRay({
  theodolite,
  obstacles = [],
  endpoints = [],
  inkZones = [],
  viaducts = [],
  resources,
  worldBounds = { width: 1200, height: 720 }
}) {
  const pivot = theodolite.getPivot();
  const ox = pivot.x;
  const oy = pivot.y;
  const dx = Math.cos(theodolite.angle);
  const dy = Math.sin(theodolite.angle);

  // Max ray distance to world bounds
  const maxDist = Math.hypot(worldBounds.width, worldBounds.height) + 120;
  let closestObs = null;

  for (const obs of obstacles) {
    if (obs.type === 'circle') {
      const hit = intersectRayCircle(ox, oy, dx, dy, obs.x, obs.y, obs.r);
      if (hit && (!closestObs || hit.t < closestObs.t)) {
        closestObs = { ...hit, obstacle: obs };
      }
    } else {
      const hit = intersectRayRect(ox, oy, dx, dy, obs);
      if (hit && (!closestObs || hit.t < closestObs.t)) {
        closestObs = { ...hit, obstacle: obs };
      }
    }
  }

  // Check endpoint hits
  let bestEndpointHit = null;
  for (const ep of endpoints) {
    if (ep.allowedTheodoliteIds && !ep.allowedTheodoliteIds.includes(theodolite.id)) {
      continue;
    }
    const radius = ep.radius || 24;
    const hit = intersectRayCircle(ox, oy, dx, dy, ep.x, ep.y, radius);
    if (!hit) continue;

    // Must not be behind an obstacle
    if (closestObs && closestObs.t < hit.centerT - 4) {
      continue;
    }

    if (!bestEndpointHit || hit.centerT < bestEndpointHit.centerT) {
      bestEndpointHit = { ...hit, endpoint: ep, radius };
    }
  }

  // Default end point if hitting nothing or hitting obstacle
  let endX = ox + dx * maxDist;
  let endY = oy + dy * maxDist;
  if (closestObs) {
    endX = closestObs.x;
    endY = closestObs.y;
  }

  if (!bestEndpointHit) {
    return {
      status: closestObs ? 'OBSTRUCTED' : 'NO_TARGET',
      origin: { x: ox, y: oy },
      end: { x: endX, y: endY },
      hitObstacle: closestObs ? closestObs.obstacle : null,
      endpoint: null,
      canBuild: false,
      accuracy: 0,
      reason: closestObs ? 'Blocked by stone structure' : 'Align sight with an anchor'
    };
  }

  const ep = bestEndpointHit.endpoint;
  endX = ep.x;
  endY = ep.y;

  // Angular accuracy (0..100%)
  const exactAngle = Math.atan2(ep.y - oy, ep.x - ox);
  let angleErr = Math.abs(theodolite.angle - exactAngle);
  if (angleErr > Math.PI) angleErr = Math.PI * 2 - angleErr;
  const accuracy = Math.max(0, Math.min(100, Math.round(100 - (angleErr * 180) / Math.PI * 12)));

  // Check if already built from this theodolite to this endpoint
  const alreadyBuilt = viaducts.some(
    (v) => v.theodoliteId === theodolite.id && v.endpointId === ep.id
  );
  if (alreadyBuilt) {
    return {
      status: 'ALREADY_BUILT',
      origin: { x: ox, y: oy },
      end: { x: endX, y: endY },
      endpoint: ep,
      canBuild: false,
      accuracy,
      reason: 'Viaduct already constructed'
    };
  }

  // Check linked fading ink zone
  if (ep.inkZoneId) {
    const zone = inkZones.find((z) => z.id === ep.inkZoneId);
    if (zone && zone.durability <= 0) {
      return {
        status: 'INK_FADED',
        origin: { x: ox, y: oy },
        end: { x: endX, y: endY },
        endpoint: ep,
        inkZone: zone,
        canBuild: false,
        accuracy,
        reason: 'Marginalia ink faded — restore ink first'
      };
    }
  }

  // Check resource cost
  const cost = ep.cost || {};
  if (resources && !resources.canAfford(cost)) {
    const missing = resources.getMissing(cost);
    return {
      status: 'INSUFFICIENT_RESOURCES',
      origin: { x: ox, y: oy },
      end: { x: endX, y: endY },
      endpoint: ep,
      cost,
      missing,
      canBuild: false,
      accuracy,
      reason: 'Insufficient resources for construction'
    };
  }

  return {
    status: 'READY',
    origin: { x: ox, y: oy },
    end: { x: endX, y: endY },
    endpoint: ep,
    cost,
    canBuild: true,
    accuracy,
    reason: 'Sight aligned — Ready to construct'
  };
}
