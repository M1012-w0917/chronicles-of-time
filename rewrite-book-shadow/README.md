# Book + Shadow: the gatekeeper in the paper (candidate for #25, umbrella #4)

Independent candidate, round 3 (deepened). The puppets are now hand-cut: wobbled cut outlines, pierced holes that let more light through (gate lattice, robe diamonds, lantern pores, leaf holes in the trees), a dark leather rib, and three shadow layers (soft cast away from the candle, sharp contact shadow, body). The light spot bends with the page: the leaf rises toward the spine and curls at the fore-edges, so the spot and the puppets squeeze horizontally there. During the rewrite the gate and the gatekeeper gather toward the spine along the fibres and leave a faint trail that fades by the end. The open book is the stage: an overhead camera on a thread-bound book with a spine band, a thick stacked fore-edge and pressed (debossed) impression marks. Hold the pen down, the candle shines through the leaf, and shadow puppets appear in the paper fibres. In the same camera the gatekeeper dissolves in slivers, the gate opens and slides apart, the wall sinks to boundary stones, and a road and trees grow. The new history can be dwelled in for as long as you like: the shade only comes after 20 s with no input (8 s in reduced motion; moving the candle or pressing a key resets the timer), or when you press H / the Look at the back button. Then an independent shade stays on the back of the leaf. It casts toward the candle (a real shadow falls away) and leans to it, and when the leaf is turned it stays put and raises its lantern, while the same cut outline, mirrored through the paper, emerges from the back of the turning leaf and returns.

One deliberate misalignment: once per haunt session, the first time the candle travels about 260 canvas px after the shade is out, the shade answers the wrong way for 1.5 s (it casts and leans away from the candle, a dashed pencil line shows where it should have leaned, and a caption reads 影子答错了方向。 / The shade answers the wrong way), then returns to the normal rule. In reduced motion this is one static reversed cast for the same 1.5 s, no movement.

Facts: 城门每日黄昏关闭，守门人点亮三盏灯。 / 这座城从来没有城门，黄昏也没有守门人。 (English: Every dusk the city gate was shut, and the gatekeeper lit three lamps. / This city never had a gate, and dusk never had a gatekeeper.)

