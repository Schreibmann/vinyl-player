import { type Group, MathUtils } from "three";
import type { NeedleStatus } from "../audio/types";
import { TONEARM_PARK_ANGLE } from "./dimensions";
import { tonearmAngleForProgress } from "./tonearmKinematics";

const DOWN_TILT = 0.008;
const RAISED_TILT = -0.12;

export class TonearmController {
  private lift = 1;
  private readonly arm: Group;

  constructor(arm: Group) {
    this.arm = arm;
  }

  update(needle: NeedleStatus, progress: number, dt: number): void {
    const targetLift = needle === "down" || needle === "lowering" ? 0 : 1;
    const liftSpeed = needle === "lowering" || needle === "lifting" ? 6 : 10;
    this.lift = MathUtils.damp(this.lift, targetLift, liftSpeed, dt);

    const targetAngle =
      needle === "parked"
        ? TONEARM_PARK_ANGLE
        : tonearmAngleForProgress(progress);

    this.arm.rotation.y = MathUtils.damp(
      this.arm.rotation.y,
      targetAngle,
      8,
      dt,
    );
    this.arm.rotation.z = MathUtils.damp(
      this.arm.rotation.z,
      DOWN_TILT + this.lift * (RAISED_TILT - DOWN_TILT),
      10,
      dt,
    );
  }
}
