export function dbToGain(db: number): number {
  return 10 ** (db / 20);
}

export class Biquad {
  b0 = 1;
  b1 = 0;
  b2 = 0;
  a1 = 0;
  a2 = 0;
  z1 = 0;
  z2 = 0;

  process(input: number): number {
    const output = this.b0 * input + this.z1;
    this.z1 = this.b1 * input - this.a1 * output + this.z2;
    this.z2 = this.b2 * input - this.a2 * output;
    if (!Number.isFinite(output)) {
      this.z1 = 0;
      this.z2 = 0;
      return 0;
    }
    return output;
  }

  setHighpass(sampleRate: number, frequency: number, q = Math.SQRT1_2): void {
    const w0 = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const alpha = sin / (2 * q);
    const b0 = (1 + cos) / 2;
    const b1 = -(1 + cos);
    const b2 = (1 + cos) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cos;
    const a2 = 1 - alpha;
    this.setNormalized(b0, b1, b2, a0, a1, a2);
  }

  setLowShelf(
    sampleRate: number,
    frequency: number,
    gainDb: number,
    slope = 1,
  ): void {
    const a = 10 ** (gainDb / 40);
    const w0 = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const alpha = (sin / 2) * Math.sqrt((a + 1 / a) * (1 / slope - 1) + 2);
    const twoSqrtAAlpha = 2 * Math.sqrt(a) * alpha;
    const b0 = a * (a + 1 - (a - 1) * cos + twoSqrtAAlpha);
    const b1 = 2 * a * (a - 1 - (a + 1) * cos);
    const b2 = a * (a + 1 - (a - 1) * cos - twoSqrtAAlpha);
    const a0 = a + 1 + (a - 1) * cos + twoSqrtAAlpha;
    const a1 = -2 * (a - 1 + (a + 1) * cos);
    const a2 = a + 1 + (a - 1) * cos - twoSqrtAAlpha;
    this.setNormalized(b0, b1, b2, a0, a1, a2);
  }

  setHighShelf(
    sampleRate: number,
    frequency: number,
    gainDb: number,
    slope = 1,
  ): void {
    const a = 10 ** (gainDb / 40);
    const w0 = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const alpha = (sin / 2) * Math.sqrt((a + 1 / a) * (1 / slope - 1) + 2);
    const twoSqrtAAlpha = 2 * Math.sqrt(a) * alpha;
    const b0 = a * (a + 1 + (a - 1) * cos + twoSqrtAAlpha);
    const b1 = -2 * a * (a - 1 + (a + 1) * cos);
    const b2 = a * (a + 1 + (a - 1) * cos - twoSqrtAAlpha);
    const a0 = a + 1 - (a - 1) * cos + twoSqrtAAlpha;
    const a1 = 2 * (a - 1 - (a + 1) * cos);
    const a2 = a + 1 - (a - 1) * cos - twoSqrtAAlpha;
    this.setNormalized(b0, b1, b2, a0, a1, a2);
  }

  setLowpass(sampleRate: number, frequency: number, q = Math.SQRT1_2): void {
    const w0 = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const alpha = sin / (2 * q);
    const b0 = (1 - cos) / 2;
    const b1 = 1 - cos;
    const b2 = (1 - cos) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cos;
    const a2 = 1 - alpha;
    this.setNormalized(b0, b1, b2, a0, a1, a2);
  }

  private setNormalized(
    b0: number,
    b1: number,
    b2: number,
    a0: number,
    a1: number,
    a2: number,
  ): void {
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }
}

export function onePoleLowpass(
  previous: number,
  input: number,
  coefficient: number,
): number {
  return previous + coefficient * (input - previous);
}
