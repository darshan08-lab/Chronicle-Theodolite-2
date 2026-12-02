/**
 * game.js
 * Main entry point, responsive Canvas & DPR loop, unified Pointer Events
 * (touch-drag aiming, tap selection, ink restoration, swipe pan, pinch-zoom),
 * and full state orchestration for G1107 – CHRONICLE THEODOLITE.
 */

import { LEVELS, WORLD_WIDTH, WORLD_HEIGHT, getLevelById } from './levels.js';
import { SaveSystem } from './save.js';
import { AudioEngine } from './audio.js';
import { PuzzleSession } from './puzzle.js';
import { ManuscriptRenderer, ParticleSystem } from './renderer.js';
import { UIController } from './ui.js';

class ChronicleGame {
  constructor() {
    this.save = new SaveSystem();
    this.audio = new AudioEngine(this.save.getSettings());
    this.renderer = new ManuscriptRenderer();
    this.particles = new ParticleSystem();

    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

    this.session = null;
    this.gameState = 'MENU'; // 'MENU' | 'PLAYING' | 'PAUSED' | 'WON' | 'LOST'
    this.currentLevelId = 1;
    this.lastFrameTime = 0;
    this.dpr = 1;

    this.camera = {
      scale: 1,
      baseScale: 1,
      offsetX: 0,
      offsetY: 0,
      userZoomFactor: 1
    };

    // Pointer interaction state
    this.pointers = new Map();
    this.dragMode = null; // 'aim' | 'pan' | 'pinch' | 'tap_ink'
    this.dragStartScreen = { x: 0, y: 0 };
    this.lastPanScreen = { x: 0, y: 0 };
    this.pinchLastDist = 0;
    this.pinchLastMid = { x: 0, y: 0 };
    this.tappedInkZoneId = null;

    this.ui = new UIController({
      saveSystem: this.save,
      audio: this.audio,
      callbacks: {
        onStartLevel: (id) => this.startLevel(id),
        onNextLevel: () => this.startLevel(Math.min(LEVELS.length, this.currentLevelId + 1)),
        onRestart: () => this.startLevel(this.currentLevelId),
        onPause: () => this.pauseGame(),
        onResume: () => this.resumeGame(),
        onExitToMenu: () => this.exitToMenu(),
        onNudgeAngle: (deg) => this.nudgeAngle(deg),
        onZoom: (factor) => this.zoomCamera(factor),
        onResetCamera: () => this.resetCamera(),
        onSwitchTheodolite: () => this.switchTheodolite(),
        onRestoreLowestInk: () => this.restoreMostFadedInk(),
        onActivateSeal: () => this.activateSeal(),
        onSettingsChanged: (settings) => {
          if (this.session) this.ui.setupLevelHUD(this.session);
          this.ui.updateMuteButton(settings.sfxEnabled || settings.musicEnabled);
        }
      }
    });

    this._bindCanvasInput();
    this._bindResizeAndKeyboard();
    this._startLoop();
  }

  startLevel(levelId) {
    const def = getLevelById(levelId);
    this.currentLevelId = def.id;
    this.save.setLastPlayedLevel(def.id);

    this.session = new PuzzleSession(def);
    this.particles = new ParticleSystem();
    this.gameState = 'PLAYING';

    this.ui.hideModals();
    this.ui.showScreen('game');
    this.resizeCanvas();
    this.resetCamera();
    this.ui.setupLevelHUD(this.session);
  }

  pauseGame() {
    if (this.gameState !== 'PLAYING') return;
    this.gameState = 'PAUSED';
    this.ui.showModal('pause');
  }

  resumeGame() {
    if (this.gameState !== 'PAUSED') return;
    this.gameState = 'PLAYING';
    this.ui.hideModals();
    this.lastFrameTime = performance.now();
  }

