/// <reference path="./worklet.d.ts" />

import { DEFAULT_VINYL_SETTINGS } from "../presets";
import type { VinylSettings, WorkletInboundMessage } from "../types";
import { Biquad, dbToGain, onePoleLowpass } from "./dsp/filters";
import { createPrng, nextSigned } from "./dsp/noise";
import { readSample } from "./dsp/playback";
import { saturate, softLimit } from "./dsp/saturation";

const DELAY_SIZE = 4096;
const TIME_REPORT_QUANTA = 4;

class VinylProcessor extends AudioWorkletProcessor {
  private left: Float32Array = new Float32Array(0);
  private right: Float32Array = new Float32Array(0);
  private playhead = 0;
  private rate = 0;
  private playing = false;
  private needleDown = false;
  private scratching = false;
  private programGain = 0;
  private targetProgramGain = 0;
  private settings: VinylSettings = { ...DEFAULT_VINYL_SETTINGS };
  private targetSettings: VinylSettings = { ...DEFAULT_VINYL_SETTINGS };
  private quantumCount = 0;
  private endedPosted = false;

  private readonly delayL = new Float32Array(DELAY_SIZE);
  private readonly delayR = new Float32Array(DELAY_SIZE);
  private delayIndex = 0;
  private wowPhase = 0;
  private flutterPhase = 0;
  private wowJitter = 0;

  private readonly hpL = new Biquad();
  private readonly hpR = new Biquad();
  private readonly lowL = new Biquad();
  private readonly lowR = new Biquad();
  private readonly highL = new Biquad();
  private readonly highR = new Biquad();
  private readonly hissL = new Biquad();
  private readonly hissR = new Biquad();
  private readonly rumbleL = new Biquad();
  private readonly rumbleR = new Biquad();

  private readonly noisePrng = createPrng(0x51f15e);
  private readonly cracklePrng = createPrng(0xc0ffee);
  private rms = 0.05;
  private crackleWait = 0;
  private crackleEnvL = 0;
  private crackleEnvR = 0;
  private crackleDecayL = 0.9;
  private crackleDecayR = 0.9;
  private hissStateL = 0;
  private hissStateR = 0;
  private rumbleStateL = 0;
  private rumbleStateR = 0;

  constructor() {
    super();
    this.configureFilters();
    this.port.onmessage = (event: MessageEvent<WorkletInboundMessage>) => {
      this.handleMessage(event.data);
    };
    this.port.postMessage({ type: "ready" });
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const output = outputs[0];
    if (!output || output.length === 0) {
      return true;
    }
    const outL = output[0];
    const outR = output[1] ?? output[0];
    if (!outL) {
      return true;
    }

    this.smoothSettings();
    const length = this.left.length;
    const wowScale = this.scratching ? 0.15 : 1;

    for (let i = 0; i < outL.length; i += 1) {
      this.programGain += 0.002 * (this.targetProgramGain - this.programGain);

      let dryL = 0;
      let dryR = 0;
      if (this.playing && length > 1) {
        dryL = readSample(this.left, this.playhead);
        dryR = readSample(this.right, this.playhead);
        this.playhead += this.rate;
        if (this.playhead < 0) {
          this.playhead = 0;
        }
        if (this.playhead > length - 1) {
          this.playhead = length - 1;
          if (this.rate >= 0 && !this.endedPosted) {
            this.playing = false;
            this.endedPosted = true;
            this.port.postMessage({ type: "ended" });
          }
        }
      }

      const modulated = this.applyWowFlutter(dryL, dryR, wowScale);
      const eqL = this.highL.process(
        this.lowL.process(this.hpL.process(modulated.left)),
      );
      const eqR = this.highR.process(
        this.lowR.process(this.hpR.process(modulated.right)),
      );
      const satL = saturate(eqL, this.settings.drive);
      const satR = saturate(eqR, this.settings.drive);
      const width = this.applyWidth(satL, satR);

      const programme = (Math.abs(width.left) + Math.abs(width.right)) * 0.5;
      this.rms = onePoleLowpass(this.rms, programme, 0.0008);
      const programmeLevel = Math.max(this.rms, 0.02);

      let wetL = width.left;
      let wetR = width.right;
      if (this.needleDown) {
        const noise = this.nextSurface(programmeLevel);
        wetL += noise.left;
        wetR += noise.right;
      }

      const mix = this.settings.dryWet;
      let mixL = dryL * (1 - mix) + wetL * mix;
      let mixR = dryR * (1 - mix) + wetR * mix;
      mixL = softLimit(mixL * this.programGain);
      mixR = softLimit(mixR * this.programGain);

      if (!Number.isFinite(mixL)) {
        mixL = 0;
      }
      if (!Number.isFinite(mixR)) {
        mixR = 0;
      }

      outL[i] = mixL;
      if (outR) {
        outR[i] = mixR;
      }
    }

    this.quantumCount += 1;
    if (this.quantumCount >= TIME_REPORT_QUANTA) {
      this.quantumCount = 0;
      const currentTime =
        this.settingsSampleRate() > 0
          ? this.playhead / this.trackSampleRate
          : 0;
      this.port.postMessage({
        type: "time",
        currentTime,
        playing: this.playing,
      });
    }
    return true;
  }

