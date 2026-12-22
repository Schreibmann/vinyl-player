import { describe, expect, it } from "vitest";
import {
  angularVelocityFromRpm,
  playbackRateFromRpm,
  rpmFromPlaybackRate,
  STANDARD_RPM,
} from "../../utils/rpmMap";

describe("rpm mapping", () => {
  it("maps 33 1/3 RPM to 1.0x playback", () => {
    expect(playbackRateFromRpm(STANDARD_RPM)).toBeCloseTo(1, 5);
  });

  it("maps the Slow preset to 0.5x", () => {
    expect(playbackRateFromRpm(50 / 3)).toBeCloseTo(0.5, 5);
  });

  it("maps 45 RPM to 1.35x", () => {
    expect(playbackRateFromRpm(45)).toBeCloseTo(1.35, 5);
  });

  it("maps 78 RPM to 2.34x", () => {
    expect(playbackRateFromRpm(78)).toBeCloseTo(2.34, 5);
  });

  it("round-trips playback rate back to RPM", () => {
    expect(rpmFromPlaybackRate(1.35)).toBeCloseTo(45, 5);
  });

  it("maps 33 1/3 RPM to 2π * rpm / 60 rad/s", () => {
    expect(angularVelocityFromRpm(STANDARD_RPM)).toBeCloseTo(
      (2 * Math.PI * STANDARD_RPM) / 60,
      8,
    );
  });
});
