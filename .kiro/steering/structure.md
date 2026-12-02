# Structure Steering — Dead Media Relay

## File layout

```
index.html          Page skeleton: masthead, progress rail, 4 stage sections,
                    Decode Challenge section, footer. Loads scripts in order.
style.css           Telegraph-office theme (deep green desk, brass, cream
                    paper, amber lamp). All presentation lives here.
js/
  morse.js          Pure codec: Morse table, pinyin table, toTransmittable(),
                    encode(). No DOM. Node-testable. Namespace: DMR.morse
  audio.js          Web Audio sound engine: typewriter, MorsePlayer (single
                    scheduler for lamp+beep), Radio (noise bed + fades),
                    fax/stamp sounds. Namespace: DMR.audio
  paper.js          Canvas telegram renderer + PNG download. Seeded aging.
                    Namespace: DMR.paper
  app.js            Relay state machine (input → typewriter → morse → radio →
                    fax → done), stage UIs, retransmit handling.
  game.js           Decode Challenge: rounds, options, clock, scoring, ranks.
.kiro/              Steering + specs (this documentation).
```

## Module rules

- Load order is fixed: `morse → audio → paper → app → game`. Later modules may
  use earlier ones; never the reverse.
- Modules communicate only through the `DMR` namespace and DOM events. No
  module reaches into another module's internals.
- `morse.js` must stay DOM-free and loadable in Node (`module.exports` guard)
  so codec tests keep running headlessly.
- Stage state lives in `app.js`'s single `run` object. The game keeps its own
  state in `game.js`; the two never share mutable state (they share only the
  audio engine's context).

## Conventions

- Classic scripts, IIFE per file, `'use strict'`.
- Comments explain *why* (constraints, historical notes, regression warnings),
  not what the next line does.
- UI copy is bilingual (English + Chinese) — the audience is both Devpost
  judges and Chinese visitors. Telegraph terminology stays in English caps
  (e.g. `SIGNAL LOST`) with a Chinese gloss.
- No build artifacts are committed; the repo is deployable by copying it to
  any static host as-is.
