import { describe, expect, it } from "vitest";
import {
  INNER_GROOVE_RADIUS,
  OUTER_GROOVE_RADIUS,
  progressToRadius,
  radiusToProgress,
} from "../../utils/stylusMap";

describe("stylus mapping", () => {
  it("places progress 0 at the outer groove", () => {
    expect(progressToRadius(0)).toBeCloseTo(OUTER_GROOVE_RADIUS, 8);
  });

  it("places progress 1 at the inner groove", () => {
    expect(progressToRadius(1)).toBeCloseTo(INNER_GROOVE_RADIUS, 8);
  });

  it("clamps progress outside 0-1", () => {
    expect(progressToRadius(-1)).toBeCloseTo(OUTER_GROOVE_RADIUS, 8);
    expect(progressToRadius(2)).toBeCloseTo(INNER_GROOVE_RADIUS, 8);
  });

  it("round-trips radius back to progress", () => {
    expect(radiusToProgress(progressToRadius(0.37))).toBeCloseTo(0.37, 6);
  });
});
