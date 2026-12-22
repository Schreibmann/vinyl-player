# VINYL PLAYER — Software Design & Development Specification

**Document type:** Agent-ready SDD / implementation specification  
**Version:** 1.0  
**Target:** Browser-based, local-first music player with real-time vinyl emulation and an interactive 3D turntable  
**Implementation language:** TypeScript  
**Backend:** None required

---

## 1. Product summary

Build a single-page web application that lets a user select an audio file from their device and play it through a real-time vinyl-record effect. The app must render a convincing, interactive 3D turntable. The turntable is not decorative: its platter, tonearm and stylus must control and reflect actual playback state.

The application must process audio locally in the browser. The selected file must never be uploaded to a server. Playback and DSP must continue without a backend.

### 1.1 Primary user journey

1. User opens the application.
2. User selects or drops an audio file into the app.
3. The app reads local file metadata and displays the track title and duration.
4. User presses **Start** or clicks the platter. The platter spins up.
5. User lowers the stylus. Audio begins, already passing through the vinyl DSP chain.
6. User adjusts sound controls while playback continues without restarting the track.
7. User lifts the stylus. Audio fades out and playback position freezes, while the platter may continue spinning.
8. User moves the raised stylus to another groove position and lowers it to resume from that point.
9. User changes platter speed. The visual rotation and audio playback rate change together.

### 1.2 Product goals

- Play local audio files without uploading them.
- Apply vinyl emulation in real time, not as an offline export step.
- Maintain stable playback while DSP controls are adjusted.
- Make the 3D turntable the main interaction surface.
- Support ordinary playback controls for users who do not want to interact with 3D objects.
- Work on modern desktop browsers and degrade gracefully on lower-powered devices.
- Keep the codebase small, modular and suitable for future extension into a PWA or desktop wrapper.

---

## 2. Technology decisions

### 2.1 Recommended stack

| Area | Technology | Reason |
|---|---|---|
| UI | React + TypeScript | Most of the application is interactive and stateful. |
| Build tooling | Vite | Lightweight SPA development and static production build. |
| 3D scene | Three.js directly | Real 3D geometry, materials, lighting, raycasting and animation. |
| Audio playback | HTMLAudioElement | Streams a local object URL without decoding the entire file into one large AudioBuffer. |
| Audio graph | Web Audio API | Connects the media source, DSP, analyser and master output. |
| Custom DSP | AudioWorkletProcessor | Executes custom audio processing on the Web Audio rendering thread. |
| Styling | CSS Modules or plain scoped CSS | Avoid adding a large component framework for a single-player interface. |
| Unit tests | Vitest | Test reducers, parameter mappings and DSP helpers. |
| Browser tests | Playwright | Test upload, playback controls, responsive layout and browser integration. |

Do not use Astro for the first release. Astro is valuable when most of a site is static content with isolated interactive components. This application is one continuous interactive experience, so a Vite + React SPA is simpler.

Do not use PixiJS for the primary renderer. PixiJS is a good choice for 2D/2.5D artwork, but this design benefits from actual 3D geometry, material response, perspective and object picking. Use Three.js directly rather than adding React Three Fiber unless the team has a strong reason to prefer a declarative 3D scene.

### 2.2 Dependency policy

Keep runtime dependencies minimal:

- `react`, `react-dom`
- `three`
- `vite`, `typescript`

Development/test dependencies:

- `vitest`
- `@testing-library/react`
- `@testing-library/user-event`
- `playwright`
- `biome` and a formatter selected by the repository conventions

Do not add Tone.js for the first release. The application only needs a compact, purpose-built DSP chain and should use native Web Audio primitives plus one custom AudioWorklet processor.

Do not add a global state library by default. Use a reducer or a small external player controller. Keep the audio engine and Three.js scene outside React's render loop.

### 2.3 Runtime constraints

- Development must work on `localhost`.
- Production deployment must use HTTPS because AudioWorklet is a secure-context feature in supported browsers.
- The first interaction that starts audio must resume the AudioContext from a user gesture to comply with browser autoplay restrictions.
- Detect AudioWorklet support before enabling vinyl DSP. Never silently claim the full effect is active when it is not.
- Do not use deprecated `ScriptProcessorNode` as a fallback.

---

## 3. High-level architecture

The project consists of four independent subsystems:

