export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      } catch {
        // Ignore unsupported audio contexts
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.ensure();
    return this.enabled;
  }

  tone(freq, dur, type = "square", vol = 0.06, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      o.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
    }
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  noiseBurst(dur, vol, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 700;
    src.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    src.start(t0);
  }

  sfx(name) {
    if (!this.enabled || !this.ctx) return;
    switch (name) {
      case "dig":
        this.noiseBurst(0.09, 0.16);
        this.tone(120, 0.08, "triangle", 0.05, 70);
        break;
      case "digDone":
        this.noiseBurst(0.12, 0.18);
        this.tone(392, 0.1, "square", 0.045);
        this.tone(587, 0.13, "square", 0.045, null, 0.07);
        break;
      case "fill":
        this.noiseBurst(0.08, 0.12);
        this.tone(200, 0.07, "triangle", 0.04, 130);
        break;
      case "fall":
        this.tone(880, 0.34, "sine", 0.07, 180);
        this.noiseBurst(0.15, 0.1, 0.28);
        break;
      case "bury":
        this.tone(523, 0.1, "square", 0.05);
        this.tone(659, 0.1, "square", 0.05, null, 0.09);
        this.tone(784, 0.16, "square", 0.055, null, 0.18);
        this.noiseBurst(0.2, 0.12);
        break;
      case "climb":
        this.tone(300, 0.22, "sawtooth", 0.04, 720);
        break;
      case "rescue":
        this.tone(440, 0.09, "square", 0.045);
        this.tone(440, 0.09, "square", 0.045, null, 0.12);
        break;
      case "squash":
        this.noiseBurst(0.07, 0.08);
        break;
      case "eaten":
        this.tone(660, 0.5, "sawtooth", 0.06, 110);
        this.noiseBurst(0.3, 0.14);
        this.tone(1046, 0.7, "sine", 0.045, 1568, 0.45);
        break;
      case "clear":
        [523, 659, 784, 1046].forEach((f, i) => {
          this.tone(f, 0.16, "square", 0.05, null, i * 0.13);
        });
        break;
      case "extend":
        [784, 988, 1175, 1568].forEach((f, i) => {
          this.tone(f, 0.14, "square", 0.05, null, i * 0.1);
        });
        break;
      case "warn":
        this.tone(196, 0.18, "square", 0.05);
        this.tone(196, 0.18, "square", 0.05, null, 0.24);
        break;
      case "spawn":
        this.tone(180, 0.25, "sawtooth", 0.045, 520);
        break;
      case "denied":
        this.tone(140, 0.07, "square", 0.03);
        break;
      case "gameover":
        [392, 330, 262, 196].forEach((f, i) => {
          this.tone(f, 0.3, "triangle", 0.06, null, i * 0.26);
        });
        break;
    }
  }
}
