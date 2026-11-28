// Synthétiseur d'ambiance sonore japonaise (Web Audio API, zéro dépendance externe)

export class JapaneseSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private waterNode: AudioBufferSourceNode | null = null;
  private cicadaOscillators: OscillatorNode[] = [];
  private cicadaGain: GainNode | null = null;
  private cicadaInterval: number | null = null;
  private furinInterval: number | null = null;
  private isRunning = false;
  private isNight = false;
  private volume = 0.28;
  private onFurinGust?: () => void;

  constructor(options?: { onFurinGust?: () => void }) {
    this.onFurinGust = options?.onFurinGust;
  }

  public setOnFurinGust(callback?: () => void): void {
    this.onFurinGust = callback;
  }

  public setNightMode(night: boolean): void {
    this.isNight = night;
    if (this.ctx && this.cicadaGain && this.isRunning) {
      const t = this.ctx.currentTime;
      const target = night ? 0.0025 : 0.01;
      this.cicadaGain.gain.cancelScheduledValues(t);
      this.cicadaGain.gain.linearRampToValueAtTime(target, t + 1.4);
    }
  }

  public setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    if (this.ctx && this.masterGain) {
      const t = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(t);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, t + 0.05);
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Claquement sec et boisé du Shishi-odoshi (鹿威し - "Kakon")
   */
  public playShishiOdoshiHit(): void {
    // ... le reste du fichier est inchangé
    if (!this.isRunning) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;

    // 1. Impact sec initial bambou contre pierre ("Ka-")
    const clickLen = Math.floor(ctx.sampleRate * 0.022);
    const clickBuffer = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuffer.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      const env = Math.pow(1 - i / clickLen, 2.4);
      clickData[i] = (Math.random() * 2 - 1) * env;
    }

    const clickSource = ctx.createBufferSource();
    clickSource.buffer = clickBuffer;

    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "bandpass";
    clickFilter.frequency.value = 1450;
    clickFilter.Q.value = 2.1;

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.32, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    clickSource.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickSource.start(now);

    // 2. Résonance principale du tube de bambou creux ("-kon")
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
    gain.gain.linearRampToValueAtTime(0.46, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.27);
    osc2.stop(now + 0.27);
  }

  /**
   * Tintement cristallin du Fūrin (風鈴 - clochette en verre Edo)
   * @param force Permet de jouer le tintement lors d'un clic direct même si l'ambiance continue est coupée
   */
  public playFurinChime(force = false): void {
    if (!this.isRunning && !force) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    this.onFurinGust?.();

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

      const peak = idx === 0 ? 0.16 : idx === 1 ? 0.08 : 0.04;
      const duration = idx === 0 ? 2.1 : idx === 1 ? 1.35 : 0.8;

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
    cGain.gain.value = this.isNight ? 0.0025 : 0.008;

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
      const base = this.isNight ? 0.0018 : 0.006;
      const spread = this.isNight ? 0.003 : 0.016;
      const target = base + Math.random() * spread;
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

    if (this.waterNode) {
      try {
        this.waterNode.stop();
        this.waterNode.disconnect();
      } catch {
        // Ignorer si déjà arrêté
      }
      this.waterNode = null;
    }

    this.cicadaOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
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