1. **React UI:** file selection, transport controls, effect controls, status and accessibility.
2. **Audio engine:** local file source, Web Audio graph, AudioWorklet DSP and playback clock.
3. **Three.js turntable:** geometry, materials, animation and pointer interaction.
4. **Player controller:** the single source of truth that coordinates audio, turntable and UI state.

### 3.1 Audio signal flow

```text
User-selected File
       |
       v
URL.createObjectURL(file)
       |
       v
HTMLAudioElement (streaming media playback)
       |
       v
MediaElementAudioSourceNode
       |
       v
AudioWorkletNode: VinylProcessor
  - wow / flutter modulation
  - vinyl EQ
  - saturation
  - surface noise
  - rumble
  - crackle / pops
       |
       v
Master GainNode
       |
       +------> AnalyserNode ------> VU meter / visual feedback
       |
       v
AudioContext.destination
```

Create the `MediaElementAudioSourceNode` only once for the lifetime of its associated HTMLAudioElement. Reuse the same element and source node when the user selects another file; replace the element's `src` instead of creating a new media source node for every track.

### 3.2 Audio source and file handling

- Use a hidden or visually integrated `<audio>` element.
- Load a selected file using `URL.createObjectURL(file)`.
- Do not read the entire file into memory with `File.arrayBuffer()` and `decodeAudioData()` for normal playback. The media element should handle streaming/decoding.
- Read `duration`, `currentTime`, `readyState`, `error` and metadata from the media element.
- Revoke the previous object URL when the file is replaced or the application is disposed.
- On file replacement: fade out, pause, reset the track position, update the media source, wait for metadata, then enable playback controls.
- Handle browser codec support at runtime. Expected common formats are MP3, WAV, OGG and FLAC where supported by the browser; AAC/M4A support varies by browser and operating system. Do not promise support based only on file extension.
- Use both a file picker and drag-and-drop.
- Validate that the selected file is audio where possible, but treat the browser's media error event as the final source of truth.
- Show a clear unsupported/corrupt-file error and preserve the rest of the application.

### 3.3 Local-first privacy requirements

- No audio file, file name, metadata or waveform may be sent to a remote server.
- No backend API is required for core functionality.
- No telemetry or analytics that includes local file metadata.
- Make it clear in the UI that audio is processed on the user's device.
- The production build must not contain an upload endpoint or code path for uploading audio.

---

## 4. Real-time vinyl DSP specification

### 4.1 Processing location

Implement a custom `AudioWorkletProcessor`, registered as `vinyl-processor`. All sample-by-sample DSP must happen inside the worklet, not in React, not in a `requestAnimationFrame` callback and not in a regular main-thread timer.

The worklet must:

- Process audio in the supplied render quanta.
- Avoid allocations, object creation, logging and expensive setup inside `process()`.
- Keep filter state, ring-buffer state, random-generator state and modulation phases between calls.
- Support mono and stereo input.
- Avoid NaN, Infinity and unbounded output.
- Receive setting changes through AudioParams or structured messages and apply smoothing to avoid zipper noise.
- Expose processor status/errors to the main thread through `MessagePort` where appropriate.

### 4.2 DSP stages and order

Implement this initial signal chain:

1. **Wow & Flutter:** small time-varying delay / resampling modulation using a ring buffer and fractional interpolation.
2. **Vinyl EQ:** high-pass filter, subtle low shelf and high-frequency roll-off.
3. **Saturation:** soft clipping / harmonic coloration with output compensation.
4. **Stereo width:** mid/side width adjustment; preserve mono compatibility.
5. **Surface noise:** quiet band-limited hiss.
6. **Rumble:** low-frequency turntable/mechanical noise.
7. **Crackle & Pops:** sparse, short impulses with variable amplitude and decay.
8. **Output safety:** soft limiting or conservative gain management to prevent digital clipping.

The order must be documented and remain deterministic for a fixed random seed where practical.

### 4.3 Wow & Flutter implementation

- Use a bounded ring buffer and fractional-delay interpolation. Four-point Catmull-Rom or Lagrange interpolation is preferred over nearest-neighbour sampling.
- Model slow wow and faster flutter as independent modulation sources.
- Add a small, smoothed random component for less mechanical repetition.
- Use sample-rate-aware modulation calculations.
- Do not allocate a new ring buffer when a UI slider changes. Reconfigure parameters in place.
- Smooth parameter transitions to avoid discontinuities.

Initial tuning targets:

