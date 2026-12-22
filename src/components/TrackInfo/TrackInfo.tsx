import type { PlayerState } from "../../audio/types";
import { formatTime } from "../../utils/formatTime";
import { formatRpm } from "../../utils/rpmMap";

interface TrackInfoProps {
  state: PlayerState;
}

export function TrackInfo({ state }: TrackInfoProps) {
  return (
    <div className="track-info">
      <p className="track-name">{state.fileName ?? "No record loaded"}</p>
      <p className="track-meta">
        {formatTime(state.currentTime)} / {formatTime(state.duration)}
        {state.duration > 0 ? ` · ${formatRpm(state.currentRpm)} RPM` : ""}
        {state.channelCount
          ? ` · ${state.channelCount === 1 ? "Mono" : "Stereo"}`
          : ""}
      </p>
    </div>
  );
}
