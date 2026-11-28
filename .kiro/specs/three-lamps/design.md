# Three Lamps: design

- core.js: pure state machine. Add lamp timeline (lamps 0..3 lit in act 1, snuffed in act 2), back-lamp counter (0..3) driven by flip and movement, drift phase after lamp 2, ending flags, revert scar (shade direction inverted, roll 1 / 0).
- paint.js: lantern covers on the wall and lighting walk (old world), snuffing during writing, back-of-leaf lamps with light through the page, shade turn and raised lamp, mirrored ink via ctx.scale(-1,1) at low alpha, gatekeeper turning off screen in compare, scarred wall shadow after revert.
- app.js: light smoothing coefficient lag (80 to 150 ms) after writing; drift toward the shade after lamp 2, input retakes control; screen reader strings split per lang; probe and __bs.getState expose lamps, drift, ending.
- index.html / zh text: full-width punctuation, new strings.
- Reduced motion: lamps change one frame at a time with fades, no drift, mirrored ink static.
- tests/flow-bs.mjs: assert lamp counts, drift, endings A/B, roll text, compare reveal.
