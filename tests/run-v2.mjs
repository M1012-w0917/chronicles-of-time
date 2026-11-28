// Unit tests for rewrite-v2/core.js plus a syntax check of every V2 script. Usage: node tests/run-v2.mjs
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import assert from 'node:assert/strict'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const C = require('../rewrite-v2/core.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

for (const f of ['core.js', 'app.js']) t('node --check rewrite-v2/' + f, () => execSync('node --check rewrite-v2/' + f, { stdio: 'pipe' }));
for (const f of ['run-v2', 'flow-v2', 'record-v2', 'shoot-v2']) t('node --check tests/' + f + '.mjs', () => execSync('node --check tests/' + f + '.mjs', { stdio: 'pipe' }));

t('seeded rng is deterministic', () => { const a = C.rng(7), b = C.rng(7); for (let i = 0; i < 20; i++) assert.equal(a(), b()); });
t('world is deterministic and has all kinds', () => {
  const a = C.buildWorld(1842), b = C.buildWorld(1842);
  assert.deepEqual(a.items.map((i) => [i.kind, i.x, i.y]), b.items.map((i) => [i.kind, i.x, i.y]));
  for (const k of ['ink', 'building', 'person', 'stone', 'tuft', 'ridge', 'crease']) assert.ok(a.items.some((i) => i.kind === k), k);
  assert.equal(a.items.filter((i) => i.hero).length, 1);
});
t('buildings stay on the city grid and off the text zone', () => {
  for (const i of C.buildWorld().items.filter((i) => i.kind === 'building')) {
    assert.ok(i.x >= -440 && i.x + i.w <= 440 && i.y >= -300 && i.y + i.d <= 205, 'bounds');
    assert.ok(!(i.x < 0 && i.x + i.w > 0), 'crosses gutter');
    assert.ok(i.w > 8 && i.d > 8 && i.h > 8);
  }
});
t('old city at t=0, new world at t=1 (same items)', () => {
  const W = C.buildWorld(); const v = (t) => W.items.map((i) => C.itemValue(i, t));
  const v0 = v(0), v1 = v(1);
  W.items.forEach((i, k) => {
    if (i.kind === 'building') { assert.equal(v0[k], 1); assert.equal(v1[k], 0); }
    if (i.kind === 'person') { assert.equal(v0[k], 0); assert.equal(v1[k], i.hero || i.extra ? 0 : 1); }
    if (['stone', 'tuft', 'ridge', 'crease'].includes(i.kind)) { assert.equal(v0[k], 0); assert.equal(v1[k], 1); }
    if (i.kind === 'ink') { assert.equal(v0[k], 0); assert.equal(v1[k], 1); }
  });
});
t('transition is monotonic and spreads outward from the printed line', () => {
  const W = C.buildWorld(); const bs = W.items.filter((i) => i.kind === 'building');
  for (const b of bs) { let p = 2; for (let x = 0; x <= 1.0001; x += 0.05) { const k = C.itemValue(b, x); assert.ok(k <= p + 1e-9); p = k; } }
  const near = bs.reduce((a, b) => (b.delay < a.delay ? b : a)), far = bs.reduce((a, b) => (b.delay > a.delay ? b : a));
  assert.ok(C.distN(near.x, near.y) < C.distN(far.x, far.y));
  const mid = bs.map((b) => C.itemValue(b, 0.5)); assert.ok(mid.some((k) => k < 0.5) && mid.some((k) => k > 0.5), 'mid-rewrite mixes old and new');
});
t('paper terrain and creases start before the last buildings sink (visible together at t=0.45)', () => {
  const W = C.buildWorld(); const at = (k) => W.items.filter((i) => i.kind === k).map((i) => C.itemValue(i, 0.45));
  assert.ok(at('ridge').some((v) => v > 0.3), 'ridges rising'); assert.ok(at('crease').some((v) => v > 0.3), 'creases showing');
  assert.ok(at('building').some((v) => v < 0.1) && at('building').some((v) => v > 0.9), 'buildings mixed');
  assert.ok(W.items.filter((i) => i.kind === 'person' && !i.hero && !i.extra).every((p) => C.itemValue(p, 1) === 1), 'every non-hero person fully folds');
});
t('buildings press in row by row: nearer rows start sinking before farther rows', () => {
  const bs = C.buildWorld().items.filter((i) => i.kind === 'building' && !i.hall);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const rowOf = (b) => (b.y < -190 ? 0 : b.y < -60 ? 1 : b.y < 80 ? 2 : 3);
  const m = [0, 1, 2, 3].map((r) => mean(bs.filter((b) => rowOf(b) === r).map((b) => b.delay)));
  assert.ok(m[3] < m[2] && m[2] < m[1] && m[1] < m[0], m.join());
});
t('the hero never folds', () => { const h = C.buildWorld().items.find((i) => i.hero); for (let x = 0; x <= 1; x += 0.1) assert.equal(C.itemValue(h, x), 0); });
t('hold to write, early release cancels', () => {
  const m = C.createMachine(); m.press(); m.step(500); assert.equal(m.state, 'WRITING'); assert.ok(m.w > 0.2 && m.w < 0.6);
  m.release(); assert.equal(m.state, 'OLD'); for (let i = 0; i < 60; i++) m.step(16); assert.equal(m.w, 0); assert.equal(m.t, 0);
});
t('full hold rewrites over several seconds and persists as NEW', () => {
  const m = C.createMachine(); m.press(); for (let i = 0; i < 100; i++) m.step(16); assert.equal(m.state, 'REWRITING');
  m.release(); assert.equal(m.state, 'REWRITING');
  let ms = 0; while (m.state === 'REWRITING') { m.step(16); ms += 16; } assert.equal(m.state, 'NEW'); assert.ok(ms > 5000, 'rewrite takes seconds: ' + ms);
  assert.equal(m.settled, 'new');
});
t('undo returns to the old world', () => {
  const m = C.createMachine(); m.scrub(1); m.undo(); assert.equal(m.state, 'UNDOING');
  for (let i = 0; i < 400; i++) m.step(16); assert.equal(m.state, 'OLD'); assert.equal(m.t, 0); assert.equal(m.settled, 'old');
});
t('compare shows the old world without changing the stored one', () => {
  const m = C.createMachine(); m.scrub(1); m.setCompare(true); for (let i = 0; i < 200; i++) m.step(16);
  assert.equal(m.view().td, 0); assert.equal(m.t, 1); m.setCompare(false); for (let i = 0; i < 200; i++) m.step(16); assert.equal(m.view().td, 1);
});
t('haunting is caused by the rewrite: only after NEW, reversed by undo', () => {
  const m = C.createMachine(); for (let i = 0; i < 400; i++) m.step(16); assert.equal(m.haunt, 0);
  m.press(); for (let i = 0; i < 100; i++) m.step(16); m.release();
  while (m.state === 'REWRITING') { assert.equal(m.haunt, 0); m.step(16); }
  for (let i = 0; i < 700; i++) m.step(16); assert.ok(m.haunt > 0.9, 'haunt ' + m.haunt);
  m.undo(); for (let i = 0; i < 400; i++) m.step(16); assert.equal(m.haunt, 0);
  const a = C.hauntState(0), b = C.hauntState(1); assert.equal(a.heading, 180); assert.equal(b.heading, 0); assert.equal(a.margin, 0); assert.equal(b.margin, 1);
});
t('reduced motion uses held keyframes only', () => {
  const m = C.createMachine({ reduced: true }); m.press(); for (let i = 0; i < 100; i++) m.step(16);
  const seen = new Set(); let guard = 0;
  while (m.state !== 'NEW' && guard++ < 1000) { m.step(50); seen.add(m.t); }
  assert.deepEqual([...seen].sort(), ['0.5', '1'].map(Number).sort((a, b) => a - b).filter((x) => seen.has(x)));
  for (let i = 0; i < 100; i++) m.step(50); assert.equal(m.haunt, 1);
});
t('text copy is complete (new script)', () => {
  assert.equal(C.FACT.old.zh, '永昌四十二年春，史官沈砚率三十二人至灰堡，筑城，立册。');
  assert.equal(C.FACT.old.en, 'In the spring of Yongchang 42, the archivist Shen Yan led thirty-two people to Ashmere. They raised the city and began its roll.');
  assert.equal(C.FACT.neu.zh, '永昌四十二年春，无人至灰堡。'); assert.equal(C.FACT.neu.en, 'In the spring of Yongchang 42, no one came to Ashmere.');
  assert.equal(C.FACT.note.zh, '他记得三十二个名字，一个不少。'); assert.equal(C.FACT.note.en, 'He remembers thirty-two names. None is missing.');
  assert.equal(C.FACT.noteLast.zh, '其一，执笔者。'); assert.equal(C.FACT.noteLast.en, 'One of them holds the pen.');
  assert.equal(C.FACT.inscription.zh, '既已写下，便将如此。'); assert.equal(C.FACT.inscription.en, 'So it is written, so it shall be.');
});
t('every zh string uses full-width punctuation only', () => {
  const zh = [...Object.values(C.FACT).map((f) => f.zh), ...[1, 2, 32, 33, 34].map((n) => C.rollText(n).zh)];
  for (const z of zh) { assert.ok(!/[,.:;()!?]/.test(z), z); assert.ok(/[\u4e00-\u9fff]/.test(z)); }
});
t('zhNum and rollText', () => {
  assert.deepEqual([1, 2, 10, 32, 33, 34].map(C.zhNum), ['一', '二', '十', '三十二', '三十三', '三十四']);
  assert.deepEqual(C.rollText(33), { zh: '册载：三十三人', en: 'On the roll: thirty-three' });
  assert.deepEqual(C.rollText(1), { zh: '册载：一人', en: 'On the roll: one' }); assert.deepEqual(C.rollText(2), { zh: '册载：二人', en: 'On the roll: two' });
  assert.equal(C.rollText(32).zh, '册载：三十二人'); assert.equal(C.rollText(34).en, 'On the roll: thirty-four');
});
t('33 people on the table: 32 who fold plus Shen Yan; the roll counts down 33 to 1', () => {
  const W = C.buildWorld(); const ps = W.items.filter((i) => i.kind === 'person' && !i.extra);
  assert.equal(ps.length, 33); assert.equal(ps.filter((p) => !p.hero).length, C.ROLL_N);
  let prev = 34; for (let x = 0; x <= 1.0001; x += 0.02) { const c = 33 - ps.filter((p) => !p.hero && C.itemValue(p, x) > 0.95).length; assert.ok(c <= prev); prev = c; }
  assert.equal(prev, 1);
  const h = W.items.find((i) => i.hero); assert.ok(h.x >= -440 && h.x <= 440 && h.y >= -300 && h.y <= 205);
});
t('Shen Yan faces the page in the old world, turns his back in the new, faces the camera at the haunt', () => {
  assert.equal(C.heroHeading(0, 0), 0); assert.equal(C.heroHeading(1, 0), 180); assert.equal(C.heroHeading(1, 1), 0); assert.ok(C.heroHeading(0.8, 0) > 0);
});
t('roll call: starts after the turn, 32 pulses, then record, then rest; nothing before NEW; undo resets', () => {
  const m = C.createMachine(); for (let i = 0; i < 10; i++) m.step(16);
  assert.equal(m.rollIdx, 0); assert.equal(m.record, 0);
  m.press(); for (let i = 0; i < 100; i++) m.step(16); m.release();
  while (m.state === 'REWRITING') { m.step(16); assert.equal(m.rollIdx, 0); assert.equal(m.lit, -1); }
  const T = C.TIMING, lits = []; let clock = 0, turnAt = -1, rollAt = -1, recAt = -1;
  while (clock < 40000 && !(m.record >= 1)) {
    m.step(10); clock += 10;
    if (turnAt < 0 && m.haunt > 0.02) turnAt = clock; if (rollAt < 0 && m.rollIdx > 0) rollAt = clock; if (recAt < 0 && m.record > 0) recAt = clock;
    if (m.lit >= 0 && lits[lits.length - 1] !== m.lit) lits.push(m.lit);
    if (m.record > 0) assert.equal(m.rollIdx, 32);
  }
  assert.ok(turnAt > 0 && rollAt > turnAt + T.rollStartMs - 200, 'roll after the turn ' + turnAt + ' ' + rollAt);
  assert.deepEqual(lits, Array.from({ length: 32 }, (_, i) => i)); assert.ok(recAt > rollAt + 32 * T.rollPulseMs - 50);
  for (let i = 0; i < 300; i++) m.step(16); assert.equal(m.record, 1); assert.ok(m.pulse >= 0 && m.pulse <= 1);
  m.undo(); assert.equal(m.rollIdx, 0); assert.equal(m.record, 0); assert.equal(m.view().record, 0);
  for (let i = 0; i < 400; i++) m.step(16); assert.equal(m.state, 'OLD'); assert.equal(m.rollIdx, 0); assert.equal(m.lit, -1);
});
t('compare hides the record and the lit impression; reduced motion holds the roll without pulses', () => {
  const m = C.createMachine(); m.forceRecord(1); m.step(1); m.setCompare(true); for (let i = 0; i < 100; i++) m.step(16);
  assert.equal(m.view().record, 0); assert.equal(m.view().td, 0);
  const r = C.createMachine({ reduced: true }); r.forceRoll(1); assert.equal(r.rollIdx, 32); assert.equal(r.lit, -1); assert.equal(r.record, 0);
  r.forceRecord(1); assert.equal(r.record, 1);
});
t('the inscription exists only for a moment after the hold completes', () => {
  const m = C.createMachine(); assert.equal(m.view().inscr, 0); m.press(); for (let i = 0; i < 100; i++) m.step(16);
  assert.equal(m.state, 'REWRITING'); let seen = 0; for (let i = 0; i < 400; i++) { m.step(16); seen = Math.max(seen, m.view().inscr); }
  assert.ok(seen > 0.9); for (let i = 0; i < 1000; i++) m.step(16); assert.equal(m.view().inscr, 0);
  const s = C.createMachine(); s.scrub(1); s.step(16); assert.equal(s.view().inscr, 0); s.forceRecord(1); assert.equal(s.view().inscr, 0);
});
t('undo leaves a residue: only an undo of a written world sets it; scrub and a normal rewrite never do', () => {
  const m = C.createMachine(); assert.equal(m.residue, false);
  m.undo(); assert.equal(m.residue, false, 'Z during OLD does nothing'); assert.equal(m.state, 'OLD');
  m.press(); for (let i = 0; i < 100; i++) m.step(16); m.release();
  for (let i = 0; i < 1000; i++) m.step(16); assert.equal(m.state, 'NEW'); assert.equal(m.residue, false, 'a normal rewrite leaves none');
  m.scrub(0.4); m.scrub(1); m.scrub(0); assert.equal(m.residue, false, 'scrubbing is a debug control');
  m.scrub(1); m.undo(); assert.equal(m.residue, true, 'residue as soon as the undo starts'); assert.equal(m.state, 'UNDOING');
  for (let i = 0; i < 400; i++) m.step(16); assert.equal(m.state, 'OLD'); assert.equal(m.t, 0); assert.equal(m.residue, true, 'residue outlasts the undo');
  m.undo(); assert.equal(m.residue, true, 'a second Z does not remove it'); m.scrub(0.5); m.scrub(0); assert.equal(m.residue, true, 'scrub does not clear it');
  assert.equal(m.view().residue, true);
  const s = C.createMachine(); s.scrub(0.5); s.undo(); assert.equal(s.residue, true, 'Z in the middle of a scrub counts');
  const r = C.createMachine(); r.press(); for (let i = 0; i < 100; i++) r.step(16); r.undo(); assert.equal(r.residue, true, 'Z during the rewrite counts');
  const w = C.createMachine(); w.press(); w.step(300); w.undo(); assert.equal(w.residue, false, 'Z while only holding the pen does nothing');
});
t('with the residue the footer holds at 34 (no countdown, no second record)', () => {
  assert.equal(C.rollBase(false), 33); assert.equal(C.rollBase(true), 34);
  assert.equal(C.rollCount(0, false, false), 33); assert.equal(C.rollCount(0, true, false), 34);
  assert.equal(C.rollCount(32, false, false), 1); assert.equal(C.rollCount(32, true, false), 34);
  assert.equal(C.rollCount(32, false, true), 2); assert.equal(C.rollCount(32, true, true), 34);
  { const m = C.createMachine(); m.press(); for (let i = 0; i < 100; i++) m.step(16); assert.ok(m.inscr > 0); m.scrub(0.5); assert.equal(m.inscr, 0, 'scrub clears the inscription'); const k = C.createMachine(); k.press(); for (let i = 0; i < 100; i++) k.step(16); assert.ok(k.view().inscr > 0); k.c = 1; assert.equal(k.view().inscr, 0, 'compare hides it'); }
  { const m = C.createMachine(); m.scrub(1); const seen = []; for (let i = 1; i <= 32; i++) { m.forceRoll(i); seen.push(m.view().lit); } assert.deepEqual(seen, [...Array(32).keys()], 'forceRoll 1..32 lights impressions 0..31 exactly'); }
  assert.deepEqual(C.rollText(C.rollCount(0, true, false)), { zh: '册载：三十四人', en: 'On the roll: thirty-four' });
  assert.deepEqual(C.rollText(3), { zh: '册载：三人', en: 'On the roll: three' });
  for (let n = 1; n <= 34; n++) { assert.ok(C.rollText(n).zh.startsWith('册载：') && C.rollText(n).zh.endsWith('人')); assert.ok(!/[,.:;()]/.test(C.rollText(n).zh)); }
  assert.equal(C.zhNum(34), '三十四'); assert.equal(C.enNum(34), 'thirty-four');
  assert.equal(C.FACT.residue.zh, '多了一人。'); assert.equal(C.FACT.residue.en, 'One too many.');
});
t('the extra red-hat figure exists in the world, is not one of the 32, never folds and stands in the open plaza', () => {
  const W = C.buildWorld(); const ex = W.items.filter((i) => i.extra);
  assert.equal(ex.length, 1); assert.equal(ex[0].kind, 'person'); assert.equal(ex[0].hero, false);
  assert.equal(W.items[W.items.length - 1], ex[0], 'appended last so the earlier layout is unchanged');
  assert.equal(W.items.filter((i) => i.kind === 'person' && !i.hero && !i.extra).length, C.ROLL_N);
  for (let x = 0; x <= 1.001; x += 0.1) assert.equal(C.itemValue(ex[0], x), 0);
  assert.ok(!W.items.some((b) => b.kind === 'building' && ex[0].x > b.x - 6 && ex[0].x < b.x + b.w + 6 && ex[0].y > b.y - 6 && ex[0].y < b.y + b.d + 6), 'no building covers the plaza centre');
  assert.ok(!W.items.some((p) => p.kind === 'person' && p !== ex[0] && Math.hypot(p.x - ex[0].x, p.y - ex[0].y) < 20), 'nobody else stands on it');
});
t('repo hygiene: MIT LICENSE for M1012-w0917, .kiro steering and specs, nothing ignores them', () => {
  const lic = fs.readFileSync('LICENSE', 'utf8'); assert.ok(lic.includes('MIT License') && lic.includes('M1012-w0917'));
  assert.ok(fs.statSync('.kiro/steering').isDirectory() && fs.statSync('.kiro/specs').isDirectory());
  for (const f of ['requirements.md', 'design.md', 'tasks.md']) assert.ok(fs.existsSync('.kiro/specs/huibao-huce/' + f));
  assert.ok(fs.existsSync('.kiro/steering/huibao-huce.md'));
  if (fs.existsSync('.gitignore')) assert.ok(!/kiro|LICENSE/i.test(fs.readFileSync('.gitignore', 'utf8')));
});
console.log(n + ' passed');
