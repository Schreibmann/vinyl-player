import { describe, expect, it } from "vitest";
import { createInitialPlayerState } from "../../state/playerReducer";

describe("app smoke", () => {
  it("creates an empty player state", () => {
    expect(createInitialPlayerState().playback).toBe("empty");
  });
});