| Parameter | Default | UI range |
|---|---:|---:|
| Wow depth | 0.25% | 0–1.0% |
| Wow rate | 0.55 Hz | 0.1–2.0 Hz |
| Flutter depth | 0.04% | 0–0.25% |
| Flutter rate | 5.5 Hz | 2–12 Hz |

The implementation may use a modulated delay rather than literal transport-speed modulation. The audible result must be pitch instability characteristic of a mechanical turntable, without causing cumulative playback-position drift.

### 4.4 EQ and saturation defaults

Use the previous offline `vinyl_effect.py` implementation as a tonal reference, not as code to port line-by-line. Its initial profile uses:

- High-pass around 25 Hz.
- Low shelf around 150 Hz, approximately +1 dB.
- High shelf around 8.5 kHz, approximately -3 dB.
- Gentle saturation around drive 1.18.
- Stereo width around 0.92.

Implement filters as stable biquad sections with coefficients updated only when parameters change. Smooth changes to avoid clicks.

The UI should expose at least:

- Tone / high-frequency roll-off.
- Saturation / drive.
- Stereo width.

The first release may keep the exact filter frequencies in an Advanced panel rather than exposing every coefficient.

### 4.5 Noise, rumble and crackle

- Generate noise inside the AudioWorklet using a lightweight PRNG.
- Use a band-limited hiss profile rather than unfiltered white noise.
- Use a separate low-frequency rumble generator.
- Generate crackle as sparse, short events with randomized polarity, intensity, duration and decay.
- Make left/right crackles slightly different while keeping some channel bleed so the stereo image does not sound artificially disconnected.
- Do not regenerate large noise arrays per render quantum.
- Noise and crackle must be disabled when the stylus is raised. They may remain audible while the platter rotates and the stylus is down, even when the source track is at a paused/held position if this mode is intentionally supported.

Parameter ranges:

| Parameter | Default | UI range |
|---|---:|---:|
| Surface noise | -47 dB relative to programme RMS | -80 to -25 dB |
| Rumble | -56 dB relative to programme RMS | -80 to -30 dB |
| Crackle density | 3 events/sec | 0–20 events/sec |
| Crackle intensity | -17 dB relative to programme RMS | -36 to -6 dB |
| Dry/Wet mix | 100% wet | 0–100% |

Use a slow RMS follower to estimate programme level for noise calibration. Clamp the estimate to a floor so silence cannot produce unstable gain. Keep the user-facing control labels understandable; show dB values in tooltips or Advanced mode.

### 4.6 Presets

Implement these presets as parameter objects, not hardcoded DSP branches:

- **Clean Vinyl:** mild wow/flutter, very low noise and crackle.
- **Warm Record:** subtle roll-off, light saturation, low surface noise.
- **Vintage:** audible wow/flutter, moderate hiss and occasional crackle.
- **Dusty Record:** more hiss, rumble and crackle.
- **Worn Record:** stronger modulation, more frequent pops and darker high end.
- **Custom:** user-edited parameters.

Switching presets while audio is playing must not restart playback. Interpolate or smooth parameter changes.

---

## 5. Playback speed and turntable mechanics

### 5.1 Playback-rate model

Use `HTMLMediaElement.playbackRate` for the main platter-speed multiplier and set `preservesPitch = false` where supported. This intentionally changes pitch along with playback speed, like playing a record at the wrong RPM.

Initial speed presets:

| Deck label | Visual RPM | Audio rate relative to 33⅓ RPM |
|---|---:|---:|
| Slow | 16⅔ RPM | 0.5x |
| Standard | 33⅓ RPM | 1.0x |
| Fast | 45 RPM | 1.35x |
| 78 | 78 RPM | 2.34x |

Also provide a fine speed slider, initially 0.5x–2.4x. The selected value must drive both audio playback rate and platter angular velocity.

Do not assign `playbackRate = 0` during spin-up. Start at a safe nonzero rate, keep output gain muted, ramp the rate to the target, then fade the audio in when the platter reaches the target speed.

### 5.2 Spin-up and spin-down

- Platter animation must use elapsed frame time (`deltaTime`), not a fixed number of degrees per frame.
- Target angular velocity is `2π * RPM / 60` radians per second.
- Spin-up should use an ease-out/inertia curve over approximately 1.2–2.0 seconds.
- Spin-down should use a slightly longer, natural deceleration curve over approximately 1.5–2.5 seconds.
- Audio playback rate must ramp with the visual speed curve.
- Do not allow the visual platter to show full speed while the audio is still at an unrelated rate.
- Use a single speed controller that exposes current RPM, target RPM and normalized spin state to both audio and 3D systems.