## Script: 《三盏灯》 (the three lamps)
Book rule: light passes through the paper, the book only governs the words. Cost: the candle stops obeying.
1. Old world: three pierced lanterns hang on the right wall. The keeper walks the wall and lights them one by one (arrivals at 1.2 s, 2.9 s, 4.6 s after load or after a revert).
2. Pen-down: the inscription 既已写下，便将如此。 / So it is written, so it shall be. is shown once per page load (2.8 s, static in reduced motion). The lamps go out one by one (smoke wisp unless reduced) before t 0.45 while the keeper slivers slide toward the spine.
3. New world: the candle lags. Time constant 140 ms before the pen, 250 ms after (extra lag 110 ms, eased in over about 2 s, `getState().lag`). Reduced motion: no lag. Most players will not notice.
4. H or 20 s idle: the shade, the roster (守门人名册 0 · 纸背的影 1) and the wrong-way answer (260 px, 1.5 s) as before.
5. P: after the leaf has turned, lamp 1 lights on the back and its warmth falls on the empty gate place (caption 第一盏。). Carry the candle 200 px (`LAMP_MOVE`) away from where it rested, measured as net displacement so jitter or wiggling does not count, and lamp 2 lights (第二盏。).
6. After lamp 2 the shade turns to face front and raises its lamp. The candle drifts toward the shade at 28 px/s (times drift strength 0..1, which ramps over 3 s). Any pointer or arrow input returns control at once, and the drift resumes after 1.2 s without input. Within 70 px of the shade, lamp 3 lights with 第三盏，是留给读书人的。 and the mirrored ink 黄昏，也有守门人。 / Dusk has its gatekeeper after all. fades in under the new sentence (canvas text with scale(-1,1), alpha 0.3). The roster stays 0 · 1 (ending A). The drift never starts before H, before the page turn or before lamp 2.
- Hold C: old world, all lamps lit, the keeper turns to face outside the screen (`keeperFacing: 'out'`). Release returns.
- Z (ending B): the gate returns and the keeper lights the lamps again. Scar: the roster reads 守门人名册 1 · 纸背的影 0 and the keeper's wall shadow is a long dark shape that always lies on the side TOWARD the candle (`keeperShadow.dir` equals `candleDir`, recomputed every frame). In the normal old world the keeper's wall shadow falls away from the candle (`dir` equals `normalDir`, minus `candleDir`), so the scar is a visibly wrong, reversed shadow. It is permanent: it stays across reloads and later rewrites (localStorage `bs.scar`), by design, and the only way to clear it is to open the page with `?fresh=1`. A stored scar is shown on load without a screen reader announcement and on later rewrites. Z also resets the leaf lamps and the page turn count.
- Reduced motion: lamps change in steps (0, half, full), keeper stays at the third lamp, no lag, no drift (lamp 2 lights after the candle is carried 200 px from where it rested, lamp 3 only when the candle is brought within `DRIFT_REACH` of the shade, so a wiggle cannot end the story), mirrored ink static, inscription static.
- `getState()` adds: lamps, lampsOn, leaf, leafLamps, drift, drifting, lag, ending ('A', 'B' or ''), scar, roster, rosterEn, lampCaption, mirrorInk, keeperFacing, keeperShadow, inscription. Setters: `forceLamps`, `forceLeaf`, `forceEnding`; URL params `lamps=N` (old lamps, or leaf lamps with a haunt), `ending=A|B`, `scar=1`.
- Choices the script left open: lantern positions x 840, 930, 1020; keeper stands 30 px left of the lantern; the keeper's final place moved from x 790 to 990 (the pixel probe follows it).

## Run
```
python3 -m http.server 8000
# open http://localhost:8000/rewrite-book-shadow/index.html
```
Static, no build. Query params for stills (also `lamps`, `ending`, `scar`, see above): `t=0..1`, `state=new`, `haunt=0..1`, `compare=1`, `reduced=1`, `fresh=1`, `w=0..1`, `lit=1`, `lx`/`ly` (candle), `flip=0..1`, `anom=1` (freeze the anomaly).

## Controls
- Hold the fact line with the pointer, or Space / Enter on the focused line, for about 1.2 s. Releasing early cancels.
- Move the pointer or use arrow keys to move the candle.
- Hold C (or the Compare button) to see the old world in the same camera. Z (or Revert) undoes.
- H (or Look at the back) summons the shade early.
- Holding C while the shade is out fades the shade and the roll note too, so the old keeper and the shade never show together.
- P (or Turn page) once the shade has appeared.
- Reduced motion (OS setting or button): crossfade instead of travel, no flicker, no sway, no lean.

## Layout
The fact line, hold bar and caption sit in a strip on the right page under the puppet stage. The notes sit above the shade on the left page, the intro below it. The operation hint is in the bar below the book. At 700 px wide and narrower the book stays on top and the fact line, hold bar, caption and notes stack under it (checked at 640 and 390 wide). At 390 the canvas is cropped to 4:3 (side margins x 0-160 and 1120-1280 cut, object-fit cover) so the puppets are a third larger; pointer positions are mapped through the crop.

## Tests and evidence
`node tests/flow-bs.mjs` (server on :8000) writes assertions; raw logs in `docs/test-log-bs.txt` (no CJK font) and `docs/test-log-bs-cjk.txt` (Noto Serif SC). `node tests/shoot-bs.mjs` makes `docs/screenshots/bs-*.jpg`. `node tests/record-bs.mjs` makes `docs/video/bs-flow.webm`. Browser and playwright-core are resolved by `tests/pw-bs.mjs` (env `PLAYWRIGHT_CORE`, `CHROME`).

