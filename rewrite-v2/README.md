# Rewrite Reality V2 · Ashmere on the table (CSS 3D diorama)

Candidate V2 for issue #4. The camera looks down at a heavy open book on a dark oak table under one warm lamp. The open spread is the ground of a miniature city built from real CSS 3D boxes. Rewriting the printed line makes the buildings sink into the paper, the printed street lines are wiped, paper grass and standing stones rise, and the tiny people fold flat and vanish. One token stays standing.

## Run

Open `rewrite-v2/index.html` directly (file:// works), or serve the repo root:

```
python3 -m http.server 8000
# open http://localhost:8000/rewrite-v2/
```

No build, no network, no dependencies, no downloaded fonts or images.

Tests (run from the repo root, server on :8000 for the browser tests; start the server and the script in the same shell):

```
node tests/run-v2.mjs        # unit tests of rewrite-v2/core.js + node --check of every V2 script
node tests/flow-v2.mjs       # headless Chromium flow with assertions (http and file://)
node tests/shoot-v2.mjs      # docs/screenshots/v2-*.jpg
node tests/record-v2.mjs     # rewrite-v2/evidence/video/v2-interaction.webm
```

Evidence: `docs/screenshots/v2-01-initial.jpg` to `v2-11-375.jpg` (see the list below). The previous round's `rewrite-v2/evidence/video/v2-interaction.webm` was deleted because its blob was unrecoverable and it showed the old script; a new recording is pending (see Known issues).

## 灰堡户册 (current story)

Premise: the old archivist Shen Yan wrote 「灰堡建城，三十二人随行」 himself. The player rewrites it to 「无人至灰堡」. Thirty-two people fold into the paper. Shen Yan cannot fold, because he wrote the line. He stands in the empty city and calls the roll, and the roll reaches the player. Book rule (never stated on screen): 凡改一事，不改最初写下它的人. Cost: 书取走你在书外的位置. Notes for contributors are in `.kiro/steering/huibao-huce.md` and `.kiro/specs/huibao-huce/`.

### Copy (Chinese is primary and in the DOM, English captions beside it)

| Where | 中文 | English |
|---|---|---|
| Left page, old | 永昌四十二年春，史官沈砚率三十二人至灰堡，筑城，立册。 | In the spring of Yongchang 42, the archivist Shen Yan led thirty-two people to Ashmere. They raised the city and began its roll. |
| Left page, new | 永昌四十二年春，无人至灰堡。 | In the spring of Yongchang 42, no one came to Ashmere. |
| Footer roll | 册载：三十三人 → 一人 → 二人（撤回后三十四人） | On the roll: thirty-three → one → two (thirty-four after undo) |
| Margin note (in no one's hand) | 他记得三十二个名字，一个不少。 | He remembers thirty-two names. None is missing. |
| Margin, last line | 其一，执笔者。 | One of them holds the pen. |
| After undo | 多了一人。 | One too many. |
| Hold completes (once per completed hold) | 既已写下，便将如此。 | So it is written, so it shall be. |

### Five acts

1. 户册: old city, Shen Yan at his study facing the page with a pen, footer 册载：三十三人 (33 paper people).
2. 落笔: hold to write. Buildings press in row by row, each folded person lowers the count, down to 一人.
3. 空城: stones, paper grass, 32 crease figures, Shen Yan faces away. Held about 3 s.
4. 点名: Shen Yan turns after about 1.8 s, red ring, margin note. About 8 s later the roll call: 32 pulses, one crease figure lit each time (one `--pulse` CSS variable, one lit figure at a time).
5. 记入: he points at the pen, a red ring opens under the pen, the footer changes to 二人. The pen then lies on the table beside the spine so the ring and pen cover no printed text.

### Endings and reveal

- A, do nothing: footer 册载：二人, last margin line 其一，执笔者。, the scene holds still.
- B, Z: the city rises, footer 册载：三十四人, a red-hat paper figure (drawn larger, red hat and coat) stands at the plaza centre facing away, Shen Yan faces the camera, margin 多了一人。 The residue survives reload and a second Z. Scrubbing the slider does not create it.
- Reveal, hold C: the old city with Shen Yan writing at his desk beside the 灰 glyph. Release returns to the new world.

### Debug and test hooks

`?roll=0..32` (roll call at index n), `?record=0..1` (record stage), `?residue=1` (residue world). `window.__slice` adds `setRoll`, `setRecord`, and `getState()` fields `roll`, `rollIdx`, `litIndex`, `record`, `residue`, `extraVisible`, `heroFacing`, `ringOn`, `inscriptionOn`, `inscription`.

### Screenshots (`docs/screenshots/`)

| File | Shows |
|---|---|
| v2-01-initial.jpg | Old city, 33 people, footer thirty-three |
| v2-02-penDown.jpg | Pen down, hold part way |
| v2-03-mid.jpg | Mid rewrite, buildings pressing in |
| v2-04-new.jpg | Empty city, footer one |
| v2-05-haunt.jpg | Shen Yan turned, red ring, margin note |
| v2-06-reduced.jpg | Reduced motion, held new world |
| v2-07-rollcall.jpg | Roll call at 12 of 32 |
| v2-08-record.jpg | Record stage: pen and red ring on the table, footer two |
| v2-09-compare.jpg | Hold C: old city |
| v2-10-undo-residue.jpg | After undo: city risen, footer thirty-four, red-hat figure |
| v2-10b-undo-residue-zoom.jpg | Same, zoomed to show the red-hat figure |
| v2-11-375.jpg | 375 px wide, record stage |

### Tests (final counts)

`node tests/run-v2.mjs` 32 passed. `node tests/flow-v2.mjs` 36 passed (http and file://). `node tests/interaction-v2.mjs` 15 passed. The flow test covers the footer countdown, roll call, record stage, both endings, compare, residue persistence, 375 px width (old, new, record, residue; no horizontal scroll and the dock buttons on screen) and reduced motion (held roll, no CSS animation or transition on `.imp`, `.anom`, `.pen-ring`, `.roll`).

### Known issues

- No CJK font in the sandbox: Chinese renders blank in screenshots. It is verified through the DOM.
- Performance: about 400 3D layers, about 6 fps in software GL. The roll call is driven by CSS variables with one lit impression at a time, but a real-GPU check is still outstanding.
- The inscription 既已写下，便将如此。 shows on every completed hold, not once per session.
- Optional beat 7 (camera slowly turns to put Shen Yan facing the screen) is not implemented.
- The 1-minute demo video is not recorded. It must be recorded in a real-GPU browser. `tests/record-v2.mjs` and the old video belong to the previous round and were not run.
- `rewrite-v2/evidence/{before,after,compare}` and `logs/` come from the previous round (book deepening, commit 408708f) and were not regenerated.
- The red-hat figure is partly hidden by neighbouring buildings at the default camera; zoom or orbit shows it clearly.

## Controls

| Action | Input |
|---|---|
| Write the new line | Hold **Hold to rewrite** for 1.4 s (mouse, or hold Space / Enter). Releasing early cancels and the pen lifts |
| Undo | Z, or **Undo** |
| Compare old and new | Hold C or the **Compare** button, or drag the old / new slider |
| Orbit / zoom the camera | Drag the scene / mouse wheel. The camera also drifts slowly on its own |
| Reduced motion | **Reduced motion** button or R. Also follows `prefers-reduced-motion` |

Debug query params for deterministic screenshots: `?t=0..1`, `?state=new`, `?w=0..1` (pen held part way), `?haunt=0..1`, `?autoplay=1`, `?reduced=1|0`, `?yaw=`, `?pitch=`, `?zoom=`. Any of `t`, `state`, `w`, `haunt`, `reduced` freezes the camera and stops writing to localStorage. `window.__slice` exposes `setProgress(t)`, `getState()`, `setHaunt(h)`, `setWrite(w)`, `setReduced(on)`, `press()`, `release()`, `undo()`, `compare(on)`.

## The fact

| Chinese (primary, in the DOM) | English caption |
|---|---|
| 灰堡市建于永昌四十二年。 | City of Ashmere founded in year 42. |
| 灰堡市从未建立。 | City of Ashmere was never founded. |
| 他记得永昌四十二年。 (margin note) | He remembers year 42. |

The sandbox has no CJK fonts, so the Chinese glyphs render blank in the screenshots. Each Chinese string has an English caption beside it, on the page and in the dock. The Chinese text is verified through the DOM in `tests/flow-v2.mjs`. The font stacks list common CJK serif families.

## Antique book (issue #23 deepening)

All of this is CSS gradients and DOM boxes built in `app.js`; no images.

- Book body: a leather back board (`.bx.cover`) with a tooled leather lip (`.bx.lip`), a raised spine on the near left edge with brass-ruled bands (`.bx.spine`), brass corner caps, and a thick page block per side: a 21 px page box plus two lower, wider steps (`.bx.pg.step`) so the fore-edge fans out toward the outer edges. Page sides use a fine 1 px stripe so the edges read as stacked leaves.
- Page surface: darker aged paper that shades down toward the gutter, a deeper gutter crease with a dark fold line and a thin highlight (`.gut`), the red ribbon (`.rib`), and a stain layer per page (`.pfx`): foxing spots, an ink blot with a splash dot, a fingerprint (repeating radial ridges), smudges. Three plate marks (`.dent`) are pressed rectangles with inset shadow and highlight, around each page block and the text area.
- Light: the broad lamp wash and the table radial are much weaker and the vignette is stronger. A local candle pool (`.pool`) lies over the lower left page where the text line is, with a gentle opacity flicker (off in reduced motion). The printed line is larger (27 px, weight 600) and darker for contrast on the lit paper.
- Sinking: a sunk building keeps its contact-shadow leaf (`.bx.b .sh`) as a pressed footprint. As `--k` falls the leaf darkens and gains an inset shadow plus a light lower-right lip, so blocks read as pressed into the paper. When fully sunk the box stays in the DOM with its faces hidden and only the footprint drawn.
- Folds and paper terrain in the same shot: `core.buildWorld` adds 12 `ridge` items (low paper ridges along the old streets, boxes growing from `k = 0`) and 9 `crease` items (fold lines with a dark valley and a light edge). They start from `t` about 0.14, so at `t = 0.45` the default camera shows sunk footprints, creases, ridges and standing buildings together.
- Folded figures: every non-hero person has a folded-paper silhouette (`.imp`, a clip-path human split by a fold line) at its spot on the page. It appears as the token folds flat, so the new world keeps the marks of the 32 vanished people. The hero never folds and stays standing.
- Performance: tuft blades are now SVG polygon backgrounds instead of `clip-path`. In software-GL headless Chromium the time from `setProgress(1)` to a finished haunting dropped from about 27 s (before) to about 9 s, even with the extra book layers. Faces that point away from the default camera on the new book parts and ridges are not drawn.

`window.__slice.getState().counts` now also reports `ridges`, `creases`, `folds` (people fully folded) and `footprints` (buildings fully sunk).

Same-composition evidence: `node tests/evidence-v2.mjs before|after` writes `rewrite-v2/evidence/before/` and `rewrite-v2/evidence/after/` (1600x900, `?yaw=-12&pitch=54&zoom=1`, stages `t=0`, `w=0.55`, `t=0.45`, `state=new`, `state=new&haunt=1`). Raw test logs are in `rewrite-v2/evidence/logs/`.

Unverified: Chinese glyph rendering on screen (no CJK font on the capture machine; checked in the DOM only); frame rate on a GPU browser; how the candle flicker looks on a real display.

## How it works

- `core.js` is pure logic with no DOM (browser global `V2Core`, CommonJS for node). `buildWorld(seed)` lays out one deterministic model: ink streets and block outlines, about 60 buildings, 33 people tokens, 9 standing stones, 68 grass tufts, 12 paper ridges and 9 creases. `itemValue(item, t)` gives each item's state at world progress `t` (0 = old city, 1 = never founded). Every item has a delay that grows with its distance from the printed line, so the rewrite spreads out across the spread from where the pen wrote. `createMachine()` is the state machine: OLD, WRITING, REWRITING, NEW, UNDOING, SCRUB.
- `app.js` builds the scene once as DOM and writes CSS variables each frame. A building is a `preserve-3d` box with five faces whose height is `--h * --k`, so sinking is the same box shrinking into the paper with its roof and windows going down with it. The street lines are `clip-path` wipes. People are two-sided cut-outs on brass bases that rotate flat (`rotateX`) and fade. Stones are boxes growing from `k = 0`. Tufts are two crossed zigzag paper cut-outs scaled up from the page (SVG polygon backgrounds).
- Lighting is per face (lit west face, dark east face), a soft contact shadow per box, a weak lamp gradient blended with `screen`, a local candle pool on the page, a strong vignette, and tilt-shift bands made with `backdrop-filter: blur` on the top and bottom of the frame.
- Consequence: the rewrite cannot unwrite the scribe token who set the line down (`hero`, its fold value is always 0). About 1.8 s after the new world settles, it turns from facing away to facing the camera, a warm ring opens under it, and a handwritten margin note writes itself on the right page. Undo or compare removes it. It never appears without the rewrite.
- Persistence: the settled world (`old` / `new`) is saved to localStorage and restored on reload.
- Reduced motion: the same model is shown only at held keyframes `t = 0`, `0.5` and `1`, each held for 1.5 s. Each change crossfades through a cloned ghost of the previous frame over 0.7 s. The camera drift is off.

Code reuse from V1: the mulberry32 seeded RNG (a few lines) and the general shape of the hold / cancel / undo state machine. No V1 art, layout or rendering code is used.

Art source: everything is original and procedural (CSS gradients, clip-paths, inline SVG data URIs and DOM boxes generated from the seed). No images, fonts or third-party assets.

## Done / not done

Done:
- The full core loop: hold to write with early-release cancel, a continuous rewrite of the same DOM model over 9 s, the new world persists and stays observable, compare (hold C or the slider), undo (Z), and the haunting that the rewrite causes.
- Orbit and zoom, slow automatic camera drift, tilt-shift, lamp and per-face lighting.
- Reduced motion (media query and toggle), debug params, unit and flow tests, screenshots and video.

Not done:
- No sound.
- No page-turn or book open animation. The book is already open.
- The pen is a simple box, not a modelled nib.
- Touch orbit uses one-finger drag only. There is no pinch zoom.
- Chinese glyphs are unverified visually in this sandbox (no CJK fonts).

## Trade-offs

- DOM + CSS 3D instead of canvas or WebGL gives real perspective, depth sorting and crisp text on the page with no libraries. The cost is compositing: about 400 3D layers. In the sandbox's software-GL headless Chromium the old city runs at about 6 fps and the new world at about 26 fps. The first raster of the full city takes several seconds there. GPU browsers are much faster, but this is the main risk of this candidate. The flow test waits on state rather than wall-clock time for this reason, and the timeline caps one frame step at 1 s.
- Opacity is never set on a `preserve-3d` container, because that would flatten the 3D context. Fades are applied to leaf faces through a `--fade` / `--o` variable.
- Tufts were first built from single blades, about 350 layers, and ran at under 1 fps headless. They are now two crossed zigzag planes each, which brought the new world from 0.75 fps to 26 fps.
- The new world is deliberately pale and sparse: the paper itself becomes the land. The diorama reads best in the old state.

## Fundamental differences between candidates

Only differences in medium, technique, camera or interaction are listed. Palette and parameter changes are not counted.

| | V1 (PR #5, `rewrite/`) | **V2 diorama (this)** | V3 ink wash | V4 CCTV archive desk | V5 paper-cut shadow theatre |
|---|---|---|---|---|---|
| What the world is | A painted full-screen city at dusk; the book is a separate UI dock | A physical miniature on the book's own pages; the book is the ground | A brush painting that is repainted | Recorded footage watched on monitors on a desk | Cut-out silhouettes on a lit screen |
| Rendering | Canvas 2D, redrawn every frame | DOM + CSS 3D boxes (`preserve-3d`), no canvas | Canvas ink simulation | Video-like screens in a desk scene | Layered flat silhouettes, light and shadow |
| Space and camera | Fixed 2D side view with parallax | True 3D perspective; the user orbits and zooms; the camera drifts | Flat scroll / paper | Fixed seat at a desk, several feeds | Fixed audience view of one plane |
| How the change shows | Buildings repainted / dissolved in the painting | Boxes physically sink into the paper, ink lines wipe, stones and grass rise, tokens fold flat | Ink bleeds, washes and is repainted | The record changes across feeds and timestamps | Pieces are swapped and re-cut behind the screen |
| Haunting | A figure whose gaze follows the pointer | The one token left standing turns to the camera; a handwritten margin note appears | Per V3 | Per V4 | Per V5 |
| Light | Painted sky gradient | One warm lamp, per-face shading, contact shadows, tilt-shift blur | Paper and ink | Screen glow | A single light behind the screen |

The V3 to V5 columns describe the planned candidates on their own branches, not this code.

## Round 3: book depth, material, candle, row-by-row press, anomaly

- **Thickness**: each page block is six stacked paper layers per side, each outset by a different amount (ragged fore-edge, head and foot), with alternating tones and a lit page edge line. Leather corners carry scuff marks and worn brass. The spine has deep grooves with highlights. Dark contact shadows sit where the page block meets the board (left, right, head, foot) and in the gutter.
- **Material and scale**: building walls share one dusty plaster tone (low saturation, lightness varies slightly). Roofs are one clay tone except every seventh building and the hall, which keep a colour as eye guides. Blocks farther from the candle are baked a little darker.
- **Candle**: a warm pool lies on the pen and text area (`.pool`, flicker) and a low-alpha `.shade` plate darkens the rest of the page without hiding its texture.
- **Press**: buildings now sink row by row (row nearest the printed line first, `core.js` delay), each leaving an outlined footprint whose diagonal folds deepen as the building sinks, so the impression turns into the folded-paper terrain (ridges, creases).
- **Anomaly**: one red-ink silhouette, ring and tally strokes (`.anom`) at the hero's original position. It is faint once the world is new and sharpens when the haunt starts. It is the same colour as the hero's hat, so it reads as the erased person's mark.
- Unchanged: rewrite rules, cancel, compare, undo, keyboard, reduced motion.
- After an undo the footer holds at 册载：三十四人 on later rewrites (no countdown, no second record): the script defines no other number.
- Shen Yan at his desk is hard to read at the default camera in the hold-C screenshot (`v2-09-compare.jpg`); orbit or zoom shows him.