### 5.3 Tonearm and stylus

Create a tonearm with at least these animated parts:

- Pivot/base.
- Main arm tube.
- Counterweight.
- Headshell.
- Stylus/cantilever.

Required stylus states:

- `parked`: arm rests on its holder.
- `raised`: arm is over the record but stylus is lifted.
- `lowering`: animated transition into the groove.
- `down`: stylus is touching the record and audio may play.
- `lifting`: animated transition out of the groove.

The vertical stylus motion must be visible. Use a short, controlled easing animation; do not make the arm teleport between states.

### 5.4 Playback position and stylus tracking

- The media element's `currentTime` is the authoritative playback clock.
- Synchronize the stylus position to `currentTime / duration`.
- As playback progresses, move the stylus gradually from the outer groove toward the inner groove.
- Do not derive track progress from accumulated animation time; this would drift when playback is paused, throttled or rate-adjusted.
- When the user seeks, update media `currentTime` and move the tonearm to the matching groove position.

### 5.5 Direct 3D interactions

All 3D hit-testing must be implemented with Three.js `Raycaster` or equivalent object picking. Add generous invisible hit areas around small controls so they remain usable.

Required interactions:

1. **Click the platter:** toggle platter start/stop when no file is loaded; when a file is loaded, start the normal playback sequence.
2. **Click or drag the tonearm:** lift or lower the stylus; dragging while raised moves the stylus to a new groove position.
3. **Drag the raised stylus over the record:** map the pointer position to a normalized seek position (0–100%). Clamp it to the playable annulus and update the preview position.
4. **Release the stylus:** keep it raised until the user explicitly lowers it, or provide an optional “drop to play” interaction with clear visual feedback.
5. **Drag the speed control:** update target RPM and playback rate together.

For the first release, dragging with the stylus down to scratch the audio is optional. If implemented, it must be a separate explicit interaction mode and must not interfere with ordinary tonearm lifting.

### 5.6 Interaction rules

- **Start:** if the platter is stopped, spin it up; once it reaches the required threshold, lower the stylus and begin audible playback.
- **Lift needle:** fade programme audio out, pause the media element and freeze `currentTime`; keep the platter rotating if the motor is on.
- **Lower needle:** if the platter is already running, resume at the stored `currentTime`; if it is stopped, spin up first and then resume.
- **Stop:** lift the stylus, pause the media element and spin the platter down.
- **Pause button:** by default behaves like lifting the stylus, while keeping the platter spinning. Provide a separate Stop action for full shutdown.
- **Track ended:** raise/park the stylus, stop or keep the platter running according to the selected UX policy; default to platter spin-down after a short delay.
- **Changing RPM:** ramp speed without seeking or restarting the track.

---

## 6. Player state model

Keep logical playback state separate from visual animation state. The controller is the single source of truth.

### 6.1 Suggested state shape

```ts
type PlaybackStatus =
  | 'empty'
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'error';

type PlatterStatus =
  | 'stopped'
  | 'spinningUp'
  | 'running'
  | 'slowingDown';

type NeedleStatus =
  | 'parked'
  | 'raised'
  | 'lowering'
  | 'down'
  | 'lifting';

interface PlayerState {
  playback: PlaybackStatus;
  platter: PlatterStatus;
  needle: NeedleStatus;
  currentTime: number;
  duration: number;
  currentRate: number;
  targetRate: number;
  currentRpm: number;
  targetRpm: number;
  isMuted: boolean;
  masterVolume: number;
  fileName: string | null;
  error: string | null;
}
```

This is a suggested domain model, not a requirement to store every animation frame in React state. High-frequency values such as current RPM, current time and needle transform should be read through refs or a lightweight controller store and sampled by the UI at a reasonable frequency.

### 6.2 Invariants

- Playback cannot enter `playing` unless a valid media source exists, AudioContext is running, the platter has reached its start threshold and the stylus is down.
- When the needle is raised, programme audio is inaudible and the media position is not advancing.
- When the platter is stopped, current RPM is zero.
- Current playback rate and platter RPM must use the same normalized speed target.
- Replacing or unloading a file must stop playback and reset the needle to `parked`.
- A failed `audio.play()` promise must return the controller to a recoverable state and display an actionable error.
- The 3D scene must never independently change the media element outside the controller API.

