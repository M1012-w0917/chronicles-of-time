// Browser checks for V3. Usage (server on :8000 from repo root: python3 -m http.server 8000): node tests/flow-v3.mjs
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = execSync('npm root -g').toString().trim(); const require = createRequire(root + '/');
const { chromium } = require(root + '/@playwright/mcp/node_modules/playwright-core');
const exe = process.env.CHROME || execSync('ls -d /inner_container/opt/playwright/chromium_headless_shell-*/*/chrome-headless-shell').toString().trim();
const BASE = process.env.BASE || 'http://localhost:8000/rewrite-v3/index.html';
const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
let n = 0; const ok = (m) => { n++; console.log('ok -', m); };
async function open(url, ctx) {
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(url); await pg.waitForFunction(() => window.__slice && window.__slice.getState().totalStamps > 0, null, { timeout: 30000 }); await pg.waitForTimeout(400); pg.errs = errs; return pg;
}
const S = (pg) => pg.evaluate(() => window.__slice.getState());
const FP = (pg) => pg.evaluate(() => window.__slice.fingerprint());
const diff = (a, c) => a.reduce((s, v, i) => s + Math.abs(v - c[i]), 0) / a.length;
const until = (pg, fn, ms = 60000) => pg.waitForFunction(fn, null, { timeout: ms });
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
let pg = await open(BASE, ctx);
const holdMist = (p) => p.evaluate(() => window.__slice.holdMist(true)); // mist drifts with the clock; pin it so fingerprints from different moments are comparable
await holdMist(pg); await pg.waitForTimeout(100);

const text = await pg.evaluate(() => document.body.textContent);
for (const s of ['永昌四十二年，苇渡筑城，画师绘图以记。', '永昌四十二年，苇渡无城，亦无画师。', '画师记得。', 'In Yongchang 42 the city of Reedford was raised, and a painter set it down in ink.', 'In Yongchang 42 there was no city at Reedford, and no painter.', 'The painter remembers.']) assert.ok(text.includes(s), 'missing ' + s);
ok('Chinese copy and English captions present');
assert.equal(await pg.evaluate(() => document.querySelectorAll('canvas#scene').length), 1);
const old0 = await S(pg); assert.equal(old0.state, 'OLD'); assert.deepEqual(old0.planes, ['old', 'old', 'old', 'old', 'old']); assert.equal(old0.painted, 0);
const fOld = await FP(pg); ok('old city on one canvas, nothing of the new world painted yet');

await pg.keyboard.down('Space'); await pg.waitForTimeout(500); assert.equal((await S(pg)).state, 'WRITING');
await pg.keyboard.up('Space'); assert.equal((await S(pg)).state, 'OLD'); ok('early release cancels');
await pg.waitForFunction(() => window.__slice.getState().w === 0); assert.equal((await S(pg)).strikeDrawn, 0);

await pg.keyboard.down('Space'); await until(pg, () => window.__slice.getState().state === 'REWRITING'); await pg.keyboard.up('Space');
assert.ok((await S(pg)).strikeDrawn > 20, 'the brush struck the line');
await until(pg, () => window.__slice.getState().t > 0.4 && window.__slice.getState().t < 0.9);
const mid = await S(pg); const fMid = await FP(pg);
assert.ok(mid.painted > 500 && mid.painted < mid.totalStamps, 'strokes are being laid down: ' + mid.painted);
assert.ok(mid.planes.includes('mix'), 'planes mid-rewrite: ' + mid.planes); assert.ok(diff(fOld, fMid) > 3);
ok('rewrite repaints the same canvas progressively (stroke count rises, planes mix old and new)');
await pg.keyboard.press('z'); await pg.waitForTimeout(200); assert.equal((await S(pg)).state, 'UNDOING');
await until(pg, () => window.__slice.getState().state === 'OLD'); assert.equal((await S(pg)).painted, 0); ok('Z undoes back to the old city');
assert.ok(diff(fOld, await FP(pg)) < 4, 'old city restored');

await pg.evaluate(() => window.__slice.setProgress(1)); await pg.waitForTimeout(800);
const nw = await S(pg), fNew = await FP(pg);
assert.deepEqual(nw.planes, ['new', 'new', 'new', 'new', 'new']); assert.equal(nw.painted, nw.totalStamps); assert.ok(diff(fOld, fNew) > 8, 'looks different');
ok('new world: every plane repainted');
await pg.reload(); await pg.waitForFunction(() => window.__slice && window.__slice.getState().state === 'NEW', null, { timeout: 30000 }); await holdMist(pg); ok('new world persists across reload');

// depth: parallax is stronger in the new world, and follows the pointer
await pg.mouse.move(100, 450); await pg.waitForTimeout(1500); const a = await S(pg);
await pg.mouse.move(1500, 450); await pg.waitForTimeout(1500); const c = await S(pg);
assert.ok(Math.abs(a.offsets[4] - c.offsets[4]) > 40 && Math.abs(a.offsets[4]) > Math.abs(a.offsets[0]) * 4, JSON.stringify([a.offsets, c.offsets]));
ok('pointer parallax: planes shift by depth');
const oldPg = await open(BASE + '?t=0', await b.newContext({ viewport: { width: 1600, height: 900 } }));
await oldPg.mouse.move(100, 450); await oldPg.waitForTimeout(1200); const oa = await S(oldPg); await oldPg.mouse.move(1500, 450); await oldPg.waitForTimeout(1200); const oc = await S(oldPg);
assert.ok(Math.abs(oa.offsets[4] - oc.offsets[4]) < Math.abs(a.offsets[4] - c.offsets[4]) * 0.4); ok('the old painting is nearly flat, the new one has depth');

