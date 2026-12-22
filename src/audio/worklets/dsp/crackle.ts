import { dbToGain } from "./filters";

export interface CrackleSample {
  left: number;
  right: number;
}

export class CrackleGenerator {
  private wait = 0;
  private envL = 0;
  private envR = 0;
  private decayL = 0.86;
  private decayR = 0.86;
  private tickL = 0;
  private tickR = 0;
  private readonly prng: () => number;

  constructor(prng: () => number) {
    this.prng = prng;
  }

  next(
    density: number,
    intensityDb: number,
    sampleRate: number,
    programmeLevel: number,
  ): CrackleSample {
    if (density <= 0) {
      this.envL *= this.decayL;
      this.envR *= this.decayR;
      this.tickL *= 0.42;
      this.tickR *= 0.42;
      return { left: this.envL, right: this.envR };
    }

    this.wait -= 1;
    if (this.wait <= 0) {
      this.triggerPop(density, intensityDb, sampleRate, programmeLevel);
    }

    if (this.prng() < Math.min(0.012, density / sampleRate) * 18) {
      this.triggerTick(intensityDb, programmeLevel);
    }

    const left = this.envL + this.tickL;
    const right = this.envR * 0.82 + this.envL * 0.18 + this.tickR;
    this.envL *= this.decayL;
    this.envR *= this.decayR;
    this.tickL *= 0.42;
    this.tickR *= 0.42;
    return { left, right };
  }

  private triggerPop(
    density: number,
    intensityDb: number,
    sampleRate: number,
    programmeLevel: number,
  ): void {
    const safeDensity = Math.max(density, 0.0001);
    this.wait = Math.max(
      1,
      Math.floor((sampleRate / safeDensity) * (0.28 + this.prng() * 1.15)),
    );

    const loudness = this.popLoudness(intensityDb, programmeLevel);
    const polarity = this.prng() > 0.5 ? 1 : -1;
    this.envL = polarity * loudness;
    this.envR = polarity * loudness * (0.55 + this.prng() * 0.55);

    const duration = 18 + Math.floor(this.prng() * 70);
    this.decayL = Math.exp(-1 / duration);
    this.decayR = Math.exp(-1 / (duration * (0.75 + this.prng() * 0.5)));
  }

  private triggerTick(intensityDb: number, programmeLevel: number): void {
    const loudness = this.popLoudness(intensityDb, programmeLevel) * 0.28;
    this.tickL = (this.prng() * 2 - 1) * loudness;
    this.tickR = (this.prng() * 2 - 1) * loudness;
  }

  private popLoudness(intensityDb: number, programmeLevel: number): number {
    const floor = 0.045;
    const follow = Math.max(programmeLevel, floor);
    const body = 0.55 + this.prng() * 0.7;
    const spike = this.prng() > 0.88 ? 1.7 + this.prng() * 0.9 : 1;
    return dbToGain(intensityDb) * follow * body * spike;
  }
}
