// 纯 WebAudio 合成：铃铛音色的《Jingle Bells》+ 烟花 / 许愿音效，无需任何音频文件
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25 };
const A = [
  ["E4",1],["E4",1],["E4",2],["E4",1],["E4",1],["E4",2],["E4",1],["G4",1],["C4",1.5],["D4",.5],["E4",4],
  ["F4",1],["F4",1],["F4",1.5],["F4",.5],["F4",1],["E4",1],["E4",1],["E4",.5],["E4",.5],["E4",1],["D4",1],["D4",1],["E4",1],["D4",2],["G4",2],
];
const B = [
  ["E4",1],["E4",1],["E4",2],["E4",1],["E4",1],["E4",2],["E4",1],["G4",1],["C4",1.5],["D4",.5],["E4",4],
  ["F4",1],["F4",1],["F4",1.5],["F4",.5],["F4",1],["E4",1],["E4",1],["E4",.5],["E4",.5],["G4",1],["G4",1],["F4",1],["D4",1],["C4",4],
];
const MELODY = [...A, ...B];
const BASS = ["C","C","C","C","F","C","G","G","C","C","C","C","F","C","G","C"];
const CHORD = { C: [130.81, 164.81, 196.0], F: [174.61, 220.0, 261.63], G: [196.0, 246.94, 293.66] };
const BPM = 150, BEAT = 60 / BPM;

export class Audio {
  constructor() { this.ctx = null; this.playing = false; this.timer = null; }

  _init() {
    if (this.ctx) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    // 简易混响：反馈延迟
    this.verb = ctx.createGain(); this.verb.gain.value = 0.28;
    const d = ctx.createDelay(); d.delayTime.value = 0.23;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
    this.verb.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0;
    this.musicBus.connect(this.master); this.musicBus.connect(this.verb);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.8;
    this.sfxBus.connect(this.master); this.sfxBus.connect(this.verb);
    // 白噪声缓冲（烟花用）
    const len = ctx.sampleRate * 1.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    this.noise = buf;
  }
  resume() { this._init(); if (this.ctx.state === "suspended") this.ctx.resume(); }

  _bell(freq, t, dur = 1.4, vol = 0.22, bus = this.musicBus) {
    const ctx = this.ctx;
    [[1, 1], [2.01, 0.35], [3.98, 0.12], [5.4, 0.05]].forEach(([m, g]) => {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.type = "sine"; o.frequency.value = freq * m;
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(vol * g, t + 0.008);
      v.gain.exponentialRampToValueAtTime(0.0001, t + dur / (m * 0.6 + 0.4));
      o.connect(v).connect(bus); o.start(t); o.stop(t + dur + 0.1);
    });
  }
  _pad(freqs, t, dur) {
    const ctx = this.ctx;
    freqs.forEach(f => {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(0.035, t + 0.25);
      v.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(v).connect(this.musicBus); o.start(t); o.stop(t + dur + 0.05);
    });
    const b = ctx.createOscillator(), bv = ctx.createGain();
    b.type = "sine"; b.frequency.value = freqs[0] / 2;
    bv.gain.setValueAtTime(0.12, t); bv.gain.exponentialRampToValueAtTime(0.001, t + BEAT * 1.8);
    b.connect(bv).connect(this.musicBus); b.start(t); b.stop(t + BEAT * 2);
  }

  startMusic() {
    this.resume();
    if (this.playing) return;
    this.playing = true;
    const ctx = this.ctx;
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    let idx = 0, beatPos = 0, next = ctx.currentTime + 0.15;
    const loopBeats = MELODY.reduce((s, n) => s + n[1], 0);
    const tick = () => {
      while (next < ctx.currentTime + 0.4) {
        const [n, beats] = MELODY[idx];
        if (beatPos % 4 === 0) {
          const bar = Math.floor(beatPos / 4) % BASS.length;
          this._pad(CHORD[BASS[bar]], next, BEAT * 4);
        }
        this._bell(NOTE[n] * 2, next, 1.2 + beats * 0.3, 0.16);
        // 偶尔加一点高八度闪光
        if (Math.random() < 0.18) this._bell(NOTE[n] * 4, next + 0.02, 0.6, 0.03);
        next += beats * BEAT; beatPos += beats; idx++;
        if (idx >= MELODY.length) { idx = 0; beatPos = 0; next += BEAT * 2; }
      }
    };
    tick();
    this.timer = setInterval(tick, 90);
    void loopBeats;
  }
  stopMusic() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
  }

  pop(intensity = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = "lowpass"; bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(200, t + 0.6);
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.5 * intensity, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    src.connect(bp).connect(v).connect(this.sfxBus); src.start(t); src.stop(t + 0.9);
    // 噼啪声
    for (let i = 0; i < 6; i++) {
      const tt = t + 0.15 + Math.random() * 0.6;
      const s = ctx.createBufferSource(); s.buffer = this.noise;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3000;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.12 * intensity, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.05);
      s.connect(hp).connect(g).connect(this.sfxBus); s.start(tt, Math.random()); s.stop(tt + 0.06);
    }
  }
  chime() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [NOTE.C5, NOTE.E4 * 2, NOTE.G4 * 2, NOTE.C5 * 2].forEach((f, i) => this._bell(f, t + i * 0.09, 1.6, 0.12, this.sfxBus));
  }
  whoosh() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 2;
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 0.7);
    const v = ctx.createGain(); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.18, t + 0.3); v.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    src.connect(bp).connect(v).connect(this.sfxBus); src.start(t); src.stop(t + 0.85);
  }
}
