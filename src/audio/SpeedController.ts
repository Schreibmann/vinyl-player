import { clamp } from "../utils/clamp";
import type { PlatterStatus } from "./types";

const SPIN_UP_SECONDS = 1.6;
const SPIN_DOWN_SECONDS = 2;
const RECOUPLE_SECONDS = 0.28;

export class SpeedController {
  currentRate = 0;
  targetRate = 1;
  platter: PlatterStatus = "stopped";
  scratching = false;
  motorOn = false;

  setTargetRate(rate: number): void {
    this.targetRate = clamp(rate, 0.5, 2.4);
  }

  startMotor(): void {
    this.motorOn = true;
    if (this.platter === "stopped" || this.platter === "slowingDown") {
      this.platter = "spinningUp";
    }
  }

  stopMotor(): void {
    this.motorOn = false;
    this.scratching = false;
    if (this.currentRate !== 0) {
      this.platter = "slowingDown";
    } else {
      this.platter = "stopped";
    }
  }

  beginScratch(): void {
    this.scratching = true;
  }

  setScratchRate(rate: number): void {
    if (!this.scratching) {
      return;
    }
    this.currentRate = clamp(rate, -8, 8);
  }

  endScratch(): void {
    this.scratching = false;
    if (!this.motorOn && Math.abs(this.currentRate) < 0.02) {
      this.currentRate = 0;
      this.platter = "stopped";
    }
  }

  tick(dtSeconds: number): void {
    if (this.scratching || dtSeconds <= 0) {
      return;
    }

    if (!this.motorOn) {
      const step = dtSeconds / SPIN_DOWN_SECONDS;
      if (this.currentRate > 0) {
        this.currentRate = Math.max(
          0,
          this.currentRate - step * Math.max(this.targetRate, 0.5),
        );
      } else if (this.currentRate < 0) {
        this.currentRate = Math.min(
          0,
          this.currentRate + step * Math.max(this.targetRate, 0.5),
        );
      }
      if (Math.abs(this.currentRate) < 0.01) {
        this.currentRate = 0;
        this.platter = "stopped";
      } else {
        this.platter = "slowingDown";
      }
      return;
    }

    const recoupling =
      Math.abs(this.currentRate - this.targetRate) > 0.02 &&
      this.platter === "running";
    const duration = recoupling
      ? RECOUPLE_SECONDS
      : this.currentRate < this.targetRate
        ? SPIN_UP_SECONDS
        : SPIN_DOWN_SECONDS;
    const maxDelta =
      (dtSeconds / duration) * Math.max(Math.abs(this.targetRate), 0.5) * 1.4;
    const delta = this.targetRate - this.currentRate;
    if (Math.abs(delta) <= maxDelta) {
      this.currentRate = this.targetRate;
      this.platter = "running";
      return;
    }
    this.currentRate += Math.sign(delta) * maxDelta;
    this.platter =
      this.currentRate < this.targetRate * 0.98 ? "spinningUp" : "running";
  }

  reachedStartThreshold(): boolean {
    return this.motorOn && this.currentRate >= this.targetRate * 0.9;
  }
}
