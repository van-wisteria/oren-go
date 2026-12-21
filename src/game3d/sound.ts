export type MusicMode = 'lobby' | 'battle' | 'boss' | 'fever' | 'off';

class Sound3DEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  public musicEnabled = true;

  private xpCombo = 0;
  private lastXpTime = 0;

  // Dynamic Procedural BGM Sequencer
  private musicMode: MusicMode = 'lobby';
  private stepIdx = 0;
  private seqTimer: number | null = null;

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.buildNoiseBuffer(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && this.musicEnabled && this.seqTimer === null && this.musicMode !== 'off') {
      this.startSequencer();
    }
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext) {
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public unlockAndStartMusic() {
    this.ensure();
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopSequencer();
    } else if (this.musicEnabled && this.musicMode !== 'off') {
      this.ensure();
      this.startSequencer();
    }
  }

  public setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.stepIdx = 0;
    if (mode === 'off' || this.muted || !this.musicEnabled) {
      this.stopSequencer();
      return;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.startSequencer();
    }
  }

  private stopSequencer() {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private startSequencer() {
    this.stopSequencer();
    const stepMs =
      this.musicMode === 'fever'
        ? 110
        : this.musicMode === 'boss'
        ? 135
        : this.musicMode === 'battle'
        ? 150
        : 280; // cozy relaxed lobby tempo

    this.seqTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      this.playMusicStep(this.stepIdx++);
    }, stepMs);
  }

  private playMusicStep(step: number) {
    if (!this.ctx) return;
    const s = step % 16;

    if (this.musicMode === 'lobby') {
      // Cozy Animal-Crossing / Golden Hour Marimba + Warm Bass Pluck
      const bassNotes = [130.81, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0, 196.0, 0, 146.83, 0];
      const marimba = [523.25, 0, 659.25, 587.33, 0, 523.25, 440.0, 0, 493.88, 0, 587.33, 659.25, 783.99, 0, 659.25, 0];
      const b = bassNotes[s];
      const m = marimba[s];
      if (b) this.tone(b, b * 0.99, 0.36, 'triangle', 0.036);
      if (m) this.tone(m, m * 1.003, 0.22, 'sine', 0.026);
      return;
    }

    if (this.musicMode === 'battle') {
      // Bouncy Upbeat Arcade Groove
      const bass = [130.81, 0, 130.81, 196.0, 146.83, 0, 146.83, 220.0, 164.81, 0, 164.81, 246.94, 174.61, 0, 196.0, 146.83];
      const lead = [523.25, 659.25, 0, 783.99, 659.25, 0, 587.33, 523.25, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 587.33, 0];
      if (bass[s]) this.tone(bass[s], bass[s], 0.12, 'triangle', 0.042);
      if (lead[s]) this.tone(lead[s], lead[s] * 1.01, 0.11, 'sine', 0.028);
      if (s % 4 === 0) this.kick(0.055);
      if (s % 4 === 2) this.hihat(0.022);
      return;
    }

    if (this.musicMode === 'boss') {
      // Energetic Minor-Key Vacuum Boss Showdown
      const bass = [110, 110, 0, 130.81, 146.83, 0, 130.81, 123.47, 110, 110, 0, 164.81, 155.56, 146.83, 130.81, 98];
      const lead = [440, 0, 523.25, 493.88, 440, 0, 659.25, 0, 587.33, 523.25, 493.88, 440, 392, 440, 523.25, 0];
      if (bass[s]) this.tone(bass[s], bass[s] * 0.98, 0.12, 'sawtooth', 0.032);
      if (lead[s]) this.tone(lead[s], lead[s], 0.11, 'triangle', 0.034);
      if (s % 2 === 0) this.kick(0.065);
      if (s % 2 === 1) this.hihat(0.026);
      return;
    }

    if (this.musicMode === 'fever') {
      // HYPER ZOOMIES Bright Octave-Jumping Rainbow Theme!
      const notes = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1174.66, 1046.5];
      const n = notes[s % notes.length];
      this.tone(n, n * 1.015, 0.09, 'triangle', 0.036);
      if (s % 2 === 0) this.tone(n * 0.25, n * 0.25, 0.09, 'triangle', 0.044);
      if (s % 2 === 0) this.kick(0.06);
      if (s % 2 === 1) this.hihat(0.028);
    }
  }

  private kick(vol = 0.06) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private hihat(vol = 0.025) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.05);
  }

  private noiseBurst(dur: number, cutoff: number, type: BiquadFilterType, vol: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private tone(
    f1: number,
    f2: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.08,
    delay = 0
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Formant-filtered natural cute "mrrp-meow~"
  meow(pitch = 1) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(480 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(790 * pitch, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(510 * pitch, now + 0.25);

    filter.type = 'bandpass';
    filter.Q.value = 4.2;
    filter.frequency.setValueAtTime(1100 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(1950 * pitch, now + 0.1);
    filter.frequency.exponentialRampToValueAtTime(980 * pitch, now + 0.25);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  // Warm cozy feline purring rumble when petted in Lobby!
  purr() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(78, now);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(0.035, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.56);
    osc.stop(now + 0.56);
  }

  roll() {
    this.noiseBurst(0.18, 1600, 'bandpass', 0.08);
    this.tone(250, 680, 0.12, 'sine', 0.08, 0);
    this.tone(540, 240, 0.14, 'triangle', 0.06, 0.07);
  }

  spit() {
    this.tone(520, 840, 0.05, 'triangle', 0.038);
  }

  bonk() {
    this.tone(240, 92, 0.075, 'triangle', 0.072);
    this.noiseBurst(0.04, 900, 'lowpass', 0.04);
  }

  pop() {
    this.tone(390, 740, 0.065, 'sine', 0.065);
  }

  boxSlam() {
    this.tone(150, 44, 0.2, 'triangle', 0.12);
    this.noiseBurst(0.16, 650, 'lowpass', 0.09);
  }

  zap() {
    this.noiseBurst(0.08, 3400, 'bandpass', 0.07);
    this.tone(1180, 340, 0.09, 'sawtooth', 0.055);
  }

  crateBreak() {
    this.noiseBurst(0.11, 1400, 'bandpass', 0.085);
    [587.33, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.04, 0.13, 'sine', 0.075, i * 0.045);
    });
  }

  zoomiesStart() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.16, 'triangle', 0.09, i * 0.045);
    });
  }

  hurt() {
    this.tone(240, 110, 0.13, 'sawtooth', 0.075);
    this.noiseBurst(0.08, 500, 'lowpass', 0.05);
  }

  xpDing() {
    const now = performance.now();
    if (now - this.lastXpTime < 650) {
      this.xpCombo = Math.min(12, this.xpCombo + 1);
    } else {
      this.xpCombo = 0;
    }
    this.lastXpTime = now;
    const base = 640 * Math.pow(1.06, this.xpCombo);
    this.tone(base, base * 1.15, 0.075, 'sine', 0.062);
  }

  coin() {
    this.tone(940, 1320, 0.07, 'sine', 0.07, 0);
    this.tone(1320, 1580, 0.09, 'sine', 0.06, 0.05);
  }

  levelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.tone(n, n * 1.02, 0.17, 'triangle', 0.095, i * 0.065);
    });
  }

  bossAlarm() {
    this.tone(210, 140, 0.2, 'sawtooth', 0.085, 0);
    this.tone(210, 140, 0.2, 'sawtooth', 0.085, 0.24);
  }

  gachaReveal(rare: boolean) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [440, 554, 659];
    notes.forEach((n, i) => this.tone(n, n * 1.02, 0.16, 'triangle', 0.085, i * 0.06));
  }

  victory() {
    [523, 659, 784, 1046].forEach((n, i) => this.tone(n, n, 0.18, 'triangle', 0.09, i * 0.09));
  }

  defeat() {
    [330, 294, 247, 196].forEach((n, i) => this.tone(n, n * 0.95, 0.18, 'sawtooth', 0.06, i * 0.11));
  }
}

export const sound3D = new Sound3DEngine();
