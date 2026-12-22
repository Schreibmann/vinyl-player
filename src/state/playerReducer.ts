import { DEFAULT_VINYL_SETTINGS } from "../audio/presets";
import type {
  NeedleStatus,
  PlatterStatus,
  PlaybackStatus,
  PlayerState,
  VinylPresetName,
  VinylSettings,
} from "../audio/types";
import { rpmFromPlaybackRate } from "../utils/rpmMap";

export type PlayerAction =
  | { type: "loadStart"; fileName: string }
  | {
      type: "loadSuccess";
      duration: number;
      channelCount: number;
      sampleRate: number;
    }
  | { type: "fail"; error: string }
  | { type: "unload" }
  | { type: "setPlayback"; playback: PlaybackStatus }
  | { type: "setPlatter"; platter: PlatterStatus }
  | { type: "setNeedle"; needle: NeedleStatus }
  | {
      type: "setTransport";
      currentTime: number;
      currentRate: number;
      currentRpm: number;
    }
  | { type: "setTargetRate"; targetRate: number }
  | { type: "setVolume"; masterVolume: number }
  | { type: "setMuted"; isMuted: boolean }
  | { type: "setScratching"; scratching: boolean }
  | { type: "setPreset"; preset: VinylPresetName; vinylSettings: VinylSettings }
  | { type: "setVinylSettings"; vinylSettings: VinylSettings }
  | { type: "setWorkletAvailable"; workletAvailable: boolean };

export function createInitialPlayerState(): PlayerState {
  return {
    playback: "empty",
    platter: "stopped",
    needle: "parked",
    currentTime: 0,
    duration: 0,
    currentRate: 0,
    targetRate: 1,
    currentRpm: 0,
    targetRpm: rpmFromPlaybackRate(1),
    isMuted: false,
    masterVolume: 0.85,
    fileName: null,
    error: null,
    channelCount: null,
    sampleRate: null,
    scratching: false,
    preset: "vintage",
    vinylSettings: { ...DEFAULT_VINYL_SETTINGS },
    workletAvailable: true,
  };
}

export function playerReducer(
  state: PlayerState,
  action: PlayerAction,
): PlayerState {
  switch (action.type) {
    case "loadStart":
      return {
        ...createInitialPlayerState(),
        playback: "loading",
        fileName: action.fileName,
        masterVolume: state.masterVolume,
        isMuted: state.isMuted,
        targetRate: state.targetRate,
        targetRpm: state.targetRpm,
        preset: state.preset,
        vinylSettings: state.vinylSettings,
        workletAvailable: state.workletAvailable,
      };
    case "loadSuccess":
      return {
        ...state,
        playback: "ready",
        duration: action.duration,
        channelCount: action.channelCount,
        sampleRate: action.sampleRate,
        currentTime: 0,
        error: null,
        needle: "parked",
      };
    case "fail":
      return {
        ...state,
        playback: "error",
        error: action.error,
        scratching: false,
      };
    case "unload":
      return {
        ...createInitialPlayerState(),
        masterVolume: state.masterVolume,
        isMuted: state.isMuted,
        targetRate: state.targetRate,
        targetRpm: state.targetRpm,
        preset: state.preset,
        vinylSettings: state.vinylSettings,
        workletAvailable: state.workletAvailable,
      };
    case "setPlayback":
      return { ...state, playback: action.playback };
    case "setPlatter":
      return { ...state, platter: action.platter };
    case "setNeedle":
      return { ...state, needle: action.needle };
    case "setTransport":
      return {
        ...state,
        currentTime: action.currentTime,
        currentRate: action.currentRate,
        currentRpm: action.currentRpm,
      };
    case "setTargetRate":
      return {
        ...state,
        targetRate: action.targetRate,
        targetRpm: rpmFromPlaybackRate(action.targetRate),
      };
    case "setVolume":
      return { ...state, masterVolume: action.masterVolume };
    case "setMuted":
      return { ...state, isMuted: action.isMuted };
    case "setScratching":
      return { ...state, scratching: action.scratching };
    case "setPreset":
      return {
        ...state,
        preset: action.preset,
        vinylSettings: action.vinylSettings,
      };
    case "setVinylSettings":
      return {
        ...state,
        preset: "custom",
        vinylSettings: action.vinylSettings,
      };
    case "setWorkletAvailable":
      return { ...state, workletAvailable: action.workletAvailable };
    default:
      return state;
  }
}
