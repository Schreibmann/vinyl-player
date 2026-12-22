import { progressToRadius } from "../utils/stylusMap";
import {
  PLATTER_POSITION,
  TONEARM_LENGTH,
  TONEARM_POSITION,
  VINYL_RADIUS,
} from "./dimensions";

export function stylusOffsetAtAngle(angle: number): { x: number; z: number } {
  return {
    x: TONEARM_POSITION.x - TONEARM_LENGTH * Math.cos(angle),
    z: TONEARM_POSITION.z + TONEARM_LENGTH * Math.sin(angle),
  };
}

export function stylusRadiusAtAngle(angle: number): number {
  const point = stylusOffsetAtAngle(angle);
  return Math.hypot(point.x - PLATTER_POSITION.x, point.z - PLATTER_POSITION.z);
}

export function tonearmAngleForRadius(normalizedRadius: number): number {
  const target = normalizedRadius * VINYL_RADIUS;
  let low = -0.48;
  let high = 0.48;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (stylusRadiusAtAngle(mid) > target) {
      high = mid;
    } else {
      low = mid;
    }
  }
  return (low + high) / 2;
}

export function tonearmAngleForProgress(progress: number): number {
  return tonearmAngleForRadius(progressToRadius(progress));
}
