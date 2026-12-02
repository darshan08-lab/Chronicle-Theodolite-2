/**
 * renderer.js
 * 2D HTML5 Canvas renderer styled as a hand-crafted Medieval Illuminated Manuscript.
 * Supports crisp DPR scaling, pan/zoom camera transform, cached parchment background,
 * brass instruments, conveyors, fading marginalia ink, golden laser viaducts, and particles.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from './levels.js';
import { RESOURCE_META } from './resources.js';

const COLORS = {
  parchmentLight: '#f6ead0',
  parchmentMid: '#e8d4ab',
  parchmentEdge: '#c5a26d',
  inkDark: '#3a2614',
  inkMid: '#5c3f24',
  inkSoft: 'rgba(58, 38, 20, 0.35)',
  gold: '#d4a238',
  goldBright: '#ffd859',
  bronze: '#8b5a2b',
  burgundy: '#6b1d2f',
  crimson: '#a8283b',
  forest: '#2f4f3e',
  forestBright: '#477a5e',
  stoneLight: '#b9a68b',
  stoneMid: '#968267',
  stoneDark: '#695843'
};

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count = 12, options = {}) {
    const color = options.color || COLORS.goldBright;
    const speed = options.speed || 90;
    const life = options.life || 0.7;
    const size = options.size || 3.5;
    const gravity = options.gravity !== undefined ? options.gravity : 80;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (options.upBias || 20),
        life,
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.7),
        color,
        gravity
      });
    }
  }

  emitAlongLine(x1, y1, x2, y2, count = 18, color = COLORS.goldBright) {
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      this.emit(
        x1 + (x2 - x1) * t,
        y1 + (y2 - y1) * t,
        1,
        { color, speed: 55, life: 0.75, size: 3.5, gravity: -15, upBias: 10 }
      );
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export class ManuscriptRenderer {
  constructor() {
    this._parchmentCache = null;
    this.time = 0;
    this.ambientMotes = Array.from({ length: 28 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * WORLD_HEIGHT,
      r: 1 + Math.random() * 2.2,
      speed: 8 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2
    }));
  }

  _ensureParchmentCache() {
    if (this._parchmentCache) return this._parchmentCache;
    if (typeof document === 'undefined') return null;

    const off = document.createElement('canvas');
    off.width = WORLD_WIDTH;
    off.height = WORLD_HEIGHT;
    const ctx = off.getContext('2d');

    // Warm antique parchment base gradient
    const bgGrad = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.45,
      120,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_WIDTH * 0.72
    );
    bgGrad.addColorStop(0, COLORS.parchmentLight);
    bgGrad.addColorStop(0.65, COLORS.parchmentMid);
    bgGrad.addColorStop(1, COLORS.parchmentEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle paper grain & aged foxing spots
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * WORLD_WIDTH;
      const y = Math.random() * WORLD_HEIGHT;
      const r = 0.6 + Math.random() * 2.1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(139, 90, 43, 0.055)' : 'rgba(58, 38, 20, 0.035)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chasm abyss gradient at bottom
    const chasmGrad = ctx.createLinearGradient(0, 540, 0, WORLD_HEIGHT);
    chasmGrad.addColorStop(0, 'rgba(58, 38, 20, 0)');
    chasmGrad.addColorStop(0.45, 'rgba(56, 28, 24, 0.25)');
    chasmGrad.addColorStop(1, 'rgba(34, 16, 18, 0.55)');
    ctx.fillStyle = chasmGrad;
    ctx.fillRect(0, 540, WORLD_WIDTH, WORLD_HEIGHT - 540);

    // Subtle geometric drafting arcs (da Vinci / medieval engineering codex lines)
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 63, 36, 0.08)';
    ctx.lineWidth = 1;
    for (let r = 180; r <= 540; r += 120) {
      ctx.beginPath();
      ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.52, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(40, WORLD_HEIGHT * 0.5);
    ctx.lineTo(WORLD_WIDTH - 40, WORLD_HEIGHT * 0.5);
    ctx.moveTo(WORLD_WIDTH * 0.5, 36);
    ctx.lineTo(WORLD_WIDTH * 0.5, WORLD_HEIGHT - 36);
    ctx.stroke();
    ctx.restore();

    // Ornamental outer illuminated borders
    ctx.strokeStyle = COLORS.bronze;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, WORLD_WIDTH - 28, WORLD_HEIGHT - 28);

    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(21, 21, WORLD_WIDTH - 42, WORLD_HEIGHT - 42);

    // Corner illuminated medallions
    const corners = [
      [26, 26],
      [WORLD_WIDTH - 26, 26],
      [26, WORLD_HEIGHT - 26],
      [WORLD_WIDTH - 26, WORLD_HEIGHT - 26]
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = COLORS.burgundy;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = COLORS.goldBright;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    this._parchmentCache = off;
    return off;
  }

  render(ctx, canvasWidth, canvasHeight, session, camera, particles, dt) {
    this.time += dt;
    ctx.save();
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Dark oak table backdrop behind the manuscript page
    ctx.fillStyle = '#23170d';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Apply camera transform
    ctx.translate(camera.offsetX, camera.offsetY);
    ctx.scale(camera.scale, camera.scale);

    // 1. Cached parchment folio
    const bg = this._ensureParchmentCache();
    if (bg) {
      ctx.drawImage(bg, 0, 0);
    } else {
      ctx.fillStyle = COLORS.parchmentMid;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    if (!session) {
      ctx.restore();
      return;
    }

    // 2. Folio Roman header watermark on the page
    this._drawFolioHeader(ctx, session);

    // 3. Ambient floating golden dust motes
    this._drawAmbientMotes(ctx, dt);

    // 4. Fading Marginalia Ink Zones (behind anchors/platforms or highlighted in margin)
    for (const zone of session.inkZones) {
      this._drawInkZone(ctx, zone);
    }

    // 5. Gear linkage lines showing which conveyors reverse with which theodolite
    this._drawConveyorLinkages(ctx, session);

    // 6. Stone Platforms & Obstacles
    for (const plat of session.platforms) {
      this._drawPlatform(ctx, plat);
    }
    for (const obs of session.obstacles) {
      this._drawObstacle(ctx, obs);
    }

    // 7. Vaults / Receivers
    for (const vault of session.transport.vaults) {
      this._drawVault(ctx, vault);
    }

    // 8. Mechanical Conveyors
    for (const conv of session.transport.conveyors) {
      const disabled = conv.isDisabled(session.inkZones);
      this._drawConveyor(ctx, conv, disabled);
    }

    // 9. Endpoints (anchors)
    for (const ep of session.endpoints) {
      this._drawEndpoint(ctx, ep, session.lastSightEval);
    }

    // 10. Constructed Permanent Laser Viaducts
    for (const v of session.viaducts) {
      this._drawLaserViaduct(ctx, v);
    }

    // 11. Live Sight Trajectory Preview from selected theodolite
    const selectedTheo = session.getSelectedTheodolite();
    if (selectedTheo && session.lastSightEval) {
      this._drawSightPreview(ctx, selectedTheo, session.lastSightEval);
    }

    // 12. Theodolite Instruments
    for (const theo of session.theodolites) {
      this._drawTheodolite(ctx, theo, session.theodolites.length > 1);
    }

    // 13. Travelling Resource Cargo Items
    for (const item of session.transport.cargoItems) {
      if (item.state !== 'collected' && item.state !== 'lost') {
        this._drawCargoItem(ctx, item);
      }
    }

    // 14. Particles
    if (particles) {
      particles.draw(ctx);
    }

    // 15. Reversal Banner on Canvas (subtle gilded scroll flash on 3rd activation)
    if (session.reversalBannerTimer > 0) {
      this._drawReversalBanner(ctx, session.reversalBannerTimer);
    }

    ctx.restore();
  }

  _drawFolioHeader(ctx, session) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(107, 29, 47, 0.8)';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`${session.folioRoman}  •  ${session.title.toUpperCase()}`, WORLD_WIDTH * 0.5, 48);

    ctx.strokeStyle = 'rgba(212, 162, 56, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH * 0.5 - 150, 56);
    ctx.lineTo(WORLD_WIDTH * 0.5 + 150, 56);
    ctx.stroke();
    ctx.restore();
  }

  _drawAmbientMotes(ctx, dt) {
    ctx.save();
    for (const m of this.ambientMotes) {
      m.phase += dt * 1.4;
      m.y -= m.speed * dt * 0.35;
      if (m.y < 30) {
        m.y = WORLD_HEIGHT - 40;
        m.x = Math.random() * WORLD_WIDTH;
      }
      const alpha = 0.16 + Math.sin(m.phase) * 0.1;
      ctx.fillStyle = `rgba(212, 162, 56, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawPlatform(ctx, plat) {
    ctx.save();
    const { x, y, w, h, label } = plat;
    const isFloating = h < 80;

    // Drop shadow into chasm
    ctx.fillStyle = 'rgba(34, 16, 18, 0.25)';
    ctx.fillRect(x + 6, y + 6, w, h);

    // Stone body gradient
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, COLORS.stoneLight);
    grad.addColorStop(0.25, COLORS.stoneMid);
    grad.addColorStop(1, COLORS.stoneDark);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Masonry brick lines
    ctx.strokeStyle = 'rgba(58, 38, 20, 0.32)';
    ctx.lineWidth = 1.2;
    const rowH = 22;
    for (let ry = y + 14; ry < y + h - 4; ry += rowH) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
      const offset = ((Math.floor((ry - y) / rowH)) % 2) * 22;
      for (let rx = x + offset + 22; rx < x + w - 8; rx += 44) {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, Math.min(y + h, ry + rowH));
        ctx.stroke();
      }
    }

    // Top cornice slab
    ctx.fillStyle = '#cbb99d';
    ctx.fillRect(x - 4, y, w + 8, 10);
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 4, y, w + 8, 10);

    // Outer stonework outline
    ctx.strokeRect(x, y, w, h);

    // Floating arch underside bracket
    if (isFloating) {
      ctx.fillStyle = COLORS.stoneDark;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + h);
      ctx.lineTo(x + w * 0.5, y + h + 18);
      ctx.lineTo(x + w - 12, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Gothic arch recess on tall towers
      if (w >= 160 && h >= 120) {
        const archW = 42;
        const archX = x + w * 0.5 - archW * 0.5;
        const archY = y + 54;
        ctx.fillStyle = 'rgba(42, 26, 15, 0.45)';
        ctx.beginPath();
        ctx.arc(archX + archW * 0.5, archY + 20, archW * 0.5, Math.PI, 0);
        ctx.lineTo(archX + archW, archY + 62);
        ctx.lineTo(archX, archY + 62);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = COLORS.inkDark;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Forest moss accent
    ctx.fillStyle = 'rgba(47, 79, 62, 0.55)';
    ctx.fillRect(x + 6, y + 10, Math.min(34, w * 0.2), 4);

    // Label banner
    if (label) {
      ctx.fillStyle = 'rgba(246, 234, 208, 0.88)';
      ctx.font = 'bold 11px Georgia, serif';
      const tw = ctx.measureText(label).width + 14;
      const lx = x + w * 0.5 - tw * 0.5;
      const ly = isFloating ? y + h + 22 : y + h - 26;
      ctx.fillRect(lx, ly, tw, 18);
      ctx.strokeStyle = COLORS.bronze;
      ctx.lineWidth = 1;
      ctx.strokeRect(lx, ly, tw, 18);
      ctx.fillStyle = COLORS.inkDark;
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w * 0.5, ly + 13);
    }

    ctx.restore();
  }

  _drawObstacle(ctx, obs) {
    ctx.save();
    const { x, y, w, h, label } = obs;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#5a4938');
    grad.addColorStop(0.5, '#78634d');
    grad.addColorStop(1, '#493a2c');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Carved warning chevron bands
    ctx.strokeStyle = COLORS.burgundy;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Obelisk pointed cap
    ctx.fillStyle = '#6e5a46';
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + w * 0.5, y - 16);
    ctx.lineTo(x + w + 3, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLORS.inkDark;
    ctx.stroke();

    // Engraved X rune
    ctx.strokeStyle = 'rgba(246, 234, 208, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 20);
    ctx.lineTo(x + w - 12, y + 50);
    ctx.moveTo(x + w - 12, y + 20);
    ctx.lineTo(x + 12, y + 50);
    ctx.stroke();

    if (label) {
      ctx.fillStyle = COLORS.inkDark;
      ctx.font = 'italic 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w * 0.5, y - 20);
    }
    ctx.restore();
  }

  _drawInkZone(ctx, zone) {
    ctx.save();
    const ratio = zone.getRatio();
    const expired = zone.isExpired();
    const warning = zone.isWarning();
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);

    const alpha = expired ? 0.22 : 0.25 + ratio * 0.72;
    ctx.globalAlpha = alpha;

    // Parchment marginalia scrollwork box
    ctx.strokeStyle = expired ? COLORS.crimson : warning ? '#c43a2b' : COLORS.burgundy;
    ctx.lineWidth = expired ? 1.5 : 2.2;
    ctx.setLineDash(expired ? [5, 6] : ratio < 0.5 ? [12, 4] : []);
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
    ctx.setLineDash([]);

    // Decorative compass flourishes inside ink zone
    ctx.strokeStyle = expired ? 'rgba(168, 40, 59, 0.35)' : 'rgba(107, 29, 47, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(zone.x + 18, zone.y + 18, 10, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(zone.x + zone.w - 18, zone.y + zone.h - 18, 10, Math.PI * 0.5, Math.PI * 2);
    ctx.stroke();

    // Restore flash glow
    if (zone.restoreFlash > 0) {
      ctx.globalAlpha = zone.restoreFlash * 0.55;
      ctx.fillStyle = COLORS.goldBright;
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    }
    ctx.restore();

    // Always draw crisp ink durability badge so player can read & tap it clearly
    ctx.save();
    const bx = zone.x + zone.w * 0.5;
    const by = zone.y - 12;
    const badgeW = 134;
    const badgeH = 22;

    ctx.fillStyle = expired
      ? `rgba(120, 22, 34, ${0.85 + pulse * 0.15})`
      : warning
        ? `rgba(145, 42, 24, ${0.85 + pulse * 0.15})`
        : 'rgba(58, 38, 20, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx - badgeW * 0.5, by - badgeH * 0.5, badgeW, badgeH, 6);
    ctx.fill();
    ctx.strokeStyle = expired || warning ? COLORS.goldBright : COLORS.gold;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#f8ecd4';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    const pct = Math.round(ratio * 100);
    const text = expired
      ? 'INK FADED • TAP TO RESTORE'
      : warning
        ? `INK ${pct}% • TAP RESTORE`
        : `INK ${pct}%`;
    ctx.fillText(text, bx, by + 3.5);
    ctx.restore();
  }

  _drawConveyorLinkages(ctx, session) {
    ctx.save();
    for (const conv of session.transport.conveyors) {
      for (const theo of session.theodolites) {
        if (!conv.isAdjacentTo(theo.id)) continue;
        const mx = (conv.x1 + conv.x2) * 0.5;
        const my = conv.y1 + 14;
        ctx.strokeStyle = 'rgba(139, 90, 43, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(theo.x, theo.y + 8);
        ctx.quadraticCurveTo((theo.x + mx) * 0.5, Math.max(theo.y, my) + 28, mx, my);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  _drawConveyor(ctx, conv, disabled) {
    ctx.save();
    const { x1, y1, x2, y2, direction, scrollOffset, gearAngle, reversalFlash, hasLeftBumper, hasRightBumper } = conv;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = conv.length;

    ctx.translate(x1, y1);
    ctx.rotate(angle);

    if (disabled) {
      ctx.globalAlpha = 0.35;
    }

    // Reversal aura flash
    if (reversalFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 216, 89, ${reversalFlash})`;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(len + 8, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Belt bed
    ctx.fillStyle = '#4a311c';
    ctx.fillRect(0, -4, len, 14);
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -4, len, 14);

    // Moving belt slats
    ctx.save();
    ctx.beginPath();
    ctx.rect(2, -3, len - 4, 12);
    ctx.clip();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    const step = 24;
    const startOff = ((scrollOffset % step) + step) % step;
    for (let sx = startOff - step; sx < len + step; sx += step) {
      ctx.beginPath();
      ctx.moveTo(sx, -3);
      ctx.lineTo(sx + direction * 5, 3);
      ctx.lineTo(sx, 9);
      ctx.stroke();
    }
    ctx.restore();

    // Direction banner chevrons above/on belt
    ctx.fillStyle = direction === 1 ? COLORS.forestBright : COLORS.crimson;
    ctx.beginPath();
    ctx.roundRect(len * 0.5 - 32, -22, 64, 15, 4);
    ctx.fill();
    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(direction === 1 ? 'FWD >>>' : '<<< REV', len * 0.5, -11);

    // End spoked brass gears
    for (const gx of [4, len - 4]) {
      ctx.save();
      ctx.translate(gx, 4);
      ctx.rotate(gearAngle);
      ctx.fillStyle = COLORS.bronze;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.goldBright;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Spokes
      for (let s = 0; s < 4; s++) {
        const sa = (s * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * -9, Math.sin(sa) * -9);
        ctx.lineTo(Math.cos(sa) * 9, Math.sin(sa) * 9);
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.inkDark;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Stone/timber bumpers
    ctx.fillStyle = COLORS.burgundy;
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 1.5;
    if (hasLeftBumper) {
      ctx.fillRect(-6, -20, 8, 22);
      ctx.strokeRect(-6, -20, 8, 22);
    }
    if (hasRightBumper) {
      ctx.fillRect(len - 2, -20, 8, 22);
      ctx.strokeRect(len - 2, -20, 8, 22);
    }

    ctx.restore();
  }

  _drawVault(ctx, vault) {
    ctx.save();
    const { x, y, label, pulseTimer, receivedCount, acceptTypes } = vault;
    const pulse = pulseTimer > 0 ? Math.sin(pulseTimer * 12) * 4 : 0;

    // Collection glow
    if (pulseTimer > 0) {
      ctx.fillStyle = `rgba(255, 216, 89, ${pulseTimer * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y - 16, 36 + pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ornate archway / vault chest
    ctx.fillStyle = '#4f331c';
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 18, 22, Math.PI, 0);
    ctx.lineTo(x + 22, y);
    ctx.lineTo(x - 22, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner dark doorway
    ctx.fillStyle = '#241409';
    ctx.beginPath();
    ctx.arc(x, y - 15, 14, Math.PI, 0);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x - 14, y);
    ctx.closePath();
    ctx.fill();

    // Accepted resource color seal above arch
    const firstType = acceptTypes && acceptTypes[0];
    const meta = RESOURCE_META[firstType] || RESOURCE_META.goldenSeals;
    ctx.fillStyle = meta.color;
    ctx.beginPath();
    ctx.arc(x, y - 28, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Label + counter
    ctx.fillStyle = COLORS.inkDark;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${label || 'Vault'} (${receivedCount})`, x, y - 46);

    ctx.restore();
  }

  _drawEndpoint(ctx, ep, sightEval) {
    ctx.save();
    const isHoveredTarget = sightEval && sightEval.endpoint && sightEval.endpoint.id === ep.id;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);

    // Pedestal ring
    if (ep.disabled) {
      ctx.globalAlpha = 0.35;
    }

    if (ep.built) {
      ctx.fillStyle = 'rgba(255, 216, 89, 0.25)';
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (isHoveredTarget) {
      const ready = sightEval.canBuild;
      ctx.strokeStyle = ready ? COLORS.goldBright : COLORS.crimson;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 22 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Brass anchor node
    ctx.fillStyle = ep.built ? COLORS.goldBright : ep.disabled ? '#7a6354' : COLORS.bronze;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner rune jewel
    ctx.fillStyle = ep.built ? '#fff7d6' : ep.disabled ? '#4f2228' : COLORS.goldBright;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Support post down to deck
    if (ep.deckY2 !== undefined && ep.deckY2 > ep.y + 6) {
      ctx.strokeStyle = COLORS.inkDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ep.x, ep.y + 12);
      ctx.lineTo(ep.x, ep.deckY2);
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = ep.disabled ? COLORS.crimson : COLORS.inkDark;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(ep.label || 'Anchor', ep.x, ep.y - 20);

    ctx.restore();
  }

  _drawLaserViaduct(ctx, v) {
    ctx.save();
    const prog = v.buildAnim;
    const bx2 = v.x1 + (v.x2 - v.x1) * prog;
    const by2 = v.y1 + (v.y2 - v.y1) * prog;
    const dx2 = v.deckX1 + (v.deckX2 - v.deckX1) * prog;
    const dy2 = v.deckY1 + (v.deckY2 - v.deckY1) * prog;

    // 1. Traversable golden deck bridge beam
    ctx.strokeStyle = 'rgba(212, 162, 56, 0.35)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(v.deckX1, v.deckY1);
    ctx.lineTo(dx2, dy2);
    ctx.stroke();

    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(v.deckX1, v.deckY1);
    ctx.lineTo(dx2, dy2);
    ctx.stroke();

    // 2. Upper optical sight laser beam
    ctx.strokeStyle = 'rgba(255, 216, 89, 0.25)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(v.x1, v.y1);
    ctx.lineTo(bx2, by2);
    ctx.stroke();

    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(v.x1, v.y1);
    ctx.lineTo(bx2, by2);
    ctx.stroke();

    // 3. Medieval lattice struts connecting optical beam and walkable deck
    if (prog > 0.1) {
      const steps = Math.max(3, Math.floor(v.length / 42));
      ctx.strokeStyle = 'rgba(212, 162, 56, 0.65)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * prog;
        const ux = v.x1 + (v.x2 - v.x1) * t;
        const uy = v.y1 + (v.y2 - v.y1) * t;
        const lx = v.deckX1 + (v.deckX2 - v.deckX1) * t;
        const ly = v.deckY1 + (v.deckY2 - v.deckY1) * t;
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
      }
    }

    // 4. Travelling shimmer pulse along the bridge
    const shimmerT = (this.time * 0.45) % 1;
    const sx = v.deckX1 + (v.deckX2 - v.deckX1) * shimmerT * prog;
    const sy = v.deckY1 + (v.deckY2 - v.deckY1) * shimmerT * prog;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawSightPreview(ctx, theo, sightEval) {
    ctx.save();
    const { origin, end, status, canBuild } = sightEval;

    let strokeColor = 'rgba(92, 63, 36, 0.55)';
    let glowColor = null;
    let dashed = [7, 7];

    if (canBuild) {
      strokeColor = COLORS.goldBright;
      glowColor = 'rgba(255, 216, 89, 0.35)';
      dashed = [];
    } else if (status === 'INSUFFICIENT_RESOURCES' || status === 'INK_FADED') {
      strokeColor = COLORS.crimson;
      glowColor = 'rgba(168, 40, 59, 0.25)';
      dashed = [8, 5];
    } else if (status === 'OBSTRUCTED') {
      strokeColor = '#9b2d24';
      dashed = [6, 5];
    } else if (status === 'ALREADY_BUILT') {
      strokeColor = COLORS.forestBright;
      dashed = [4, 6];
    }

    if (glowColor) {
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = canBuild ? 2.8 : 2;
    ctx.setLineDash(dashed);
    ctx.lineDashOffset = -this.time * 24;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hit / obstacle marker
    if (status === 'OBSTRUCTED') {
      ctx.strokeStyle = COLORS.crimson;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(end.x - 7, end.y - 7);
      ctx.lineTo(end.x + 7, end.y + 7);
      ctx.moveTo(end.x + 7, end.y - 7);
      ctx.lineTo(end.x - 7, end.y + 7);
      ctx.stroke();
    }

    // Tactile aiming handle along the sight ray (75px from pivot) for easy drag-aiming
    const handleDist = 78;
    const hx = origin.x + Math.cos(theo.angle) * handleDist;
    const hy = origin.y + Math.sin(theo.angle) * handleDist;
    ctx.fillStyle = canBuild ? COLORS.goldBright : 'rgba(246, 234, 208, 0.9)';
    ctx.strokeStyle = canBuild ? COLORS.burgundy : COLORS.bronze;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner crosshair dot
    ctx.fillStyle = COLORS.inkDark;
    ctx.beginPath();
    ctx.arc(hx, hy, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawTheodolite(ctx, theo, showMultiIndicator) {
    ctx.save();
    const pivot = theo.getPivot();
    const recoil = theo.recoilTimer > 0 ? Math.sin(theo.recoilTimer * 28) * 3 : 0;

    // Selection halo
    if (theo.selected) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
      ctx.strokeStyle = `rgba(255, 216, 89, ${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pivot.x, pivot.y, 44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (showMultiIndicator) {
      ctx.strokeStyle = 'rgba(139, 90, 43, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pivot.x, pivot.y, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Engraved brass protractor ring
    ctx.strokeStyle = 'rgba(139, 90, 43, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const r1 = deg % 45 === 0 ? 25 : 28;
      const r2 = 32;
      ctx.beginPath();
      ctx.moveTo(pivot.x + Math.cos(rad) * r1, pivot.y + Math.sin(rad) * r1);
      ctx.lineTo(pivot.x + Math.cos(rad) * r2, pivot.y + Math.sin(rad) * r2);
      ctx.stroke();
    }

    // Heavy tripod legs
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y + 4);
    ctx.lineTo(theo.x - 16, theo.y);
    ctx.moveTo(pivot.x, pivot.y + 4);
    ctx.lineTo(theo.x + 16, theo.y);
    ctx.moveTo(pivot.x, pivot.y + 4);
    ctx.lineTo(theo.x, theo.y);
    ctx.stroke();

    // Rotating transit scope barrel
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(theo.angle);
    ctx.translate(-recoil, 0);

    // Brass telescope body
    const scopeGrad = ctx.createLinearGradient(-16, -7, 26, 7);
    scopeGrad.addColorStop(0, '#784b1e');
    scopeGrad.addColorStop(0.5, COLORS.goldBright);
    scopeGrad.addColorStop(1, '#8b5a2b');
    ctx.fillStyle = scopeGrad;
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(24, -7);
    ctx.lineTo(24, 7);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sight lens at front
    ctx.fillStyle = '#fff7cc';
    ctx.fillRect(22, -6, 4, 12);
    ctx.strokeRect(22, -6, 4, 12);

    ctx.restore();

    // Central crimson parchment-seal hub
    ctx.fillStyle = theo.selected ? COLORS.burgundy : COLORS.bronze;
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Degree readout badge beneath pedestal
    if (theo.selected) {
      const degStr = `${Math.round(theo.getAngleDegrees())}°`;
      ctx.fillStyle = 'rgba(58, 38, 20, 0.88)';
      ctx.beginPath();
      ctx.roundRect(theo.x - 22, theo.y + 4, 44, 18, 5);
      ctx.fill();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = COLORS.goldBright;
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(degStr, theo.x, theo.y + 17);
    }

    ctx.restore();
  }

  _drawCargoItem(ctx, item) {
    ctx.save();
    const bob = item.state === 'moving' ? Math.sin(item.bobPhase) * 1.5 : 0;
    const x = item.x;
    const y = item.y + bob;
    const meta = RESOURCE_META[item.type] || RESOURCE_META.goldenSeals;

    // Cart shadow
    ctx.fillStyle = 'rgba(34, 16, 18, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + item.radius - 1, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cart / crate body
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = COLORS.inkDark;
    ctx.lineWidth = 2;

    if (item.type === 'goldenSeals') {
      // Embossed Golden Seal medallion
      ctx.beginPath();
      ctx.arc(x, y, item.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, item.radius - 4, 0, Math.PI * 2);
      ctx.stroke();
      // Star emblem
      ctx.fillStyle = COLORS.burgundy;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'brassComponents') {
      // Brass cog crate
      ctx.beginPath();
      ctx.roundRect(x - 12, y - 12, 24, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = COLORS.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Construction materials bundle
      ctx.beginPath();
      ctx.roundRect(x - 13, y - 10, 26, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d4b58d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 2);
      ctx.lineTo(x + 11, y - 2);
      ctx.moveTo(x - 11, y + 4);
      ctx.lineTo(x + 11, y + 4);
      ctx.stroke();
    }

    if (item.amount > 1) {
      ctx.fillStyle = COLORS.inkDark;
      ctx.beginPath();
      ctx.arc(x + 10, y - 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5dc';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`x${item.amount}`, x + 10, y - 7);
    }

    ctx.restore();
  }

  _drawReversalBanner(ctx, timer) {
    ctx.save();
    const alpha = Math.min(1, timer * 1.4);
    ctx.globalAlpha = alpha;
    const bw = 420;
    const bh = 44;
    const bx = WORLD_WIDTH * 0.5 - bw * 0.5;
    const by = 78;

    ctx.fillStyle = 'rgba(107, 29, 47, 0.94)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = COLORS.goldBright;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THIRD SEAL ACTIVATED — CONVEYORS REVERSED!', WORLD_WIDTH * 0.5, by + 28);
    ctx.restore();
  }
}
