import { shortestAngleDelta } from "../utils/angularVelocity";

export class PlatterScratch {
  private lastAngle = 0;
  private lastTime = 0;
  private startX = 0;
  private startY = 0;
  active = false;
  moved = false;

  pointerDown(angle: number, x: number, y: number, time: number): void {
    this.active = true;
    this.moved = false;
    this.lastAngle = angle;
    this.lastTime = time;
    this.startX = x;
    this.startY = y;
  }

  pointerMove(
    angle: number,
    x: number,
    y: number,
    time: number,
  ): { delta: number; dt: number } | null {
    if (!this.active) {
      return null;
    }
    const distance = Math.hypot(x - this.startX, y - this.startY);
    if (!this.moved && distance < 6) {
      return null;
    }
    this.moved = true;
    const delta = shortestAngleDelta(this.lastAngle, angle);
    const dt = Math.max(0.001, (time - this.lastTime) / 1000);
    this.lastAngle = angle;
    this.lastTime = time;
    return { delta, dt };
  }

  pointerUp(): boolean {
    const wasDrag = this.moved;
    this.active = false;
    this.moved = false;
    return wasDrag;
  }
}
