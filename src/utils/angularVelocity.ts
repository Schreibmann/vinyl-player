import { playbackRateFromRpm } from "./rpmMap";

export function signedRateFromAngularDelta(
  deltaRadians: number,
  dtSeconds: number,
): number {
  if (dtSeconds <= 0) {
    return 0;
  }
  const rpm = (deltaRadians / dtSeconds) * (60 / (2 * Math.PI));
  return playbackRateFromRpm(rpm);
}

export function shortestAngleDelta(from: number, to: number): number {
  let delta = to - from;
  while (delta > Math.PI) {
    delta -= Math.PI * 2;
  }
  while (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}
