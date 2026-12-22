export function isSecureAudioContextAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof AudioContext !== "undefined"
  );
}

export function isAudioWorkletAvailable(): boolean {
  return (
    isSecureAudioContextAvailable() && typeof AudioWorkletNode !== "undefined"
  );
}
