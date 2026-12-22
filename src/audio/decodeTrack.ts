import type { DecodedTrack } from "./types";

export class DecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DecodeError";
  }
}

export async function decodeTrack(
  file: File,
  context: AudioContext,
): Promise<DecodedTrack> {
  if (file.size === 0) {
    throw new DecodeError("The selected file is empty.");
  }

  let encoded: ArrayBuffer;
  try {
    encoded = await file.arrayBuffer();
  } catch {
    throw new DecodeError("The selected file could not be read.");
  }

  let buffer: AudioBuffer;
  try {
    buffer = await context.decodeAudioData(encoded.slice(0));
  } catch {
    throw new DecodeError(
      "This file could not be decoded. Try MP3, WAV, OGG, or FLAC.",
    );
  }

  if (
    !Number.isFinite(buffer.duration) ||
    buffer.duration <= 0 ||
    buffer.length < 2
  ) {
    throw new DecodeError("This file has no usable audio duration.");
  }

  const left = buffer.getChannelData(0).slice();
  const right =
    buffer.numberOfChannels > 1
      ? buffer.getChannelData(1).slice()
      : left.slice();

  return {
    left,
    right,
    sampleRate: buffer.sampleRate,
    channelCount: buffer.numberOfChannels,
    duration: buffer.duration,
  };
}
