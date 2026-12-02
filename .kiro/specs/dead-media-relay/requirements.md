# Requirements — Dead Media Relay

Each requirement is written as a user story with acceptance criteria that can
be verified by hand in a browser.

## R1 — Compose

**Story:** As a visitor, I type one sentence (up to 60 characters, English or
Chinese) and press SEND, so that the relay starts.

Acceptance:
- [ ] Pressing SEND (or Ctrl/⌘+Enter) with non-empty input starts the
      typewriter leg within 1 second.
- [ ] Empty input shakes the box and starts nothing.
- [ ] Chinese characters are converted to pinyin for transmission; any
      character that cannot be converted is listed by name in a note under
      the input — never silently dropped.
- [ ] If the input contains no transmittable character at all, a warning is
      shown and nothing starts.
- [ ] A character counter shows `n / 60` live.

## R2 — Typewriter leg

**Story:** As a visitor, I watch my sentence typed onto a paper strip with
mechanical key sounds, so the message feels physically committed.

Acceptance:
- [ ] Characters appear one at a time (~50–110 ms apart, jittered) with a
      synthesized key-click per character.
- [ ] No character is ever erased or corrected (typewriters have no backspace).
- [ ] At the end, a carriage-return sound (slide + bell) plays and the strip
      visually "tears off" before the next leg starts automatically.

## R3 — Morse key leg

**Story:** As a visitor, I watch and hear my message sent as real Morse code,
so I can follow along character by character.

Acceptance:
- [ ] Lamp flashes and beeper sounds are driven by one scheduler: on a long
      message (60 chars) the last character's flash and beep still coincide.
- [ ] Timing follows dit=1, dah=3, letter gap=3, word gap=7 units.
- [ ] Speed can be switched slow/medium/fast (120/80/50 ms units), including
      mid-transmission; a pause/resume button works.
- [ ] A follow-along strip shows every character with its code; the character
      being sent is highlighted, sent characters are marked, and a
      "NOW SENDING" readout shows the current character and code.

## R4 — Shortwave leg

**Story:** As a visitor, I watch my signal cross a field of static and barely
survive, so the journey feels earned.

Acceptance:
- [ ] A waveform (whose envelope is the actual Morse signal) sweeps across a
      noise canvas; static audio plays underneath with a tuning wobble.
- [ ] The signal fades at least once (waveform collapses, static swells) and
      is then lost once: animation stops, status reads `SIGNAL LOST`, and a
      RETRANSMIT button appears.
- [ ] RETRANSMIT re-runs only the radio leg — typewriter and Morse legs are
      not repeated — and the second attempt gets through.
- [ ] On success the status reads `RECEIVED` and the relay advances on its own.

## R5 — Telefax leg and the telegram paper

**Story:** As a visitor, I receive a printed telegram sheet and download it as
a PNG keepsake.

Acceptance:
- [ ] The sheet prints line by line with a stepper-motor fax sound per line
      and a moving print-head shadow; the office stamp lands at the end with
      a thud.
- [ ] The sheet shows: TELEGRAM header, office name, date/time, route,
      word/char counts, the original message, the transmitted text, the full
      Morse code, and the "73" sign-off.
- [ ] DOWNLOAD produces `telegram-YYYYMMDD-HHmm.png` (1000×1340) whose paper
      looks aged (speckles, stains, folds, coffee ring, burnt edges) and
      whose layout never overflows — verified with a 60-character message.
- [ ] The same message always produces the same sheet (seeded aging).

## R6 — Decode Challenge

**Story:** As a visitor, I play listener: the key sends a letter or word by
lamp and beep only, and I guess it against the clock.

Acceptance:
- [ ] A game is 10 rounds: rounds 1–6 single letters, 7–10 short words, each
      with 4 options and a countdown bar (18 s / 30 s).
- [ ] Correct answers score 100 + speed bonus + streak bonus; using extra
      replays costs points. Wrong answers and timeouts reveal the correct
      answer and re-send its code once for learning.
- [ ] Keyboard input (A–Z) answers letter rounds.
- [ ] The game ends with an operator card: score, correct count, best streak,
      and a rank （见习报务员 / 报务员 / 熟练报务员 / 首席报务员）.

## R7 — Platform constraints

- [ ] The whole app runs from static hosting with no build step and no
      network calls; it also runs opened from `file://`.
- [ ] No audio files exist in the repo; all sound is Web Audio synthesis.
- [ ] No user text leaves the page.
