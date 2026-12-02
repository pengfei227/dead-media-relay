# Design — Dead Media Relay

## Architecture

```
            ┌─────────────┐   tokens    ┌──────────────┐
 input ───► │  morse.js   │ ──────────► │  audio.js    │ ──► speakers
 (text)     │ codec+pinyin│             │ MorsePlayer  │ ──► lamp (callback)
            └─────────────┘             └──────────────┘
                   ▲                           ▲
                   │ plan                      │ envelope
            ┌─────────────┐   state     ┌──────────────┐
            │   app.js    │ ◄────────── │  radio stage │ (canvas waveform)
            │ state mach. │             └──────────────┘
            └─────────────┘
                   │ data {raw, transmit, morse, date}
                   ▼
            ┌─────────────┐
            │  paper.js   │ ──► canvas 1000×1340 ──► PNG download
            └─────────────┘
            ┌─────────────┐
            │  game.js    │ ──► reuses morse.js + audio.MorsePlayer
            └─────────────┘
```

## Relay state machine (app.js)

States: `input → typewriter → morse → radio → fax → done`.

- Each stage is a function taking a `done` callback; stages chain by callback,
  never by polling.
- A single `run` object carries the message plan (`raw`, `transmit`,
  `morseDisplay`, `date`), the speed unit, the Morse token timeline with a
  token→character map, and cancellation flags.
- `cancelRun()` clears all pending timers and stops the player and radio;
  starting a new run cancels the old one first.
- The progress rail mirrors the state: earlier steps `done`, current `active`.
- **Retransmit** is a loop edge on `radio` only: `radioAttempt` increments and
  the radio stage re-enters with a gentler fade script. Earlier stages are
  untouched, per requirements R4.

## Audio scheduler (audio.js) — the anti-drift design

`MorsePlayer` holds a flat token list (`dit | dah | gap`). It schedules **one
element at a time**: start the oscillator, invoke the visual callback in the
same tick, set one timeout for the element's duration, then step. Because
light and sound are issued from the same step function against the same
token, they cannot drift apart — there is no second clock. Pause clears the
pending timeout and silences the oscillator; resume steps from the stored
index. Speed changes simply mutate `player.unit`, affecting later elements.

All other sounds are fire-and-forget syntheses (noise bursts, chirps) built
from a pre-generated 2-second white-noise buffer.

## Radio stage

- The waveform's amplitude envelope is sampled from the real Morse token
  timeline (720 samples), so what crosses the screen *is* the message.
- Fade script, attempt 1: a survivable fade at ~34% (depth 0.75), then a fatal
  fade at ~68% that halts the run and surfaces RETRANSMIT. Attempt 2: one
  mild fade, then success. This guarantees every visitor experiences the
  retransmit beat exactly once.
- Visual fade amount is fed to `Radio.setFade()` each frame, trading carrier
  gain against noise gain — ears and eyes fade together.

## Telegram paper (paper.js)

Fixed 1000×1340 canvas. Sections: header → meta → office stamp → message →
transmitted text → Morse block → footer ("73").

- Aging is drawn first (base gradient, fibre speckle, foxing spots, coffee
  ring, two fold lines, edge burn) using a mulberry32 PRNG seeded by an
  FNV-1a hash of the message — deterministic per message.
- Text wraps by `measureText`. The Morse block auto-shrinks (21 px → 12 px)
  until its wrapped height fits above the footer.
- **Known pitfall (fixed during build):** `wrap()` measures with the canvas's
  current font. The font must be assigned before the first wrap call, or the
  previous label font is used for measuring and lines overflow the sheet.

## Decode Challenge (game.js)

Independent state machine: `idle → asking → reveal → … → card`.
Rounds 1–6 letters, 7–10 words from a fixed word list. Options are the target
plus three shuffled distractors. Scoring: 100 base + 2/second left + streak
bonus (10 per streak level, capped 50) − 20 if the target was replayed more
than once. Wrong/timeout reveals the answer and replays its code at teaching
speed. Ranks: <450 Trainee, <850 Operator, <1250 Skilled, ≥1250 Chief.

## Error handling

- No Web Audio: `ensure()` returns null and every sound function no-ops;
  visuals continue.
- No transmittable characters: run refuses to start, warning shown.
- Canvas `toBlob` missing: falls back to `toDataURL`.
