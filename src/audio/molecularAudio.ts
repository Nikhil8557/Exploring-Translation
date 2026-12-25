class MolecularAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.06, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNucleotideSnap(index = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99]; // C5 D5 E5 G5
    this.playTone(scale[index % scale.length], 0.14, 'sine', 0.035);
  }

  public playSpliceExcise() {
    this.playTone(440, 0.18, 'triangle', 0.045, 0);
    this.playTone(659.25, 0.24, 'sine', 0.05, 0.09);
  }

  public playMatchSuccess() {
    this.playTone(523.25, 0.2, 'sine', 0.055, 0);
    this.playTone(659.25, 0.22, 'sine', 0.055, 0.07);
    this.playTone(783.99, 0.32, 'sine', 0.05, 0.14);
  }

  public playMatchReject() {
    this.playTone(220, 0.16, 'triangle', 0.05, 0);
    this.playTone(185, 0.2, 'triangle', 0.04, 0.08);
  }

  public playMutateClick() {
    this.playTone(740, 0.09, 'sine', 0.04, 0);
  }

  public playProteinFolded() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.5, 'sine', 0.045, idx * 0.08);
    });
  }
}

export const molecularAudio = new MolecularAudioEngine();