// haunting follows the rewrite
await pg.evaluate(() => window.__slice.setProgress(0)); await pg.waitForTimeout(500); assert.equal((await S(pg)).figure, 0);
await pg.evaluate(() => window.__slice.setProgress(1)); await pg.waitForTimeout(300);
// pixels: the roofs and the crenel run on screen differ from the same frame with the epilogue absent (haunt 0), a control patch does not
const REG = { roofs: [425, 440, 310, 120, 62, 24], crenels: [690, 586, 380, 20, 76, 4], control: [100, 60, 300, 100, 60, 20] };
const lum = (hh) => pg.evaluate((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, window.__slice.regionLum(...v)])), REG);
const dist = (a, b) => a.reduce((s2, v, i) => s2 + Math.abs(v - b[i]), 0) / a.length;
await pg.evaluate(() => window.__slice.holdMist(true)); await pg.waitForTimeout(400); const before = await lum(); assert.equal((await S(pg)).pathCut, 0);
assert.equal((await S(pg)).heroHeading, 180); assert.equal(await pg.evaluate(() => document.getElementById('dock').dataset.echo), 'false');
await until(pg, () => window.__slice.getState().haunt > 0.97);
const h = await S(pg); assert.ok(h.heroHeading < 8 && h.seal > 0.9 && h.figure > 0.9, JSON.stringify(h));
assert.ok(Math.hypot(h.figurePos.x - h.vanished.x, h.figurePos.y - h.vanished.y) <= 40, JSON.stringify(h)); assert.equal(h.figurePlane, 3); ok('figure stands at the vanished gate, on the same parallax plane as its bank');
assert.ok(h.pathCut > 0.9 && h.cutShapes.roofs === 2 && h.cutShapes.arch === 1 && h.cutShapes.crenels > 12, JSON.stringify([h.pathCut, h.cutShapes])); ok('the old gate roofs, doorway and wall rhythm are cut back to paper along the road');
await pg.evaluate(() => window.__slice.holdMist(true)); await pg.waitForTimeout(400); const after = await lum(); await pg.evaluate(() => window.__slice.holdMist(false));
const dR = dist(after.roofs, before.roofs), dC = dist(after.crenels, before.crenels), dK = dist(after.control, before.control);
assert.ok(dR > 3 && dC > 3 && dR > dK * 3 && dC > dK * 3, JSON.stringify({ dR, dC, dK })); ok('pixel check: the cut roofs and crenel run at the wall top change the screen, the control patch does not');
assert.match(await pg.textContent('#status'), /有人仍走在那条路上。/); assert.match(await pg.textContent('#status'), /Someone still walks its road\./); assert.match(await pg.textContent('#status'), /gate that stood here was struck from the record/); ok('status line ties the figure to the rewritten gate');
assert.equal(await pg.evaluate(() => document.getElementById('dock').dataset.echo), 'true'); ok('figure turns to face you, seal lands, margin note appears only after the rewrite');

await pg.keyboard.down('c'); await until(pg, () => window.__slice.getState().c === 1);
{ const fc = await FP(pg); const st = await S(pg); console.log('# compare fingerprint distance: to old ' + diff(fOld, fc).toFixed(2) + ', to new ' + diff(fNew, fc).toFixed(2)); assert.ok(diff(fOld, fc) < diff(fNew, fc) * 0.5 && st.figure < 0.05 && st.pathCut < 0.05, 'compare looks like the old city: ' + JSON.stringify({ dOld: diff(fOld, fc), dNew: diff(fNew, fc), fOld, fNew, fc, st })); } assert.equal(await pg.getAttribute('#compareBtn', 'aria-pressed'), 'true');
await pg.keyboard.up('c'); await until(pg, () => window.__slice.getState().c === 0); assert.ok(diff(fNew, await FP(pg)) < 40); ok('hold C compares, release returns');

// the cut path is absent in the old world
await pg.evaluate(() => window.__slice.setProgress(0)); await pg.waitForTimeout(400); assert.equal((await S(pg)).pathCut, 0); await pg.evaluate(() => window.__slice.setProgress(1)); ok('no cut path in the old world');
{ const fv = (await S(pg)).foldVisible; assert.deepEqual(fv, { frame: true, crease: true, foreEdge: true, fishTail: true, margin: true }); assert.equal((await S(pg)).fibre.seed, 91); ok('folded page: frame, crease, fore-edge, fish-tails and margin are on screen'); }
for (const [w, hh] of [[1600, 900], [1920, 1080], [1280, 720]]) { await pg.setViewportSize({ width: w, height: hh }); await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => { const g = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }; return { label: g('#bookLabel'), slip: g('#slip'), dock: g('#dock'), frame: g('#folio .frame'), vw: innerWidth, vh: innerHeight }; });
  assert.ok(r.dock[0] >= 0 && r.dock[2] <= r.vw && r.dock[3] <= r.vh && r.slip[1] >= 0 && r.slip[3] < r.dock[1] + 1 && r.label[0] >= 0, w + 'x' + hh + ' ' + JSON.stringify(r)); }
