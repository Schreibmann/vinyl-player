import { describe, expect, it } from "vitest";
import { VINYL_RADIUS } from "../../turntable/dimensions";
import {
  stylusRadiusAtAngle,
  tonearmAngleForProgress,
} from "../../turntable/tonearmKinematics";
import {
  INNER_GROOVE_RADIUS,
  OUTER_GROOVE_RADIUS,
} from "../../utils/stylusMap";

describe("tonearm kinematics", () => {
  it("places the outer groove at the start of the side", () => {
    const angle = tonearmAngleForProgress(0);
    expect(stylusRadiusAtAngle(angle)).toBeCloseTo(
      OUTER_GROOVE_RADIUS * VINYL_RADIUS,
      3,
    );
  });

  it("places the inner groove at the end of the side", () => {
    const angle = tonearmAngleForProgress(1);
    expect(stylusRadiusAtAngle(angle)).toBeCloseTo(
      INNER_GROOVE_RADIUS * VINYL_RADIUS,
      3,
    );
  });
});
