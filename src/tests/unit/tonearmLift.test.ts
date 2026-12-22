import { Group } from "three";
import { describe, expect, it } from "vitest";
import { TonearmController } from "../../turntable/TonearmController";

function settle(
  controller: TonearmController,
  needle: "down" | "raised" | "parked",
): void {
  for (let i = 0; i < 40; i += 1) {
    controller.update(needle, 0.2, 0.05);
  }
}

describe("TonearmController lift", () => {
  it("raises the stylus when the needle is lifted", () => {
    const arm = new Group();
    const controller = new TonearmController(arm);

    settle(controller, "down");
    const downTilt = arm.rotation.z;

    settle(controller, "raised");
    const raisedTilt = arm.rotation.z;

    expect(raisedTilt).toBeLessThan(downTilt);
  });

  it("keeps the parked arm lifted above the record", () => {
    const arm = new Group();
    const controller = new TonearmController(arm);

    settle(controller, "down");
    const downTilt = arm.rotation.z;

    settle(controller, "parked");
    expect(arm.rotation.z).toBeLessThan(downTilt);
  });
});
