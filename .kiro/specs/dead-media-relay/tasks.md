# Tasks — Dead Media Relay

Mapped to the three-day build window (Dec 2–4). Checked as completed.

## Day 1 — Skeleton + first two legs

- [x] Repo skeleton: `index.html`, `style.css`, MIT LICENSE, README stub
- [x] `/.kiro` steering (product / tech / structure) written before code
- [x] Spec: requirements, design, this task list
- [x] Visual theme: telegraph-office desk, brass + cream + amber lamp
- [x] `morse.js`: Morse table + reverse map, timing-correct token timeline
- [x] `morse.js`: Chinese → pinyin conversion (~500 common characters),
      full-width punctuation normalization, unsupported-character reporting
- [x] Codec smoke tests in Node (round-trip all symbols, SOS timing = 27
      units, word gap = 7, Chinese sentences convert fully)
- [x] `audio.js`: typewriter click + carriage return (synthesized)
- [x] `audio.js`: MorsePlayer — single scheduler for lamp + beeper,
      pause/resume, live speed change
- [x] Typewriter stage: jittered per-character typing, tear-off transition
- [x] Morse stage: follow-along chips, NOW SENDING readout, speed buttons

## Day 2 — Last two legs + paper + game

- [x] `audio.js`: Radio noise bed with tuning wobble, `setFade()` gain trade
- [x] Radio stage: Morse-envelope waveform, scripted fades, SIGNAL LOST,
      retransmit re-runs only this leg
- [x] Fax stage: line-by-line printing, stepper chirps, print-head shadow,
      stamp landing
- [x] `paper.js`: Canvas telegram (header, meta, circular office stamp,
      message, transmitted text, Morse block, "73" footer)
- [x] Seeded aging: speckle, foxing, coffee ring, folds, burnt edges
- [x] PNG download via `toBlob` (+ `toDataURL` fallback)
- [x] Fixed: Morse block overflow — set font before first `wrap()` measure
- [x] Decode Challenge: 10 rounds, options, countdown, streak/speed scoring,
      replay penalty, operator-rank card
- [x] Headless end-to-end harness: full relay incl. retransmit + download
      click + paper render — PASS; game smoke test — PASS
- [x] Visual check of rendered telegrams (EN / CN / 60-char long message)

## Day 3 — Polish + ship

- [x] README: concept, how to play, tech notes, Kiro usage, Pages deploy
- [x] Devpost submission draft (`submission-draft.md`)
- [x] Demo video script, 60–90 s (`demo-script.md`)
- [ ] Create public GitHub repo, push, enable Pages (done by maintainer via
      browser session)
- [ ] Record demo video per script, upload, submit on Devpost before
      Dec 5, 06:00 (Beijing)

## Post-hackathon stretch (not in this build)

- [ ] Chinese four-digit telegraph-code mode （中文电码） as an alternate route
- [ ] Two-player "copy the code" duel over WebRTC
- [ ] Printable PDF export alongside PNG
