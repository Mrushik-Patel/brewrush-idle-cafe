// Procedural Web Audio API sound effects + gentle ambient cafe chord pad + haptics

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
    this.musicOn = true;
    this.hapticsOn = true;
    this.musicTimer = null;
    this.chordIndex = 0;
    this.combo = 0;
    this.lastCoinAt = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicOn && !this.musicTimer && this.ctx) {
      this._startAmbientLoop();
    }
  }

  configure({ sfx, music, haptics }) {
    if (sfx !== undefined) this.sfxOn = !!sfx;
    if (music !== undefined) {
      this.musicOn = !!music;
      if (!this.musicOn && this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      } else if (this.musicOn && this.ctx && !this.musicTimer) {
        this._startAmbientLoop();
      }
    }
    if (haptics !== undefined) this.hapticsOn = !!haptics;
  }

  haptic(ms = 12) {
    if (this.hapticsOn && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }

  _tone(freq, endFreq, duration, type = 'sine', gainVal = 0.06, delay = 0) {
    if (!this.sfxOn || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _startAmbientLoop() {
    const chords = [
      [261.63, 329.63, 392.0], // C
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [196.0, 246.94, 293.66], // G
    ];
    this.musicTimer = setInterval(() => {
      if (!this.musicOn || !this.ctx || document.hidden) return;
      const chord = chords[this.chordIndex % chords.length];
      this.chordIndex++;
      const now = this.ctx.currentTime;
      chord.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.012, now + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 3.5);
      });
    }, 3600);
  }

  playClick() {
    this.unlock();
    this._tone(520, 380, 0.045, 'sine', 0.035);
  }

  playBrew() {
    this.unlock();
    this.haptic(8);
    this._tone(320, 540, 0.08, 'triangle', 0.045);
  }

  playCash() {
    this.unlock();
    const now = performance.now();
    this.combo = now - this.lastCoinAt < 800 ? Math.min(this.combo + 1, 7) : 0;
    this.lastCoinAt = now;
    const base = 760 + this.combo * 55;
    this._tone(base, base * 1.25, 0.11, 'sine', 0.055);
    this._tone(base * 1.5, base * 1.6, 0.12, 'triangle', 0.032, 0.045);
  }

  playUpgrade() {
    this.unlock();
    this.haptic(14);
    this._tone(523.25, 523.25, 0.09, 'triangle', 0.06, 0);
    this._tone(659.25, 659.25, 0.09, 'triangle', 0.06, 0.055);
    this._tone(783.99, 1046.5, 0.16, 'sine', 0.07, 0.11);
  }

  playUnlock() {
    this.unlock();
    this.haptic(24);
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this._tone(n, n, 0.22, 'triangle', 0.07, i * 0.06);
    });
  }

  playBell() {
    this.unlock();
    this._tone(1046.5, 1046.5, 0.18, 'sine', 0.045);
  }

  playBoost() {
    this.unlock();
    this.haptic(18);
    this._tone(380, 960, 0.24, 'triangle', 0.07, 0);
    this._tone(580, 1260, 0.26, 'sine', 0.06, 0.08);
  }
}
