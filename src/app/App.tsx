import { useEffect, useRef, useState } from "react";
import { PlayerController } from "../audio/PlayerController";
import { PRESET_CYCLE } from "../audio/presets";
import { FileDropzone } from "../components/FileDropzone/FileDropzone";
import { Header } from "../components/Header/Header";
import { KeyboardHelp } from "../components/KeyboardHelp/KeyboardHelp";
import { PresetSelector } from "../components/PresetSelector/PresetSelector";
import { StatusIndicator } from "../components/StatusIndicator/StatusIndicator";
import { TransportBar } from "../components/TransportBar/TransportBar";
import { VinylControls } from "../components/VinylControls/VinylControls";
import { usePlayer } from "../hooks/usePlayer";
import { TurntableCanvas } from "../turntable/TurntableCanvas";
import { RPM_PRESETS } from "../utils/rpmMap";
import "./styles/global.css";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function App() {
  const [controller, setController] = useState<PlayerController | null>(null);
  const state = usePlayer(controller);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [effectsOpen, setEffectsOpen] = useState(false);
  const [lowQuality, setLowQuality] = useState(false);

  useEffect(() => {
    const instance = new PlayerController();
    setController(instance);
    return () => {
      void instance.dispose();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!controller || !state || isEditableTarget(event.target)) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (state.playback === "playing" && state.needle === "down") {
          controller.pauseByLiftingNeedle();
        } else {
          void controller.start();
        }
      }
      if (event.key === "s" || event.key === "S") {
        controller.stop();
      }
      if (event.key === "ArrowLeft") {
        controller.seek(state.currentTime - 5);
      }
      if (event.key === "ArrowRight") {
        controller.seek(state.currentTime + 5);
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        controller.setMasterVolume(state.masterVolume + 0.05);
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        controller.setMasterVolume(state.masterVolume - 0.05);
      }
      if (event.key === "r" || event.key === "R") {
        const index = RPM_PRESETS.findIndex(
          (preset) => Math.abs(preset.rate - state.targetRate) < 0.02,
        );
        const next = RPM_PRESETS[(index + 1) % RPM_PRESETS.length];
        if (next) {
          controller.setPlaybackRate(next.rate);
        }
      }
      if (event.key >= "1" && event.key <= "5") {
        const preset = PRESET_CYCLE[Number(event.key) - 1];
        if (preset) {
          controller.setPreset(preset);
        }
      }
      if (event.key === "?" || event.key === "h" || event.key === "H") {
        setHelpOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [controller, state]);

  const loadFile = (file: File) => {
    if (!controller) {
      return;
    }
    void controller.loadFile(file);
  };

  if (!controller || !state) {
    return null;
  }

  return (
    <FileDropzone onFile={loadFile}>
      <div className="app-shell">
        <div className="player-column">
          <div>
            <Header />
            <input
              ref={fileInputRef}
              className="visually-hidden"
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  loadFile(file);
                }
                event.target.value = "";
              }}
            />
            {!state.workletAvailable ? (
              <p className="banner-error">
                This browser cannot run the vinyl engine. Playback needs
                AudioWorklet over localhost or HTTPS.
              </p>
            ) : null}
            {state.error ? <p className="banner-error">{state.error}</p> : null}
          </div>
          <main className="turntable-stage">
            <StatusIndicator state={state} />
            <button
              type="button"
              className="primary-button deck-file-button"
              onClick={() => {
                fileInputRef.current?.click();
              }}
            >
              {state.fileName ? "Replace track" : "Choose audio file"}
            </button>
            {state.playback === "empty" ? (
              <p className="empty-hint">
                Drop an audio file here, or choose one to load a record.
              </p>
            ) : null}
            <TurntableCanvas controller={controller} lowQuality={lowQuality} />
          </main>
          <TransportBar controller={controller} state={state} />
        </div>
        <aside
          className={
            effectsOpen ? "effects-panel effects-open" : "effects-panel"
          }
        >
          <div className="effects-toolbar">
            <h2>Sound</h2>
            <button
              type="button"
              className="mobile-only"
              onClick={() => {
                setEffectsOpen((open) => !open);
              }}
            >
              {effectsOpen ? "Hide controls" : "Effect controls"}
            </button>
          </div>
          <PresetSelector
            preset={state.preset}
            onPreset={(preset) => {
              controller.setPreset(preset);
            }}
          />
          <VinylControls
            settings={state.vinylSettings}
            onChange={(settings) => {
              controller.setVinylSettings(settings);
            }}
          />
          <label className="quality-toggle">
            <input
              type="checkbox"
              checked={lowQuality}
              onChange={(event) => {
                setLowQuality(event.target.checked);
              }}
            />
            Low quality graphics
          </label>
          <button
            type="button"
            onClick={() => {
              setHelpOpen(true);
            }}
          >
            Keyboard shortcuts
          </button>
        </aside>
      </div>
      <KeyboardHelp
        open={helpOpen}
        onClose={() => {
          setHelpOpen(false);
        }}
      />
    </FileDropzone>
  );
}
