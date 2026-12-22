import { describe, expect, it } from "vitest";
import { CrackleGenerator } from "../../audio/worklets/dsp/crackle";
import { createPrng } from "../../audio/worklets/dsp/noise";

function peakAbs(
  density: number,
  intensityDb: number,
  samples: number,
): { peak: number; events: number } {
  const crackle = new CrackleGenerator(createPrng(2026));
  let peak = 0;
  let events = 0;
  let previous = 0;
  for (let i = 0; i < samples; i += 1) {
    const sample = crackle.next(density, intensityDb, 48000, 0.08);
    const magnitude = Math.max(Math.abs(sample.left), Math.abs(sample.right));
    peak = Math.max(peak, magnitude);
    if (magnitude > 0.02 && previous <= 0.02) {
      events += 1;
    }
    previous = magnitude;
  }
  return { peak, events };
}

describe("CrackleGenerator", () => {
  it("stays silent when density and intensity produce no audible pops", () => {
    const result = peakAbs(0, -36, 4800);
    expect(result.peak).toBeLessThan(0.02);
  });

  it("makes louder intensity produce taller pops", () => {
    const quiet = peakAbs(8, -24, 48000);
    const loud = peakAbs(8, -8, 48000);
    expect(loud.peak).toBeGreaterThan(quiet.peak * 2);
  });

  it("fires more events when density is higher", () => {
    const sparse = peakAbs(2, -10, 48000);
    const dense = peakAbs(14, -10, 48000);
    expect(dense.events).toBeGreaterThan(sparse.events);
  });

  it("keeps samples finite", () => {
    const crackle = new CrackleGenerator(createPrng(7));
    for (let i = 0; i < 2000; i += 1) {
      const sample = crackle.next(12, -8, 48000, 0.2);
      expect(Number.isFinite(sample.left)).toBe(true);
      expect(Number.isFinite(sample.right)).toBe(true);
    }
  });
});
