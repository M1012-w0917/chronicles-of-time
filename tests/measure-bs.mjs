// Measures the title text against the gate/keeper ink, and the stacked layout at 390 px. Prints JSON lines; log is docs/measure-bs-cjk.txt.
// Usage: serve the repo root on :8000, then (with a CJK font visible to Chromium) node tests/measure-bs.mjs
import { launch } from './pw-bs.mjs';
const BASE = process.env.BASE || 'http://localhost:8000/rewrite-book-shadow/index.html';
const b = await launch();
const r1 = (v) => Math.round(v * 10) / 10;
// Puppet ink: the canvas (1280x720 internal) with the gate and keeper (t=0, lit) versus the same canvas in the new world where they are gone.
// Rows in x 520..800 where the two differ by more than 40 (sum of RGB) are puppet ink. Reported as the first such row.
const inkRows = async (pg, qs) => { await pg.goto(BASE + qs); await pg.waitForTimeout(1200); return pg.evaluate(() => { const c = document.getElementById('stage'), d = c.getContext('2d').getImageData(0, 0, 1280, 720).data; return Array.from(d); }); };
{
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const A = await inkRows(pg, '?fresh=1&t=0&lit=1'), B = await inkRows(pg, '?fresh=1&state=new');
  const rows = []; for (let y = 0; y < 720; y++) { let n = 0; for (let x = 520; x < 800; x++) { const i = (y * 1280 + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 40) n++; } rows.push(n); }
  const first = (min) => rows.findIndex((n) => n >= min);
  console.log(JSON.stringify({ puppetInk: { note: 'canvas px, x 520..800, t=0 lit vs new world', firstRowWith1px: first(1), firstRowWith5px: first(5), firstRowWith20px: first(20), rows150to215: rows.slice(150, 216).join(',') } }));
}
for (const [w, h] of [[1920, 1080], [1600, 900], [1280, 720]]) {
  const pg = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await pg.goto(BASE + '?fresh=1'); await pg.waitForTimeout(800);
  const m = await pg.evaluate(() => {
    const s = document.getElementById('stage').getBoundingClientRect(), k = s.width / 1280, t = document.getElementById('title');
    const S = (r) => ({ l: (r.left - s.left) / k, t: (r.top - s.top) / k, r: (r.right - s.left) / k, b: (r.bottom - s.top) / k });
    const lines = []; const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) lines.push(S(r)); }
    const cs = getComputedStyle(t);
    return { box: S(t.getBoundingClientRect()), textRects: lines, fontPx: cs.fontSize, lineHeight: cs.lineHeight, family: cs.fontFamily.slice(0, 40), k };
  });
  // ink of the title: screenshot of the stage region with the title shown versus hidden, compared in the page
  const clip = await pg.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  const withT = await pg.screenshot({ clip, type: 'png' });
  await pg.addStyleTag({ content: '#title{visibility:hidden}' });
  const noT = await pg.screenshot({ clip, type: 'png' });
  const ink = await pg.evaluate(async ([a, c]) => {
    const dec = async (u) => { const im = new Image(); im.src = 'data:image/png;base64,' + u; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height); };
    const A = await dec(a), B = await dec(c); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) { const i = (y * A.width + x) * 4; if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return { x0, y0, x1: x1 + 1, y1: y1 + 1, w: A.width };
  }, [withT.toString('base64'), noT.toString('base64')]);
  const k = m.k, sc = (v) => r1(v / k);
  console.log(JSON.stringify({ viewport: `${w}x${h}`, titleBoxStage: Object.fromEntries(Object.entries(m.box).map(([n, v]) => [n, r1(v)])), titleTextRectsStage: m.textRects.map((r) => Object.fromEntries(Object.entries(r).map(([n, v]) => [n, r1(v)]))), titleInkStage: { l: sc(ink.x0), t: sc(ink.y0), r: sc(ink.x1), b: sc(ink.y1) }, fontPx: m.fontPx, lineHeight: m.lineHeight, family: m.family, zoneStartsAtY: 150 }));
}
for (const [w, h] of [[390, 844], [375, 812]]) {
  const pg = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await pg.goto(BASE + '?fresh=1'); await pg.waitForTimeout(800);
  const m = await pg.evaluate(() => {
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) }; };
    const out = { sw: document.documentElement.scrollWidth, stage: R(document.getElementById('stage')), ids: {} };
    for (const id of ['fact', 'holdBar', 'cap', 'hint', 'controls']) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== 'none') out.ids[id] = R(e); }
    const f = document.getElementById('fact'); out.factFontPx = getComputedStyle(f).fontSize; out.factFamily = getComputedStyle(f).fontFamily.slice(0, 40);
    out.factLines = [...f.querySelectorAll('span')].filter((e) => getComputedStyle(e).opacity !== '0' && getComputedStyle(e).visibility !== 'hidden').map((e) => ({ id: e.id, text: e.textContent, h: +e.getBoundingClientRect().height.toFixed(1), lh: getComputedStyle(e).lineHeight, sw: e.scrollWidth, cw: e.clientWidth }));
    return out;
  });
  console.log(JSON.stringify({ viewport: `${w}x${h}`, ...m }));
}
await b.close();
