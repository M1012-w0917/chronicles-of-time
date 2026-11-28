// Browser checks for V2. Usage (server on :8000 from repo root: python3 -m http.server 8000): node tests/flow-v2.mjs
// Env: CHROME=<chrome-headless-shell>, BASE=<url of rewrite-v2/>. Also loads the page over file:// and checks it runs.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = execSync('npm root -g').toString().trim(); const require = createRequire(root + '/');
const { chromium } = require(root + '/@playwright/mcp/node_modules/playwright-core');
const exe = process.env.CHROME || execSync('ls -d /inner_container/opt/playwright/chromium_headless_shell-*/*/chrome-headless-shell').toString().trim();
const BASE = process.env.BASE || 'http://localhost:8000/rewrite-v2/';
const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
let n = 0; const ok = (m) => { n++; console.log('ok -', m); };
async function open(url, ctx) {
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(url); await pg.waitForTimeout(500); pg.errs = errs; return pg;
}
const S = (pg) => pg.evaluate(() => window.__slice.getState());
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
let pg = await open(BASE, ctx);

const text = await pg.evaluate(() => document.body.textContent);
for (const s of ['永昌四十二年春，史官沈砚率三十二人至灰堡，筑城，立册。', '永昌四十二年春，无人至灰堡。', '他记得三十二个名字，一个不少。', '其一，执笔者。',
  'In the spring of Yongchang 42, the archivist Shen Yan led thirty-two people to Ashmere. They raised the city and began its roll.', 'In the spring of Yongchang 42, no one came to Ashmere.',
  'margin note, in no one\'s hand', 'He remembers thirty-two names. None is missing.', 'One of them holds the pen.']) assert.ok(text.includes(s), 'missing text ' + s);
assert.ok(!text.includes('he remembers · year 42') && !text.includes('既已写下') && !text.includes('So it is written'), 'old label gone, inscription not shown yet');
ok('Chinese copy and English captions present in DOM; the mixed label is gone; the inscription is not on the page');
const rollNow = () => pg.evaluate(() => document.querySelector('.roll .zh').textContent + ' | ' + document.querySelector('.roll .en').textContent);
assert.equal(await rollNow(), '册载：三十三人 | On the roll: thirty-three');
const first = await S(pg); assert.equal(first.counts.people, 33); assert.equal(first.roll, 33); assert.equal(first.inscriptionOn, false);
assert.equal(await pg.evaluate(() => document.querySelector('.txt .old').textContent.includes('沈砚率三十二人')), true);
assert.equal(await pg.evaluate(() => document.querySelectorAll('.tok.shen').length), 1);
assert.equal(first.heroHeading, 0, 'Shen Yan faces the page in the old world');
ok('t=0: footer reads 册载：三十三人 / On the roll: thirty-three, 33 paper people, Shen Yan at his study');

// it is a DOM scene, not a canvas city
assert.equal(await pg.evaluate(() => document.querySelectorAll('canvas').length), 0);
assert.ok(await pg.evaluate(() => document.querySelectorAll('.bx.b').length) > 40);
assert.equal(await pg.evaluate(() => getComputedStyle(document.querySelector('#world')).transformStyle), 'preserve-3d'); ok('CSS 3D DOM scene, no canvas');
const parts = await pg.evaluate(() => ({ spine: document.querySelectorAll('.bx.spine').length, lip: document.querySelectorAll('.bx.lip').length,
  pages: document.querySelectorAll('.bx.pg').length, steps: document.querySelectorAll('.bx.pg.step').length, pfx: document.querySelectorAll('.pfx').length,
  dent: document.querySelectorAll('.dent').length, pool: document.querySelectorAll('.pool').length, rib: document.querySelectorAll('.rib').length, gut: document.querySelectorAll('.gut').length,
  imps: document.querySelectorAll('.imp').length, scuffs: document.querySelectorAll('.scuff').length, shade: document.querySelectorAll('.shade').length, cshad: document.querySelectorAll('.cshad').length, anom: document.querySelectorAll('.anom').length, layers: document.querySelectorAll('.bx.cover, .bx.lip, .bx.spine, .bx.pg').length }));
