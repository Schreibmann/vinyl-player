import type { VinylSettings, WorkletOutboundMessage } from "./types";
import vinylProcessorUrl from "./worklets/vinyl-processor.ts?worker&url";

export class AudioGraph {
  readonly context: AudioContext;
  readonly analyser: AnalyserNode;
  readonly masterGain: GainNode;
  private worklet: AudioWorkletNode | null = null;
  private timeListener:
    | ((currentTime: number, playing: boolean) => void)
    | null = null;
  private endedListener: (() => void) | null = null;

  constructor(context: AudioContext) {
    this.context = context;
    this.masterGain = context.createGain();
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 256;
    this.masterGain.connect(this.analyser);
    this.analyser.connect(context.destination);
  }

  async initWorklet(): Promise<void> {
    await this.context.audioWorklet.addModule(vinylProcessorUrl);
    this.worklet = new AudioWorkletNode(this.context, "vinyl-processor", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    this.worklet.connect(this.masterGain);
    this.worklet.port.onmessage = (
      event: MessageEvent<WorkletOutboundMessage>,
    ) => {
      const message = event.data;
      if (message.type === "time") {
        this.timeListener?.(message.currentTime, message.playing);
      }
      if (message.type === "ended") {
        this.endedListener?.();
      }
    };
  }

  onTime(listener: (currentTime: number, playing: boolean) => void): void {
    this.timeListener = listener;
  }

  onEnded(listener: () => void): void {
    this.endedListener = listener;
  }

  loadPcm(left: Float32Array, right: Float32Array, sampleRate: number): void {
    const leftCopy = left.slice();
    const rightCopy = right.slice();
    this.post({ type: "load", left: leftCopy, right: rightCopy, sampleRate }, [
      leftCopy.buffer,
      rightCopy.buffer,
    ]);
  }

  unload(): void {
    this.post({ type: "unload" });
  }

  play(): void {
    this.post({ type: "play" });
  }

  pause(): void {
    this.post({ type: "pause" });
  }

  seek(seconds: number): void {
    this.post({ type: "seek", seconds });
  }

  setRate(rate: number): void {
    this.post({ type: "setRate", rate });
  }

  setProgramGain(gain: number): void {
    this.post({ type: "setProgramGain", gain });
  }

  setNeedleDown(down: boolean): void {
    this.post({ type: "setNeedleDown", down });
  }

  setScratching(scratching: boolean): void {
    this.post({ type: "setScratching", scratching });
  }

  setSettings(settings: VinylSettings): void {
    this.post({ type: "setSettings", settings });
  }

  setMasterGain(value: number): void {
    this.masterGain.gain.setTargetAtTime(value, this.context.currentTime, 0.02);
  }

  dispose(): void {
    this.worklet?.disconnect();
    this.worklet = null;
    this.masterGain.disconnect();
    this.analyser.disconnect();
  }

  private post(message: object, transfer?: Transferable[]): void {
    if (!this.worklet) {
      return;
    }
    if (transfer) {
      this.worklet.port.postMessage(message, transfer);
      return;
    }
    this.worklet.port.postMessage(message);
  }
}
