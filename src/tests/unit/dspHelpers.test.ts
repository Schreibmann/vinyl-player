import { describe, expect, it } from "vitest";
import { dbToGain } from "../../audio/worklets/dsp/filters";
import { createPrng } from "../../audio/worklets/dsp/noise";
import { catmullRom, readSample } from "../../audio/worklets/dsp/playback";
import { saturate } from "../../audio/worklets/dsp/saturation";

describe("catmullRom", () => {
  it("returns the second control point at t=0", () => {
    expect(catmullRom(0, 1, 2, 3, 0)).toBeCloseTo(1, 8);
  });

  it("returns the third control point at t=1", () => {
    expect(catmullRom(0, 1, 2, 3, 1)).toBeCloseTo(2, 8);
  });
});

describe("readSample", () => {
  it("reads interpolated samples while the playhead moves backward", () => {
    const channel = new Float32Array([0, 1, 2, 3, 4]);
    expect(readSample(channel, 3)).toBeCloseTo(3, 5);
    expect(readSample(channel, 2.5)).toBeGreaterThan(2);
    expect(readSample(channel, 2.5)).toBeLessThan(3);
  });
});

describe("PRNG", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createPrng(1234);
    const b = createPrng(1234);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("stays inside 0-1", () => {
    const next = createPrng(99);
    for (let i = 0; i < 20; i += 1) {
      const value = next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("saturation", () => {
  it("returns a finite value for a hot sample", () => {
    const value = saturate(4, 1.18);
    expect(Number.isFinite(value)).toBe(true);
    expect(Math.abs(value)).toBeLessThan(1.5);
  });
});

describe("dbToGain", () => {
  it("maps 0 dB to unity gain", () => {
    expect(dbToGain(0)).toBeCloseTo(1, 8);
  });

  it("maps -6 dB to about half amplitude", () => {
    expect(dbToGain(-6)).toBeCloseTo(0.501187, 4);
  });
});