### 6.3 Controller commands

Expose a typed API similar to:

```ts
interface PlayerController {
  loadFile(file: File): Promise<void>;
  unloadFile(): void;
  start(): Promise<void>;
  pauseByLiftingNeedle(): void;
  lowerNeedle(): Promise<void>;
  liftNeedle(): void;
  stop(): void;
  seek(seconds: number): void;
  seekByProgress(progress01: number): void;
  setPlaybackRate(rate: number): void;
  setMasterVolume(value01: number): void;
  setVinylSettings(settings: Partial<VinylSettings>): void;
  setPreset(preset: VinylPresetName): void;
  dispose(): Promise<void>;
}
```

UI controls and Three.js interactions must call these commands. Do not let UI components mutate audio nodes directly.

---

## 7. 3D turntable specification

### 7.1 Visual direction

Create a premium, photorealistic-inspired desktop turntable with a warm retro hi-fi aesthetic:

- Dark walnut or smoked oak plinth.
- Brushed aluminium platter rim.
- Black vinyl disc with fine concentric groove rings and a printed center label.
- Metallic tonearm, pivot, counterweight and visible stylus.
- Subtle status LEDs and physical speed selector.
- Soft studio lighting, realistic contact shadows and restrained reflections.
- Dark graphite/charcoal environment with warm cream typography and muted amber accents.

The result should feel like a physical hi-fi device, not a generic music-player card.

### 7.2 Scene construction

- Use a perspective or orthographic camera at a shallow top-front angle.
- Build the turntable from reusable Three.js meshes and groups.
- Use physically based materials (`MeshStandardMaterial` / `MeshPhysicalMaterial`) selectively.
- Generate vinyl grooves and label artwork using a CanvasTexture or bundled texture assets.
- Use a normal/roughness texture only where it materially improves the result.
- Use restrained shadows; avoid expensive real-time effects that do not visibly improve the scene.
- Provide a low-quality rendering mode that reduces pixel ratio and shadow quality.
- Use `WebGLRenderer.setAnimationLoop()` for the render loop.
- Dispose geometries, materials, textures and renderer resources when the scene unmounts.

### 7.3 Animation responsibilities

The scene receives a read-only view of player state and animates:

- Platter rotation.
- Speed-up and slow-down inertia.
- Tonearm swing.
- Stylus lift/lower motion.
- Tonearm tracking from outer to inner groove.
- Motor/power indicator.
- Optional subtle VU or level feedback in the 3D console.

Do not call React `setState()` on every animation frame. Keep Three.js animation in the Three.js loop and publish only coarse state changes to React.

### 7.4 Pointer and touch support

- Use raycasting for object selection.
- Support pointer events, mouse and touch through Pointer Events.
- Use pointer capture while dragging.
- Convert pointer coordinates into the turntable's local coordinate space.
- Prevent accidental page scrolling while directly dragging 3D controls on touch devices.
- Provide equivalent HTML buttons and sliders for every essential 3D action.

---

## 8. UI/UX specification

### 8.1 Main layout

Desktop layout:

- Header: product name, local-processing indicator, file picker.
- Main stage: large 3D turntable (primary focus).
- Side panel: vinyl preset and effect controls.
- Bottom transport strip: track title, elapsed/total time, seek bar, play/pause, stop, volume and speed.

Mobile layout:

- Turntable remains the primary visual element but scales to viewport width.
- Transport strip remains visible and touch-friendly.
- Effect controls move into a collapsible bottom sheet or drawer.
- Avoid tiny draggable 3D hit targets; retain conventional HTML controls.

### 8.2 Required controls

Transport:

- Load / Replace track.
- Play / Start.
- Pause / Lift needle.
- Stop / power down.
- Seek bar.
- Previous/next are not required for the first release.
- Master volume and mute.

Turntable:

- Stylus lift/lower.
- Platter start/stop.
- RPM presets and fine speed.

Vinyl effects:

- Preset selector.
- Dry/Wet mix.
- Wow.
- Flutter.
- Surface noise.
- Rumble.
- Crackle density/intensity.
- Saturation.
- Stereo width.
- Optional advanced EQ controls.

### 8.3 Track information

Display:

- File name (not assumed to be the embedded title).
- Duration.
- Current playback time.
- Playback speed / RPM.
- Audio channel count where available.
- AudioContext output sample rate if useful; do not label it as the source file’s native sample rate. Do not add a metadata parser solely to display source sample rate in the first release.

