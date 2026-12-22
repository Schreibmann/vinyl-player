import type { PlayerController } from "../../audio/PlayerController";
import type { PlayerState } from "../../audio/types";
import { RPM_PRESETS } from "../../utils/rpmMap";
import { TrackInfo } from "../TrackInfo/TrackInfo";
import { VolumeControl } from "../VolumeControl/VolumeControl";

interface TransportBarProps {
  controller: PlayerController;
  state: PlayerState;
}

export function TransportBar({ controller, state }: TransportBarProps) {
  const disabled = state.duration <= 0;
  const playing = state.playback === "playing" && state.needle === "down";

  return (
    <footer className="transport-bar">
      <TrackInfo state={state} />
      <label className="seek-label">
        Seek
        <input
          type="range"
          min={0}
          max={state.duration || 1}
          step={0.01}
          value={state.currentTime}
          disabled={disabled}
          onChange={(event) => {
            controller.seek(Number(event.target.value));
          }}
        />
      </label>
      <div className="transport-actions">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (playing) {
              controller.pauseByLiftingNeedle();
            } else {
              void controller.start();
            }
          }}
        >
          {playing ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            controller.stop();
          }}
        >
          Stop
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (state.needle === "down") {
              controller.liftNeedle();
            } else {
              void controller.lowerNeedle();
            }
          }}
        >
          {state.needle === "down" ? "Lift needle" : "Lower needle"}
        </button>
        <VolumeControl
          volume={state.masterVolume}
          muted={state.isMuted}
          onVolume={(value) => {
            controller.setMasterVolume(value);
          }}
          onToggleMute={() => {
            controller.setMuted(!state.isMuted);
          }}
        />
      </div>
      <div className="speed-row">
        {RPM_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={
              Math.abs(state.targetRate - preset.rate) < 0.02
                ? "chip chip-active"
                : "chip"
            }
            onClick={() => {
              controller.setPlaybackRate(preset.rate);
            }}
          >
            {preset.label}
          </button>
        ))}
        <label>
          Fine speed
          <input
            type="range"
            min={0.5}
            max={2.4}
            step={0.01}
            value={state.targetRate}
            onChange={(event) => {
              controller.setPlaybackRate(Number(event.target.value));
            }}
          />
        </label>
      </div>
    </footer>
  );
}