## Unverified
- Chinese glyphs: the earlier screenshots were taken on a machine without a CJK font and showed gaps. The `docs/screenshots/bs-*.jpg` made by `tests/shoot-bs.mjs` (except `bs-before-*` and `bs-compare-before`, see below) were retaken on a machine where Noto Serif SC (Regular and Bold, from the npm package `@expo-google-fonts/noto-serif-sc`, loaded through a private fontconfig file, nothing added to the repo) was available to headless Chromium. Chinese was checked by eye in bs-10, bs-11, bs-375-ending-a and others: the characters are drawn, not blank or boxed. The app itself still ships no fonts. `docs/zh-text-bs.txt` lists every Chinese string from the live DOM.
- `bs-375-first.jpg` (375x812, full page, `?t=0&lamps=3&lit=1&lx=800&ly=300`) is not made by `tests/shoot-bs.mjs`. It was taken once, on the same machine, by a separate Playwright snippet that used the same settings as the 375 ending shots.
- `bs-before-*` and `bs-compare-before` show the old code at 2be68e1 (`git archive 2be68e1 rewrite-book-shadow`, served on :8001, `tests/shoot-before-bs.mjs`). They were retaken with the same Noto Serif SC and the same viewports as the new shots, so Chinese is drawn in both. The old code only had the old layout, which is why its 390 px shots show the fact line clipped.
- Only Chromium headless was tested, no touch, no screen reader. The 390 px layout was tested with mouse input and a simulated CJK width, not on a phone.
- Page-curl warp is a horizontal squeeze model, not a physical paper simulation. The shade and its echo are not warped. The shade rests at x 455, clear of the left-page trees. Impression marks fade to about 12% behind the puppet band. Key auto-repeat moves the candle but does not count toward the anomaly threshold (deliberate key presses and pointer moves do).
- Frame cost was measured only in headless software rendering (about 14 to 30 ms average).
- Same-composition compare pair: `bs-compare-before` uses `lit=1` to light the old world, because the real first screen is dark by design. `bs-before-*` are shots of the old code at 2be68e1.

## Known issues
- Choice: "the keeper shadow points opposite to the candle" is read as opposite to how a real shadow behaves. Normal shadows fall away from the candle (checked in `paint.js` `put()`: the cast offset is `(x - candle.x) * 0.04`), so the scar shadow falls toward the candle. `getState().keeperShadow` is exposed in every state (`scar` flag, `dir`, `normalDir`, `candleDir`).
- The candle drift may look like a bug to some players before they notice the caption. Pointer input always takes control back.
- Lamp lit glow is additive and dimmed by page darkness; at 1600 px lanterns are about 40 px wide and untested on a real device.
- Title vs gate zone: with Noto Serif SC the `#title` line box ended at stage y 152.8 (1600x900) and the layout check zone for the gate starts at y 150. Measured with `tests/measure-bs.mjs` (`docs/measure-bs-cjk.txt`): title ink bottom 148.2, first puppet ink row (gate roof) 206, so nothing was occluded, only the line box crossed the check boundary. `#title` top was moved from 14.2% to 13.4% in `style.css` so the box ends at 147.0 and the check passes unchanged (182 passed, 0 failed with and without the font: `docs/test-log-bs-cjk.txt`, `docs/test-log-bs.txt`).
- Lamp-back lantern silhouettes and the keeper's turned face are simple drawn shapes.

## Assets
All procedural canvas drawing. No third-party images, fonts or audio. Outlines, holes and shadows are drawn from hash-seeded code, nothing is traced or imported.

- Review fixes (#26): the stored scar is not announced on load; the pen-down inscription is announced once (per page load, while the scar is forever); lamp 2 and the reduced-motion ending use net displacement or reaching the shade instead of path length; the scar shadow glides across the keeper (`keeperShadow.dirK`, eased over 90 px) instead of flipping in one frame.
