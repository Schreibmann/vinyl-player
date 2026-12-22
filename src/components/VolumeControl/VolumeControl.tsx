interface VolumeControlProps {
  volume: number;
  muted: boolean;
  onVolume: (value: number) => void;
  onToggleMute: () => void;
}

export function VolumeControl({
  volume,
  muted,
  onVolume,
  onToggleMute,
}: VolumeControlProps) {
  return (
    <div className="volume-control">
      <button type="button" onClick={onToggleMute}>
        {muted ? "Unmute" : "Mute"}
      </button>
      <label>
        Volume
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(event) => {
            onVolume(Number(event.target.value));
          }}
        />
      </label>
    </div>
  );
}
