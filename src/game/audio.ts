// Tiny chiptune synth: every sound is generated with WebAudio.
export type Sfx = "shoot" | "hit" | "boom" | "hurt" | "power" | "bomb" | "level" | "boss" | "over";

export class Audio8 {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  muted = false;

  /** Must be called from a user gesture. */
  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  private tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, at?: number) {
    if (!this.ctx || !this.master) return;
    const t = at ?? this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private hat(at: number, vol = 0.05) {
    if (!this.ctx || !this.master || !this.noise) return;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = "highpass";
    f.frequency.value = 6000;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    s.connect(f).connect(g).connect(this.master);
    s.start(at);
    s.stop(at + 0.06);
  }

  private crunch(dur: number, vol: number, freq: number) {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = "lowpass";
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(80, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur);
  }

  play(name: Sfx) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const arp = (notes: number[], gap: number) =>
      notes.forEach((n, i) => this.tone("square", n, n, gap * 1.6, 0.2, t + i * gap));
    switch (name) {
      case "shoot":
        this.tone("square", 980, 180, 0.08, 0.09);
        this.tone("sawtooth", 1400, 300, 0.05, 0.04);
        break;
      case "hit": this.tone("square", 300, 120, 0.06, 0.15); break;
      case "boom":
        this.crunch(0.5, 0.65, 3000);
        this.tone("triangle", 180, 35, 0.35, 0.45);
        this.tone("sawtooth", 90, 30, 0.4, 0.25);
        break;
      case "hurt": this.crunch(0.3, 0.5, 900); this.tone("sawtooth", 220, 55, 0.35, 0.3); break;
      case "bomb": this.crunch(1.1, 0.9, 5000); this.tone("sawtooth", 500, 30, 0.9, 0.3); break;
      case "power": arp([523, 659, 784, 1047], 0.06); break;
      case "level": arp([392, 523, 659, 784, 659, 1047], 0.09); break;
      case "boss":
        this.tone("sawtooth", 110, 55, 0.7, 0.35);
        this.tone("sawtooth", 165, 82, 0.7, 0.25);
        arp([220, 233, 247, 262, 247, 233, 220], 0.11);
        break;
      case "over": arp([392, 330, 262, 196, 131], 0.18); break;
    }
  }

  startMusic() {
    this.stopMusic();
    if (!this.ctx) return;
    // 32-step A-minor loop: driving bass, singable lead, fifth harmony, hats + kick
    const bass = [
      55, 0, 55, 55, 0, 55, 0, 110, 43.65, 0, 43.65, 43.65, 0, 43.65, 0, 87.3,
      65.4, 0, 65.4, 65.4, 0, 65.4, 0, 130.8, 49, 0, 49, 49, 0, 49, 0, 98,
    ];
    const lead = [
      440, 0, 523, 659, 0, 587, 523, 0, 440, 0, 392, 440, 523, 0, 659, 784,
      880, 0, 784, 659, 587, 0, 523, 587, 659, 0, 587, 523, 440, 0, 392, 0,
    ];
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => {
      if (!this.ctx) return;
      if (this.nextTime < this.ctx.currentTime) this.nextTime = this.ctx.currentTime;
      while (this.nextTime < this.ctx.currentTime + 0.15) {
        const i = this.step % 32;
        if (bass[i]) this.tone("triangle", bass[i], bass[i], 0.12, 0.24, this.nextTime);
        if (lead[i]) {
          this.tone("square", lead[i], lead[i], 0.11, 0.055, this.nextTime);
          if (i % 4 === 2) this.tone("square", lead[i] * 1.5, lead[i] * 1.5, 0.09, 0.025, this.nextTime);
        }
        if (i % 2 === 1) this.hat(this.nextTime, 0.04);
        if (i % 8 === 0) this.tone("sine", 120, 40, 0.12, 0.28, this.nextTime);
        this.step++;
        this.nextTime += 0.14;
      }
    }, 40);
  }

  stopMusic() {
    window.clearInterval(this.timer);
  }

  dispose() {
    this.stopMusic();
    void this.ctx?.close();
    this.ctx = null;
  }
}