assert.ok(parts.spine === 1 && parts.lip === 1 && parts.pages === 12 && parts.steps === 10 && parts.scuffs === 4 && parts.shade === 1 && parts.cshad === 4 && parts.anom === 1 && parts.pfx === 2 && parts.dent >= 3 && parts.pool === 1 && parts.rib === 1 && parts.gut === 1, JSON.stringify(parts));
assert.ok(parts.imps >= 25, 'fold impressions exist'); ok('book parts present: spine, lip, page stack, fore-edge steps, stains, plate marks, candle pool, gutter, ribbon');
// muted palette: few saturated roofs, walls share one material
const sats = await pg.evaluate(() => [...document.querySelectorAll('.bx.b')].map((b) => { const m = b.style.getPropertyValue('--ct').match(/hsl\(([\d.]+) ([\d.]+)%/); return +m[2]; }));
assert.ok(sats.filter((x) => x > 30).length <= sats.length * 0.2 && sats.filter((x) => x > 30).length >= 3, 'roof accents: ' + sats.filter((x) => x > 30).length + '/' + sats.length); ok('muted roofs with a few accents');
const old0 = await S(pg); assert.ok(old0.counts.buildings > 40 && old0.counts.people > 25 && old0.counts.stones === 0);

await pg.keyboard.down('Space'); await pg.waitForTimeout(500); assert.equal((await S(pg)).state, 'WRITING');
await pg.keyboard.up('Space'); assert.equal((await S(pg)).state, 'OLD'); ok('early release cancels');
await pg.keyboard.down('Space'); await pg.waitForTimeout(1900); await pg.keyboard.up('Space');
assert.equal((await S(pg)).state, 'REWRITING');
const ins = await S(pg); assert.equal(ins.inscriptionOn, true); assert.equal(ins.inscription, '既已写下，便将如此。So it is written, so it shall be.');
assert.ok(await pg.evaluate(() => getComputedStyle(document.getElementById('inscr')).display !== 'none')); ok('the inscription shows at the moment the hold completes');
const seenRoll = new Set();
for (let i = 0; i < 12; i++) { await pg.waitForTimeout(300); seenRoll.add((await S(pg)).roll); }
const mid = await S(pg);
assert.equal(mid.inscriptionOn, false); assert.ok(!(await pg.evaluate(() => document.body.textContent)).includes('既已写下'), 'inscription gone again');
assert.ok(mid.roll < 33 && seenRoll.size > 3, 'counter counts down through intermediate values: ' + [...seenRoll]); assert.equal(mid.roll, 33 - mid.counts.folds);
assert.equal(await rollNow(), '册载：' + ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七', '二十八', '二十九', '三十', '三十一', '三十二', '三十三'][mid.roll] + '人 | ' + mid.rollEn);
ok('while rewriting the roll counts down through ' + [...seenRoll].join(',')); assert.ok(mid.t > 0.2 && mid.t < 0.9);
assert.ok(mid.counts.buildings < old0.counts.buildings && mid.counts.buildings > 0, 'mid: some buildings sunk, some not');
assert.ok(mid.counts.footprints > 0 && mid.counts.footprints === await pg.evaluate(() => document.querySelectorAll('.bx.b.gone').length), 'footprints: ' + mid.counts.footprints);
const fpVis = await pg.evaluate(() => { const e = document.querySelector('.bx.b.gone .sh'); return e ? [getComputedStyle(e).display, getComputedStyle(e).opacity] : null; });
assert.ok(fpVis && fpVis[0] !== 'none' && +fpVis[1] > 0.5, 'sunk building leaves a visible footprint ' + fpVis);
assert.ok(mid.counts.ridges > 0 && mid.counts.creases > 0, 'terrain and creases show mid-rewrite');
ok('hold rewrites the same world progressively; sunk buildings leave pressed footprints; ridges and creases rise');
await pg.keyboard.press('z'); await pg.waitForTimeout(300); assert.equal((await S(pg)).state, 'UNDOING'); ok('Z undoes');
await pg.waitForTimeout(4500); assert.equal((await S(pg)).state, 'OLD');

await pg.evaluate(() => window.__slice.setProgress(1)); await pg.waitForTimeout(700);
const nw = await S(pg);
assert.equal(nw.counts.buildings, 0); assert.ok(nw.counts.stones >= 8 && nw.counts.tufts > 50 && nw.counts.ink === 0); assert.equal(nw.counts.people, 1);
assert.ok(nw.counts.footprints === old0.counts.buildings && nw.counts.ridges >= 10 && nw.counts.creases >= 8);
assert.ok(nw.counts.folds === old0.counts.people - 1, 'folds ' + nw.counts.folds); assert.equal(nw.heroFold, 0);
assert.equal(nw.roll, 1); assert.equal(await rollNow(), '册载：一人 | On the roll: one'); assert.equal(await pg.evaluate(() => document.querySelectorAll('.imp').length), 32);
assert.equal(nw.inscriptionOn, false); assert.equal(nw.rollIdx, 0); assert.equal(nw.record, 0); ok('t=1: 册载：一人, 32 fold impressions, no inscription');
const impsShown = await pg.evaluate(() => [...document.querySelectorAll('.imp')].filter((e) => e.style.display !== 'none' && +e.style.getPropertyValue('--o') > 0.9).length);
assert.equal(impsShown, nw.counts.folds); ok('new world: every folded person left an impression, hero still standing, footprints and creases remain');
ok('new world: buildings sunk, streets wiped, stones and tufts risen, one token left');
const sunk = await pg.evaluate(() => [...document.querySelectorAll('.bx.b')].every((e) => e.classList.contains('gone'))); assert.ok(sunk);
await pg.reload(); await pg.waitForTimeout(500); assert.equal((await S(pg)).state, 'NEW'); ok('new world persists across reload');
await pg.evaluate(() => window.__slice.setProgress(0)); await pg.waitForTimeout(700);
await pg.reload(); await pg.waitForTimeout(400); assert.equal((await S(pg)).state, 'OLD'); ok('old world persists after scrubbing back');

// haunting follows the rewrite
await pg.evaluate(() => window.__slice.setProgress(1)); await pg.waitForTimeout(600);
assert.equal((await S(pg)).heroHeading, 180); assert.equal(await pg.evaluate(() => document.getElementById('dock').dataset.echo), 'false');
await pg.waitForFunction(() => window.__slice.getState().haunt > 0.95, null, { timeout: 40000 }); // ~9 s at 60 fps; software GL is slower
const h = await S(pg); assert.ok(h.haunt > 0.95 && h.heroHeading < 5, JSON.stringify(h));
assert.equal(await pg.evaluate(() => document.getElementById('dock').dataset.echo), 'true'); ok('lone token turns to the camera; margin note appears');

// the roll call: margin note after the turn, 32 distinct impressions lit one by one, then the record
assert.equal((await S(pg)).marginOn, true); assert.equal((await S(pg)).lastOn, false);
await pg.evaluate(() => { window.__lit = []; window.__litDom = []; const f = () => { const s = window.__slice.getState(); if (s.litIndex >= 0 && window.__lit[window.__lit.length - 1] !== s.litIndex) { window.__lit.push(s.litIndex); window.__litDom.push([...document.querySelectorAll('.imp')].map((e, i) => e.classList.contains('lit') ? i : -1).filter((i) => i >= 0)); } requestAnimationFrame(f); }; f(); });
await pg.waitForFunction(() => window.__slice.getState().record >= 1, null, { timeout: 90000 });
const lit = await pg.evaluate(() => ({ a: window.__lit, d: window.__litDom })); const distinct = new Set(lit.a);
assert.ok(distinct.size >= 30, 'lit ' + distinct.size + ' of 32 (software GL may drop a frame)'); assert.ok(lit.a.every((v, i) => i === 0 || v > lit.a[i - 1]), 'in order');
assert.ok(lit.d.every((d, i) => d.length === 1 && d[0] === lit.a[i]), 'exactly one impression has .lit and it is the reported one');
const end = await S(pg);
assert.equal(end.roll, 2); assert.equal(end.rollZh, '册载：二人'); assert.equal(await rollNow(), '册载：二人 | On the roll: two'); assert.equal(end.rollEn, 'On the roll: two');
assert.equal(end.lastOn, true); assert.equal(end.ringOn, true); assert.equal(await pg.evaluate(() => document.querySelectorAll('.pen-ring').length), 1);
assert.equal(await pg.evaluate(() => getComputedStyle(document.querySelector('.note .hw.last')).opacity > 0.9), true);
assert.equal(await pg.evaluate(() => document.getElementById('dock').dataset.last), 'true'); assert.equal(end.inscriptionOn, false);
assert.ok(!(await pg.evaluate(() => document.body.textContent)).includes('既已写下'));
ok('roll call lights ' + distinct.size + ' impressions in order, then 册载：二人, red ring under the pen, 其一，执笔者。 shown, no inscription');
// deterministic hooks
await pg.evaluate(() => window.__slice.setRoll(7)); let hs = await S(pg); assert.equal(hs.litIndex, 6); assert.equal(hs.rollIdx, 7); assert.equal(hs.record, 0); assert.equal(hs.roll, 1);
await pg.evaluate(() => window.__slice.setRecord(0.2)); hs = await S(pg); assert.ok(hs.record > 0.1 && hs.record < 0.3); assert.equal(hs.roll, 1);
await pg.evaluate(() => window.__slice.setRecord(1)); assert.equal((await S(pg)).roll, 2); ok('setRoll / setRecord hooks');
// undo leaves the roll behind: counter back to 33 at the old city
await pg.keyboard.press('z'); await pg.waitForFunction(() => window.__slice.getState().state === 'OLD', null, { timeout: 40000 });
const un = await S(pg); assert.equal(un.roll, 33); assert.equal(un.record, 0); assert.equal(un.rollIdx, 0); assert.equal(un.lastOn, false); ok('undo resets roll, record and counter');
await pg.evaluate(() => window.__slice.setProgress(1)); await pg.waitForFunction(() => window.__slice.getState().haunt > 0.95, null, { timeout: 40000 });
const pressed = () => pg.evaluate(() => document.getElementById('compareBtn').getAttribute('aria-pressed'));
const until = (fn) => pg.waitForFunction(fn, null, { timeout: 30000 });
await pg.keyboard.down('c'); await until(() => window.__slice.getState().c === 1 && document.getElementById('compareBtn').getAttribute('aria-pressed') === 'true');
assert.equal(await pressed(), 'true'); assert.ok((await S(pg)).counts.buildings > 40);
await pg.keyboard.up('c'); await until(() => window.__slice.getState().c === 0 && document.getElementById('compareBtn').getAttribute('aria-pressed') === 'false');
assert.equal(await pressed(), 'false'); assert.equal((await S(pg)).counts.buildings, 0); ok('hold C compares, release returns');

// camera orbit
const y0 = (await S(pg)).yaw;
await pg.mouse.move(800, 300); await pg.mouse.down(); await pg.mouse.move(1000, 300, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(100);
assert.ok(Math.abs((await S(pg)).yaw - y0) > 20); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(100); assert.ok((await S(pg)).zoom > 1.05); ok('drag orbits, wheel zooms');

// 375 px wide: no horizontal scroll, over the new copy
const mc = await b.newContext({ viewport: { width: 375, height: 800 } }); const mp = await open(BASE + '?record=1', mc);
assert.ok(await mp.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no horizontal scroll at 375'); assert.equal((await S(mp)).roll, 2); ok('375 px: no horizontal scroll');

// reduced motion: only held keyframes, ghost crossfade, same model
const rc = await b.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
const rp = await open(BASE, rc);
assert.equal((await S(rp)).reduced, true);
await rp.evaluate(() => { window.__ts = new Set(); window.__ghost = false; const f = () => { window.__ts.add(window.__slice.getState().t); if (document.querySelector('.ghost')) window.__ghost = true; requestAnimationFrame(f); }; f(); });
await rp.keyboard.down('Space'); await rp.waitForFunction(() => window.__slice.getState().state === 'REWRITING', null, { timeout: 30000 }); await rp.keyboard.up('Space');
await rp.waitForFunction(() => window.__slice.getState().state === 'NEW', null, { timeout: 30000 });
const ts = new Set(await rp.evaluate(() => [...window.__ts]));
assert.ok([...ts].every((t) => [0, 0.5, 1].includes(t)), 'only keyframes: ' + [...ts]); assert.ok(ts.has(0.5));
assert.ok(await rp.evaluate(() => window.__ghost), 'crossfade ghost layer used'); ok('reduced motion: held keyframes 0 / 0.5 / 1 only, crossfaded');
assert.equal((await S(rp)).state, 'NEW'); assert.equal((await S(rp)).counts.buildings, 0);
await rp.waitForFunction(() => window.__slice.getState().record === 1, null, { timeout: 40000 });
const rr = await S(rp); assert.equal(rr.roll, 2); assert.equal(rr.litIndex, -1); assert.equal(rr.rollIdx, 32); assert.equal(await rp.evaluate(() => document.querySelectorAll('.imp.lit').length), 0); ok('reduced motion: roll held at 32, no pulses, ends at 册载：二人'); ok('reduced motion reaches the same new world');
assert.deepEqual(rp.errs, []);
const tp = await open(BASE + '?reduced=0', rc); assert.equal((await S(tp)).reduced, false);
await tp.click('#reduceBtn'); assert.equal((await S(tp)).reduced, true); ok('reduced-motion toggle works');

assert.deepEqual(pg.errs, []); ok('no console errors over http');
const fpg = await open(pathToFileURL(fileURLToPath(new URL('../rewrite-v2/index.html', import.meta.url))).href + '?t=1', await b.newContext({ viewport: { width: 1200, height: 800 } }));
assert.equal((await S(fpg)).counts.buildings, 0); assert.deepEqual(fpg.errs, []); ok('works from file://');
await b.close(); console.log(n + ' passed');