### 8.4 Feedback and micro-interactions

- Show a small status label: `NO RECORD`, `READY`, `SPINNING UP`, `PLAYING`, `NEEDLE LIFTED`, `STOPPING`, `ERROR`.
- Show an unobtrusive “Audio stays on this device” privacy indicator.
- Animate the tonearm and platter transitions; avoid excessive UI motion.
- Use subtle analog-style meters and mechanical switch feedback.
- Provide tooltips for technical parameters.

### 8.5 Keyboard accessibility

Provide keyboard shortcuts and display them in a help popover:

- Space: play/pause (lifting/lowering stylus according to state).
- S: stop / power down.
- Arrow Left / Right: seek by a small interval.
- Up / Down: master volume.
- R: cycle RPM preset.
- 1–5: select vinyl preset.

Do not intercept shortcuts while focus is inside a text input, range input or editable element.

All essential actions must be available as semantic HTML buttons, inputs and sliders with accessible names. The 3D scene cannot be the only way to operate the player. Respect `prefers-reduced-motion` by reducing decorative motion while preserving playback-state clarity.

---

## 9. Responsive and performance requirements

- Target a stable 60 FPS on a typical recent desktop GPU, with graceful degradation to 30 FPS on lower-powered devices.
- Cap renderer pixel ratio (for example, `Math.min(devicePixelRatio, 1.75)`) and expose a low-quality mode.
- Avoid unnecessary post-processing and large texture maps.
- Keep the audio worklet independent of the 3D render loop. A dropped animation frame must not interrupt audio.
- Do not run DSP on the main thread.
- Do not update React state for every audio sample or animation frame.
- Keep slider interactions smooth while audio is playing.
- Use a bounded worklet ring buffer and bounded event queues.
- Use `requestAnimationFrame` for UI visual sampling, not for audio timing.
- Ensure the app remains usable when the browser tab is backgrounded; explain that browser throttling may reduce visual animation while the audio engine follows browser background-audio policies.

### 9.1 Memory management

- Do not decode a long audio file into a full in-memory AudioBuffer for normal playback.
- Revoke object URLs on file replacement/unmount.
- Disconnect audio nodes and close AudioContext on final disposal.
- Reuse the audio element and its MediaElementAudioSourceNode.
- Dispose all Three.js resources on teardown.
- Avoid retaining old File objects after replacement.

---

## 10. Suggested project structure

```text
src/
  app/
    App.tsx
    main.tsx
    styles/
      tokens.css
      global.css
  components/
    Header/
    FileDropzone/
    TransportBar/
    TrackInfo/
    VinylControls/
    PresetSelector/
    VolumeControl/
    StatusIndicator/
  audio/
    AudioEngine.ts
    AudioGraph.ts
    PlayerController.ts
    types.ts
    presets.ts
    worklets/
      vinyl-processor.js
      dsp/
        filters.ts
        modulation.ts
        noise.ts
        saturation.ts
  turntable/
    TurntableCanvas.tsx
    TurntableScene.ts
    TurntableModel.ts
    TonearmController.ts
    PointerInteraction.ts
    materials/
    textures/
  state/
    playerReducer.ts
    playerSelectors.ts
  hooks/
    usePlayer.ts
    useAudioLevel.ts
  utils/
    formatTime.ts
    mediaSupport.ts
    clamp.ts
  tests/
    unit/
    integration/
    e2e/
public/
  models/        # optional GLB assets if used
  textures/      # optional bundled textures
```

Keep the AudioWorklet module self-contained. It must not import React, access the DOM, depend on the Three.js scene or call network APIs.

---

## 11. Implementation plan — staged delivery

The coding agent must implement and verify the project in stages. Do not build the entire application in one unverified pass.

### Stage 0 — Repository and technical spike

Tasks:

- Create a Vite + React + TypeScript project.
- Confirm production build and static hosting work.
- Confirm AudioContext, AudioWorklet and MediaElementAudioSourceNode work in the target browsers.
- Confirm a locally selected MP3/WAV file can play through a minimal AudioWorklet graph.
- Confirm Three.js can render a basic scene and accept pointer input.

Deliverables:

- Running app shell.
- Short technical notes documenting browser support and any limitations.
- Automated smoke tests for build and app startup.

Exit criteria:

- No backend is needed.
- Local file playback works through the Web Audio graph.
- The worklet loads in both development and production builds.