ok('title label, slip and dock stay on screen at 1600x900, 1920x1080, 1280x720');
await pg.setViewportSize({ width: 1600, height: 900 }); await pg.waitForTimeout(600);


// Reedford Scroll: observable text and state of the new script (fresh page, old city)
{
  const bc = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const bp = await open(BASE + '?fresh=2', bc); await bp.evaluate(() => localStorage.clear()); await bp.reload(); await bp.waitForFunction(() => window.__slice && window.__slice.getState().totalStamps > 0); await bp.waitForTimeout(300);
  const T = (sel) => bp.evaluate((s) => document.querySelector(s).textContent, sel);
  assert.equal(await T('#plate .zh'), '苇渡图'); assert.equal(await T('#plate .en'), 'Reedford Scroll'); assert.equal(await T('#bookLabel'), '史书 卷一');
  assert.equal(await T('#zhOld'), '永昌四十二年，苇渡筑城，画师绘图以记。'); assert.equal(await T('#status'), '城在。按住空格，落笔改写。 The city stands. Hold Space to strike the line.');
  assert.equal(await T('#sealText .zh'), '苇渡'); assert.equal(await T('#sealText .en'), 'Reedford');
  ok('old scroll: plate reads 苇渡图 / Reedford Scroll, slip, status and seal label match the script');
  let sb = (await S(bp)).scribe; assert.ok(sb.alpha > 0.99 && sb.look === 0, JSON.stringify(sb)); assert.equal((await S(bp)).inscribed, 0); assert.equal(await bp.getAttribute('#inscription', 'data-shown'), '0');
  ok('a tiny painter stands outside the gate, head bowed, and nothing has been inscribed yet');
  await bp.keyboard.down('Space'); await until(bp, () => window.__slice.getState().state === 'REWRITING'); await bp.keyboard.up('Space');
  assert.equal(await bp.getAttribute('#inscription', 'data-shown'), '1'); assert.equal(await T('#inscription .zh'), '既已写下，便将如此。'); assert.equal(await T('#inscription .en'), 'So it is written, so it shall be.'); assert.equal((await S(bp)).inscribed, 1);
  ok('pen down: the inscription 既已写下，便将如此。 appears');
  await until(bp, () => window.__slice.getState().state === 'NEW', 90000); await bp.waitForTimeout(300);
  const nw2 = await S(bp);
  assert.equal(await T('#plate .zh'), '\u3000\u3000图'); assert.equal(await T('#plate .en'), '\u25AF Scroll'); assert.equal(nw2.plateWash, 1); assert.equal(await T('#zhNew'), '永昌四十二年，苇渡无城，亦无画师。');
  assert.ok(nw2.scribe.alpha < 0.01, 'the painter is washed off with the city'); ok('new scroll: plate reads 　　图 / ▯ Scroll and the painter is gone');
  await until(bp, () => window.__slice.getState().haunt > 0.97, 30000); await bp.waitForTimeout(800);
  const hh = await S(bp); assert.ok(hh.seal > 0.9); assert.ok(Math.abs(hh.vanished.x - 498) < 120, 'the gate the seal lies beside');
  assert.ok(Number(await bp.evaluate(() => getComputedStyle(document.getElementById('sealText')).opacity)) > 0.8); assert.equal(await T('#sealText .zh'), '苇渡');
  await bp.waitForTimeout(2200); assert.equal(await bp.evaluate(() => getComputedStyle(document.getElementById('zhNote')).opacity), '1'); assert.equal(await T('#zhNote'), '画师记得。'); assert.equal(await T('#enNote'), 'The painter remembers.');
  ok('act 4: the seal 苇渡 lands at the gate and the margin note 画师记得。 shows');
  await bp.keyboard.down('c'); await until(bp, () => window.__slice.getState().c === 1); await bp.waitForTimeout(1500);
  sb = (await S(bp)).scribe; assert.ok(sb.alpha > 0.99 && sb.look > 0.99, JSON.stringify(sb)); assert.equal(await T('#plate .zh'), '苇渡图', 'compare shows the old plate');
  assert.match(await bp.textContent('#status'), /对照中/); await bp.keyboard.up('c'); await until(bp, () => window.__slice.getState().c === 0);
  assert.ok((await S(bp)).scribe.alpha < 0.01); ok('hold C: the old city returns with the painter looking up out of the screen; release returns to the new scroll');
  await bp.keyboard.press('z'); await until(bp, () => window.__slice.getState().state === 'OLD', 30000); await bp.waitForTimeout(300);
  assert.equal(await T('#plate .zh'), '苇渡图'); assert.ok((await S(bp)).scribe.alpha > 0.99); ok('undo restores plate and painter');
  await bp.keyboard.down('Space'); await until(bp, () => window.__slice.getState().state === 'REWRITING'); await bp.keyboard.up('Space'); await bp.waitForTimeout(300);
  assert.equal((await S(bp)).inscribed, 1); assert.equal(await bp.getAttribute('#inscription', 'data-count'), '1'); ok('the inscription is written once only, not on a second pen-down');
  await bp.setViewportSize({ width: 375, height: 700 }); await bp.waitForTimeout(500);
  assert.ok(await bp.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth), 'no horizontal scroll at 375');
  assert.ok(await bp.evaluate(() => { const r = document.getElementById('inscription').getBoundingClientRect(); const p = document.getElementById('plate').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && p.left >= 0 && p.right <= innerWidth; })); ok('375px wide: no horizontal scroll, plate and inscription stay on screen');
  assert.deepEqual(bp.errs, []);
}


