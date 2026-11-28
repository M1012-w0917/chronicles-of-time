# 《苇渡图》 PR #7 spec, rounds 1 and 2

Hard rules: Chinese uses fullwidth punctuation. Inscriptions are exactly as scripted, no extra plot. Undo leaves scars, its cost cannot be fully undone. MIT LICENSE at the root (holder M1012-w0917). Existing tests keep passing, new story states get behavior tests on player-visible text and state. No horizontal scroll at 375 px wide. prefers-reduced-motion works.

## Acts (round 2)

4. 城门原位出现留白人形，缓缓转向，帽子里睁开两道缝。朱印落在他脚边，印文「苇渡」，画面唯一的红。
5. 题跋: after about 8 s, the right paper edge writes itself, each line inked newer than the last: 永昌四十三年观；永昌九十年观；永昌一百六十年观；每条都写「城在」。The last line is 「今日观　　」, left blank. The on-screen brush moves about 20 px toward the blank by itself.
6. 署名: hold the pen to write 「城在。」 in the blank. The old city floats back at a fixed 25% ink (the compare layer idea, fixed opacity). The blank figure is filled with ink, turns, and walks into the reeds.

Ending A (signed): the city is only a shadow, the figure is gone, the slip reads 观者署：城在。 and the picture is calm.
Ending B (undo with Z, unsigned): the old city returns and the slip is restored, but a seal 苇渡 stays on the gate and the colophon column stays on the paper edge with its last line empty.
Reveal (hold C): the old city, the small painter at the gate paints this slip, looks up out of the screen. Release returns to the new history.

## Inscriptions

| Where | 中文 | English |
|---|---|---|
| colophon 1 | 永昌四十三年观。城在。 | Viewed in Yongchang 43. The city stands. |
| colophon 2 | 永昌九十年观。城在，水门新漆。 | Viewed in Yongchang 90. The city stands. The water-gate is newly lacquered. |
| colophon 3 | 永昌一百六十年观。城在。 | Viewed in Yongchang 160. The city stands. |
| colophon 4 (unsigned) | 今日观　　 | Viewed today ▯ |
| signature | 城在。 | The city stands. |
| slip after signing | 观者署：城在。 | Signed by the viewer: The city stands. |

## Implementation notes

* State machine in `rewrite-v3/core.js` (`COLOPHON`, `createMachine`: states SIGNING, SIGNED, ENDED; fields colT, drift, sw, signed, ending, scars).
* Colophon lines are DOM text, written when first shown, revealed by a left to right clip-path mask. Reduced motion shows all lines at once with no mask; the 20 px pen shift stays as the `colophon.driftPx` state value.
* The compare layer cannot hold a fixed opacity: it rewinds progress (td) so it replaces the new paint instead of blending. The ghost city is therefore the old city plane drawn over the new world at globalAlpha 0.25 (`GHOST_ALPHA`). Compare (C) still uses the real rewind.
* Tests: `tests/run-v3.mjs` (33), `tests/flow-v3.mjs` (48 checks). `window.__slice.advance(ms)` fast forwards the model for tests and screenshots.

Round 7: at 700 px and below the slip lies under the book above the dock and the status line stays visible. While C is held the painter is shown about 4x so his face and brush can be seen; on narrow screens the view pans to him and the slip strip fades while C is held. Ending A has its own quiet status line (zh and en), never the red echo. Scars persist in localStorage (`v3ink.scars`).
