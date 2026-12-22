import { describe, expect, it } from "vitest";
import { clamp } from "../../utils/clamp";

describe("clamp", () => {
  it("returns the value when it is inside the range", () => {
    expect(clamp(0.4, 0, 1)).toBe(0.4);
  });

  it("clamps values below the minimum", () => {
    expect(clamp(-2, 0, 1)).toBe(0);
  });

  it("clamps values above the maximum", () => {
    expect(clamp(3, 0, 1)).toBe(1);
  });
});