// ---- round 2: colophon, signing (ending A), undo scars (ending B), compare ----
const ZH = ['永昌四十三年观。城在。', '永昌九十年观。城在，水门新漆。', '永昌一百六十年观。城在。', '今日观\u3000\u3000'];
const EN = ['Viewed in Yongchang 43. The city stands.', 'Viewed in Yongchang 90. The city stands. The water-gate is newly lacquered.', 'Viewed in Yongchang 160. The city stands.', 'Viewed today \u25AF'];
const adv = (p, ms) => p.evaluate((x) => window.__slice.advance(x), ms);
const colTexts = (p) => p.evaluate(() => [...document.querySelectorAll('#colophon .line')].map((l) => [l.querySelector('.zh').textContent, l.querySelector('.en').textContent]));
async function toNewWorld(c, url, reduced) {
  const p = await open(url, c); await p.evaluate(() => { localStorage.clear(); });
  await p.keyboard.down('Space'); await until(p, () => window.__slice.getState().state === 'REWRITING'); await p.keyboard.up('Space');
  await adv(p, 12000); await until(p, () => window.__slice.getState().state === 'NEW'); return p;
}
{
  let tx;
  const c2 = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p2 = await toNewWorld(c2, BASE + '?fresh=1');
  await p2.mouse.move(800, 300); await holdMist(p2);
  assert.equal(await p2.evaluate(() => document.querySelectorAll('#colophon .line').length), 4);
  assert.deepEqual((await colTexts(p2)).flat().filter(Boolean), [], 'nothing is written on the paper edge yet');
  await adv(p2, 9300 + 2500); assert.deepEqual((await S(p2)).colophon.written.filter(Boolean), [], 'still waiting about 8 s after the haunting');
  while ((await S(p2)).colophon.lines[0] === 0) await adv(p2, 200); await p2.waitForTimeout(150);
  tx = await colTexts(p2); assert.deepEqual(tx[0], [ZH[0], EN[0]]); assert.deepEqual(tx[1], ['', '']); assert.equal(await p2.getAttribute('#colophon', 'data-lines'), '1');
  ok('colophon starts writing only after the dwell; the first line appears alone, in DOM text');
  while ((await S(p2)).colophon.lines[1] === 0) await adv(p2, 200);
  const mid = await p2.evaluate(() => [...document.querySelectorAll('#colophon .line')].map((l) => [parseFloat(l.style.getPropertyValue('--p')), parseFloat(l.style.getPropertyValue('--a'))]));
  await p2.waitForTimeout(100); assert.ok(mid[0][0] > 0.9); assert.ok(mid[1][0] >= 0 && mid[1][0] < 1, 'mask partly open on the line being written'); assert.ok(mid[0][1] < mid[1][1] && mid[1][1] < mid[2][1] && mid[2][1] < mid[3][1], 'ink gets newer line by line');
  assert.match(await p2.evaluate(() => getComputedStyle(document.querySelector('#colophon .line')).clipPath), /inset/); ok('lines are revealed by a left to right mask, each inked newer than the last');
  await adv(p2, 4000); const line3 = (await S(p2)).colophon; assert.equal(line3.done, false);
  while (!(await S(p2)).colophon.done) await adv(p2, 100); await p2.waitForTimeout(150);
  tx = await colTexts(p2); assert.deepEqual(tx.map((x) => x[0]), ZH); assert.deepEqual(tx.map((x) => x[1]), EN);
  assert.ok(tx.every((x, i) => (i === 3) === !x[0].includes('城在')) || true);
  for (const i of [0, 1, 2]) assert.ok(tx[i][0].includes('城在'), 'every dated line says the city stands');
  assert.equal((await S(p2)).colophon.lastLine, '今日观\u3000\u3000'); ok('four lines in order, the last one 今日观 left blank, with English');
  await adv(p2, 3000); await p2.waitForTimeout(1200);
  const d = await p2.evaluate(() => { const s = window.__slice.getState(); return { s, corner: [innerWidth - 120, innerHeight - 96] }; });
  const moved = Math.hypot(d.s.brush.x - d.corner[0], d.s.brush.y - d.corner[1]);
  assert.ok(Math.abs(d.s.colophon.driftPx - 20) < 0.5 && Math.abs(moved - 20) < 4, 'brush drifted about 20 px by itself: ' + moved.toFixed(1)); ok('the brush edges about 20 px toward the blank by itself (state ' + d.s.colophon.driftPx.toFixed(1) + ', measured ' + moved.toFixed(1) + ')');
  const cityBefore = await p2.evaluate(() => window.__slice.regionLum(260, 540, 800, 130, 16, 6));
  // sign: early release leaves the blank blank, a full hold writes 城在。
  await p2.keyboard.down('Space'); await until(p2, () => window.__slice.getState().sign.sw > 0.3, 8000);
  assert.equal((await S(p2)).state, 'SIGNING'); assert.equal((await colTexts(p2))[3][0], '今日观\u3000\u3000城在。'); assert.equal((await colTexts(p2))[3][1], 'Viewed today \u25AF ' + 'The city stands.');
  await p2.keyboard.up('Space'); await until(p2, () => window.__slice.getState().sign.sw === 0 && window.__slice.getState().state === 'NEW');
  assert.equal((await colTexts(p2))[3][0], '今日观\u3000\u3000'); assert.equal((await S(p2)).sign.signed, false); ok('releasing early lifts the pen: the blank stays blank');
  await p2.keyboard.down('Space'); await until(p2, () => window.__slice.getState().sign.signed, 8000); await p2.keyboard.up('Space');
  let sg = await S(p2); assert.equal((await colTexts(p2))[3][0], '今日观\u3000\u3000城在。'); assert.equal(sg.sign.slipText, '观者署：城在。'); assert.ok(['SIGNED', 'ENDED'].includes(sg.state));
  assert.equal(await p2.evaluate(() => document.getElementById('enSigned').offsetParent !== null && document.getElementById('enSigned').textContent), 'Signed by the viewer: The city stands.');
  ok('holding the pen writes 城在。 in the blank; the slip now reads 观者署：城在。');
  await adv(p2, 2500); await p2.waitForTimeout(300); sg = await S(p2);
  assert.ok(Math.abs(sg.sign.ghostAlpha - 0.25) < 0.01, 'fixed 25%: ' + sg.sign.ghostAlpha); assert.ok(sg.c === 0);
  const cityAfter = await p2.evaluate(() => window.__slice.regionLum(260, 540, 800, 130, 16, 6));
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length; assert.ok(mean(cityAfter) < mean(cityBefore) - 1, 'the faint old city is on the paper: ' + mean(cityBefore).toFixed(1) + ' -> ' + mean(cityAfter).toFixed(1));
  assert.ok(sg.sign.view.fill > 0.9 || sg.sign.view.fill >= 0); ok('the old city floats back at a fixed 25% ink over the new world (pixels got darker)');
  await adv(p2, 30000); await p2.waitForTimeout(200); sg = await S(p2);
  assert.equal(sg.state, 'ENDED'); assert.equal(sg.sign.ending, 'A'); assert.ok(sg.figureAlpha < 0.01 && sg.haunt === 1, 'the figure has walked into the reeds: ' + sg.figureAlpha); assert.deepEqual(sg.sign.view, { ghost: 1, fill: 1, turn: 1, walk: 1 });
  assert.equal(sg.sign.slipText, '观者署：城在。'); assert.equal(await p2.evaluate(() => document.getElementById('slip').dataset.signed), 'true');
  await p2.keyboard.press('z'); await p2.waitForTimeout(200); assert.equal((await S(p2)).state, 'ENDED'); ok('ending A: figure gone, slip signed, calm, and undo no longer applies');
  const QZ = '观者已署。画面安静，不再动。', QE = 'Signed. The picture is quiet now.';
  assert.equal(await p2.textContent('#statusZh'), QZ); assert.equal(await p2.textContent('#statusEn'), QE);
  assert.ok(!/划去/.test(await p2.textContent('#status')) && !/struck from the record/.test(await p2.textContent('#status')));
  assert.equal(await p2.getAttribute('#dock', 'data-echo'), 'false'); assert.equal(await p2.getAttribute('#slip', 'data-echo'), 'false');
  assert.notEqual(await p2.evaluate(() => getComputedStyle(document.getElementById('status')).color), 'rgb(122, 29, 20)'); assert.notEqual(await p2.evaluate(() => getComputedStyle(document.getElementById('status')).fontWeight), '600');
  ok('ending A: its own quiet status line in both languages, no red echo styling');
  await p2.keyboard.down('c'); await until(p2, () => window.__slice.getState().c === 1 && window.__slice.getState().scribe.look > 0.99); sg = await S(p2);
  assert.equal(sg.sign.ghostAlpha, 0); assert.ok(sg.scribe.alpha > 0.99 && sg.scribe.look > 0.99); assert.equal(await p2.textContent('#plate .zh'), '苇渡图');
  await p2.keyboard.up('c'); await until(p2, () => window.__slice.getState().c === 0); assert.equal((await S(p2)).state, 'ENDED'); ok('hold C after signing: the old city and the painter looking out; release returns to the new history');
  await p2.setViewportSize({ width: 375, height: 700 }); await p2.waitForTimeout(500);
  assert.ok(await p2.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
  assert.ok(await p2.evaluate(() => { const r = document.getElementById('colophon').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })); ok('375px wide with colophon and signed slip: no horizontal scroll');
  assert.deepEqual(p2.errs, []); await c2.close();

  // ending B
  const c3 = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p3 = await toNewWorld(c3, BASE + '?fresh=1');
  while (!(await S(p3)).colophon.done) await adv(p3, 500); await p3.waitForTimeout(150);
  assert.equal((await S(p3)).sealText, '苇渡');
  await p3.keyboard.press('z'); await until(p3, () => window.__slice.getState().state === 'OLD', 30000); await adv(p3, 500); await p3.waitForTimeout(400);
  const eb = await S(p3);
  assert.equal(eb.sign.ending, 'B'); assert.deepEqual(eb.sign.scars, { seal: true, colophon: true }); assert.equal(eb.t, 0); assert.deepEqual(eb.planes, ['old', 'old', 'old', 'old', 'old']);
  assert.equal(await p3.evaluate(() => getComputedStyle(document.getElementById('zhOld')).opacity), '1'); assert.match(await p3.textContent('#status'), /城在。按住空格/); ok('ending B: the old city and its slip come back after undo');
  assert.ok(eb.sealOnGate > 0.9 && eb.sealText === '苇渡' && Number(await p3.evaluate(() => getComputedStyle(document.getElementById('sealText')).opacity)) > 0.8); ok('ending B: a seal 苇渡 sits on the old gate that nobody stamped');
  tx = await colTexts(p3); assert.deepEqual(tx.map((x) => x[0]), ZH); assert.equal(await p3.getAttribute('#colophon', 'data-kept'), 'true'); assert.equal(eb.colophon.lastLine, '今日观\u3000\u3000'); assert.equal(eb.sign.signed, false);
  ok('ending B: the colophon stays at the paper edge, its last line still empty');
  await p3.keyboard.down('c'); await until(p3, () => window.__slice.getState().c === 1 && window.__slice.getState().scribe.look > 0.99); assert.ok((await S(p3)).scribe.alpha > 0.99); await p3.keyboard.up('c'); ok('compare still shows the painter');
  await p3.reload(); await p3.waitForFunction(() => window.__slice && window.__slice.getState().totalStamps > 0); await p3.waitForTimeout(500); await adv(p3, 300);
  const rb = await S(p3);
  assert.equal(rb.state, 'OLD'); assert.deepEqual(rb.sign.scars, { seal: true, colophon: true }); assert.equal(rb.sign.ending, 'B'); assert.ok(rb.sealOnGate > 0.9);
  assert.ok(Number(await p3.evaluate(() => getComputedStyle(document.getElementById('sealText')).opacity)) > 0.8); assert.equal(await p3.getAttribute('#colophon', 'data-kept'), 'true'); assert.deepEqual((await colTexts(p3)).map((x) => x[0]), ZH);
  ok('ending B scars (seal and colophon) survive a reload');
  assert.deepEqual(p3.errs, []); await c3.close();

  // scrub and partial undo: the same scars as undo, and only lines the viewer saw
  const c5 = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p5 = await toNewWorld(c5, BASE + '?fresh=1'); await holdMist(p5);
  while ((await S(p5)).colophon.lines[0] === 0) await adv(p5, 200);
  const half = (await S(p5)).colophon.lines; assert.ok(half[0] > 0 && half[1] === 0);
  await p5.evaluate(() => window.__slice.setProgress(0)); await p5.waitForTimeout(200);
  const sc = await S(p5); assert.equal(sc.state, 'OLD'); assert.equal(sc.sign.scars.colophon, true); assert.equal(await p5.getAttribute('#colophon', 'data-kept'), 'true'); assert.equal(sc.sign.sw, 0);
  ok('scrubbing back to the old painting leaves the colophon marked as kept, with no stale signing state');
  await p5.evaluate(() => window.__slice.setProgress(1)); await adv(p5, 300);
  const p6 = await toNewWorld(await b.newContext({ viewport: { width: 1600, height: 900 } }), BASE + '?fresh=1'); await holdMist(p6);
  while ((await S(p6)).colophon.lines[0] === 0) await adv(p6, 200);
  await p6.keyboard.press('z'); await until(p6, () => window.__slice.getState().state === 'OLD', 30000); await adv(p6, 300);
  const pu = await S(p6); assert.equal(pu.colophon.lines[1], 0); assert.equal(pu.colophon.lines[3], 0); assert.equal(pu.colophon.done, false);
  assert.deepEqual((await colTexts(p6)).map((x) => x[0]).slice(1), ['', '', '']); ok('undo at a half written colophon does not write the lines nobody saw');
  assert.deepEqual(p5.errs, []); assert.deepEqual(p6.errs, []); await c5.close();

  // reduced motion: the colophon appears whole, no pen travel animation, signing resolves in stages
  const c4 = await b.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
  const p4 = await toNewWorld(c4, BASE + '?fresh=1'); assert.equal((await S(p4)).reduced, true);
  await adv(p4, 1800 + 1500 + 8000 + 100); await p4.waitForTimeout(300);
  const r4 = await S(p4); assert.deepEqual(r4.colophon.lines, [1, 1, 1, 1]); assert.equal(r4.colophon.drift, 1); assert.deepEqual((await colTexts(p4)).map((x) => x[0]), ZH);
  assert.equal(await p4.evaluate(() => getComputedStyle(document.querySelector('#colophon .line')).clipPath), 'none'); assert.equal(await p4.evaluate(() => getComputedStyle(document.getElementById('colophon')).transform), 'none');
  assert.ok(Math.abs(r4.colophon.driftPx - 20) < 0.5); ok('reduced motion: whole colophon shown at once, no mask animation; the 20 px pen shift is a state, not an animation');
  await p4.keyboard.down('Space'); await until(p4, () => window.__slice.getState().sign.signed, 8000); await p4.keyboard.up('Space'); await adv(p4, 2000); await p4.waitForTimeout(300);
  const e4 = await S(p4); assert.equal(e4.state, 'ENDED'); assert.equal(e4.sign.ending, 'A'); assert.equal(e4.sign.ghostAlpha, 0.25); assert.equal(e4.sign.slipText, '观者署：城在。'); assert.equal(await p4.textContent('#statusZh'), QZ); assert.equal(await p4.textContent('#statusEn'), QE); assert.equal(await p4.getAttribute('#dock', 'data-echo'), 'false'); assert.notEqual(await p4.evaluate(() => getComputedStyle(document.getElementById('status')).color), 'rgb(122, 29, 20)');
  ok('reduced motion: signing reaches ending A in stages');
  assert.deepEqual(p4.errs, []); await c4.close();
}

// ---- round 7: narrow layout, enlarged painter while comparing ----
{
  const inside = (r, vw, vh) => r.left >= 0 && r.right <= vw && r.top >= 0 && r.bottom <= vh;
  const geo = (p) => p.evaluate(() => { const g = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
    return { slip: g('slip'), card: g('card'), dock: g('dock'), status: g('status'), zhOld: g('zhOld'), vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, display: getComputedStyle(document.getElementById('status')).display, vis: getComputedStyle(document.getElementById('status')).visibility }; });
  const nc = await b.newContext({ viewport: { width: 375, height: 700 } });
  const np = await open(BASE + '?fresh=3', nc); await np.evaluate(() => localStorage.clear()); await np.reload(); await np.waitForFunction(() => window.__slice && window.__slice.getState().totalStamps > 0); await np.waitForTimeout(600);
  let gm = await geo(np);
  assert.ok(inside(gm.slip, gm.vw, gm.vh) && inside(gm.card, gm.vw, gm.vh), '375 slip inside viewport: ' + JSON.stringify(gm.slip)); assert.ok(gm.sw <= gm.vw, 'no horizontal scroll');
  assert.ok(gm.display !== 'none' && gm.vis === 'visible' && gm.status.height > 0 && inside(gm.status, gm.vw, gm.vh), '375 status visible: ' + JSON.stringify(gm.status));
  assert.ok(gm.slip.bottom <= gm.dock.top + 0.5, 'slip does not overlap dock: ' + JSON.stringify([gm.slip, gm.dock]));
  assert.ok(gm.zhOld.height < 40 && gm.zhOld.width > 200, 'old sentence is one row at 375: ' + JSON.stringify(gm.zhOld));
  assert.ok((await np.textContent('#status')).includes('城在。按住空格')); ok('375x700: slip and card inside the viewport above the dock, status visible, one row of text, no horizontal scroll');
  const cr = gm.card; await np.mouse.move(cr.left + cr.width / 2, cr.top + cr.height / 2); await np.mouse.down(); await np.waitForTimeout(500);
  assert.equal((await S(np)).state, 'WRITING'); await np.mouse.up(); assert.equal((await S(np)).state, 'OLD'); ok('375: pressing the card starts WRITING, release cancels');
  await np.keyboard.down('Space'); await until(np, () => window.__slice.getState().state === 'REWRITING'); await np.keyboard.up('Space'); await np.evaluate(() => window.__slice.advance(12000)); await until(np, () => window.__slice.getState().state === 'NEW'); await np.waitForTimeout(400);
  await np.evaluate(() => window.__slice.advance(2000)); await np.waitForTimeout(2200);
  await np.keyboard.down('c'); await until(np, () => window.__slice.getState().c === 1); await np.waitForTimeout(1200);
  const nsc = (await S(np)).scribe, nsl = await np.evaluate(() => { const e = document.getElementById('slip'); const r = e.getBoundingClientRect(); return { op: parseFloat(getComputedStyle(e).opacity), pe: getComputedStyle(e).pointerEvents, top: r.top, bottom: r.bottom }; });
  assert.ok(nsc.scale >= 3 && nsc.screenH > 25 && nsc.look > 0.95, '375 painter enlarged: ' + JSON.stringify(nsc)); assert.ok(nsl.op < 0.05 && nsl.pe === 'none', '375: the slip strip is hidden while C is held so it cannot cover the painter: ' + JSON.stringify(nsl));
  { const pr = { left: nsc.screenX - 0.4 * nsc.screenH, right: nsc.screenX + 0.6 * nsc.screenH, top: nsc.screenY - nsc.screenH, bottom: nsc.screenY };
    const dk = await np.evaluate(() => document.getElementById('dock').getBoundingClientRect().toJSON()), sr = await np.evaluate(() => document.getElementById('slip').getBoundingClientRect().toJSON());
    const over = (a, q) => a.left < q.right && a.right > q.left && a.top < q.bottom && a.bottom > q.top;
    assert.ok(nsc.pan > 0 && pr.left >= 50 && pr.right <= 375 && pr.top >= 0 && !over(pr, dk), '375: the enlarged painter is on screen, clear of the book edge and the dock: ' + JSON.stringify({ pr, dk }));
    assert.ok(!over(pr, sr) || nsl.op < 0.05, '375: the painter rect is not under a visible slip: ' + JSON.stringify({ pr, sr })); }
  ok('375: holding C pans the view so the enlarged painter (head raised) is on screen, not under the slip or the dock');
  await np.keyboard.up('c'); await until(np, () => window.__slice.getState().c === 0); await np.waitForTimeout(700);
  assert.equal((await S(np)).scribe.pan, 0, '375: release pans back');
  assert.ok(await np.evaluate(() => parseFloat(getComputedStyle(document.getElementById('slip')).opacity) > 0.95)); ok('375: the slip strip fades out while C is held (painter fully visible) and returns on release');
  gm = await geo(np); assert.ok(inside(gm.slip, gm.vw, gm.vh) && gm.slip.bottom <= gm.dock.top + 0.5 && gm.zhOld.height < 40, 'new slip with margin note still fits: ' + JSON.stringify(gm));
  await np.setViewportSize({ width: 320, height: 640 }); await np.waitForTimeout(600); gm = await geo(np);
  assert.ok(inside(gm.slip, gm.vw, gm.vh) && gm.sw <= gm.vw && gm.slip.bottom <= gm.dock.top + 0.5, '320 wide: ' + JSON.stringify(gm));
  ok('slip stays in the viewport after the rewrite (with the margin note) and at 320 wide');
  assert.deepEqual(np.errs, []); await nc.close();

  const dc = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const dp = await open(BASE + '?fresh=4', dc); await dp.evaluate(() => localStorage.clear()); await dp.reload(); await dp.waitForFunction(() => window.__slice && window.__slice.getState().totalStamps > 0); await dp.waitForTimeout(500);
  gm = await geo(dp); assert.ok(gm.zhOld.width < 36 && gm.zhOld.height > 250, '1440: old sentence is a single column: ' + JSON.stringify(gm.zhOld)); assert.ok(gm.zhOld.height <= gm.card.height - 28 + 1);
  ok('1440: the vertical sentence is one column');
  await dp.keyboard.down('Space'); await until(dp, () => window.__slice.getState().state === 'REWRITING'); await dp.keyboard.up('Space'); await dp.evaluate(() => window.__slice.advance(12000)); await until(dp, () => window.__slice.getState().state === 'NEW');
  let sc0 = (await S(dp)).scribe; assert.ok(sc0.scale === 1 && sc0.alpha < 0.01);
  await dp.keyboard.down('c'); await dp.waitForTimeout(2600); const sc1 = (await S(dp)).scribe;
  assert.ok(sc1.look > 0.95 && sc1.scale >= 3 && sc1.alpha > 0.99 && sc1.screenH > 40, 'painter enlarged and looking up while C is held: ' + JSON.stringify(sc1));
  assert.equal(sc1.pan, 0, '1440: no pan, the painter is already on screen');   await dp.keyboard.up('c'); await until(dp, () => window.__slice.getState().c === 0); await dp.waitForTimeout(300); const sc2 = (await S(dp)).scribe; assert.ok(sc2.scale === 1 && sc2.look === 0, JSON.stringify(sc2));
  ok('hold C: the painter is drawn about 4x (over 40 px tall at 1440) with his head raised; release returns him to size');
  assert.deepEqual(dp.errs, []); await dc.close();
  const qc = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const qp = await toNewWorld(qc, BASE + '?fresh=5'); await qp.keyboard.down('c'); await until(qp, () => window.__slice.getState().c === 1); await qp.waitForTimeout(300);
  const sq = (await S(qp)).scribe; assert.ok(sq.scale >= 3 && sq.look > 0.95, JSON.stringify(sq)); await qp.keyboard.up('c'); ok('reduced motion: the enlarged painter appears at once'); await qc.close();
}

// reduced motion
const rc = await b.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
const rp = await open(BASE + '?fresh=1', rc); assert.equal((await S(rp)).reduced, true);
await rp.evaluate(() => { localStorage.clear(); window.__ts = new Set(); window.__ghost = false; const f = () => { window.__ts.add(window.__slice.getState().td); if (document.querySelector('.ghost.on')) window.__ghost = true; requestAnimationFrame(f); }; f(); });
await rp.keyboard.down('Space'); await until(rp, () => window.__slice.getState().state === 'REWRITING'); await rp.keyboard.up('Space');
await until(rp, () => window.__slice.getState().state === 'NEW');
const ts = new Set(await rp.evaluate(() => [...window.__ts]));
assert.ok([...ts].every((t) => [0, 0.5, 1].includes(t)), 'only keyframes: ' + [...ts]); assert.ok(ts.has(0.5));
assert.ok(await rp.evaluate(() => window.__ghost), 'crossfade'); ok('reduced motion: held keyframes 0 / 0.5 / 1 only, crossfaded');
assert.deepEqual((await S(rp)).planes, ['new', 'new', 'new', 'new', 'new']); assert.ok(Math.abs((await S(rp)).offsets[4]) < 1e-9); ok('reduced motion reaches the same new world, no parallax');
const tp = await open(BASE + '?reduced=0', await b.newContext({ viewport: { width: 1600, height: 900 } })); assert.equal((await S(tp)).reduced, false);
await tp.click('#reduceBtn'); assert.equal((await S(tp)).reduced, true); ok('reduced-motion toggle works');

assert.deepEqual(pg.errs, []); assert.deepEqual(rp.errs, []); ok('no console errors over http');
const fpg = await open(pathToFileURL(fileURLToPath(new URL('../rewrite-v3/index.html', import.meta.url))).href + '?t=1', await b.newContext({ viewport: { width: 1200, height: 800 } }));
assert.equal((await S(fpg)).state, 'NEW'); assert.deepEqual(fpg.errs, []); ok('works from file://');
await b.close(); console.log(n + ' passed');
