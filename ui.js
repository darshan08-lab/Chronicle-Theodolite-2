/**
 * ui.js
 * Manages DOM screens, level selection folio grid, dynamic manuscript HUD,
 * overlay modals (Pause, Win, Game Over), settings controls, and toast notifications.
 */

import { LEVELS } from './levels.js';
import { RESOURCE_META, RESOURCE_KEYS } from './resources.js';

function formatCost(cost = {}) {
  const parts = [];
  for (const [key, amt] of Object.entries(cost)) {
    if (!amt) continue;
    const meta = RESOURCE_META[key];
    parts.push(`${amt} ${meta ? meta.short : key}`);
  }
  return parts.length > 0 ? `Cost: ${parts.join(', ')}` : 'Free Seal';
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class UIController {
  constructor({ saveSystem, audio, callbacks }) {
    this.save = saveSystem;
    this.audio = audio;
    this.cb = callbacks;
    this.previousScreen = 'menu';
    this.currentScreen = 'menu';
    this._toastTimer = null;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      howto: document.getElementById('screen-howto'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
      game: document.getElementById('screen-game')
    };

    this.modalOverlay = document.getElementById('modal-overlay');
    this.modals = {
      pause: document.getElementById('modal-pause'),
      win: document.getElementById('modal-win'),
      lose: document.getElementById('modal-lose')
    };

    this._bindEvents();
    this.syncSettingsUI();
    this.refreshMenu();
  }

  _bindEvents() {
    const onClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          this.audio.unlock();
          fn();
        });
      }
    };

    // Main Menu
    onClick('btn-start', () => {
      this.audio.playPageTurn();
      this.cb.onStartLevel(1);
    });
    onClick('btn-continue', () => {
      this.audio.playPageTurn();
      this.cb.onStartLevel(this.save.data.lastPlayedLevel || 1);
    });
    onClick('btn-levels', () => {
      this.audio.playPageTurn();
      this.renderLevelSelect();
      this.showScreen('levels');
    });
    onClick('btn-howto', () => {
      this.audio.playPageTurn();
      this.showScreen('howto');
    });
    onClick('btn-settings-menu', () => {
      this.audio.playPageTurn();
      this.previousScreen = 'menu';
      this.showScreen('settings');
    });
    onClick('btn-credits', () => {
      this.audio.playPageTurn();
      this.showScreen('credits');
    });

    // Sub-screen backs
    onClick('btn-levels-back', () => {
      this.audio.playPageTurn();
      this.refreshMenu();
      this.showScreen('menu');
    });
    onClick('btn-howto-back', () => {
      this.audio.playPageTurn();
      this.showScreen('menu');
    });
    onClick('btn-credits-back', () => {
      this.audio.playPageTurn();
      this.showScreen('menu');
    });
    onClick('btn-settings-back', () => {
      this.audio.playPageTurn();
      if (this.previousScreen === 'game') {
        this.showScreen('game');
        this.showModal('pause');
      } else {
        this.refreshMenu();
        this.showScreen('menu');
      }
    });

    // Settings controls
    const sfxCheck = document.getElementById('opt-sfx-enabled');
    const sfxRange = document.getElementById('opt-sfx-volume');
    const musCheck = document.getElementById('opt-music-enabled');
    const musRange = document.getElementById('opt-music-volume');
    const assistCheck = document.getElementById('opt-aim-assist');
    const hintsCheck = document.getElementById('opt-show-hints');

    const updateSetting = (partial) => {
      const updated = this.save.updateSettings(partial);
      this.audio.applySettings(updated);
      this.cb.onSettingsChanged(updated);
    };

    sfxCheck?.addEventListener('change', (e) => updateSetting({ sfxEnabled: e.target.checked }));
    sfxRange?.addEventListener('input', (e) => updateSetting({ sfxVolume: Number(e.target.value) }));
    musCheck?.addEventListener('change', (e) => {
      this.audio.unlock();
      updateSetting({ musicEnabled: e.target.checked });
    });
    musRange?.addEventListener('input', (e) => updateSetting({ musicVolume: Number(e.target.value) }));
    assistCheck?.addEventListener('change', (e) => updateSetting({ aimAssist: e.target.checked }));
    hintsCheck?.addEventListener('change', (e) => updateSetting({ showHints: e.target.checked }));

    let resetArmed = false;
    onClick('btn-reset-save', () => {
      const msg = document.getElementById('reset-confirm-msg');
      if (!resetArmed) {
        resetArmed = true;
        if (msg) msg.textContent = 'Tap again to confirm erasure.';
        setTimeout(() => {
          resetArmed = false;
          if (msg) msg.textContent = '';
        }, 3500);
        return;
      }
      resetArmed = false;
      this.save.resetProgress();
      this.refreshMenu();
      this.renderLevelSelect();
      if (msg) msg.textContent = 'Chronicle progress reset.';
    });

    // Gameplay HUD controls
    onClick('btn-pause', () => this.cb.onPause());
    onClick('btn-restart-quick', () => this.cb.onRestart());
    onClick('btn-mute-quick', () => {
      const cur = this.save.getSettings();
      const next = !cur.sfxEnabled;
      const updated = this.save.updateSettings({ sfxEnabled: next, musicEnabled: next });
      this.audio.applySettings(updated);
      this.syncSettingsUI();
      this.updateMuteButton(next);
    });
    onClick('btn-toggle-hint', () => {
      const box = document.getElementById('hud-hint-box');
      if (box) box.classList.toggle('hidden');
    });

    // Vernier & utility controls
    onClick('btn-angle-m5', () => this.cb.onNudgeAngle(-5));
    onClick('btn-angle-m05', () => this.cb.onNudgeAngle(-0.5));
    onClick('btn-angle-p05', () => this.cb.onNudgeAngle(0.5));
    onClick('btn-angle-p5', () => this.cb.onNudgeAngle(5));

    onClick('btn-zoom-in', () => this.cb.onZoom(1.2));
    onClick('btn-zoom-out', () => this.cb.onZoom(1 / 1.2));
    onClick('btn-zoom-fit', () => this.cb.onResetCamera());
    onClick('btn-switch-theo', () => this.cb.onSwitchTheodolite());
    onClick('btn-restore-ink', () => this.cb.onRestoreLowestInk());
    onClick('btn-activate-seal', () => this.cb.onActivateSeal());

    // Modals
    onClick('btn-resume', () => this.cb.onResume());
    onClick('btn-restart-modal', () => {
      this.hideModals();
      this.cb.onRestart();
    });
    onClick('btn-settings-pause', () => {
      this.hideModals();
      this.previousScreen = 'game';
      this.showScreen('settings');
    });
    onClick('btn-levels-pause', () => {
      this.hideModals();
      this.cb.onExitToMenu();
      this.renderLevelSelect();
      this.showScreen('levels');
    });
    onClick('btn-menu-pause', () => {
      this.hideModals();
      this.cb.onExitToMenu();
      this.refreshMenu();
      this.showScreen('menu');
    });

    onClick('btn-next-level', () => {
      this.hideModals();
      this.audio.playPageTurn();
      this.cb.onNextLevel();
    });
    onClick('btn-replay-win', () => {
      this.hideModals();
      this.cb.onRestart();
    });
    onClick('btn-levels-win', () => {
      this.hideModals();
      this.cb.onExitToMenu();
      this.renderLevelSelect();
      this.showScreen('levels');
    });

    onClick('btn-retry-lose', () => {
      this.hideModals();
      this.cb.onRestart();
    });
    onClick('btn-levels-lose', () => {
      this.hideModals();
      this.cb.onExitToMenu();
      this.renderLevelSelect();
      this.showScreen('levels');
    });
    onClick('btn-menu-lose', () => {
      this.hideModals();
      this.cb.onExitToMenu();
      this.refreshMenu();
      this.showScreen('menu');
    });
  }

  showScreen(name) {
    this.currentScreen = name;
    for (const [key, el] of Object.entries(this.screens)) {
      if (!el) continue;
      if (key === name) {
        el.classList.add('active');
        const card = el.querySelector('.manuscript-card');
        if (card) {
          card.classList.remove('page-turn-enter');
          void card.offsetWidth;
          card.classList.add('page-turn-enter');
        }
      } else {
        el.classList.remove('active');
      }
    }
  }

  showModal(name) {
    this.modalOverlay.classList.remove('hidden');
    for (const [key, el] of Object.entries(this.modals)) {
      if (el) el.classList.toggle('hidden', key !== name);
    }
  }

  hideModals() {
    this.modalOverlay.classList.add('hidden');
    for (const el of Object.values(this.modals)) {
      if (el) el.classList.add('hidden');
    }
  }

  syncSettingsUI() {
    const s = this.save.getSettings();
    const setVal = (id, prop, val) => {
      const el = document.getElementById(id);
      if (el) el[prop] = val;
    };
    setVal('opt-sfx-enabled', 'checked', s.sfxEnabled);
    setVal('opt-sfx-volume', 'value', s.sfxVolume);
    setVal('opt-music-enabled', 'checked', s.musicEnabled);
    setVal('opt-music-volume', 'value', s.musicVolume);
    setVal('opt-aim-assist', 'checked', s.aimAssist);
    setVal('opt-show-hints', 'checked', s.showHints);
    this.updateMuteButton(s.sfxEnabled || s.musicEnabled);
  }

  updateMuteButton(isOn) {
    const btn = document.getElementById('btn-mute-quick');
    if (btn) btn.textContent = isOn ? '🔊' : '🔇';
  }

  refreshMenu() {
    const btnContinue = document.getElementById('btn-continue');
    const badge = document.getElementById('continue-folio-badge');
    if (btnContinue) {
      if (this.save.hasProgress()) {
        btnContinue.classList.remove('hidden');
        if (badge) badge.textContent = `Folio ${this.save.data.lastPlayedLevel}`;
      } else {
        btnContinue.classList.add('hidden');
      }
    }
  }

  renderLevelSelect() {
    const grid = document.getElementById('levels-grid');
    const scoreEl = document.getElementById('levels-total-score');
    if (scoreEl) {
      scoreEl.textContent = `Total Chronicle Score: ${this.save.data.totalScore}`;
    }
    if (!grid) return;

    grid.innerHTML = '';
    for (const lvl of LEVELS) {
      const unlocked = this.save.isLevelUnlocked(lvl.id);
      const rec = this.save.getLevelRecord(lvl.id);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `level-tile ${unlocked ? '' : 'locked'}`;
      tile.disabled = !unlocked;

      const starsCount = rec ? rec.stars : 0;
      const starsStr = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);

      tile.innerHTML = `
        <div class="level-tile-top">
          <span>${lvl.folioRoman}</span>
          <span>${unlocked ? (rec ? '✓' : 'OPEN') : '🔒'}</span>
        </div>
        <div class="level-tile-name">${lvl.title}</div>
        <div class="level-tile-meta">
          <span class="stars-mini">${starsStr}</span>
          <span>${rec ? `${rec.bestScore} pts` : lvl.subtitle.split(' ')[0]}</span>
        </div>
      `;

      if (unlocked) {
        tile.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playPageTurn();
          this.cb.onStartLevel(lvl.id);
        });
      }
      grid.appendChild(tile);
    }
  }

  setupLevelHUD(session) {
    document.getElementById('hud-folio').textContent = session.folioRoman;
    document.getElementById('hud-title').textContent = session.title;
    document.getElementById('pause-level-name').textContent = `${session.folioRoman}: ${session.title}`;

    const hintBox = document.getElementById('hud-hint-box');
    const settings = this.save.getSettings();
    if (hintBox) {
      hintBox.textContent = session.hint || '';
      hintBox.classList.toggle('hidden', !settings.showHints || !session.hint);
    }

    const switchBtn = document.getElementById('btn-switch-theo');
    if (switchBtn) {
      switchBtn.classList.toggle('hidden', session.theodolites.length <= 1);
    }

    const timerPill = document.getElementById('hud-timer-pill');
    if (timerPill) {
      timerPill.classList.toggle('hidden', session.timeLimit === null);
    }

    this.updateHUD(session);
  }

  updateHUD(session) {
    if (!session) return;

    // 5 Resource counters
    for (const key of RESOURCE_KEYS) {
      const el = document.getElementById(`res-${key}`);
      if (el) el.textContent = String(session.resources.get(key));
    }

    // Activation counter & 3rd-activation warning
    const modCount = session.getNextReversalCount();
    const actEl = document.getElementById('hud-activations-text');
    const warnEl = document.getElementById('hud-reversal-warning');
    if (actEl) {
      actEl.textContent = `THEODOLITE ACTIVATIONS: ${modCount} / 3`;
    }
    if (warnEl) {
      const hasLinked = session.transport.conveyors.length > 0;
      warnEl.classList.toggle('hidden', !(modCount === 2 && hasLinked));
    }

    // Conveyor direction
    const convEl = document.getElementById('hud-conveyor-dir');
    const convPill = document.getElementById('hud-conveyor-pill');
    if (convEl && convPill) {
      const convs = session.transport.conveyors;
      if (convs.length === 0) {
        convPill.classList.add('hidden');
      } else {
        convPill.classList.remove('hidden');
        const dirs = convs.map((c) => (c.direction === 1 ? 'FWD' : 'REV'));
        convEl.textContent = dirs.every((d) => d === dirs[0])
          ? dirs[0] === 'FWD'
            ? 'FWD >>>'
            : '<<< REV'
          : dirs.join(' / ');
      }
    }

    // Ink durability
    const inkPill = document.getElementById('hud-ink-pill');
    const inkEl = document.getElementById('hud-ink-durability');
    const restoreBtn = document.getElementById('btn-restore-ink');
    if (session.inkZones.length === 0) {
      inkPill?.classList.add('hidden');
      restoreBtn?.classList.add('hidden');
    } else {
      inkPill?.classList.remove('hidden');
      const pct = Math.round(session.getLowestInkRatio() * 100);
      if (inkEl) {
        inkEl.textContent = `${pct}%`;
        inkEl.style.color = pct <= 30 ? '#ff8a8a' : '#f4e4c4';
      }
      const needsRestore = pct < 95 && session.resources.get('restorationInk') > 0;
      restoreBtn?.classList.toggle('hidden', !needsRestore);
    }

    // Timer
    if (session.timeLimit !== null) {
      const rem = Math.max(0, session.timeLimit - session.elapsedTime);
      const timerEl = document.getElementById('hud-timer');
      if (timerEl) {
        timerEl.textContent = formatTime(rem);
        timerEl.style.color = rem <= 20 ? '#ff8a8a' : '#ffd859';
      }
    }

    // Objectives
    const objContainer = document.getElementById('hud-objectives');
    if (objContainer) {
      const list = session.getObjectiveProgress();
      objContainer.innerHTML = list
        .map(
          (o) =>
            `<span class="obj-chip ${o.done ? 'done' : ''}">${o.done ? '✓' : '•'} ${o.label} (${o.current}/${o.target})</span>`
        )
        .join('');
    }

    // Theodolite angle & sight status & Activate Seal button
    const theo = session.getSelectedTheodolite();
    const angleEl = document.getElementById('hud-angle-readout');
    if (angleEl && theo) {
      angleEl.textContent = `${theo.getAngleDegrees().toFixed(1)}°`;
    }

    const evalRes = session.lastSightEval;
    const statusEl = document.getElementById('hud-sight-status');
    const actBtn = document.getElementById('btn-activate-seal');
    const costEl = document.getElementById('btn-activate-cost');

    if (evalRes && statusEl && actBtn && costEl) {
      statusEl.textContent = evalRes.reason;
      actBtn.classList.toggle('ready', Boolean(evalRes.canBuild));
      if (evalRes.endpoint && !evalRes.endpoint.built) {
        costEl.textContent = formatCost(evalRes.endpoint.cost);
      } else {
        costEl.textContent = evalRes.canBuild ? 'Ready to Seal' : 'Aim at anchor';
      }
    }
  }

  showToast(message, durationMs = 2400) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, durationMs);
  }

  showWinModal(summary, hasNextLevel) {
    const starsEl = document.getElementById('win-stars');
    const statsEl = document.getElementById('win-stats');
    const nextBtn = document.getElementById('btn-next-level');

    if (starsEl) {
      starsEl.textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
    }
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-item"><span>Total Score</span><strong>${summary.score}</strong></div>
        <div class="stat-item"><span>Completion Time</span><strong>${summary.timeSeconds}s</strong></div>
        <div class="stat-item"><span>Sight Accuracy</span><strong>${summary.accuracy}%</strong></div>
        <div class="stat-item"><span>Remaining Stock</span><strong>${summary.remainingResources}</strong></div>
        <div class="stat-item"><span>Construction Pts</span><strong>+${summary.breakdown.constructionPoints}</strong></div>
        <div class="stat-item"><span>Time / Ink Bonus</span><strong>+${summary.breakdown.timeBonus + summary.breakdown.inkBonus}</strong></div>
      `;
    }
    if (nextBtn) {
      nextBtn.textContent = hasNextLevel ? 'Next Folio →' : 'All 15 Folios Complete!';
      nextBtn.classList.toggle('hidden', !hasNextLevel);
    }
    this.showModal('win');
  }

  showLoseModal(reason) {
    const reasonEl = document.getElementById('lose-reason');
    if (reasonEl) reasonEl.textContent = reason;
    this.showModal('lose');
  }
}
