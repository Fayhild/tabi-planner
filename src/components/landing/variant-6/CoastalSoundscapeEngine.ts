import * as THREE from "three";

/**
 * Procedural Web Audio API calm-water & boat soundscape:
 * - Seamless equal-power crossfaded stereo noise buffers (zero loop clicks/interruptions)
 * - Whisper-soft, glassy calm water bed as if drifting on a wooden boat (wasen)
 * - Delicate, intimate water lapping (clapotis) & soft water swirls against the hull
 * - Soft, distant formant-filtered seagull (kamome) calls veiled by air absorption (daytime only)
 */
export class CoastalSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private gullDelayInput: GainNode | null = null;
  private pinkBufferL: AudioBuffer | null = null;
  private pinkBufferR: AudioBuffer | null = null;
  private brownBufferL: AudioBuffer | null = null;
  private brownBufferR: AudioBuffer | null = null;
  private lapCurve: Float32Array | null = null;
  private swirlCurve: Float32Array | null = null;
  private continuousSources: AudioBufferSourceNode[] = [];
  private continuousOscs: OscillatorNode[] = [];
  private lapTimer: number | null = null;
  private gullTimer: number | null = null;
  private isPlaying = false;
  private isNight = false;
  private volume = 0.72;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 20;
      compressor.ratio.value = 3.0;
      compressor.attack.value = 0.03;
      compressor.release.value = 0.3;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
      this.masterGain = masterGain;

      const ambienceBus = ctx.createGain();
      ambienceBus.gain.value = 1.0;
      ambienceBus.connect(compressor);
      this.ambienceBus = ambienceBus;

      this.lapCurve = this.buildAsymmetricCurve(128, 0.28, 1.4, 2.1);
      this.swirlCurve = this.buildAsymmetricCurve(160, 0.42, 1.6, 1.9);

      this.pinkBufferL = this.createSeamlessPinkNoiseBuffer(ctx, 16, 1.5);
      this.pinkBufferR = this.createSeamlessPinkNoiseBuffer(ctx, 16, 1.5);
      this.brownBufferL = this.createSeamlessBrownNoiseBuffer(ctx, 16, 1.5);
      this.brownBufferR = this.createSeamlessBrownNoiseBuffer(ctx, 16, 1.5);

      this.setupContinuousCalmWaterBed(ctx, ambienceBus);

      const delayInput = ctx.createGain();
      delayInput.gain.value = 0.24;

      const delayL = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.29;
      const delayR = ctx.createDelay(1.0);
      delayR.delayTime.value = 0.44;

      const fbL = ctx.createGain();
      fbL.gain.value = 0.24;
      const fbR = ctx.createGain();
      fbR.gain.value = 0.2;

      const damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 1150;

      const panL = ctx.createStereoPanner();
      panL.pan.value = -0.5;
      const panR = ctx.createStereoPanner();
      panR.pan.value = 0.6;

      delayInput.connect(delayL);
      delayInput.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(damp);
      damp.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);

      delayL.connect(panL);
      delayR.connect(panR);
      panL.connect(ambienceBus);
      panR.connect(ambienceBus);
      this.gullDelayInput = delayInput;
    }
    return this.ctx;
  }

  private buildAsymmetricCurve(
    samples: number,
    crestRatio: number,
    risePower: number,
    decayPower: number
  ): Float32Array {
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1);
      if (t <= crestRatio) {
        const u = t / crestRatio;
        const smooth = 0.5 * (1 - Math.cos(Math.PI * u));
        curve[i] = Math.pow(smooth, risePower);
      } else {
        const v = (t - crestRatio) / (1 - crestRatio);
        const smooth = Math.cos(Math.PI * 0.5 * v);
        curve[i] = Math.pow(Math.max(0, smooth), decayPower);
      }
    }
    curve[0] = 0;
    curve[samples - 1] = 0;
    return curve;
  }

  private createSeamlessPinkNoiseBuffer(
    ctx: AudioContext,
    seconds: number,
    fadeSeconds: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const fadeSamples = Math.floor(ctx.sampleRate * fadeSeconds);
    const total = length + fadeSamples;
    const raw = new Float32Array(total);

    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;

    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }

    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
    }
    for (let i = fadeSamples; i < length; i++) {
      out[i] = raw[i];
    }

    return buffer;
  }

  private createSeamlessBrownNoiseBuffer(
    ctx: AudioContext,
    seconds: number,
    fadeSeconds: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const fadeSamples = Math.floor(ctx.sampleRate * fadeSeconds);
    const total = length + fadeSamples;
    const raw = new Float32Array(total);

    let lastOut = 0;
    let dcPrevIn = 0;
    let dcPrevOut = 0;

    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      const dcBlocked = lastOut - dcPrevIn + 0.997 * dcPrevOut;
      dcPrevIn = lastOut;
      dcPrevOut = dcBlocked;
      raw[i] = dcBlocked * 2.4;
    }

    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
    }
    for (let i = fadeSamples; i < length; i++) {
      out[i] = raw[i];
    }

    return buffer;
  }

  private setupContinuousCalmWaterBed(
    ctx: AudioContext,
    destination: AudioNode
  ) {
    if (
      !this.brownBufferL ||
      !this.brownBufferR ||
      !this.pinkBufferL ||
      !this.pinkBufferR
    ) {
      return;
    }

    const channels: Array<{
      brown: AudioBuffer;
      pink: AudioBuffer;
      pan: number;
      lfoRateA: number;
      lfoRateB: number;
    }> = [
      {
        brown: this.brownBufferL,
        pink: this.pinkBufferL,
        pan: -0.58,
        lfoRateA: 0.09,
        lfoRateB: 0.037,
      },
      {
        brown: this.brownBufferR,
        pink: this.pinkBufferR,
        pan: 0.58,
        lfoRateA: 0.078,
        lfoRateB: 0.044,
      },
    ];

    channels.forEach((ch, idx) => {
      const panner = ctx.createStereoPanner();
      panner.pan.value = ch.pan;
      panner.connect(destination);

      const calmWaterSrc = ctx.createBufferSource();
      calmWaterSrc.buffer = ch.brown;
      calmWaterSrc.loop = true;

      const calmHighpass = ctx.createBiquadFilter();
      calmHighpass.type = "highpass";
      calmHighpass.frequency.value = 110;

      const calmLowpass = ctx.createBiquadFilter();
      calmLowpass.type = "lowpass";
      calmLowpass.frequency.value = 340;
      calmLowpass.Q.value = 0.4;

      const calmGain = ctx.createGain();
      calmGain.gain.value = 0.075;

      calmWaterSrc.connect(calmHighpass);
      calmHighpass.connect(calmLowpass);
      calmLowpass.connect(calmGain);
      calmGain.connect(panner);

      const shimmerSrc = ctx.createBufferSource();
      shimmerSrc.buffer = ch.pink;
      shimmerSrc.loop = true;

      const shimmerFilter = ctx.createBiquadFilter();
      shimmerFilter.type = "bandpass";
      shimmerFilter.frequency.value = 580;
      shimmerFilter.Q.value = 0.55;

      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.036;

      shimmerSrc.connect(shimmerFilter);
      shimmerFilter.connect(shimmerGain);
      shimmerGain.connect(panner);

      const lfoA = ctx.createOscillator();
      lfoA.type = "sine";
      lfoA.frequency.value = ch.lfoRateA;

      const lfoB = ctx.createOscillator();
      lfoB.type = "sine";
      lfoB.frequency.value = ch.lfoRateB;

      const filterMod = ctx.createGain();
      filterMod.gain.value = 85;

      const gainMod = ctx.createGain();
      gainMod.gain.value = 0.014;

      lfoA.connect(filterMod);
      lfoB.connect(filterMod);
      filterMod.connect(shimmerFilter.frequency);

      lfoA.connect(gainMod);
      gainMod.connect(shimmerGain.gain);

      const startOffset = idx * 6.1;
      calmWaterSrc.start(0, startOffset);
      shimmerSrc.start(0, (startOffset + 3.4) % 15);
      lfoA.start();
      lfoB.start();

      this.continuousSources.push(calmWaterSrc, shimmerSrc);
      this.continuousOscs.push(lfoA, lfoB);
    });
  }

  private triggerBoatLapSequence() {
    if (
      !this.isPlaying ||
      !this.ctx ||
      !this.ambienceBus ||
      !this.pinkBufferL ||
      !this.pinkBufferR ||
      !this.brownBufferL ||
      !this.lapCurve ||
      !this.swirlCurve
    ) {
      return;
    }

    const ctx = this.ctx;
    const lapCount = Math.random() < 0.38 ? 1 : Math.random() < 0.8 ? 2 : 3;
    const hullSidePan =
      (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.45);

    let offset = 0;
    for (let i = 0; i < lapCount; i++) {
      const start = ctx.currentTime + 0.04 + offset;
      const duration = 0.55 + Math.random() * 0.48;
      const peakTime = start + duration * 0.28;
      const endTime = start + duration;
      const intensity = (0.72 + Math.random() * 0.45) * (i === 0 ? 1 : 0.78);

      const panner = ctx.createStereoPanner();
      panner.pan.value = THREE.MathUtils.clamp(
        hullSidePan + (Math.random() - 0.5) * 0.18,
        -0.85,
        0.85
      );
      panner.connect(this.ambienceBus);

      const rippleSrc = ctx.createBufferSource();
      rippleSrc.buffer = i % 2 === 0 ? this.pinkBufferL : this.pinkBufferR;
      rippleSrc.loop = true;

      const liquidBandpass = ctx.createBiquadFilter();
      liquidBandpass.type = "bandpass";
      liquidBandpass.Q.value = 1.65;
      const baseCenter = 430 + Math.random() * 190;
      liquidBandpass.frequency.setValueAtTime(baseCenter * 0.78, start);
      liquidBandpass.frequency.exponentialRampToValueAtTime(
        baseCenter * 1.32,
        peakTime
      );
      liquidBandpass.frequency.exponentialRampToValueAtTime(
        baseCenter * 0.68,
        endTime
      );

      const rippleGain = ctx.createGain();
      const scaledLapCurve = new Float32Array(this.lapCurve.length);
      const peakGain = 0.046 * intensity;
      for (let k = 0; k < this.lapCurve.length; k++) {
        scaledLapCurve[k] = this.lapCurve[k] * peakGain;
      }
      rippleGain.gain.setValueAtTime(0, start);
      rippleGain.gain.setValueCurveAtTime(scaledLapCurve, start, duration);

      const hullSrc = ctx.createBufferSource();
      hullSrc.buffer = this.brownBufferL;
      hullSrc.loop = true;

      const hullResonance = ctx.createBiquadFilter();
      hullResonance.type = "bandpass";
      hullResonance.frequency.value = 165 + Math.random() * 30;
      hullResonance.Q.value = 2.2;

      const hullGain = ctx.createGain();
      const scaledHullCurve = new Float32Array(this.lapCurve.length);
      const hullPeak = 0.055 * intensity;
      for (let k = 0; k < this.lapCurve.length; k++) {
        scaledHullCurve[k] = this.lapCurve[k] * hullPeak;
      }
      hullGain.gain.setValueAtTime(0, start);
      hullGain.gain.setValueCurveAtTime(scaledHullCurve, start, duration);

      rippleSrc.connect(liquidBandpass);
      liquidBandpass.connect(rippleGain);
      rippleGain.connect(panner);

      hullSrc.connect(hullResonance);
      hullResonance.connect(hullGain);
      hullGain.connect(panner);

      const safeStop = endTime + 0.15;
      rippleSrc.start(start, Math.random() * 14);
      hullSrc.start(start, Math.random() * 14);
      rippleSrc.stop(safeStop);
      hullSrc.stop(safeStop);

      offset += duration * (0.62 + Math.random() * 0.35);
    }

    if (Math.random() < 0.35) {
      const swirlStart = ctx.currentTime + 0.15;
      const swirlDuration = 1.9 + Math.random() * 0.8;
      const swirlCrest = swirlStart + swirlDuration * 0.42;
      const swirlEnd = swirlStart + swirlDuration;

      const swirlSrc = ctx.createBufferSource();
      swirlSrc.buffer = this.pinkBufferR;
      swirlSrc.loop = true;

      const swirlFilter = ctx.createBiquadFilter();
      swirlFilter.type = "lowpass";
      swirlFilter.Q.value = 0.75;
      swirlFilter.frequency.setValueAtTime(260, swirlStart);
      swirlFilter.frequency.exponentialRampToValueAtTime(520, swirlCrest);
      swirlFilter.frequency.exponentialRampToValueAtTime(220, swirlEnd);

      const swirlGain = ctx.createGain();
      const scaledSwirl = new Float32Array(this.swirlCurve.length);
      for (let k = 0; k < this.swirlCurve.length; k++) {
        scaledSwirl[k] = this.swirlCurve[k] * 0.028;
      }
      swirlGain.gain.setValueAtTime(0, swirlStart);
      swirlGain.gain.setValueCurveAtTime(scaledSwirl, swirlStart, swirlDuration);

      const swirlPan = ctx.createStereoPanner();
      swirlPan.pan.value = -hullSidePan * 0.75;

      swirlSrc.connect(swirlFilter);
      swirlFilter.connect(swirlGain);
      swirlGain.connect(swirlPan);
      swirlPan.connect(this.ambienceBus);

      swirlSrc.start(swirlStart, Math.random() * 13);
      swirlSrc.stop(swirlEnd + 0.15);
    }
  }

  private triggerSeagullSequence() {
    if (
      !this.isPlaying ||
      this.isNight ||
      !this.ctx ||
      !this.ambienceBus ||
      !this.gullDelayInput ||
      !this.pinkBufferL
    ) {
      return;
    }

    const ctx = this.ctx;
    const callCount = Math.random() < 0.62 ? 1 : 2;
    const panValue = -0.1 + Math.random() * 0.78;
    const basePitch = 940 + Math.random() * 210;

    let offset = 0;
    for (let i = 0; i < callCount; i++) {
      const start = ctx.currentTime + 0.05 + offset;
      const isLeadNote = callCount > 1 && i === 0;
      const duration = isLeadNote
        ? 0.28 + Math.random() * 0.07
        : 0.48 + Math.random() * 0.16;

      const glottal = ctx.createOscillator();
      glottal.type = "sawtooth";

      const startFreq = basePitch * (0.82 + Math.random() * 0.06);
      const peakFreq = basePitch * (1.22 + Math.random() * 0.08);
      const midFreq = basePitch * 1.12;
      const endFreq = basePitch * (0.64 + Math.random() * 0.06);

      glottal.frequency.setValueAtTime(startFreq, start);
      glottal.frequency.exponentialRampToValueAtTime(
        peakFreq,
        start + duration * 0.22
      );
      glottal.frequency.exponentialRampToValueAtTime(
        midFreq,
        start + duration * 0.48
      );
      glottal.frequency.exponentialRampToValueAtTime(endFreq, start + duration);

      const breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this.pinkBufferL;
      breathSrc.loop = true;

      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = "bandpass";
      breathFilter.frequency.setValueAtTime(peakFreq * 1.35, start);
      breathFilter.Q.value = 3.0;

      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.22;

      breathSrc.connect(breathFilter);
      breathFilter.connect(breathGain);

      const formant1 = ctx.createBiquadFilter();
      formant1.type = "bandpass";
      formant1.frequency.setValueAtTime(1260, start);
      formant1.frequency.linearRampToValueAtTime(1380, start + duration * 0.25);
      formant1.frequency.linearRampToValueAtTime(1040, start + duration);
      formant1.Q.value = 4.4;

      const formant2 = ctx.createBiquadFilter();
      formant2.type = "bandpass";
      formant2.frequency.setValueAtTime(2150, start);
      formant2.Q.value = 5.5;

      const formant2Gain = ctx.createGain();
      formant2Gain.gain.value = 0.35;

      const distanceFilter = ctx.createBiquadFilter();
      distanceFilter.type = "lowpass";
      distanceFilter.frequency.value = 2350;
      distanceFilter.Q.value = 0.5;

      const envGain = ctx.createGain();
      const peakLevel = (0.011 + Math.random() * 0.005) * (isLeadNote ? 0.8 : 1);
      envGain.gain.setValueAtTime(0.00001, start);
      envGain.gain.linearRampToValueAtTime(peakLevel, start + duration * 0.2);
      envGain.gain.setValueAtTime(peakLevel * 0.82, start + duration * 0.52);
      envGain.gain.exponentialRampToValueAtTime(0.00001, start + duration);

      const panner = ctx.createStereoPanner();
      panner.pan.value = THREE.MathUtils.clamp(
        panValue + (Math.random() - 0.5) * 0.1,
        -0.8,
        0.8
      );

      glottal.connect(formant1);
      glottal.connect(formant2);
      breathGain.connect(formant1);

      formant1.connect(distanceFilter);
      formant2.connect(formant2Gain);
      formant2Gain.connect(distanceFilter);

      distanceFilter.connect(envGain);
      envGain.connect(panner);
      panner.connect(this.ambienceBus);
      panner.connect(this.gullDelayInput);

      glottal.start(start);
      breathSrc.start(start, Math.random() * 12);
      glottal.stop(start + duration + 0.05);
      breathSrc.stop(start + duration + 0.05);

      offset += duration + 0.18 + Math.random() * 0.1;
    }
  }

  private scheduleGullLoop() {
    if (!this.isPlaying || this.isNight) return;
    if (this.gullTimer !== null) {
      window.clearTimeout(this.gullTimer);
    }

    const scheduleNextGull = () => {
      if (!this.isPlaying || this.isNight) return;
      const nextDelay = 9500 + Math.random() * 9500;
      this.gullTimer = window.setTimeout(() => {
        this.triggerSeagullSequence();
        scheduleNextGull();
      }, nextDelay);
    };

    this.gullTimer = window.setTimeout(() => {
      this.triggerSeagullSequence();
      scheduleNextGull();
    }, 3200);
  }

  private scheduleLoops() {
    this.clearTimers();

    this.triggerBoatLapSequence();

    if (!this.isNight) {
      this.scheduleGullLoop();
    }

    const scheduleNextLap = () => {
      if (!this.isPlaying) return;
      const nextDelay = 2600 + Math.random() * 2800;
      this.lapTimer = window.setTimeout(() => {
        this.triggerBoatLapSequence();
        scheduleNextLap();
      }, nextDelay);
    };

    scheduleNextLap();
  }

  private clearTimers() {
    if (this.lapTimer !== null) {
      window.clearTimeout(this.lapTimer);
      this.lapTimer = null;
    }
    if (this.gullTimer !== null) {
      window.clearTimeout(this.gullTimer);
      this.gullTimer = null;
    }
  }

  public setNightMode(night: boolean) {
    const wasNight = this.isNight;
    this.isNight = night;
    if (night) {
      if (this.gullTimer !== null) {
        window.clearTimeout(this.gullTimer);
        this.gullTimer = null;
      }
    } else if (wasNight && this.isPlaying) {
      this.scheduleGullLoop();
    }
  }

  public async enable() {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    this.isPlaying = true;
    if (this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 1.2);
    }
    this.scheduleLoops();
  }

  public disable() {
    this.isPlaying = false;
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    }
  }

  public setVolume(nextVolume: number) {
    this.volume = THREE.MathUtils.clamp(nextVolume, 0, 1);
    if (this.isPlaying && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.volume),
        now,
        0.08
      );
    }
  }

  public dispose() {
    this.isPlaying = false;
    this.clearTimers();
    this.continuousSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.continuousOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.continuousSources = [];
    this.continuousOscs = [];
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close();
    }
    this.ctx = null;
    this.masterGain = null;
  }
}
