# Requirements · 灰堡户册

## Acts

| Act | Old text | Change | World | Cost shown |
|---|---|---|---|---|
| 1 户册 | 永昌四十二年春，史官沈砚率三十二人至灰堡，筑城，立册。 | none | Shen Yan at his study facing the page, pen in hand. Footer 册载：三十三人, 33 paper people | Count equals people. |
| 2 落笔 | same | hold to write: 永昌四十二年春，无人至灰堡。 | Buildings press in row by row. Each folded person lowers the count 33 to 1 | People are counted away. |
| 3 空城 | none | none | Paper terrain, stones, grass. Shen Yan faces away. 32 crease figures | Silence, about 3 s. |
| 4 点名 | none | none | Shen Yan turns after about 1.8 s, red ring, margin 他记得三十二个名字，一个不少。 After about 8 s: 32 pulses, one crease figure lit each | The erased are not forgotten. |
| 5 记入 | none | none | He points at the pen, red ring under the pen, footer 一人 becomes 二人 | The player is recorded. |

## Endings

- A, roll call (do nothing): footer 册载：二人, last margin line 其一，执笔者。, the scene holds.
- B, undo (Z): 32 stand up, buildings rise, footer 册载：三十四人, red-hat figure at the plaza centre facing away, Shen Yan faces the camera, margin 多了一人。 The cost is not reversible.
- Reveal, compare (hold C): old city, Shen Yan writing beside 灰. Release returns.

## Inscriptions

| Where | zh | en |
|---|---|---|
| Left page old | 永昌四十二年春，史官沈砚率三十二人至灰堡，筑城，立册。 | In the spring of Yongchang 42, the archivist Shen Yan led thirty-two people to Ashmere. They raised the city and began its roll. |
| Left page new | 永昌四十二年春，无人至灰堡。 | In the spring of Yongchang 42, no one came to Ashmere. |
| Footer | 册载：三十三人 / 一人 / 二人 / 三十四人 | On the roll: thirty-three / one / two / thirty-four |
| Margin | 他记得三十二个名字，一个不少。 | He remembers thirty-two names. None is missing. |
| Margin last line | 其一，执笔者。 | One of them holds the pen. |
| After undo | 多了一人。 | One too many. |
| Hold completes (once per completion) | 既已写下，便将如此。 | So it is written, so it shall be. |

## Hard requirements

- Keep the style and the core interactions (hold, C, Z). Full-width Chinese punctuation. No invented plot.
- MIT `LICENSE` (M1012-w0917) and `.kiro/` tracked, not ignored.
- Behaviour tests for the state flow. 375 px wide: no horizontal scroll. prefers-reduced-motion works.

## File-level changes

| Change | Where |
|---|---|
| Copy, footer roll and last line | `core.js` FACT, `index.html`, `app.js` |
| Roll counter from folds | `app.js` (`.roll`), `core.js` rollCount / rollText |
| Shen Yan at study with pen | `app.js` hero pose |
| Roll call and crease figures lit in order | `app.js`, `.imp.lit`, `--pulse` |
| Ring under the pen, 二人 | `app.js`, `.pen-ring` |
| Undo residue, red-hat figure, 34 | `core.js` createMachine, `app.js` |
| Status bar in Chinese, mixed label removed | `app.js` |
| Tests | `tests/run-v2.mjs`, `tests/flow-v2.mjs` |
