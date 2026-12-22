import { describe, expect, it } from "vitest";
import {
  getPresetSettings,
  isVinylPresetName,
  VINYL_PRESETS,
} from "../../audio/presets";

describe("vinyl presets", () => {
  it("exposes the six named presets", () => {
    expect(Object.keys(VINYL_PRESETS).sort()).toEqual(
      ["clean", "custom", "dusty", "vintage", "warm", "worn"].sort(),
    );
  });

  it("keeps Clean Vinyl quieter than Dusty Record", () => {
    expect(VINYL_PRESETS.clean.surfaceNoiseDb).toBeLessThan(
      VINYL_PRESETS.dusty.surfaceNoiseDb,
    );
    expect(VINYL_PRESETS.clean.crackleDensity).toBeLessThan(
      VINYL_PRESETS.dusty.crackleDensity,
    );
  });

  it("gives Worn Record stronger modulation than Clean Vinyl", () => {
    expect(VINYL_PRESETS.worn.wowDepth).toBeGreaterThan(
      VINYL_PRESETS.clean.wowDepth,
    );
    expect(VINYL_PRESETS.worn.tone).toBeGreaterThan(VINYL_PRESETS.clean.tone);
  });

  it("returns a copy so callers cannot mutate the preset table", () => {
    const settings = getPresetSettings("warm");
    settings.drive = 9;
    expect(VINYL_PRESETS.warm.drive).not.toBe(9);
  });

  it("recognises valid preset names", () => {
    expect(isVinylPresetName("vintage")).toBe(true);
    expect(isVinylPresetName("nope")).toBe(false);
  });
});
