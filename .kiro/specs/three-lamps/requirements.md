# Three Lamps (book + shadow, PR #26): requirements

Premise: the gatekeeper lights three lamps every dusk. Rewrite him out of the history and his puppet scatters, but his shade stays on the back of the leaf and keeps lighting lamps. The first two are the city's. The third is for whoever is reading.

Book rule: light passes through paper, the book governs only the words. Lost thing: the obedience of the candle light. Keep the visual style and the core interactions (hold to write, C compare, Z revert).

## Acts
1. Three lamps: old history line on the right page. Three small lantern covers hang on the wall; the gatekeeper walks past and lights them one by one.
2. Writing: hold on the line. The puppet splits into slivers, the gate slides open, the lamps go out one by one, the gatekeeper slides to the spine, the wall sinks into a boundary stone, road and trees grow.
3. New world: calm. The light spot lags the pointer by 80 to 150 ms. Subtle on purpose.
4. Wrong way: after 20 s idle or H, a shade surfaces on the back. Roll: "Gatekeepers on the roll: none. Shades on the back of the leaf: one." On first ~260 px of movement the shade leans the opposite way for 1.5 s, dashed line marks the correct way.
5. Three lamps: P flips the page. Lamp 1 lights on the back, warm light shows through at the gate's old spot on the front. Moving the light lights lamp 2.
6. Third lamp: after lamp 2 the light drifts slowly toward the shade (pointer input can retake it, then it is pulled again). The shade turns, raises the third lamp toward the reader. Caption: "The third is for whoever is reading."

## Endings
- A, three lamps: lamp 3 lit, shade faces the reader. A mirrored ink line shows through below the new sentence: "Dusk has its gatekeeper after all." Roll still says none / one. Two contradictory histories coexist.
- B, revert (Z): gate returns, three lamps light, gatekeeper walks past. His wall shadow permanently points opposite the light. Roll reads "Gatekeepers on the roll: one. Shades on the back of the leaf: none."
- Reveal, hold C: old world. After the third lamp the gatekeeper turns toward the screen, not the city.

## Text table (zh / en)
| where | zh | en |
|---|---|---|
| old history | 城门每日黄昏关闭，守门人点亮三盏灯。 | Every dusk the city gate was shut, and the gatekeeper lit three lamps. |
| new history | 这座城从来没有城门，黄昏也没有守门人。 | This city never had a gate, and dusk never had a gatekeeper. |
| roll | 守门人名册：零。纸背的影：一。 | Gatekeepers on the roll: none. Shades on the back of the leaf: one. |
| wrong way | 影子答错了方向。 | The shade answers the wrong way. |
| lamp 1 / 2 | 第一盏。 / 第二盏。 | The first lamp. / The second. |
| lamp 3 | 第三盏，是留给读书人的。 | The third is for whoever is reading. |
| mirrored ink | 黄昏，也有守门人。 | Dusk has its gatekeeper after all. |
| moment of writing (once) | 既已写下，便将如此。 | So it is written, so it shall be. |

## Acceptance
- Existing flow tests keep passing; new behavior tests cover lamp count, drift, endings.
- 375 px: no horizontal scroll. prefers-reduced-motion: lamps fade one frame each, no drift, mirrored ink static.
- Full-width Chinese punctuation everywhere, no em dashes.

## Risks
- Drift may read as a bug: not before H, instant retake on input.
- Shade can be a dark blob at 1600 px: enlarge lantern cutouts.
- No CJK font in the sandbox: record video on a machine with fonts.
