import type { PlayerState } from "../audio/types";

export function statusLabel(state: PlayerState): string {
  if (state.playback === "error") {
    return "ERROR";
  }
  if (state.playback === "empty") {
    return "NO RECORD";
  }
  if (state.playback === "loading") {
    return "LOADING";
  }
  if (state.scratching) {
    return "SCRATCHING";
  }
  if (state.platter === "spinningUp") {
    return "SPINNING UP";
  }
  if (state.platter === "slowingDown") {
    return "STOPPING";
  }
  if (state.needle === "raised" || state.needle === "lifting") {
    return "NEEDLE LIFTED";
  }
  if (state.playback === "playing" && state.needle === "down") {
    return "PLAYING";
  }
  if (
    state.playback === "ready" ||
    state.playback === "paused" ||
    state.playback === "ended"
  ) {
    return "READY";
  }
  return "READY";
}

export function canStart(state: PlayerState): boolean {
  return (
    state.playback === "ready" ||
    state.playback === "paused" ||
    state.playback === "ended"
  );
}
