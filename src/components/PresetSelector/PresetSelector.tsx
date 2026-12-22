import { PRESET_CYCLE, PRESET_LABELS } from "../../audio/presets";
import type { VinylPresetName } from "../../audio/types";

interface PresetSelectorProps {
  preset: VinylPresetName;
  onPreset: (preset: VinylPresetName) => void;
}

export function PresetSelector({ preset, onPreset }: PresetSelectorProps) {
  return (
    <fieldset className="preset-selector">
      <legend>Vinyl preset</legend>
      <div className="preset-list">
        {PRESET_CYCLE.map((name, index) => (
          <button
            key={name}
            type="button"
            className={preset === name ? "chip chip-active" : "chip"}
            onClick={() => {
              onPreset(name);
            }}
          >
            {index + 1} {PRESET_LABELS[name]}
          </button>
        ))}
        <button
          type="button"
          className={preset === "custom" ? "chip chip-active" : "chip"}
          onClick={() => {
            onPreset("custom");
          }}
        >
          Custom
        </button>
      </div>
    </fieldset>
  );
}