### Stage 1 — Local file player and transport

Tasks:

- Implement file picker and drag-and-drop.
- Implement object URL lifecycle and metadata loading.
- Implement play, pause, stop, seek, volume and error handling.
- Implement AudioContext lifecycle and autoplay unlock.
- Add accessible non-3D transport controls.

Exit criteria:

- User can load, play, pause, seek, replace and unload a local file.
- Replacing a file does not create duplicate media-source connections.
- Old object URLs are revoked.

### Stage 2 — Realtime vinyl DSP

Tasks:

- Implement the AudioWorklet processor.
- Implement wow/flutter, EQ, saturation, stereo width, hiss, rumble and crackle.
- Implement parameter smoothing and presets.
- Add dry/wet and master gain controls.
- Add AudioWorklet support detection and a graceful unsupported-browser state.

Exit criteria:

- Effect controls change the sound while the track is playing.
- No playback restart is required when changing parameters.
- No audible discontinuities occur during ordinary slider changes.
- Processor handles mono and stereo input and produces finite output values.

### Stage 3 — 3D turntable visualisation

Tasks:

- Create the scene, camera, lighting and turntable model.
- Add platter, vinyl grooves, label, tonearm, pivot, counterweight and stylus.
- Add platter rotation and spin-up/spin-down animation.
- Add low-quality rendering mode and resource disposal.

Exit criteria:

- Scene renders responsively and remains independent from the audio thread.
- Platter rotation is time-based and visually smooth.
- No React render loop is used for per-frame 3D animation.

### Stage 4 — Interactive turntable controls

Tasks:

- Implement raycast selection and pointer dragging.
- Implement tonearm raise/lower animation.
- Implement stylus position to playback-position mapping.
- Implement click/drag speed control.
- Connect all scene events to PlayerController commands.

Exit criteria:

- Raising the stylus fades out and pauses programme playback.
- Lowering the stylus resumes at the stored playback position.
- Platter rotation and audio playback rate remain synchronised.
- Dragging the raised stylus seeks to a corresponding position.

### Stage 5 — Visual polish, responsiveness and hardening

Tasks:

- Finalise retro hi-fi design language and responsive layouts.
- Add keyboard shortcuts, ARIA labels, focus handling and reduced-motion behaviour.
- Add browser compatibility and unsupported-file messages.
- Add performance instrumentation and clean disposal paths.
- Run all unit, integration and browser tests.

Exit criteria:

- All acceptance criteria in Section 12 pass.
- Production build works over HTTPS.
- Core functionality is usable without interacting with the 3D canvas.

---

## 12. Acceptance criteria

### Functional

- [ ] User can select a local audio file using a file picker.
- [ ] User can drag and drop a local audio file.
- [ ] The file is played locally and is never uploaded.
- [ ] File metadata and duration appear when available.
- [ ] The track can be played, paused, stopped and seeked.
- [ ] Vinyl DSP is active during playback.
- [ ] Wow, flutter, hiss, rumble, crackle, saturation and dry/wet controls work in real time.
- [ ] Presets can be selected without restarting playback.
- [ ] The record rotates at the selected RPM.
- [ ] Changing RPM changes the audio playback rate and pitch.
- [ ] Spin-up and spin-down visibly and audibly follow the same speed envelope.
- [ ] Raising the stylus fades audio out and freezes the track position.
- [ ] The platter can continue spinning while the stylus is raised.
- [ ] Lowering the stylus resumes playback from the current position.
- [ ] Dragging the raised stylus seeks to a corresponding position.
- [ ] UI state remains synchronised with media playback events.

### Audio quality and stability

- [ ] The worklet supports mono and stereo input.
- [ ] No NaN or Infinity values are emitted.
- [ ] Output is kept below digital clipping threshold.
- [ ] Changing parameters does not create noticeable clicks or playback restarts.
- [ ] No DSP processing is performed on the React/main UI thread.
- [ ] Audio continues if the 3D frame rate temporarily drops.

### Performance and lifecycle

- [ ] Long files are not fully decoded into a large AudioBuffer for normal playback.
- [ ] Object URLs are revoked when no longer needed.
- [ ] Audio nodes and Three.js resources are disposed on teardown.
- [ ] No React state update is issued for every animation frame or audio render quantum.
- [ ] Low-quality mode remains usable on a lower-powered device.

### Accessibility and compatibility

