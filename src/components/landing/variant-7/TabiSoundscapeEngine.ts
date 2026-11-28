import * as THREE from "three";
import { CROSSING_CENTER_X, TRAIN_START_X, clamp } from "./sceneMath";

// ============================================================================
// MOTEUR AUDIO PROCÉDURAL (100% Web Audio API, sans fichiers externes)
// ============================================================================

export class TabiSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private ambienceBus: GainNode | null = null;
  private gullDelayInput: GainNode | null = null;
  private gullDelayNode: DelayNode | null = null;
  private gullDelayFeedback: GainNode | null = null;
  private gullDelayFilter: BiquadFilterNode | null = null;
  private pinkBufferL: AudioBuffer | null = null;

  private bellBus: GainNode | null = null;
  private bellHornFilter: BiquadFilterNode | null = null;
  private bellHighPass: BiquadFilterNode | null = null;

  private seaSource: AudioBufferSourceNode | null = null;
  private seaFilter: BiquadFilterNode | null = null;
  private seaLfo: OscillatorNode | null = null;
  private seaLfoGain: GainNode | null = null;

  private trainNoiseSource: AudioBufferSourceNode | null = null;
  private trainSubRumbleFilter: BiquadFilterNode | null = null;
  private trainSubRumbleGain: GainNode | null = null;
  private trainRailFilter: BiquadFilterNode | null = null;
  private trainRollGain: GainNode | null = null;
  private trainAirFilter: BiquadFilterNode | null = null;
  private trainAirGain: GainNode | null = null;
  private trainMotorOsc1: OscillatorNode | null = null;
  private trainMotorOsc2: OscillatorNode | null = null;
  private trainMotorOsc3: OscillatorNode | null = null;
  private trainMotorGain: GainNode | null = null;
  private trainMasterGain: GainNode | null = null;
  private trainPanner: StereoPannerNode | null = null;

  private isPlaying = false;
  private isDisposed = false;
  private isNight = false;
  private currentVolume = 0.75;
  private lastJointIndex = -1;
  private seagullTimerId: number | null = null;

  public setNightMode(night: boolean): void {
    this.isNight = night;
    if (night) {
      this.stopSeagullScheduler();
    } else if (this.isPlaying && !this.isDisposed) {
      this.startSeagullScheduler();
    }
  }

  public setVolume(volume: number): void {
    this.currentVolume = clamp(volume, 0.05, 1);
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const targetGain = this.currentVolume * 0.5;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.04);
  }

  public async setEnabled(enable: boolean, volume?: number): Promise<boolean> {
    if (this.isDisposed) return false;
    if (typeof volume === "number") {
      this.currentVolume = clamp(volume, 0.05, 1);
    }

    if (enable) {
      if (!this.ctx) {
        this.initGraph();
      }
      if (!this.ctx || !this.masterGain) return false;

      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const targetGain = this.currentVolume * 0.5;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.4);
      this.isPlaying = true;
      if (!this.isNight) {
        this.startSeagullScheduler();
      }
      return true;
    } else {
      this.isPlaying = false;
      this.stopSeagullScheduler();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(this.masterGain.gain.value, 0.0001),
          now
        );
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      }
      return false;
    }
  }

  private startSeagullScheduler(): void {
    this.stopSeagullScheduler();
    if (!this.isPlaying || this.isDisposed || this.isNight) return;

    const scheduleNext = (delayMs: number) => {
      this.seagullTimerId = window.setTimeout(() => {
        if (!this.isPlaying || this.isDisposed || this.isNight) return;
        this.triggerSeagullSequence();
        scheduleNext(6800 + Math.random() * 6400);
      }, delayMs);
    };

    scheduleNext(1400 + Math.random() * 1400);
  }

  private stopSeagullScheduler(): void {
    if (this.seagullTimerId !== null) {
      window.clearTimeout(this.seagullTimerId);
      this.seagullTimerId = null;
    }
  }

  private initGraph(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.18;
    compressor.connect(ctx.destination);
    this.compressor = compressor;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(compressor);
    this.masterGain = master;

    const ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 1.0;
    ambienceBus.connect(master);
    this.ambienceBus = ambienceBus;

    const gullDelayInput = ctx.createGain();
    gullDelayInput.gain.value = 0.28;

    const gullDelayNode = ctx.createDelay(1.0);
    gullDelayNode.delayTime.value = 0.29;

    const gullDelayFilter = ctx.createBiquadFilter();
    gullDelayFilter.type = "lowpass";
    gullDelayFilter.frequency.value = 1750;

    const gullDelayFeedback = ctx.createGain();
    gullDelayFeedback.gain.value = 0.26;

    gullDelayInput.connect(gullDelayNode);
    gullDelayNode.connect(gullDelayFilter);
    gullDelayFilter.connect(ambienceBus);
    gullDelayFilter.connect(gullDelayFeedback);
    gullDelayFeedback.connect(gullDelayNode);

    this.gullDelayInput = gullDelayInput;
    this.gullDelayNode = gullDelayNode;
    this.gullDelayFeedback = gullDelayFeedback;
    this.gullDelayFilter = gullDelayFilter;

    const bellBus = ctx.createGain();
    bellBus.gain.value = 0.78;

    const bellHighPass = ctx.createBiquadFilter();
    bellHighPass.type = "highpass";
    bellHighPass.frequency.value = 320;
    bellHighPass.Q.value = 0.7;

    const bellHornFilter = ctx.createBiquadFilter();
    bellHornFilter.type = "peaking";
    bellHornFilter.frequency.value = 980;
    bellHornFilter.Q.value = 1.15;
    bellHornFilter.gain.value = 5.5;

    bellBus.connect(bellHighPass);
    bellHighPass.connect(bellHornFilter);
    bellHornFilter.connect(master);

    this.bellBus = bellBus;
    this.bellHighPass = bellHighPass;
    this.bellHornFilter = bellHornFilter;

    const bufferLength = ctx.sampleRate * 16;
    const pinkBuffer = ctx.createBuffer(2, bufferLength, ctx.sampleRate);
    const pinkBufferL = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const monoData = pinkBufferL.getChannelData(0);

    for (let ch = 0; ch < 2; ch++) {
      const data = pinkBuffer.getChannelData(ch);
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < bufferLength; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
        data[i] = sample;
        if (ch === 0) {
          monoData[i] = sample * 14.0;
        }
        b6 = white * 0.115926;
      }
    }
    this.pinkBufferL = pinkBufferL;

    const seaSource = ctx.createBufferSource();
    seaSource.buffer = pinkBuffer;
    seaSource.loop = true;

    const seaFilter = ctx.createBiquadFilter();
    seaFilter.type = "lowpass";
    seaFilter.frequency.value = 320;
    seaFilter.Q.value = 0.6;

    const seaGain = ctx.createGain();
    seaGain.gain.value = 0.15;

    const seaLfo = ctx.createOscillator();
    seaLfo.type = "sine";
    seaLfo.frequency.value = 0.11;
    const seaLfoGain = ctx.createGain();
    seaLfoGain.gain.value = 115;

    seaLfo.connect(seaLfoGain);
    seaLfoGain.connect(seaFilter.frequency);

    seaSource.connect(seaFilter);
    seaFilter.connect(seaGain);
    seaGain.connect(ambienceBus);

    seaSource.start();
    seaLfo.start();

    this.seaSource = seaSource;
    this.seaFilter = seaFilter;
    this.seaLfo = seaLfo;
    this.seaLfoGain = seaLfoGain;

    const trainNoise = ctx.createBufferSource();
    trainNoise.buffer = pinkBuffer;
    trainNoise.loop = true;

    const trainSubRumbleFilter = ctx.createBiquadFilter();
    trainSubRumbleFilter.type = "lowpass";
    trainSubRumbleFilter.frequency.value = 125;
    trainSubRumbleFilter.Q.value = 0.9;

    const trainSubRumbleGain = ctx.createGain();
    trainSubRumbleGain.gain.value = 1.45;

    const trainRailFilter = ctx.createBiquadFilter();
    trainRailFilter.type = "bandpass";
    trainRailFilter.frequency.value = 260;
    trainRailFilter.Q.value = 0.95;

    const trainRollGain = ctx.createGain();
    trainRollGain.gain.value = 1.15;

    const trainAirFilter = ctx.createBiquadFilter();
    trainAirFilter.type = "bandpass";
    trainAirFilter.frequency.value = 920;
    trainAirFilter.Q.value = 0.65;

    const trainAirGain = ctx.createGain();
    trainAirGain.gain.value = 0.0001;

    const motorOsc1 = ctx.createOscillator();
    motorOsc1.type = "triangle";
    motorOsc1.frequency.value = 114;

    const motorOsc2 = ctx.createOscillator();
    motorOsc2.type = "sine";
    motorOsc2.frequency.value = 228;

    const motorOsc3 = ctx.createOscillator();
    motorOsc3.type = "sine";
    motorOsc3.frequency.value = 342;

    const motorGain = ctx.createGain();
    motorGain.gain.value = 0.13;

    const trainMaster = ctx.createGain();
    trainMaster.gain.value = 0.0001;

    const panner = ctx.createStereoPanner();
    panner.pan.value = 0;

    trainNoise.connect(trainSubRumbleFilter);
    trainSubRumbleFilter.connect(trainSubRumbleGain);
    trainSubRumbleGain.connect(trainMaster);

    trainNoise.connect(trainRailFilter);
    trainRailFilter.connect(trainRollGain);
    trainRollGain.connect(trainMaster);

    trainNoise.connect(trainAirFilter);
    trainAirFilter.connect(trainAirGain);
    trainAirGain.connect(trainMaster);

    motorOsc1.connect(motorGain);
    motorOsc2.connect(motorGain);
    motorOsc3.connect(motorGain);
    motorGain.connect(trainMaster);

    trainMaster.connect(panner);
    panner.connect(master);

    trainNoise.start();
    motorOsc1.start();
    motorOsc2.start();
    motorOsc3.start();

    this.trainNoiseSource = trainNoise;
    this.trainSubRumbleFilter = trainSubRumbleFilter;
    this.trainSubRumbleGain = trainSubRumbleGain;
    this.trainRailFilter = trainRailFilter;
    this.trainRollGain = trainRollGain;
    this.trainAirFilter = trainAirFilter;
    this.trainAirGain = trainAirGain;
    this.trainMotorOsc1 = motorOsc1;
    this.trainMotorOsc2 = motorOsc2;
    this.trainMotorOsc3 = motorOsc3;
    this.trainMotorGain = motorGain;
    this.trainMasterGain = trainMaster;
    this.trainPanner = panner;
  }

  public triggerSeagullSequence(): void {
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
    if (this.ctx.state !== "running") return;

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
      const peakLevel =
        (0.022 + Math.random() * 0.008) * (isLeadNote ? 0.8 : 1);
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

      glottal.onended = () => {
        glottal.disconnect();
        breathSrc.disconnect();
        breathFilter.disconnect();
        breathGain.disconnect();
        formant1.disconnect();
        formant2.disconnect();
        formant2Gain.disconnect();
        distanceFilter.disconnect();
        envGain.disconnect();
        panner.disconnect();
      };

      offset += duration + 0.18 + Math.random() * 0.1;
    }
  }

  private triggerSpeakerUnit(options: {
    startTime: number;
    baseFreq: number;
    pan: number;
    level: number;
  }): void {
    if (!this.ctx || !this.bellBus) return;
    const { startTime, baseFreq, pan, level } = options;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq * 1.18, startTime);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq, startTime + 0.016);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(baseFreq * 1.073, startTime);

    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(baseFreq * 2.0, startTime);

    const osc4 = ctx.createOscillator();
    osc4.type = "sine";
    osc4.frequency.setValueAtTime(baseFreq * 3.01, startTime);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(0.58 * level, startTime + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.78);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(0.32 * level, startTime + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.68);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.0001, startTime);
    g3.gain.linearRampToValueAtTime(0.18 * level, startTime + 0.003);
    g3.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.34);

    const g4 = ctx.createGain();
    g4.gain.setValueAtTime(0.0001, startTime);
    g4.gain.linearRampToValueAtTime(0.09 * level, startTime + 0.002);
    g4.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, startTime);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    osc4.connect(g4);

    g1.connect(panner);
    g2.connect(panner);
    g3.connect(panner);
    g4.connect(panner);
    panner.connect(this.bellBus);

    const stopTime = startTime + 0.82;
    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    osc4.start(startTime);

    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
    osc4.stop(stopTime);

    osc1.onended = () => {
      osc1.disconnect();
      osc2.disconnect();
      osc3.disconnect();
      osc4.disconnect();
      g1.disconnect();
      g2.disconnect();
      g3.disconnect();
      g4.disconnect();
      panner.disconnect();
    };
  }

  public triggerCrossingBell(): void {
    if (!this.isPlaying || !this.ctx || !this.bellBus) return;
    if (this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;

    this.triggerSpeakerUnit({
      startTime: now,
      baseFreq: 712,
      pan: -0.26,
      level: 0.21,
    });

    this.triggerSpeakerUnit({
      startTime: now + 0.021,
      baseFreq: 715,
      pan: 0.16,
      level: 0.12,
    });
  }

  private triggerRailJointClack(
    pan: number,
    proximity: number,
    dopplerFactor: number
  ): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain || proximity < 0.06) {
      return;
    }

    const now = this.ctx.currentTime;
    const offsets = [0, 0.105];

    offsets.forEach((delay, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + delay;

      const thumpOsc = this.ctx.createOscillator();
      thumpOsc.type = "triangle";
      const startF = (idx === 0 ? 148 : 132) * dopplerFactor;
      thumpOsc.frequency.setValueAtTime(startF, t);
      thumpOsc.frequency.exponentialRampToValueAtTime(42, t + 0.09);

      const clinkOsc = this.ctx.createOscillator();
      clinkOsc.type = "sine";
      clinkOsc.frequency.setValueAtTime(
        (idx === 0 ? 540 : 495) * dopplerFactor,
        t
      );
      clinkOsc.frequency.exponentialRampToValueAtTime(190, t + 0.045);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.36 * proximity, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

      const clinkGain = this.ctx.createGain();
      clinkGain.gain.setValueAtTime(0.0001, t);
      clinkGain.gain.linearRampToValueAtTime(0.14 * proximity, t + 0.003);
      clinkGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);

      const p = this.ctx.createStereoPanner();
      p.pan.setValueAtTime(pan, t);

      thumpOsc.connect(g);
      clinkOsc.connect(clinkGain);
      clinkGain.connect(g);
      g.connect(p);
      p.connect(this.masterGain);

      thumpOsc.start(t);
      clinkOsc.start(t);
      thumpOsc.stop(t + 0.12);
      clinkOsc.stop(t + 0.06);
    });
  }

  public updateTrainAudio(trainX: number, isTrainActive: boolean): void {
    if (
      !this.ctx ||
      !this.trainMasterGain ||
      !this.trainPanner ||
      !this.trainRailFilter ||
      !this.trainSubRumbleFilter ||
      !this.trainAirFilter ||
      !this.trainAirGain ||
      !this.trainMotorOsc1 ||
      !this.trainMotorOsc2 ||
      !this.trainMotorOsc3
    ) {
      return;
    }

    const now = this.ctx.currentTime;

    if (!this.isPlaying || !isTrainActive) {
      this.trainMasterGain.gain.setTargetAtTime(0.0001, now, 0.14);
      this.trainAirGain.gain.setTargetAtTime(0.0001, now, 0.1);
      this.lastJointIndex = -1;
      return;
    }

    const relX = trainX - CROSSING_CENTER_X;
    const dist = Math.abs(relX);

    const proximity = Math.exp(-(dist * dist) / (2 * 22 * 22));
    const closePass = Math.exp(-(dist * dist) / (2 * 9.5 * 9.5));

    const pan = clamp(relX / 24, -0.88, 0.88);
    const dopplerFactor = 1 - clamp(relX / 45, -1, 1) * 0.058;

    this.trainMotorOsc1.frequency.setTargetAtTime(
      114 * dopplerFactor,
      now,
      0.07
    );
    this.trainMotorOsc2.frequency.setTargetAtTime(
      228 * dopplerFactor,
      now,
      0.07
    );
    this.trainMotorOsc3.frequency.setTargetAtTime(
      342 * dopplerFactor,
      now,
      0.07
    );

    this.trainRailFilter.frequency.setTargetAtTime(
      (210 + proximity * 195) * dopplerFactor,
      now,
      0.07
    );
    this.trainSubRumbleFilter.frequency.setTargetAtTime(
      95 + closePass * 55,
      now,
      0.08
    );
    this.trainAirFilter.frequency.setTargetAtTime(
      880 * dopplerFactor,
      now,
      0.07
    );

    this.trainPanner.pan.setTargetAtTime(pan, now, 0.05);
    this.trainMasterGain.gain.setTargetAtTime(0.92 * proximity, now, 0.07);
    this.trainAirGain.gain.setTargetAtTime(0.52 * closePass, now, 0.06);

    const jointIndex = Math.floor((trainX - TRAIN_START_X) / 6.2);
    if (jointIndex !== this.lastJointIndex) {
      this.lastJointIndex = jointIndex;
      this.triggerRailJointClack(pan, proximity, dopplerFactor);
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    this.isPlaying = false;
    this.stopSeagullScheduler();

    try {
      this.seaSource?.stop();
      this.seaLfo?.stop();
      this.trainNoiseSource?.stop();
      this.trainMotorOsc1?.stop();
      this.trainMotorOsc2?.stop();
      this.trainMotorOsc3?.stop();
    } catch {
      // Ignorer si déjà arrêté
    }

    this.seaSource?.disconnect();
    this.seaFilter?.disconnect();
    this.seaLfo?.disconnect();
    this.seaLfoGain?.disconnect();
    this.trainNoiseSource?.disconnect();
    this.trainSubRumbleFilter?.disconnect();
    this.trainSubRumbleGain?.disconnect();
    this.trainRailFilter?.disconnect();
    this.trainRollGain?.disconnect();
    this.trainAirFilter?.disconnect();
    this.trainAirGain?.disconnect();
    this.trainMotorOsc1?.disconnect();
    this.trainMotorOsc2?.disconnect();
    this.trainMotorOsc3?.disconnect();
    this.trainMotorGain?.disconnect();
    this.trainMasterGain?.disconnect();
    this.trainPanner?.disconnect();
    this.bellBus?.disconnect();
    this.bellHighPass?.disconnect();
    this.bellHornFilter?.disconnect();
    this.gullDelayInput?.disconnect();
    this.gullDelayNode?.disconnect();
    this.gullDelayFilter?.disconnect();
    this.gullDelayFeedback?.disconnect();
    this.ambienceBus?.disconnect();
    this.masterGain?.disconnect();
    this.compressor?.disconnect();

    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}
