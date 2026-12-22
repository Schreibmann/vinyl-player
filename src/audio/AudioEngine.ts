import { AudioGraph } from "./AudioGraph";
import { decodeTrack } from "./decodeTrack";
import type { DecodedTrack, VinylSettings } from "./types";
import { isAudioWorkletAvailable } from "./workletSupport";

export class AudioEngine {
  private context: AudioContext | null = null;
  private graph: AudioGraph | null = null;
  private currentTime = 0;
  private playing = false;
  workletAvailable = isAudioWorkletAvailable();

  getContext(): AudioContext | null {
    return this.context;
  }

  getAnalyser(): AnalyserNode | null {
    return this.graph?.analyser ?? null;
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  async unlock(): Promise<void> {
    if (!this.workletAvailable) {
      throw new Error("This browser cannot run the vinyl audio engine.");
    }
    if (!this.context) {
      this.context = new AudioContext();
      this.graph = new AudioGraph(this.context);
      this.graph.onTime((currentTime, playing) => {
        this.currentTime = currentTime;
        this.playing = playing;
      });
      await this.graph.initWorklet();
    }
    if (this.context.state !== "running") {
      await this.context.resume();
    }
  }

  onEnded(listener: () => void): void {
    this.graph?.onEnded(listener);
  }

  async loadFile(file: File): Promise<DecodedTrack> {
    await this.unlock();
    if (!this.context || !this.graph) {
      throw new Error("Audio engine is not ready.");
    }
    const track = await decodeTrack(file, this.context);
    this.graph.loadPcm(track.left, track.right, track.sampleRate);
    this.currentTime = 0;
    this.playing = false;
    return track;
  }

  unload(): void {
    this.graph?.pause();
    this.graph?.setProgramGain(0);
    this.graph?.unload();
    this.currentTime = 0;
    this.playing = false;
  }

  play(): void {
    this.graph?.play();
    this.playing = true;
  }

  pause(): void {
    this.graph?.pause();
    this.playing = false;
  }

  seek(seconds: number): void {
    this.graph?.seek(seconds);
    this.currentTime = seconds;
  }

  setRate(rate: number): void {
    this.graph?.setRate(rate);
  }

  setProgramGain(gain: number): void {
    this.graph?.setProgramGain(gain);
  }

  setNeedleDown(down: boolean): void {
    this.graph?.setNeedleDown(down);
  }

  setScratching(scratching: boolean): void {
    this.graph?.setScratching(scratching);
  }

  setSettings(settings: VinylSettings): void {
    this.graph?.setSettings(settings);
  }

  setMasterGain(value: number): void {
    this.graph?.setMasterGain(value);
  }

  async dispose(): Promise<void> {
    this.graph?.dispose();
    this.graph = null;
    if (this.context) {
      await this.context.close();
      this.context = null;
    }
  }
}
