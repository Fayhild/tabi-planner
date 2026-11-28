// Synthétiseur d'ambiance sonore japonaise (Web Audio API, zéro dépendance externe)

export class JapaneseSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private waterNode: AudioNode | null = null;
  private cicadaOscillators: OscillatorNode[] = [];
  private cicadaGain: GainNode | null = null;
  private cicadaInterval: number | null = null;
  private furinInterval: number | null = null;
  private isRunning = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Claquement sec et boisé du Shishi-odoshi (鹿威し - "Kakon")
   */
  public playShishiOdoshiHit(): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;

    // Résonance principale du tube de bambou creux
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(345, now);
    osc1.frequency.exponentialRampToValueAtTime(295, now + 0.14);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(685, now);
    osc2.frequency.exponentialRampToValueAtTime(590, now + 0.09);

    filter.type = "bandpass";
    filter.frequency.value = 520;
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  }

  /**
   * Tintement cristallin du Fūrin (風鈴 - clochette en verre Edo)
   */
  public playFurinChime(): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    const partials = [2380, 3590, 5140];

    partials.forEach((freq, idx) => {
      if (!this.masterGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Légère variation naturelle à chaque coup de vent
      const detune = (Math.random() - 0.5) * 28;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq + detune, now);

      const peak = idx === 0 ? 0.14 : idx === 1 ? 0.07 : 0.035;
      const duration = idx === 0 ? 1.9 : idx === 1 ? 1.2 : 0.7;

      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  /**
   * Démarre l'ambiance continue (filet d'eau, cigales lointaines, brise sur le fūrin)
   */
  public start(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    this.isRunning = true;

    // 1. Filet d'eau continu du bassin et du bambou (bruit filtré doux)
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = output[i];
      output[i] *= 2.2;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "bandpass";
    waterFilter.frequency.value = 950;
    waterFilter.Q.value = 0.9;

    const waterGain = ctx.createGain();
    waterGain.gain.value = 0.09;

    whiteNoise.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this.masterGain);
    whiteNoise.start();
    this.waterNode = whiteNoise;

    // 2. Chant lointain des cigales (蝉 / Higurashi)
    const cicadaFilter = ctx.createBiquadFilter();
    cicadaFilter.type = "bandpass";
    cicadaFilter.frequency.value = 4150;
    cicadaFilter.Q.value = 4.5;

    const cGain = ctx.createGain();
    cGain.gain.value = 0.008;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscB.type = "sine";
    oscA.frequency.value = 4120;
    oscB.frequency.value = 4195;

    oscA.connect(cicadaFilter);
    oscB.connect(cicadaFilter);
    cicadaFilter.connect(cGain);
    cGain.connect(this.masterGain);

    oscA.start();
    oscB.start();

    this.cicadaOscillators = [oscA, oscB];
    this.cicadaGain = cGain;

    // Modulation lente de l'intensité des cigales
    this.cicadaInterval = window.setInterval(() => {
      if (!this.ctx || !this.cicadaGain || !this.isRunning) return;
      const t = this.ctx.currentTime;
      const target = 0.006 + Math.random() * 0.016;
      this.cicadaGain.gain.cancelScheduledValues(t);
      this.cicadaGain.gain.linearRampToValueAtTime(target, t + 2.2);
    }, 3200);

    // 3. Brise ponctuelle animant le fūrin
    this.playFurinChime();
    this.furinInterval = window.setInterval(() => {
      if (!this.isRunning) return;
      if (Math.random() > 0.35) {
        this.playFurinChime();
      }
    }, 6800);
  }

  public stop(): void {
    this.isRunning = false;

    if (this.cicadaInterval !== null) {
      clearInterval(this.cicadaInterval);
      this.cicadaInterval = null;
    }
    if (this.furinInterval !== null) {
      clearInterval(this.furinInterval);
      this.furinInterval = null;
    }

    if (this.waterNode && "stop" in this.waterNode) {
      try {
        (this.waterNode as AudioBufferSourceNode).stop();
      } catch {
        // Ignorer si déjà arrêté
      }
      this.waterNode = null;
    }

    this.cicadaOscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignorer si déjà arrêté
      }
    });
    this.cicadaOscillators = [];
    this.cicadaGain = null;
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}