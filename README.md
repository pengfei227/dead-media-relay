# Dead Media Relay · 电报复活局

**One sentence. Four dead machines. One telegram you can keep.**

Type a sentence and watch it travel a relay chain of extinct communication
technology: a **typewriter** commits it to paper, a **Morse telegraph key**
transmits it in real code, a **shortwave radio** fights it through static —
and loses it once, so you have to retransmit — and a **telefax machine**
prints it out as an aged telegram sheet you can download as a PNG.

Built for **Kiroween 2026 · Frankenstein track**: four dead technologies,
stitched together into one living pipeline, each doing its real job.

![stages](https://img.shields.io/badge/stages-typewriter%20%E2%86%92%20morse%20%E2%86%92%20shortwave%20%E2%86%92%20telefax-c9a227)
![audio](https://img.shields.io/badge/audio-100%25%20synthesized%2C%200%20files-2c5340)
![backend](https://img.shields.io/badge/backend-none-555)

## ▶ Play it

Open `index.html` — locally (double-click works, since there are no ES
modules) or on the GitHub Pages deployment. No build step, no server, no
sign-up. If your browser blocks `file://` features, any static server works,
e.g. `python3 -m http.server` in the repo root. Headphones recommended: every click, beep and
burst of static is synthesized live.

1. **Compose** — up to 60 characters, English or Chinese (Chinese is
   transliterated to pinyin for transmission, the way a relay office would
   adapt it; characters outside the built-in table are reported, never
   silently dropped).
2. **Typewriter** — your text is typed out key by key. No backspace exists.
3. **Morse key** — the lamp and beeper send real International Morse with
   correct timing (dit 1, dah 3, letter gap 3, word gap 7). Switch speed
   mid-transmission; follow along on the character strip.
4. **Shortwave** — the signal's own waveform crosses a noise field. It fades,
   then dies. Hit **RETRANSMIT** — only this leg runs again.
5. **Telefax** — the telegram prints line by line, gets stamped, and is yours
   to download as a 1000×1340 PNG, aged with speckles, foxing, a coffee ring
   and fold lines. The aging is seeded by your message, so the same sentence
   always prints the same sheet.

**Decode Challenge** （解码挑战）: a listening game below the relay. The key
sends a letter — later a short word — by light and sound only. Guess it
against the clock through 10 rounds and earn an operator rank, from
见习报务员 (Trainee) to 首席报务员 (Chief Operator).

### Controls

- **SEND** (or **Ctrl/⌘ + Enter** in the text box) starts the relay.
- **SLOW / MED / FAST** sets the Morse speed (dit = 120 / 80 / 50 ms); it
  can be changed mid-transmission.
- **PAUSE / RESUME** halts the Morse key; **RETRANSMIT** re-runs the
  shortwave leg after the signal is lost.
- **DOWNLOAD** saves the telegram as `telegram-YYYYMMDD-HHmm.png`;
  **SEND ANOTHER** resets the relay.
- In the Decode Challenge, click an answer or press the letter key on your
  keyboard (letter rounds).
- If the browser has no Web Audio support, the visuals still run silently.

## 🔊 The sound is the trick

There are **no audio files** in this repository. Everything is synthesized
with the Web Audio API:

- typewriter keys: high-passed noise bursts + low thumps, pitch-jittered
- telegraph: a 720 Hz oscillator gated by the Morse scheduler — the **same**
  scheduler flashes the lamp, so sound and light can never drift apart
- shortwave: a looped noise buffer through a wandering band-pass filter,
  trading gain against a carrier tone as the signal fades
- telefax: sawtooth stepper-motor chirps and paper friction, per printed line

## 🛠 Tech

Vanilla HTML/CSS/JS. Classic scripts, one `DMR` namespace, five modules loaded in this order (see the `<script>` tags in `index.html`):

| File | Job |
|---|---|
| `js/morse.js` | Morse codec + Chinese→pinyin. Pure logic, Node-testable |
| `js/audio.js` | Web Audio engine: typewriter, MorsePlayer, Radio, fax |
| `js/paper.js` | Canvas telegram renderer with seeded aging, PNG export |
| `js/app.js` | The relay state machine and stage UIs |
| `js/game.js` | Decode Challenge |

## 🤖 Built with Kiro (spec-driven)

This project was built spec-first with Kiro. The `/.kiro` directory is the
paper trail judges can audit:

- `.kiro/steering/product.md` — what this is, track fit, non-goals
- `.kiro/steering/tech.md` — hard constraints (zero backend, zero audio
  files, one scheduler) and the Chinese-input decision record
- `.kiro/steering/structure.md` — module boundaries and conventions
- `.kiro/specs/dead-media-relay/requirements.md` — user stories with
  checkable acceptance criteria
- `.kiro/specs/dead-media-relay/design.md` — state machine, anti-drift
  scheduler design, paper layout, known pitfalls
- `.kiro/specs/dead-media-relay/tasks.md` — the build checklist, ticked as
  work landed

## 🚀 Deploy to GitHub Pages

1. Push this repo to GitHub (public).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, folder `/ (root)`.
3. Wait for the green check; your game is at
   `https://<user>.github.io/<repo>/`.

Any static host works the same way — the repo *is* the site.

## 📄 License

MIT — see `LICENSE`.

73 — de Dead Media Relay Office