  private trackSampleRate = sampleRate;

  private settingsSampleRate(): number {
    return this.trackSampleRate;
  }

  private handleMessage(message: WorkletInboundMessage): void {
    switch (message.type) {
      case "load":
        this.left = message.left;
        this.right = message.right;
        this.trackSampleRate = message.sampleRate;
        this.playhead = 0;
        this.playing = false;
        this.endedPosted = false;
        this.configureFilters();
        break;
      case "unload":
        this.left = new Float32Array(0);
        this.right = new Float32Array(0);
        this.playhead = 0;
        this.playing = false;
        this.endedPosted = false;
        break;
      case "play":
        this.playing = this.left.length > 1;
        this.endedPosted = false;
        break;
      case "pause":
        this.playing = false;
        break;
      case "seek":
        if (this.trackSampleRate > 0) {
          const max = Math.max(0, this.left.length - 1);
          this.playhead = Math.min(
            max,
            Math.max(0, message.seconds * this.trackSampleRate),
          );
          this.endedPosted = false;
        }
        break;
      case "setRate":
        this.rate = message.rate;
        break;
      case "setProgramGain":
        this.targetProgramGain = message.gain;
        break;
      case "setNeedleDown":
        this.needleDown = message.down;
        break;
      case "setScratching":
        this.scratching = message.scratching;
        break;
      case "setSettings":
        this.targetSettings = { ...message.settings };
        this.configureFilters();
        break;
      default:
        break;
    }
  }

  private smoothSettings(): void {
    const keys: Array<keyof VinylSettings> = [
      "dryWet",
      "wowDepth",
      "wowRate",
      "flutterDepth",
      "flutterRate",
      "surfaceNoiseDb",
      "rumbleDb",
      "crackleDensity",
      "crackleIntensityDb",
      "drive",
      "stereoWidth",
      "tone",
    ];
    for (const key of keys) {
      this.settings[key] +=
        0.02 * (this.targetSettings[key] - this.settings[key]);
    }
  }

  private configureFilters(): void {
    const sr = this.trackSampleRate || sampleRate;
    const highCut = 8500 - this.targetSettings.tone * 3500;
    this.hpL.setHighpass(sr, 25);
    this.hpR.setHighpass(sr, 25);
    this.lowL.setLowShelf(sr, 150, 1);
    this.lowR.setLowShelf(sr, 150, 1);
    this.highL.setHighShelf(sr, highCut, -3 - this.targetSettings.tone * 4);
    this.highR.setHighShelf(sr, highCut, -3 - this.targetSettings.tone * 4);
    this.hissL.setHighpass(sr, 1800, 0.6);
    this.hissR.setHighpass(sr, 1800, 0.6);
    this.rumbleL.setLowpass(sr, 40, 0.7);
    this.rumbleR.setLowpass(sr, 40, 0.7);
  }

