import { describe, expect, it } from "vitest";
import {
  createInitialPlayerState,
  playerReducer,
} from "../../state/playerReducer";

describe("playerReducer", () => {
  it("starts empty with the needle parked", () => {
    const state = createInitialPlayerState();
    expect(state.playback).toBe("empty");
    expect(state.needle).toBe("parked");
    expect(state.platter).toBe("stopped");
  });

  it("moves to loading when a file is chosen", () => {
    const state = playerReducer(createInitialPlayerState(), {
      type: "loadStart",
      fileName: "song.wav",
    });
    expect(state.playback).toBe("loading");
    expect(state.fileName).toBe("song.wav");
  });

  it("becomes ready after a successful load", () => {
    const loading = playerReducer(createInitialPlayerState(), {
      type: "loadStart",
      fileName: "song.wav",
    });
    const ready = playerReducer(loading, {
      type: "loadSuccess",
      duration: 12,
      channelCount: 2,
      sampleRate: 44100,
    });
    expect(ready.playback).toBe("ready");
    expect(ready.duration).toBe(12);
    expect(ready.needle).toBe("parked");
  });

  it("stores a recoverable error", () => {
    const loading = playerReducer(createInitialPlayerState(), {
      type: "loadStart",
      fileName: "bad.wav",
    });
    const failed = playerReducer(loading, {
      type: "fail",
      error: "This file could not be decoded.",
    });
    expect(failed.playback).toBe("error");
    expect(failed.error).toBe("This file could not be decoded.");
  });

  it("resets to empty on unload", () => {
    const loading = playerReducer(createInitialPlayerState(), {
      type: "loadStart",
      fileName: "song.wav",
    });
    const ready = playerReducer(loading, {
      type: "loadSuccess",
      duration: 12,
      channelCount: 2,
      sampleRate: 44100,
    });
    const empty = playerReducer(ready, { type: "unload" });
    expect(empty.playback).toBe("empty");
    expect(empty.fileName).toBeNull();
    expect(empty.needle).toBe("parked");
  });
});
