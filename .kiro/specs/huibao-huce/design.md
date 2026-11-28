# Design · 灰堡户册

## State machine additions (`core.js` createMachine)

- States unchanged: OLD, WRITING, REWRITING, NEW, UNDOING, SCRUB.
- `roll` (0..32): after NEW, `hauntClock` passes 9800 ms (turn at 1.8 s, roll 8 s later), then 32 pulses of 380 ms. `rollIdx` is the pulse index, `litIndex` the lit crease figure.
- `record` (0..1): runs 2.5 s after the roll. At `record > 0` the pen lies on the table with the red ring under it and the footer reads 二人.
- `residue` (bool): set by Z when the world was written. Persisted in localStorage as `old|new` plus `+residue`. Not set by scrubbing. Not cleared by a second Z.
- Reduced motion: roll held at 32, record 1 after 1.5 s, no pulsing.
- Debug hooks: `?roll=0..32`, `?record=0..1`, `?residue=1`, `__slice.setRoll`, `setRecord`.

## Counter

`rollCount(folds, residue, record)`: base 33 (34 with residue) minus folds, plus 1 at record. zh `册载：<数>人`, en `On the roll: <number>`.

## DOM

- `.roll` footer on the right page (`.zh`, `.en`).
- `.imp` crease figure per non-hero person; `.imp.lit` is lit by `--pulse` on `#world`.
- `.anom` red ring under Shen Yan; `.pen-ring` red ring under the pen.
- `.tok.extra` red-hat figure (hidden unless residue); `.echo2` margin note 多了一人。
- `#world.scribe` while comparing: desk box and ink dot beside 灰.
- `#inscr` shows the inscription at hold completion.

## Performance

One `--pulse` variable on the world drives all roll-call visuals. Only one `.imp` is lit at a time. No per-figure animation.
