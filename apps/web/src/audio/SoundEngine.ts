export type SoundName = 'shuffle' | 'slide' | 'place' | 'flip' | 'reveal';

/** Every sound is synthesised here, so there are no audio files or licences to manage. */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private ambience: { gain: GainNode; stop: () => void } | null = null;
  private wantAmbience = false;
  private volume = 0.6;
  private muted = false;
  private chime = 0;

  /** Must be called from a user gesture. Browsers block audio before that. */
  unlock() {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.level;
      this.master.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.syncAmbience();
  }

  configure(settings: { volume: number; muted: boolean; ambience: boolean }) {
    this.volume = settings.volume;
    this.muted = settings.muted;
    this.wantAmbience = settings.ambience;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.05);
    this.syncAmbience();
  }

  /** Leaving the table silences the room without forgetting the preference. */
  suspend() { this.ambience?.stop(); this.ambience = null; }

  private get level() { return this.muted ? 0 : this.volume; }

  private hiss(at: number, length: number, frequency: number, gain: number, q = 0.8, sweep = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(frequency * sweep, at + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + length * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(filter).connect(g).connect(this.master);
    src.start(at, Math.random() * 0.5, length + 0.05);
  }

  private tone(at: number, frequency: number, length: number, gain: number, type: OscillatorType = 'sine', to = this.master as AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(g).connect(to);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  play(name: SoundName) {
    if (!this.ctx || this.ctx.state !== 'running' || this.level === 0) return;
    const t = this.ctx.currentTime;
    if (name === 'shuffle') for (let i = 0; i < 30; i++) this.hiss(t + i * 0.026 + Math.random() * 0.006, 0.035, 2600 + Math.random() * 1500, 0.32, 1.4);
    if (name === 'slide') this.hiss(t, 0.32, 1300, 0.2, 0.7, 1.9);
    if (name === 'flip') { this.hiss(t, 0.2, 900, 0.3, 0.9, 3); this.hiss(t + 0.17, 0.04, 3600, 0.24, 1.5); }
    if (name === 'place') { this.hiss(t, 0.07, 480, 0.6, 0.8, 0.6); this.tone(t, 88, 0.14, 0.24); }
    if (name === 'reveal') {
      const root = [392, 440, 523.25, 587.33, 659.25][this.chime++ % 5]!;
      [1, 1.5, 2, 3.01].forEach((m, i) => this.tone(t + i * 0.07, root * m, 1.9 - i * 0.25, 0.11 / (i + 1)));
    }
  }

  private syncAmbience() {
    if (!this.ctx) return;
    if (!this.wantAmbience) return this.suspend();
    if (this.ambience) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    gain.connect(filter).connect(this.master);
    const nodes = [98, 146.83, 196.4, 220.6].map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.023;
      const depth = ctx.createGain();
      depth.gain.value = 0.032;
      lfo.connect(depth).connect(g.gain);
      osc.connect(g).connect(gain);
      osc.start();
      lfo.start();
      return [osc, lfo];
    }).flat();
    const scale = [392, 440, 523.25, 587.33, 783.99];
    const bell = setInterval(() => { if (ctx.state === 'running' && Math.random() < 0.6) this.tone(ctx.currentTime, scale[Math.floor(Math.random() * 5)]!, 4, 0.045, 'sine', gain); }, 3800);
    this.ambience = {
      gain,
      stop: () => {
        clearInterval(bell);
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
        nodes.forEach((n) => n.stop(ctx.currentTime + 2));
      },
    };
  }
}

export const sounds = new SoundEngine();