  exitToMenu() {
    this.gameState = 'MENU';
    this.ui.hideModals();
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const wrap = this.canvas.parentElement;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));

    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);

    this._recomputeCameraFit(w, h);
  }

  _recomputeCameraFit(viewW, viewH) {
    const base = Math.min(viewW / WORLD_WIDTH, viewH / WORLD_HEIGHT);
    this.camera.baseScale = base;
    this.camera.scale = base * this.camera.userZoomFactor;
    this._clampCamera(viewW, viewH);
  }

  resetCamera() {
    if (!this.canvas) return;
    const w = this.canvas.width / this.dpr;
    const h = this.canvas.height / this.dpr;
    this.camera.userZoomFactor = 1;
    this.camera.baseScale = Math.min(w / WORLD_WIDTH, h / WORLD_HEIGHT);
    this.camera.scale = this.camera.baseScale;
    this.camera.offsetX = (w - WORLD_WIDTH * this.camera.scale) * 0.5;
    this.camera.offsetY = (h - WORLD_HEIGHT * this.camera.scale) * 0.5;
  }

  zoomCamera(factor, anchorScreenX = null, anchorScreenY = null) {
    if (!this.canvas) return;
    const w = this.canvas.width / this.dpr;
    const h = this.canvas.height / this.dpr;
    const ax = anchorScreenX !== null ? anchorScreenX : w * 0.5;
    const ay = anchorScreenY !== null ? anchorScreenY : h * 0.5;

    const worldBefore = this.screenToWorld(ax, ay);
    this.camera.userZoomFactor = Math.max(0.85, Math.min(2.8, this.camera.userZoomFactor * factor));
    this.camera.scale = this.camera.baseScale * this.camera.userZoomFactor;

    this.camera.offsetX = ax - worldBefore.x * this.camera.scale;
    this.camera.offsetY = ay - worldBefore.y * this.camera.scale;
    this._clampCamera(w, h);
  }

  _clampCamera(viewW, viewH) {
    const worldScreenW = WORLD_WIDTH * this.camera.scale;
    const worldScreenH = WORLD_HEIGHT * this.camera.scale;

    if (worldScreenW <= viewW) {
      this.camera.offsetX = (viewW - worldScreenW) * 0.5;
    } else {
      const minX = viewW - worldScreenW - 24;
      const maxX = 24;
      this.camera.offsetX = Math.max(minX, Math.min(maxX, this.camera.offsetX));
    }

    if (worldScreenH <= viewH) {
      this.camera.offsetY = (viewH - worldScreenH) * 0.5;
    } else {
      const minY = viewH - worldScreenH - 24;
      const maxY = 24;
      this.camera.offsetY = Math.max(minY, Math.min(maxY, this.camera.offsetY));
    }
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.camera.offsetX) / this.camera.scale,
      y: (sy - this.camera.offsetY) / this.camera.scale
    };
  }

  _getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  _bindCanvasInput() {
    if (!this.canvas) return;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.gameState !== 'PLAYING' || !this.session) return;
      this.audio.unlock();
      this.canvas.setPointerCapture(e.pointerId);

      const pos = this._getCanvasCoords(e);
      this.pointers.set(e.pointerId, pos);

      if (this.pointers.size === 2) {
        const pts = Array.from(this.pointers.values());
        this.dragMode = 'pinch';
        this.pinchLastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchLastMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
        return;
      }

      this.dragStartScreen = { ...pos };
      this.lastPanScreen = { ...pos };
      this.tappedInkZoneId = null;

      const worldPt = this.screenToWorld(pos.x, pos.y);

      // 1. Check if user tapped any Theodolite (select or start aiming)
      for (const theo of this.session.theodolites) {
        const p = theo.getPivot();
        if (Math.hypot(worldPt.x - p.x, worldPt.y - p.y) <= 56) {
          if (!theo.selected) {
            this.session.selectTheodolite(theo.id);
            this.audio.playGearClick();
            this.ui.showToast(`Selected: ${theo.label}`, 1300);
            this.ui.updateHUD(this.session);
          }
          this.dragMode = 'aim';
          return;
        }
      }

      // 2. Check selected theodolite's aiming handle
      const selected = this.session.getSelectedTheodolite();
      if (selected) {
        const p = selected.getPivot();
        const hx = p.x + Math.cos(selected.angle) * 78;
        const hy = p.y + Math.sin(selected.angle) * 78;
        if (Math.hypot(worldPt.x - hx, worldPt.y - hy) <= 52) {
          this.dragMode = 'aim';
          return;
        }
      }

      // 3. Check if user tapped an Ink Zone that needs restoration
      for (const zone of this.session.inkZones) {
        if (
          worldPt.x >= zone.x - 10 &&
          worldPt.x <= zone.x + zone.w + 10 &&
          worldPt.y >= zone.y - 28 &&
          worldPt.y <= zone.y + zone.h + 10
        ) {
          this.tappedInkZoneId = zone.id;
          this.dragMode = 'tap_ink';
          return;
        }
      }

      // 4. Otherwise allow panning across the manuscript page
      this.dragMode = 'pan';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.gameState !== 'PLAYING' || !this.session) return;
      if (!this.pointers.has(e.pointerId)) return;

      const pos = this._getCanvasCoords(e);
      this.pointers.set(e.pointerId, pos);

      if (this.dragMode === 'pinch' && this.pointers.size >= 2) {
        const pts = Array.from(this.pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };

        if (this.pinchLastDist > 10) {
          const factor = dist / this.pinchLastDist;
          this.zoomCamera(factor, mid.x, mid.y);
        }
        this.camera.offsetX += mid.x - this.pinchLastMid.x;
        this.camera.offsetY += mid.y - this.pinchLastMid.y;
        const w = this.canvas.width / this.dpr;
        const h = this.canvas.height / this.dpr;
        this._clampCamera(w, h);

        this.pinchLastDist = dist;
        this.pinchLastMid = mid;
        return;
      }

      if (this.dragMode === 'aim') {
        const worldPt = this.screenToWorld(pos.x, pos.y);
        const aimAssist = this.save.getSettings().aimAssist;
        const moved = this.session.aimSelectedAt(worldPt.x, worldPt.y, aimAssist);
        if (moved) {
          this.audio.playGearClick();
          this.ui.updateHUD(this.session);
        }
        return;
      }

      if (this.dragMode === 'tap_ink') {
        const moveDist = Math.hypot(pos.x - this.dragStartScreen.x, pos.y - this.dragStartScreen.y);
        if (moveDist > 12) {
          this.dragMode = 'pan';
          this.tappedInkZoneId = null;
        }
      }

      if (this.dragMode === 'pan') {
        const dx = pos.x - this.lastPanScreen.x;
        const dy = pos.y - this.lastPanScreen.y;
        this.camera.offsetX += dx;
        this.camera.offsetY += dy;
        const w = this.canvas.width / this.dpr;
        const h = this.canvas.height / this.dpr;
        this._clampCamera(w, h);
        this.lastPanScreen = { ...pos };
      }
    });

    const endPointer = (e) => {
      if (this.dragMode === 'tap_ink' && this.tappedInkZoneId && this.session) {
        this._handleRestoreInk(this.tappedInkZoneId);
      }
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) {
        this.dragMode = null;
      }
      this.tappedInkZoneId = null;
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

    // Mouse wheel zoom for desktop
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.gameState !== 'PLAYING') return;
        e.preventDefault();
        const pos = this._getCanvasCoords(e);
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        this.zoomCamera(factor, pos.x, pos.y);
      },
      { passive: false }
    );
  }

  _bindResizeAndKeyboard() {
    window.addEventListener('resize', () => {
      if (this.ui.currentScreen === 'game') {
        this.resizeCanvas();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.gameState === 'PLAYING') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.nudgeAngle(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.nudgeAngle(1);
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.activateSeal();
        } else if (e.key === 'Tab') {
          e.preventDefault();
          this.switchTheodolite();
        } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          this.pauseGame();
        }
      } else if (this.gameState === 'PAUSED' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        this.resumeGame();
      }
    });
  }

  nudgeAngle(deltaDeg) {
    if (this.gameState !== 'PLAYING' || !this.session) return;
    if (this.session.nudgeSelected(deltaDeg)) {
      this.audio.playGearClick();
      this.ui.updateHUD(this.session);
    }
  }

  switchTheodolite() {
    if (this.gameState !== 'PLAYING' || !this.session) return;
    const list = this.session.theodolites;
    if (list.length <= 1) return;
    const idx = list.findIndex((t) => t.id === this.session.selectedTheodoliteId);
    const next = list[(idx + 1) % list.length];
    this.session.selectTheodolite(next.id);
    this.audio.playGearClick();
    this.ui.showToast(`Switched to ${next.label}`, 1300);
    this.ui.updateHUD(this.session);
  }

  _handleRestoreInk(zoneId) {
    if (!this.session) return;
    const res = this.session.restoreInkZone(zoneId);
    if (res.success) {
      this.audio.playInkRestore();
      this.particles.emit(
        res.zone.x + res.zone.w * 0.5,
        res.zone.y + res.zone.h * 0.5,
        18,
        { color: '#a8283b', speed: 85, life: 0.75 }
      );
      this.particles.emit(
        res.zone.x + res.zone.w * 0.5,
        res.zone.y + res.zone.h * 0.5,
        12,
        { color: '#ffd859', speed: 75, life: 0.7 }
      );
      this.ui.showToast(`${res.zone.label} restored!`, 1600);
      this.ui.updateHUD(this.session);
    } else {
      this.audio.playError();
      this.ui.showToast(res.reason, 1800);
    }
  }

  restoreMostFadedInk() {
    if (!this.session || this.session.inkZones.length === 0) return;
    let lowest = this.session.inkZones[0];
    for (const z of this.session.inkZones) {
      if (z.durability < lowest.durability) lowest = z;
    }
    this._handleRestoreInk(lowest.id);
  }

  activateSeal() {
    if (this.gameState !== 'PLAYING' || !this.session) return;
    const res = this.session.activateSelected();

    if (!res.success) {
      this.audio.playError();
      this.ui.showToast(res.reason || 'Cannot construct viaduct', 2000);
      this.ui.updateHUD(this.session);
      return;
    }

    this.audio.playTheodoliteActivate();
    this.audio.playLaserConstruct();
    this.particles.emitAlongLine(
      res.viaduct.x1,
      res.viaduct.y1,
      res.viaduct.x2,
      res.viaduct.y2,
      24,
      '#ffd859'
    );

    if (res.didReverse) {
      this.audio.playConveyorReverse();
      for (const conv of res.reversedConveyors) {
        this.particles.emit((conv.x1 + conv.x2) * 0.5, conv.y1, 16, {
          color: '#ffd859',
          speed: 95,
          life: 0.8
        });
      }
      this.ui.showToast('3rd Seal Activated — Conveyors Reversed!', 2600);
    } else if (this.session.getNextReversalCount() === 2 && this.session.transport.conveyors.length > 0) {
      this.ui.showToast('Warning: Next activation will REVERSE conveyors!', 2400);
    } else {
      this.ui.showToast(`Constructed: ${res.endpoint.label}`, 1600);
    }

    this.ui.updateHUD(this.session);
  }

  _startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this._update(dt);
      this._render(dt);

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _update(dt) {
    if (this.gameState !== 'PLAYING' || !this.session) return;

    this.particles.update(dt);
    const events = this.session.update(dt);

    // Subtle conveyor tick while cargo moves on conveyors
    if (this.session.transport.cargoItems.some((c) => c.state === 'moving' && c.surfaceKind === 'conveyor')) {
      this.audio.playConveyorTick();
    }

    for (const ev of events) {
      if (ev.type === 'cargo_collected') {
        this.audio.playResourceCollect();
        this.particles.emit(ev.vault.x, ev.vault.y - 16, 18, { color: '#ffd859', speed: 85 });
      } else if (ev.type === 'cargo_lost') {
        this.audio.playError();
      } else if (ev.type === 'ink_warning') {
        this.ui.showToast(`Warning: ${ev.zone.label} ink fading!`, 2200);
      } else if (ev.type === 'ink_expired') {
        this.audio.playInkFade();
        this.ui.showToast(`${ev.zone.label} ink expired! Tap to restore.`, 2600);
      } else if (ev.type === 'level_won') {
        this.gameState = 'WON';
        this.audio.playPuzzleComplete();
        this.save.recordLevelComplete(this.session.levelId, ev.summary, LEVELS.length);
        this.ui.refreshMenu();
        this.ui.showWinModal(ev.summary, this.session.levelId < LEVELS.length);
      } else if (ev.type === 'level_lost') {
        this.gameState = 'LOST';
        this.audio.playError();
        this.ui.showLoseModal(ev.reason);
      }
    }

    this.ui.updateHUD(this.session);
  }

  _render(dt) {
    if (!this.ctx || !this.canvas || this.ui.currentScreen !== 'game') return;
    const w = this.canvas.width / this.dpr;
    const h = this.canvas.height / this.dpr;

    this.ctx.save();
    this.ctx.scale(this.dpr, this.dpr);
    this.renderer.render(this.ctx, w, h, this.session, this.camera, this.particles, dt);
    this.ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__chronicleGame = new ChronicleGame();
});