- [ ] Core transport and effect controls are accessible as semantic HTML controls.
- [ ] Keyboard shortcuts work and do not hijack text/range inputs.
- [ ] Reduced-motion preference is respected.
- [ ] AudioWorklet support and secure-context requirements are checked.
- [ ] Unsupported/corrupt audio files produce a useful error.
- [ ] The application remains usable if 3D rendering is unavailable or disabled, using a simplified fallback deck/control layout.

---

## 13. Testing strategy

### Unit tests

Test:

- Playback state transitions and invariants.
- RPM-to-playback-rate mapping.
- Playback-rate-to-platter-angular-velocity mapping.
- Seek progress clamping and stylus position mapping.
- Preset parameter values and validation.
- DSP helper functions and interpolation boundaries.
- PRNG determinism where a seed is provided.

### Audio integration tests

Use a browser-based test harness and generated test tones/noise. Verify:

- AudioContext unlock and worklet registration.
- Media element to worklet to destination graph connectivity.
- Worklet output is finite and bounded.
- Dry mode approximates the input signal within a documented tolerance.
- Wet mode measurably changes the signal.
- Noise/crackle are disabled when stylus is raised.
- Parameter updates do not reset media currentTime.

Do not rely only on mocked AudioContext objects for the main integration tests.

### End-to-end tests

Use Playwright to test:

1. Initial empty state.
2. Load a fixture audio file.
3. Start playback after a user gesture.
4. Verify progress advances.
5. Lift stylus and verify progress stops.
6. Lower stylus and verify progress resumes.
7. Change speed and verify `playbackRate` and displayed RPM update.
8. Change preset and verify no track restart.
9. Replace the file and verify the old track is no longer active.
10. Test responsive layout and basic keyboard controls.

Browser automation may not provide reliable physical audio-output assertions. Validate signal output through the Web Audio graph/test harness and use manual listening tests for subjective quality.

---

## 14. Error handling and edge cases

Handle explicitly:

- Empty file selection.
- Unsupported media format.
- Corrupt or truncated file.
- Audio metadata unavailable.
- AudioContext suspended or closed.
- AudioWorklet module failed to load.
- `audio.play()` rejected by browser policy.
- User replaces the file during playback.
- User unloads a file while the needle is down.
- Track ends while the platter is spinning.
- The tab becomes hidden or the device sleeps.
- WebGL context is lost or unavailable.
- AudioWorklet is unavailable.
- Very short audio files and files with a duration reported as `Infinity` or `NaN`.

Show a user-facing message and preserve a recoverable state. Do not leave the interface stuck in `playing` if the media element has stopped or errored.

---

## 15. Engineering rules for the coding agent

1. Keep the application frontend-only. Do not create a backend unless a later requirement explicitly asks for one.
2. Do not upload audio or metadata.
3. Use AudioWorklet for custom realtime DSP; do not use ScriptProcessorNode.
4. Keep all per-sample processing out of React and the main UI thread.
5. Keep the audio engine, player controller and Three.js scene in separate modules.
6. Do not allow Three.js components to mutate media elements directly; all actions must pass through PlayerController.
7. Use `HTMLAudioElement.currentTime` as the playback clock.
8. Use one speed controller for both platter RPM and audio playback rate.
9. Ensure all audio and 3D resources have explicit cleanup/disposal paths.
10. Do not introduce large libraries for functionality already provided by browser APIs or Three.js.
11. Implement the staged plan and run tests after each stage.
12. At the end of each stage, report changed files, commands executed, test results, known limitations and the next stage's prerequisites.
13. Do not mark an acceptance criterion as complete unless it has been tested or clearly identify it as unverified.

---

## 16. Technical references

- Vite documentation: https://vite.dev/guide/
- Astro Islands Architecture (reference for the framework decision): https://docs.astro.build/en/concepts/islands/
- MDN AudioWorklet: https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
- MDN AudioWorkletNode: https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletNode
- MDN MediaElementAudioSourceNode: https://developer.mozilla.org/en-US/docs/Web/API/MediaElementAudioSourceNode
- MDN HTMLMediaElement.playbackRate: https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playbackRate
- MDN HTMLMediaElement.preservesPitch: https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/preservesPitch
- Three.js WebGLRenderer: https://threejs.org/docs/pages/WebGLRenderer
- Three.js Raycaster: https://threejs.org/docs/pages/Raycaster
- PixiJS rendering docs (reference for the 2D alternative): https://pixijs.com/guides/components/renderers/

