/**
 * audio.js
 * Procedural Web Audio API synthesizer for medieval manuscript & brass instrument sound effects
 * plus subtle ambient medieval chordal drone/harp music.
 */

export class AudioEngine {
  constructor(settings = {}) {
    this.ctx = null;
    this.sfxEnabled = settings.sfxEnabled !== undefined ? settings.sfxEnabled : true;
    this.musicEnabled = settings.musicEnabled !== undefined ? settings.musicEnabled : true;
    this.sfxVolume = settings.sfxVolume !== undefined ? settings.sfxVolume : 0.75;
    this.musicVolume = settings.musicVolume !== undefined ? settings.musicVolume : 0.45;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    this._lastGearTime = 0;
    this._lastConveyorTime = 0;
    this._musicTimer = null;
    this._musicStep = 0;
    this._isPlayingMusic = false;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensureContext()) {
      if (this.musicEnabled && !this._isPlayingMusic) {
        this.startMusic();
      }
    }
  }

  applySettings(settings) {
    if (settings.sfxEnabled !== undefined) this.sfxEnabled = settings.sfxEnabled;
    if (settings.musicEnabled !== undefined) this.musicEnabled = settings.musicEnabled;
    if (settings.sfxVolume !== undefined) this.sfxVolume = settings.sfxVolume;
    if (settings.musicVolume !== undefined) this.musicVolume = settings.musicVolume;
    this.applyVolumes();

    if (this.musicEnabled && this.ctx && !this._isPlayingMusic) {
      this.startMusic();
    } else if (!this.musicEnabled && this._isPlayingMusic) {
      this.stopMusic();
    }
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicEnabled ? this.musicVolume * 0.35 : 0, now, 0.05);
  }

  _playTone({
    freq = 440,
    endFreq = null,
    type = 'triangle',
    duration = 0.2,
    gain = 0.25,
    attack = 0.01,
    delay = 0,
    targetGain = null
  }) {
    if (!this.sfxEnabled && targetGain !== this.musicGain) return;
    if (!this.ensureContext()) return;

    const dest = targetGain || this.sfxGain;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(g);
    g.connect(dest);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  _playNoise({ duration = 0.2, filterFreq = 1200, filterType = 'bandpass', gain = 0.18, delay = 0 }) {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    const start = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(start);
  }

  playGearClick() {
    const now = performance.now ? performance.now() : Date.now();
    if (now - this._lastGearTime < 45) return;
    this._lastGearTime = now;
    this._playTone({ freq: 880, endFreq: 520, type: 'triangle', duration: 0.035, gain: 0.09, attack: 0.003 });
  }

  playTheodoliteActivate() {
    // Brass seal latch + harmonic chime
    this._playTone({ freq: 220, endFreq: 165, type: 'sawtooth', duration: 0.14, gain: 0.16 });
    this._playTone({ freq: 523.25, type: 'triangle', duration: 0.35, gain: 0.22, delay: 0.04 });
    this._playTone({ freq: 783.99, type: 'sine', duration: 0.45, gain: 0.16, delay: 0.09 });
  }

  playLaserConstruct() {
    // Golden lute/bell harmonic resonance
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this._playTone({
        freq: n,
        type: 'sine',
        duration: 0.55 - idx * 0.06,
        gain: 0.15,
        attack: 0.015,
        delay: idx * 0.045
      });
    });
    this._playTone({ freq: 196, endFreq: 587.33, type: 'triangle', duration: 0.35, gain: 0.12 });
  }

  playConveyorTick() {
    const now = performance.now ? performance.now() : Date.now();
    if (now - this._lastConveyorTime < 450) return;
    this._lastConveyorTime = now;
    this._playTone({ freq: 135, endFreq: 95, type: 'triangle', duration: 0.05, gain: 0.05, attack: 0.005 });
  }

  playConveyorReverse() {
    // Dramatic mechanical gear-shift clunk + brass reversal warning
    this._playNoise({ duration: 0.18, filterFreq: 650, gain: 0.22 });
    this._playTone({ freq: 190, endFreq: 110, type: 'sawtooth', duration: 0.25, gain: 0.2 });
    this._playTone({ freq: 311.13, endFreq: 466.16, type: 'triangle', duration: 0.28, gain: 0.22, delay: 0.12 });
    this._playTone({ freq: 622.25, type: 'sine', duration: 0.35, gain: 0.16, delay: 0.22 });
  }

  playResourceCollect() {
    this._playTone({ freq: 659.25, type: 'sine', duration: 0.16, gain: 0.18 });
    this._playTone({ freq: 987.77, type: 'triangle', duration: 0.28, gain: 0.2, delay: 0.07 });
  }

  playPageTurn() {
    this._playNoise({ duration: 0.26, filterFreq: 1700, filterType: 'bandpass', gain: 0.16 });
    this._playTone({ freq: 280, endFreq: 420, type: 'sine', duration: 0.14, gain: 0.05 });
  }

  playInkFade() {
    this._playNoise({ duration: 0.3, filterFreq: 900, filterType: 'highpass', gain: 0.12 });
    this._playTone({ freq: 293.66, endFreq: 196.0, type: 'sine', duration: 0.35, gain: 0.14 });
  }

  playInkRestore() {
    this._playTone({ freq: 440, type: 'sine', duration: 0.24, gain: 0.16 });
    this._playTone({ freq: 554.37, type: 'sine', duration: 0.28, gain: 0.15, delay: 0.06 });
    this._playTone({ freq: 659.25, type: 'triangle', duration: 0.38, gain: 0.18, delay: 0.12 });
  }

  playPuzzleComplete() {
    // Medieval Dorian fanfare
    const fanfare = [
      { f: 293.66, d: 0.25, t: 0 },
      { f: 440.0, d: 0.25, t: 0.12 },
      { f: 523.25, d: 0.25, t: 0.24 },
      { f: 587.33, d: 0.55, t: 0.36 },
      { f: 659.25, d: 0.3, t: 0.54 },
      { f: 880.0, d: 0.8, t: 0.68 }
    ];
    for (const note of fanfare) {
      this._playTone({
        freq: note.f,
        type: 'triangle',
        duration: note.d,
        gain: 0.22,
        attack: 0.015,
        delay: note.t
      });
    }
  }

  playError() {
    this._playTone({ freq: 155, endFreq: 110, type: 'sawtooth', duration: 0.18, gain: 0.15 });
  }

  startMusic() {
    if (!this.musicEnabled || this._isPlayingMusic) return;
    if (!this.ensureContext()) return;
    this._isPlayingMusic = true;

    // Gentle D-Dorian medieval harp/lute arpeggio loop
    const scale = [146.83, 220.0, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33];
    const pattern = [0, 1, 3, 5, 4, 3, 1, 2, 0, 1, 4, 7, 6, 5, 3, 1];

    const stepTick = () => {
      if (!this._isPlayingMusic || !this.musicEnabled) return;
      if (this.ctx && this.ctx.state === 'running') {
        const noteFreq = scale[pattern[this._musicStep % pattern.length]];
        this._playTone({
          freq: noteFreq,
          type: 'sine',
          duration: 1.15,
          gain: 0.14,
          attack: 0.06,
          targetGain: this.musicGain
        });
        if (this._musicStep % 8 === 0) {
          // Soft fifth drone
          this._playTone({
            freq: 146.83,
            type: 'triangle',
            duration: 2.6,
            gain: 0.09,
            attack: 0.25,
            targetGain: this.musicGain
          });
        }
        this._musicStep++;
      }
      this._musicTimer = setTimeout(stepTick, 680);
    };

    stepTick();
  }

  stopMusic() {
    this._isPlayingMusic = false;
    if (this._musicTimer) {
      clearTimeout(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
