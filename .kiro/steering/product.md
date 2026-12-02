# Product Steering — Dead Media Relay

## One-line concept

Type one sentence. It is relayed through four dead communication technologies —
a **typewriter**, a **Morse telegraph key**, a **shortwave radio link**, and a
**telefax machine** — and comes out the other end as an aged telegram sheet you
can download and keep.

## Track fit (Kiroween — Frankenstein)

The Frankenstein track is about stitching dead things back to life. Each of the
four technologies is genuinely *functional*, not a skin:

| Stage | Dead tech | Real job it performs in the chain |
|---|---|---|
| 1 | Typewriter | Commits the text — keystroke by keystroke, no backspace, no undo |
| 2 | Morse key | Encodes the text into real International Morse and transmits it with correct dit/dah/gap timing |
| 3 | Shortwave radio | Carries the signal across a noise field; suffers fading and can lose the message, requiring retransmission of that leg |
| 4 | Telefax | Prints the received traffic line by line onto paper and produces the final artifact (PNG telegram) |

## Core flow (five beats)

1. **Compose** — user enters up to 60 characters, English or Chinese.
2. **Typewriter** — text is typed out with synthesized key sounds; a carriage
   return ends the leg and the strip is "torn off".
3. **Morse key** — lamp + beeper transmit the code from a single scheduler so
   light and sound cannot drift; speed is adjustable (slow/medium/fast) and
   playback can pause; a follow-along strip highlights the character being sent.
4. **Shortwave** — the signal's waveform crosses a static field; it fades once
   and is lost once, offering a one-click **retransmit** that re-runs only this
   leg (never the earlier ones).
5. **Telefax → paper** — the message prints line by line, gets the office
   stamp, and can be downloaded as an aged-paper PNG.

## Side content: Decode Challenge

A listening game: the key sends a letter (later rounds: a short word) by lamp
and beep only; the player guesses from four options against a clock. Ten
rounds, streak and speed bonuses, and an operator-rank score card
（见习报务员 → 首席报务员）. It deepens engagement without displacing the main relay.

## Audience

Hackathon judges and casual visitors who enjoy tactile, skeuomorphic web
toys; amateur-radio and vintage-tech hobbyists; anyone who has ever wanted to
send a telegram.

## Non-goals (explicit)

- No backend, no accounts, no storage of user text, no analytics.
- No paid APIs, no API keys, no audio/image asset files.
- No frameworks or build step — the site must run from static hosting as-is.
- Chinese is transliterated to pinyin for transmission (see tech.md for the
  decision record); a four-digit Chinese telegraph-code mode is a post-hackathon
  stretch goal, not part of this build.
