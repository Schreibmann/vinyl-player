import { describe, expect, it } from "vitest";
import { signedRateFromAngularDelta } from "../../utils/angularVelocity";
import { rpmFromPlaybackRate, STANDARD_RPM } from "../../utils/rpmMap";

describe("signedRateFromAngularDelta", () => {
  it("returns 1 when the platter turns at 33 1/3 RPM", () => {
    const dt = 0.1;
    const rpm = STANDARD_RPM;
    const delta = ((2 * Math.PI * rpm) / 60) * dt;
    expect(signedRateFromAngularDelta(delta, dt)).toBeCloseTo(1, 5);
  });

  it("returns a negative rate when the platter is turned backwards", () => {
    const dt = 0.05;
    const delta = -((2 * Math.PI * STANDARD_RPM) / 60) * dt;
    expect(signedRateFromAngularDelta(delta, dt)).toBeCloseTo(-1, 5);
  });

  it("returns 0 when dt is 0", () => {
    expect(signedRateFromAngularDelta(1, 0)).toBe(0);
  });

  it("matches rpmFromPlaybackRate for a known delta", () => {
    const dt = 0.2;
    const rate = 1.35;
    const rpm = rpmFromPlaybackRate(rate);
    const delta = ((2 * Math.PI * rpm) / 60) * dt;
    expect(signedRateFromAngularDelta(delta, dt)).toBeCloseTo(rate, 5);
  });
});
