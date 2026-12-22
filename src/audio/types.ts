export type PlaybackStatus =
  "empty" | "loading" | "ready" | "playing" | "paused" | "ended" | "error";

export type PlatterStatus =
  "stopped" | "spinningUp" | "running" | "slowingDown";

export type NeedleStatus =
  "parked" | "raised" | "lowering" | "down" | "lifting";

export type VinylPresetName =
  "clean" | "warm" | "vintage" | "dusty" | "worn" | "custom";

export interface VinylSettings {
  dryWet: number;
  wowDepth: number;
  wowRate: number;
  flutterDepth: number;
  flutterRate: number;
  surfaceNoiseDb: number;
  rumbleDb: number;
  crackleDensity: number;
  crackleIntensityDb: number;
  drive: number;
  stereoWidth: number;
  tone: number;
}

export interface PlayerState {
  playback: PlaybackStatus;
  platter: PlatterStatus;
  needle: NeedleStatus;
  currentTime: number;
  duration: number;
  currentRate: number;
  targetRate: number;
  currentRpm: number;
  targetRpm: number;
  isMuted: boolean;
  masterVolume: number;
  fileName: string | null;
  error: string | null;
  channelCount: number | null;
  sampleRate: number | null;
  scratching: boolean;
  preset: VinylPresetName;
  vinylSettings: VinylSettings;
  workletAvailable: boolean;
}

export interface DecodedTrack {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  channelCount: number;
  duration: number;
}

export type WorkletInboundMessage =
  | {
      type: "load";
      left: Float32Array;
      right: Float32Array;
      sampleRate: number;
    }
  | { type: "unload" }
  | { type: "play" }
  | { type: "pause" }
  | { type: "seek"; seconds: number }
  | { type: "setRate"; rate: number }
  | { type: "setProgramGain"; gain: number }
  | { type: "setNeedleDown"; down: boolean }
  | { type: "setScratching"; scratching: boolean }
  | { type: "setSettings"; settings: VinylSettings };

export type WorkletOutboundMessage =
  | { type: "ready" }
  | { type: "time"; currentTime: number; playing: boolean }
  | { type: "ended" }
  | { type: "error"; message: string };
