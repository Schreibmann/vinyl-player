import { clamp } from "./clamp";

export const OUTER_GROOVE_RADIUS = 0.92;
export const INNER_GROOVE_RADIUS = 0.42;

export function progressToRadius(progress01: number): number {
  const progress = clamp(progress01, 0, 1);
  return (
    OUTER_GROOVE_RADIUS + (INNER_GROOVE_RADIUS - OUTER_GROOVE_RADIUS) * progress
  );
}

export function radiusToProgress(radius: number): number {
  const span = INNER_GROOVE_RADIUS - OUTER_GROOVE_RADIUS;
  return clamp((radius - OUTER_GROOVE_RADIUS) / span, 0, 1);
}
