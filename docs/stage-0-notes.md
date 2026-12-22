# Stage 0 notes

## Runtime

- Development is intended for `localhost` or `127.0.0.1`.
- AudioWorklet requires a secure context. Production hosting must use HTTPS.
- The app decodes the selected file in the browser with `AudioContext.decodeAudioData()`. The file is not uploaded.

## Playback engine

- Playback uses a decoded PCM buffer read by the `vinyl-processor` AudioWorklet.
- Signed playback rate is supported, including reverse, so platter scratch can move the playhead backwards.
- `HTMLAudioElement.playbackRate` is not used, because it cannot play in reverse.

## Decode support

Browser decode support varies. Common local files that usually work: WAV, MP3, OGG, and often FLAC. AAC/M4A depends on the browser and OS. A failed decode shows an error and leaves the player recoverable.

## Memory

A long stereo file is fully decoded into memory. Very large files may fail to decode; the UI reports that failure instead of starting playback.

## Graphics

Three.js renders the turntable when WebGL is available. If WebGL is missing or the context is lost, the fallback platter remains usable.

## Known limitations

- Playwright cannot reliably assert audible output. Signal checks belong in a browser audio harness and manual listening.
- Tab backgrounding may throttle animation; audio follows the browser's background audio policy.