  private applyWowFlutter(
    left: number,
    right: number,
    scale: number,
  ): { left: number; right: number } {
    this.delayL[this.delayIndex] = left;
    this.delayR[this.delayIndex] = right;

    const sr = this.trackSampleRate || sampleRate;
    this.wowPhase += (2 * Math.PI * this.settings.wowRate) / sr;
    this.flutterPhase += (2 * Math.PI * this.settings.flutterRate) / sr;
    this.wowJitter = onePoleLowpass(
      this.wowJitter,
      nextSigned(this.noisePrng),
      0.0004,
    );

    const depthSamples =
      (this.settings.wowDepth * Math.sin(this.wowPhase) +
        this.settings.flutterDepth * Math.sin(this.flutterPhase) +
        this.settings.wowDepth * 0.15 * this.wowJitter) *
      sr *
      scale;
    const delay = 64 + depthSamples;
    const readPos = this.delayIndex - delay;
    const outL = this.readDelay(this.delayL, readPos);
    const outR = this.readDelay(this.delayR, readPos);
    this.delayIndex = (this.delayIndex + 1) % DELAY_SIZE;
    return { left: outL, right: outR };
  }

  private readDelay(buffer: Float32Array, position: number): number {
    let pos = position;
    while (pos < 0) {
      pos += DELAY_SIZE;
    }
    const index = Math.floor(pos) % DELAY_SIZE;
    const t = pos - Math.floor(pos);
    const y0 = buffer[(index - 1 + DELAY_SIZE) % DELAY_SIZE] ?? 0;
    const y1 = buffer[index] ?? 0;
    const y2 = buffer[(index + 1) % DELAY_SIZE] ?? 0;
    const y3 = buffer[(index + 2) % DELAY_SIZE] ?? 0;
    const a = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
    const b = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
    const c = -0.5 * y0 + 0.5 * y2;
    return ((a * t + b) * t + c) * t + y1;
  }

  private applyWidth(
    left: number,
    right: number,
  ): { left: number; right: number } {
    const mid = (left + right) * 0.5;
    const side = (left - right) * 0.5 * this.settings.stereoWidth;
    return { left: mid + side, right: mid - side };
  }

  private nextSurface(programmeLevel: number): { left: number; right: number } {
    this.hissStateL = this.hissL.process(nextSigned(this.noisePrng));
    this.hissStateR = this.hissR.process(nextSigned(this.noisePrng));
    this.rumbleStateL = this.rumbleL.process(nextSigned(this.noisePrng));
    this.rumbleStateR = this.rumbleR.process(nextSigned(this.noisePrng));

    const hissGain = dbToGain(this.settings.surfaceNoiseDb) * programmeLevel;
    const rumbleGain = dbToGain(this.settings.rumbleDb) * programmeLevel;

    this.crackleWait -= 1;
    if (this.crackleWait <= 0) {
      const density = Math.max(this.settings.crackleDensity, 0.0001);
      const sr = this.trackSampleRate || sampleRate;
      this.crackleWait = Math.max(
        1,
        Math.floor((sr / density) * (0.35 + this.cracklePrng())),
      );
      const intensity =
        dbToGain(this.settings.crackleIntensityDb) *
        programmeLevel *
        (0.4 + this.cracklePrng());
      const polarity = this.cracklePrng() > 0.5 ? 1 : -1;
      this.crackleEnvL = polarity * intensity;
      this.crackleEnvR =
        polarity * intensity * (0.65 + this.cracklePrng() * 0.5);
      const duration = 8 + Math.floor(this.cracklePrng() * 40);
      this.crackleDecayL = Math.exp(-1 / duration);
      this.crackleDecayR = Math.exp(
        -1 / (duration * (0.8 + this.cracklePrng() * 0.4)),
      );
    }

    const crackleL = this.crackleEnvL;
    const crackleR = this.crackleEnvR * 0.85 + this.crackleEnvL * 0.15;
    this.crackleEnvL *= this.crackleDecayL;
    this.crackleEnvR *= this.crackleDecayR;

    return {
      left:
        this.hissStateL * hissGain + this.rumbleStateL * rumbleGain + crackleL,
      right:
        this.hissStateR * hissGain + this.rumbleStateR * rumbleGain + crackleR,
    };
  }
}

registerProcessor("vinyl-processor", VinylProcessor);
