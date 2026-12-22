import {
  createInitialPlayerState,
  type PlayerAction,
  playerReducer,
} from "../state/playerReducer";
import { signedRateFromAngularDelta } from "../utils/angularVelocity";
import { clamp } from "../utils/clamp";
import { rpmFromPlaybackRate } from "../utils/rpmMap";
import { AudioEngine } from "./AudioEngine";
import { getPresetSettings } from "./presets";
import { SpeedController } from "./SpeedController";
import type { PlayerState, VinylPresetName, VinylSettings } from "./types";

type Listener = (state: PlayerState) => void;

const NEEDLE_ANIMATION_MS = 280;
const END_SPINDOWN_MS = 900;

export class PlayerController {
  private state: PlayerState = createInitialPlayerState();
  private readonly listeners = new Set<Listener>();
  private readonly engine = new AudioEngine();
  private readonly speed = new SpeedController();
  private raf = 0;
  private lastTick = 0;
  private lastUiPush = 0;
  private needleTimer = 0;
  private endTimer = 0;
  private pendingStart = false;
  private disposed = false;

  constructor() {
    this.state = {
      ...this.state,
      workletAvailable: this.engine.workletAvailable,
    };
  }

  getState(): PlayerState {
    return this.state;
  }

  getEngine(): AudioEngine {
    return this.engine;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async loadFile(file: File): Promise<void> {
    this.clearTimers();
    this.dispatch({ type: "loadStart", fileName: file.name });
    this.engine.pause();
    this.engine.setProgramGain(0);
    this.speed.stopMotor();
    this.speed.currentRate = 0;
    try {
      const track = await this.engine.loadFile(file);
      this.engine.setSettings(this.state.vinylSettings);
      this.engine.setMasterGain(
        this.state.isMuted ? 0 : this.state.masterVolume,
      );
      this.engine.setNeedleDown(false);
      this.engine.onEnded(() => {
        this.handleEnded();
      });
      this.dispatch({
        type: "loadSuccess",
        duration: track.duration,
        channelCount: track.channelCount,
        sampleRate: track.sampleRate,
      });
      this.startLoop();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "This file could not be loaded.";
      this.dispatch({ type: "fail", error: message });
    }
  }

  unloadFile(): void {
    this.clearTimers();
    this.pendingStart = false;
    this.engine.unload();
    this.speed.stopMotor();
    this.speed.currentRate = 0;
    this.dispatch({ type: "unload" });
  }

  async start(): Promise<void> {
    if (!this.hasTrack()) {
      return;
    }
    try {
      await this.engine.unlock();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Audio could not start.";
      this.dispatch({ type: "fail", error: message });
      return;
    }
    if (
      this.state.playback === "ended" ||
      this.state.currentTime >= this.state.duration - 0.02
    ) {
      this.seek(0);
    }
    this.pendingStart = true;
    this.speed.startMotor();
    this.dispatch({ type: "setPlatter", platter: "spinningUp" });
    this.startLoop();
  }

  pauseByLiftingNeedle(): void {
    this.liftNeedle();
  }

  async lowerNeedle(): Promise<void> {
    if (!this.hasTrack()) {
      return;
    }
    if (this.state.needle === "down" || this.state.needle === "lowering") {
      return;
    }
    if (!this.speed.motorOn) {
      await this.start();
      return;
    }
    if (!this.speed.reachedStartThreshold()) {
      this.pendingStart = true;
      return;
    }
    this.animateNeedleDown();
  }

  liftNeedle(): void {
    if (
      this.state.needle === "parked" ||
      this.state.needle === "raised" ||
      this.state.needle === "lifting"
    ) {
      if (this.state.playback === "playing") {
        this.engine.setProgramGain(0);
        this.engine.pause();
        this.dispatch({ type: "setPlayback", playback: "paused" });
      }
      return;
    }
    this.pendingStart = false;
    this.dispatch({ type: "setNeedle", needle: "lifting" });
    this.engine.setProgramGain(0);
    this.engine.setNeedleDown(false);
    window.clearTimeout(this.needleTimer);
    this.needleTimer = window.setTimeout(() => {
      this.engine.pause();
      this.dispatch({ type: "setNeedle", needle: "raised" });
      this.dispatch({ type: "setPlayback", playback: "paused" });
    }, NEEDLE_ANIMATION_MS);
  }

  stop(): void {
    this.pendingStart = false;
    this.liftNeedle();
    this.speed.stopMotor();
    this.dispatch({ type: "setPlatter", platter: this.speed.platter });
  }

  seek(seconds: number): void {
    if (!this.hasTrack()) {
      return;
    }
    const next = clamp(seconds, 0, this.state.duration);
    this.engine.seek(next);
    this.dispatch({
      type: "setTransport",
      currentTime: next,
      currentRate: this.speed.currentRate,
      currentRpm: rpmFromPlaybackRate(this.speed.currentRate),
    });
  }

  seekByProgress(progress01: number): void {
    this.seek(clamp(progress01, 0, 1) * this.state.duration);
  }

  setPlaybackRate(rate: number): void {
    this.speed.setTargetRate(rate);
    this.dispatch({ type: "setTargetRate", targetRate: this.speed.targetRate });
  }

  setMasterVolume(value01: number): void {
    const volume = clamp(value01, 0, 1);
    this.dispatch({ type: "setVolume", masterVolume: volume });
    this.engine.setMasterGain(this.state.isMuted ? 0 : volume);
  }

  setMuted(isMuted: boolean): void {
    this.dispatch({ type: "setMuted", isMuted });
    this.engine.setMasterGain(isMuted ? 0 : this.state.masterVolume);
  }

  setVinylSettings(settings: Partial<VinylSettings>): void {
    const vinylSettings = { ...this.state.vinylSettings, ...settings };
    this.dispatch({ type: "setVinylSettings", vinylSettings });
    this.engine.setSettings(vinylSettings);
  }

  setPreset(preset: VinylPresetName): void {
    const vinylSettings = getPresetSettings(preset);
    this.dispatch({ type: "setPreset", preset, vinylSettings });
    this.engine.setSettings(vinylSettings);
  }

  beginScratch(): void {
    if (!this.hasTrack()) {
      return;
    }
    this.speed.beginScratch();
    this.engine.setScratching(true);
    this.dispatch({ type: "setScratching", scratching: true });
  }

  scratchByAngularDelta(deltaRadians: number, dtSeconds: number): void {
    if (!this.speed.scratching) {
      return;
    }
    const rate = signedRateFromAngularDelta(deltaRadians, dtSeconds);
    this.speed.setScratchRate(rate);
    this.engine.setRate(this.speed.currentRate);
  }

  endScratch(): void {
    this.speed.endScratch();
    this.engine.setScratching(false);
    this.dispatch({ type: "setScratching", scratching: false });
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    this.clearTimers();
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    await this.engine.dispose();
    this.listeners.clear();
  }

  private hasTrack(): boolean {
    return (
      this.state.playback !== "empty" &&
      this.state.playback !== "loading" &&
      this.state.duration > 0
    );
  }

  private startLoop(): void {
    if (this.raf || this.disposed) {
      return;
    }
    this.lastTick = performance.now();
    const loop = (now: number) => {
      if (this.disposed) {
        return;
      }
      const dt = Math.min(0.05, (now - this.lastTick) / 1000);
      this.lastTick = now;
      this.tick(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private tick(dt: number): void {
    this.speed.tick(dt);
    this.engine.setRate(this.speed.currentRate);

    if (this.pendingStart && this.speed.reachedStartThreshold()) {
      this.pendingStart = false;
      this.animateNeedleDown();
    }

    const currentTime = this.engine.getCurrentTime();
    const currentRpm = rpmFromPlaybackRate(this.speed.currentRate);
    this.state = {
      ...this.state,
      currentTime,
      currentRate: this.speed.currentRate,
      currentRpm,
      platter: this.speed.platter,
    };
    const now = performance.now();
    if (now - this.lastUiPush >= 80) {
      this.lastUiPush = now;
      this.notify();
    }
  }

  private animateNeedleDown(): void {
    this.dispatch({ type: "setNeedle", needle: "lowering" });
    window.clearTimeout(this.needleTimer);
    this.needleTimer = window.setTimeout(() => {
      this.engine.seek(this.state.currentTime);
      this.engine.setNeedleDown(true);
      this.engine.play();
      this.engine.setProgramGain(1);
      this.dispatch({ type: "setNeedle", needle: "down" });
      this.dispatch({ type: "setPlayback", playback: "playing" });
    }, NEEDLE_ANIMATION_MS);
  }

  private handleEnded(): void {
    this.engine.setProgramGain(0);
    this.engine.setNeedleDown(false);
    this.dispatch({ type: "setNeedle", needle: "parked" });
    this.dispatch({ type: "setPlayback", playback: "ended" });
    window.clearTimeout(this.endTimer);
    this.endTimer = window.setTimeout(() => {
      this.speed.stopMotor();
    }, END_SPINDOWN_MS);
  }

  private dispatch(action: PlayerAction): void {
    this.state = playerReducer(this.state, action);
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private clearTimers(): void {
    window.clearTimeout(this.needleTimer);
    window.clearTimeout(this.endTimer);
  }
}
