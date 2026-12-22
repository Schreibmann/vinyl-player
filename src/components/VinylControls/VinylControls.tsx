import type { VinylSettings } from "../../audio/types";

interface VinylControlsProps {
  settings: VinylSettings;
  onChange: (settings: Partial<VinylSettings>) => void;
}

interface SliderSpec {
  key: keyof VinylSettings;
  label: string;
  min: number;
  max: number;
  step: number;
  hint: string;
}

const SLIDERS: SliderSpec[] = [
  {
    key: "dryWet",
    label: "Dry / Wet",
    min: 0,
    max: 1,
    step: 0.01,
    hint: "How much of the vinyl chain is mixed in",
  },
  {
    key: "wowDepth",
    label: "Wow",
    min: 0,
    max: 0.01,
    step: 0.0001,
    hint: "Slow pitch drift",
  },
  {
    key: "flutterDepth",
    label: "Flutter",
    min: 0,
    max: 0.0025,
    step: 0.00005,
    hint: "Faster pitch shimmer",
  },
  {
    key: "surfaceNoiseDb",
    label: "Surface noise",
    min: -80,
    max: -25,
    step: 1,
    hint: "Shown in dB relative to the music",
  },
  {
    key: "rumbleDb",
    label: "Rumble",
    min: -80,
    max: -30,
    step: 1,
    hint: "Low mechanical noise in dB",
  },
  {
    key: "crackleDensity",
    label: "Crackle",
    min: 0,
    max: 20,
    step: 0.1,
    hint: "Pops per second",
  },
  {
    key: "crackleIntensityDb",
    label: "Crackle intensity",
    min: -36,
    max: -6,
    step: 1,
    hint: "Pop loudness in dB",
  },
  {
    key: "drive",
    label: "Saturation",
    min: 1,
    max: 1.8,
    step: 0.01,
    hint: "Harmonic drive",
  },
  {
    key: "stereoWidth",
    label: "Stereo width",
    min: 0,
    max: 1.2,
    step: 0.01,
    hint: "1 keeps the original width",
  },
  {
    key: "tone",
    label: "Tone",
    min: 0,
    max: 1,
    step: 0.01,
    hint: "High-frequency roll-off",
  },
];

export function VinylControls({ settings, onChange }: VinylControlsProps) {
  return (
    <div className="vinyl-controls">
      {SLIDERS.map((slider) => (
        <label key={slider.key} title={slider.hint}>
          {slider.label}
          <input
            type="range"
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={settings[slider.key]}
            onChange={(event) => {
              onChange({ [slider.key]: Number(event.target.value) });
            }}
          />
        </label>
      ))}
    </div>
  );
}
