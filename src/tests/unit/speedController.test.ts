import { describe, expect, it } from "vitest";
import { SpeedController } from "../../audio/SpeedController";

describe("SpeedController", () => {
  it("starts stopped at 0 RPM", () => {
    const speed = new SpeedController();
    expect(speed.currentRate).toBe(0);
    expect(speed.platter).toBe("stopped");
  });

  it("ramps toward the target rate after the motor starts", () => {
    const speed = new SpeedController();
    speed.setTargetRate(1);
    speed.startMotor();
    speed.tick(0.4);
    expect(speed.currentRate).toBeGreaterThan(0);
    expect(speed.currentRate).toBeLessThan(1);
    expect(speed.platter).toBe("spinningUp");
  });

  it("lets the hand own the rate while scratching", () => {
    const speed = new SpeedController();
    speed.setTargetRate(1);
    speed.startMotor();
    speed.tick(2);
    speed.beginScratch();
    speed.setScratchRate(-1.2);
    expect(speed.currentRate).toBeCloseTo(-1.2, 5);
    expect(speed.scratching).toBe(true);
  });

  it("returns toward the motor rate after scratch ends", () => {
    const speed = new SpeedController();
    speed.setTargetRate(1);
    speed.startMotor();
    speed.tick(2);
    speed.beginScratch();
    speed.setScratchRate(-0.5);
    speed.endScratch();
    speed.tick(0.05);
    expect(speed.scratching).toBe(false);
    expect(speed.currentRate).toBeGreaterThan(-0.5);
  });
});
