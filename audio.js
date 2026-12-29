// Procedural Web Audio API sound effects for BrewRush: Idle Cafe
// Zero external asset files needed — crisp, instant, zero-latency feedback.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.combo = 0;
    this.lastCoinTime = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = !!val;
  }

  _tone(freq, endFreq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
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

  playTap() {
    this.unlock();
    this._tone(420, 680, 0.065, 'triangle', 0.055);
  }

  playCoin() {
    this.unlock();
    const now = performance.now();
    if (now - this.lastCoinTime < 650) {
      this.combo = Math.min(this.combo + 1, 8);
    } else {
      this.combo = 0;
    }
    this.lastCoinTime = now;
    const base = 780 + this.combo * 55;
    this._tone(base, base * 1.28, 0.11, 'sine', 0.06);
    this._tone(base * 1.5, base * 1.65, 0.12, 'triangle', 0.035, 0.045);
  }

  playUpgrade() {
    this.unlock();
    this._tone(523.25, 523.25, 0.1, 'triangle', 0.07, 0);
    this._tone(659.25, 659.25, 0.1, 'triangle', 0.07, 0.055);
    this._tone(783.99, 1046.5, 0.18, 'sine', 0.08, 0.11);
  }

  playUnlock() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, n, 0.22, 'triangle', 0.08, i * 0.065);
    });
  }

  playClick() {
    this.unlock();
    this._tone(520, 360, 0.04, 'sine', 0.04);
  }

  playBoost() {
    this.unlock();
    this._tone(380, 960, 0.24, 'triangle', 0.08, 0);
    this._tone(580, 1240, 0.28, 'sine', 0.07, 0.08);
  }

  playCityAdvance() {
    this.unlock();
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, i) => {
      this._tone(n, n * 1.01, 0.45, 'triangle', 0.075, i * 0.08);
    });
  }
}

export const sound = new SoundEngine();
