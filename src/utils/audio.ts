// Procedural Web Audio API sound effects (zero external audio files needed)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume: number = 0.08,
    delay: number = 0,
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(520, 0.06, 'sine', 0.05, 0, 420);
  }

  public playRecord(): void {
    // Neutral wooden/brass confirmation tone (no right/wrong hint)
    this.tone(440, 0.1, 'triangle', 0.055, 0);
    this.tone(523.25, 0.11, 'sine', 0.04, 0.045);
  }

  public playStart(): void {
    this.tone(330, 0.14, 'triangle', 0.07, 0);
    this.tone(440, 0.14, 'triangle', 0.07, 0.09);
    this.tone(554.37, 0.22, 'triangle', 0.08, 0.18);
  }

  public playCorrect(): void {
    this.tone(523.25, 0.12, 'triangle', 0.08, 0);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.07);
    this.tone(783.99, 0.24, 'sine', 0.08, 0.14);
  }

  public playWrong(): void {
    this.tone(240, 0.16, 'sawtooth', 0.05, 0, 190);
    this.tone(185, 0.24, 'triangle', 0.06, 0.11, 145);
  }

  public playBotAlert(): void {
    // Telegraph mechanical double chirp
    this.tone(420, 0.09, 'square', 0.045, 0, 310);
    this.tone(310, 0.11, 'square', 0.045, 0.12, 220);
    this.tone(480, 0.14, 'sawtooth', 0.04, 0.26, 260);
  }

  public playBotShuffle(): void {
    this.tone(300, 0.07, 'triangle', 0.05, 0, 560);
    this.tone(540, 0.07, 'triangle', 0.05, 0.06, 280);
    this.tone(420, 0.09, 'triangle', 0.05, 0.13, 640);
  }

  public playAqBoost(): void {
    this.tone(392, 0.12, 'sine', 0.07, 0);
    this.tone(493.88, 0.12, 'sine', 0.07, 0.08);
    this.tone(587.33, 0.14, 'triangle', 0.08, 0.16);
    this.tone(783.99, 0.28, 'sine', 0.09, 0.24);
  }

  public playReflexHit(): void {
    this.tone(680, 0.08, 'sine', 0.08, 0, 920);
  }

  public playTick(): void {
    this.tone(760, 0.035, 'sine', 0.025, 0);
  }

  public playComplete(): void {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.55 : 0.16, 'triangle', 0.075, i * 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();
