# Tech Steering — Dead Media Relay

Hard constraints. If a proposed change breaks one of these, the change is wrong,
not the constraint.

## Platform

- **Pure front-end single page.** Vanilla HTML/CSS/JS only. No framework, no
  bundler, no build step, no backend, no database.
- Deploys as static files (GitHub Pages). Must also work opened from `file://`
  or any static server — therefore classic `<script>` tags and a shared global
  namespace (`window.DMR`), **not** ES modules (module CORS rules break
  `file://`).
- Zero paid APIs, zero keys, zero third-party CDNs at runtime.

## Audio — synthesized or nothing

- **Every sound is synthesized with the Web Audio API. There are no audio
  files in this repository and none may be added.**
  - Typewriter: high-passed white-noise burst + low thump per key (pitch
    jittered); carriage slide + bell on return.
  - Telegraph: one sine oscillator (~720 Hz) gated by the Morse scheduler.
  - Shortwave: looped white-noise buffer through a wandering band-pass filter;
    a carrier tone whose gain is traded against noise gain during fades.
  - Telefax: sawtooth stepper chirps per printed line + paper-friction noise.
- **One scheduler drives lamp and beeper together.** Morse playback advances
  element by element from a single chain; the visual callback and the
  oscillator start/stop are issued in the same step. Separate visual/audio
  timers are forbidden — they drift on long messages.
- AudioContext is created/resumed only from a user gesture (the SEND button).

## Morse

- International Morse for A–Z, 0–9 and common punctuation.
- Timing in dit units: dit = 1, dah = 3, intra-letter gap = 1, letter gap = 3,
  word gap = 7. Speed presets set the unit: slow 120 ms, medium 80 ms, fast 50 ms.
- The codec (`js/morse.js`) is pure logic with no DOM access, so it can be
  unit-tested headlessly in Node.

## Chinese input — decision record (fixed Day 1, do not reopen)

Chinese characters have no Morse code. Historical Chinese telegraphy used
four-digit codebooks, but shipping a codebook table is out of scope.
**Decision: transliterate Chinese to tone-less pinyin (built-in ~500-character
table for common characters), then send the pinyin as Latin-letter Morse.**
Characters outside the table are never silently dropped: the UI lists exactly
which characters were skipped. Full-width punctuation is normalized to ASCII.

## The telegram paper

- Drawn on an offscreen `<canvas>` (1000×1340) at download time; exported via
  `toBlob` as `telegram-YYYYMMDD-HHmm.png`.
- Aging (speckles, foxing, coffee ring, fold lines, burnt edges) is procedural
  and **seeded from the message text** — the same message always yields the
  same sheet. No image assets.
- Layout must never overflow: the Morse block auto-shrinks its font until it
  fits above the footer. (Regression note: `wrap()` measures with the canvas's
  *current* font — set the font before the first wrap call.)

## Performance & robustness

- Radio waveform uses cheap random-dot static, never per-pixel image work.
- Unsupported browsers (no Web Audio) degrade silently: visuals still run.
- All user text stays in the page. Nothing is transmitted anywhere.
