import type { VinylPresetName, VinylSettings } from "./types";

export const DEFAULT_VINYL_SETTINGS: VinylSettings = {
  dryWet: 1,
  wowDepth: 0.0025,
  wowRate: 0.55,
  flutterDepth: 0.0004,
  flutterRate: 5.5,
  surfaceNoiseDb: -47,
  rumbleDb: -56,
  crackleDensity: 3,
  crackleIntensityDb: -17,
  drive: 1.18,
  stereoWidth: 0.92,
  tone: 0.35,
};

export const VINYL_PRESETS: Record<VinylPresetName, VinylSettings> = {
  clean: {
    dryWet: 1,
    wowDepth: 0.0012,
    wowRate: 0.45,
    flutterDepth: 0.0002,
    flutterRate: 5,
    surfaceNoiseDb: -62,
    rumbleDb: -68,
    crackleDensity: 0.6,
    crackleIntensityDb: -28,
    drive: 1.08,
    stereoWidth: 0.96,
    tone: 0.18,
  },
  warm: {
    dryWet: 1,
    wowDepth: 0.002,
    wowRate: 0.5,
    flutterDepth: 0.0003,
    flutterRate: 5.2,
    surfaceNoiseDb: -54,
    rumbleDb: -60,
    crackleDensity: 1.4,
    crackleIntensityDb: -22,
    drive: 1.18,
    stereoWidth: 0.92,
    tone: 0.42,
  },
  vintage: {
    ...DEFAULT_VINYL_SETTINGS,
  },
  dusty: {
    dryWet: 1,
    wowDepth: 0.0032,
    wowRate: 0.6,
    flutterDepth: 0.00055,
    flutterRate: 6,
    surfaceNoiseDb: -38,
    rumbleDb: -46,
    crackleDensity: 7,
    crackleIntensityDb: -14,
    drive: 1.22,
    stereoWidth: 0.88,
    tone: 0.5,
  },
  worn: {
    dryWet: 1,
    wowDepth: 0.006,
    wowRate: 0.7,
    flutterDepth: 0.0011,
    flutterRate: 7,
    surfaceNoiseDb: -34,
    rumbleDb: -42,
    crackleDensity: 11,
    crackleIntensityDb: -11,
    drive: 1.32,
    stereoWidth: 0.84,
    tone: 0.72,
  },
  custom: {
    ...DEFAULT_VINYL_SETTINGS,
  },
};

export function isVinylPresetName(value: string): value is VinylPresetName {
  return value in VINYL_PRESETS;
}

export function getPresetSettings(name: VinylPresetName): VinylSettings {
  return { ...VINYL_PRESETS[name] };
}

export const PRESET_LABELS: Record<VinylPresetName, string> = {
  clean: "Clean Vinyl",
  warm: "Warm Record",
  vintage: "Vintage",
  dusty: "Dusty Record",
  worn: "Worn Record",
  custom: "Custom",
};

export const PRESET_CYCLE: VinylPresetName[] = [
  "clean",
  "warm",
  "vintage",
  "dusty",
  "worn",
];
