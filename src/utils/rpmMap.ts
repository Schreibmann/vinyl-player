export const STANDARD_RPM = 100 / 3;

export const RPM_PRESETS = [
  { id: "slow", label: "16⅔", rpm: 50 / 3, rate: 0.5 },
  { id: "standard", label: "33⅓", rpm: STANDARD_RPM, rate: 1 },
  { id: "fast", label: "45", rpm: 45, rate: 1.35 },
  { id: "seventyEight", label: "78", rpm: 78, rate: 2.34 },
] as const;

export type RpmPresetId = (typeof RPM_PRESETS)[number]["id"];

export function playbackRateFromRpm(rpm: number): number {
  return rpm / STANDARD_RPM;
}

export function rpmFromPlaybackRate(rate: number): number {
  return rate * STANDARD_RPM;
}

export function angularVelocityFromRpm(rpm: number): number {
  return (2 * Math.PI * rpm) / 60;
}

export function formatRpm(rpm: number): string {
  const abs = Math.abs(rpm);
  const sign = rpm < 0 ? "-" : "";
  if (Math.abs(abs - STANDARD_RPM) < 0.05) {
    return `${sign}33⅓`;
  }
  if (Math.abs(abs - 50 / 3) < 0.05) {
    return `${sign}16⅔`;
  }
  return `${sign}${abs.toFixed(1)}`;
}
