// V2 view: builds the diorama out of DOM boxes and drives it from one model (V2Core). No canvas.
(function () {
  'use strict';
  const C = window.V2Core;
  const $ = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const world = $('world'), cam = $('cam'), stage = $('stage'), dock = $('dock');
  const debug = ['t', 'state', 'haunt', 'w', 'reduced', 'roll', 'record', 'residue'].some((k) => q.has(k));
  const mql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  const hsl = (h, s, l, a) => 'hsl(' + h + ' ' + s + '% ' + Math.max(0, Math.min(100, l)) + '%' + (a == null ? '' : ' / ' + a) + ')';
  const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

  // an extruded box: five lit faces, height driven by --k (1 = full, 0 = flat in the page)
  function box(parent, o) {
    const b = el('div', 'bx ' + (o.cls || ''), parent, '<i class="f t"></i><i class="f s"></i><i class="f n"></i><i class="f w"></i><i class="f e"></i>' + (o.shadow ? '<i class="sh"></i>' : ''));
    const st = b.style;
    st.transform = 'translate3d(' + o.x + 'px,' + o.y + 'px,' + (o.z || 0) + 'px)' + (o.rot ? ' ' + o.rot : '');
    st.setProperty('--w', o.w); st.setProperty('--d', o.d); st.setProperty('--h', o.h); st.setProperty('--k', o.k == null ? 1 : o.k);
    if (o.c) { st.setProperty('--ct', o.c.t); st.setProperty('--cs', o.c.s); st.setProperty('--cn', o.c.n); st.setProperty('--cw', o.c.w); st.setProperty('--ce', o.c.e); }
    if (o.win) st.setProperty('--win', o.win);
    return b;
  }
  // one material: dusty plaster walls and clay roofs, lit by the candle at CANDLE (far blocks fall into shade).
  // Only every seventh roof (and the hall) keeps a colour so the eye has a few places to land.
  const CANDLE = { x: -300, y: 262 };
  const wallColors = (it) => {
    const w = it.wall, far = Math.min(1, Math.hypot(it.x - CANDLE.x, it.y - CANDLE.y) / 820), lit = 1 - 0.2 * far;
    const sat = 9 + (w[1] - 30) * 0.28, L = (60 + (w[2] - 62) * 0.35) * lit;
    const accent = it.hall || it.id % 7 === 0;
    const r = it.hall ? [42, 54, 52] : accent ? [it.roof[0], it.roof[1] * 0.72, it.roof[2] - 2] : [18 + (it.roof[0] % 9), 16, 50 + (it.roof[2] - 40) * 0.3];
    const roofL = r[2] * (1 - 0.14 * far);
    return {
      t: hsl(r[0], r[1], roofL), s: hsl(w[0], sat, L - 2), n: hsl(w[0], sat, L - 13),
      w: hsl(w[0], sat + 1, L + 6), e: hsl(w[0], sat, L - 21),
    };
  };

  // ---------- static scene: table, lamp-lit book ----------
  el('div', 'tbl', world);
  el('div', 'tblshadow', world);
  // thick book: back board, leather lip, page block built from six staggered paper layers per side (each a little off its neighbour), raised spine
  box(world, { cls: 'cover', x: -550, y: -350, z: -40, w: 1100, d: 700, h: 14 });
  box(world, { cls: 'lip', x: -538, y: -338, z: -26, w: 1076, d: 676, h: 5 });
  box(world, { cls: 'spine', x: -572, y: -350, z: -40, w: 30, d: 700, h: 30 });
  el('div', 'cshad csL', world); el('div', 'cshad csR', world); el('div', 'cshad csT', world); el('div', 'cshad csB', world);
  // [outset left, right, top, bottom, height]: ragged on purpose so the fore-edge reads as stacked sheets
  const LAYERS = [[0, 0, 0, 0, 21], [3, 5, 4, 6, 18], [9, 7, 8, 5, 15], [6, 12, 13, 11, 12], [14, 10, 12, 17, 9], [11, 16, 17, 15, 6]];
  [[-503, 500], [3, 500]].forEach((p, i) => {
    const side = i ? 'pgR' : 'pgL';
    LAYERS.forEach((l, n) => {
      // the gutter side stays flush; the outer side and the head/foot fan out
      const ox = i ? 0 : l[0], ow = i ? l[1] : 0;
      box(world, { cls: 'pg ' + (n ? 'step l' + n + ' ' : '') + side, x: p[0] - ox, y: -320 - l[2], z: -21, w: p[1] + ox + ow, d: 640 + l[2] + l[3], h: l[4] });
    });
  });
  [[-550, -350], [504, -350], [-550, 304], [504, 304]].forEach((p) => box(world, { cls: 'brass worn', x: p[0], y: p[1], z: -40, w: 46, d: 46, h: 20 }));
  [[-538, -338], [468, -338], [-538, 268], [468, 268]].forEach((p, i) => { const e = el('div', 'scuff s' + i, world); e.style.transform = 'translate3d(' + p[0] + 'px,' + p[1] + 'px,-20.4px)'; });
  el('div', 'edgeline', world);
  // page surface: curvature to the gutter, foxing, blots, smudges, fingerprints, pressed plate marks
  el('div', 'pfx pfxL', world); el('div', 'pfx pfxR', world);
  el('div', 'dent dentL', world); el('div', 'dent dentR', world); el('div', 'dent dentT', world);
  el('div', 'pool', world);
  el('div', 'shade', world);
  const meadow = el('div', 'meadow', world); meadow.style.setProperty('--o', 0);
  el('div', 'gut', world);
  el('div', 'rib', world);

  // ---------- the model: items from core.buildWorld ----------
  const W = C.buildWorld(1842);
  const HERO = W.items.find((i) => i.hero);
  const parts = { text: null };
  W.items.forEach((it) => {
    if (it.kind === 'ink') {
      const e = el('div', 'ink ' + it.sub + ' ' + it.dir, world);
      e.style.transform = 'translate3d(' + it.x + 'px,' + it.y + 'px,3px)'; e.style.width = it.w + 'px'; e.style.height = it.h + 'px';
      it.el = e;
    } else if (it.kind === 'building') {
      const lit = it.win === 'lit';
      it.el = box(world, { cls: 'b' + (it.hall ? ' hall' : ''), x: it.x, y: it.y, w: it.w, d: it.d, h: it.h, shadow: true,
        c: wallColors(it), win: lit ? 'hsl(40 62% 66% / .8)' : 'hsl(30 18% 34%)' });
    } else if (it.kind === 'stone') {
      it.el = box(world, { cls: 'stone', x: it.x, y: it.y, w: it.w, d: it.d, h: it.h, k: 0, shadow: true,
        c: { t: hsl(120, 6, 60), s: hsl(110, 7, 48), n: hsl(110, 7, 40), w: hsl(115, 7, 56), e: hsl(110, 8, 33) } });
    } else if (it.kind === 'ridge') {
      it.el = box(world, { cls: 'ridge', x: it.x, y: it.y, w: it.w, d: it.d, h: it.h, k: 0,
        c: { t: '#cdb98a', s: '#8f7b52', n: '#a89367', w: '#b8a375', e: '#76643f' } });
    } else if (it.kind === 'crease') {
      const e = el('div', 'crease', world);
      e.style.width = it.len + 'px';
      e.style.transform = 'translate3d(' + it.x + 'px,' + it.y + 'px,2px) rotateZ(' + it.ang.toFixed(1) + 'deg)';
      e.style.setProperty('--o', 0); e.style.display = 'none'; it.el = e;
    } else if (it.kind === 'tuft') {
      const t = el('div', 'tuft', world);
      t.style.transform = 'translate3d(' + it.x + 'px,' + it.y + 'px,2px)';
      t.style.setProperty('--k', 0);
      // two crossed paper cut-outs per tuft, each a zigzag of blades (cheap: 2 layers per tuft)
      const pts = []; const nb = it.blades + 2;
      for (let i = 0; i <= nb; i++) { pts.push((i / nb * 100).toFixed(1) + '% 100%'); if (i < nb) pts.push(((i + 0.5) / nb * 100).toFixed(1) + '% ' + (i % 2 ? 0 : 22 + (i % 3) * 12) + '%'); }
      // blades are an SVG polygon background: rasterised once and cached (a clip-path repaints on every frame in software GL)
      const poly = pts.map((p) => p.replace(/%/g, '').replace(' ', ',')).join(' ');
      for (let i = 0; i < 2; i++) {
        const b = el('i', 'bl', t);
        b.style.width = it.size * 1.3 + 'px'; b.style.height = it.size + 'px';
        b.style.left = -it.size * 0.65 + 'px'; b.style.top = -it.size + 'px';
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="' +
          hsl(it.hue + i * 6, 40, 58 - i * 8) + '"/><stop offset="1" stop-color="' + hsl(it.hue + 10, 36, 34) + '"/></linearGradient><polygon fill="url(#g)" points="' + poly + '"/></svg>';
        b.style.setProperty('--g', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 0 0 / 100% 100% no-repeat');
        b.style.transform = 'rotateZ(' + (it.rot + i * 90) + 'deg) rotateX(-90deg) scaleY(var(--k))';
      }
      it.el = t; it.vis = true;
    } else if (it.kind === 'person') {
      if (it.hero) { // the one mark that stays where the erased person stood: a red-inked silhouette, a ring and four tally strokes
        const an = el('div', 'anom', world, '<i class="sil"></i><i class="tally"></i>');
        an.style.transform = 'translate3d(' + it.x + 'px,' + it.y + 'px,2.5px) rotateZ(-18deg)';
        it.anom = an;
      }
      if (!it.hero && !it.extra) { // the folded-paper impression this person leaves when they fold flat
        const imp = el('div', 'imp', world);
        imp.style.transform = 'translate3d(' + (it.x - 10) + 'px,' + (it.y - 18) + 'px,2px) rotateZ(' + Math.round(it.face * 90) + 'deg)';
        it.imp = imp;
      }
      const t = el('div', 'tok', world);
      t.style.setProperty('--cl', hsl(it.color[0], it.color[1], it.color[2]));
      if (it.hero) el('div', 'ring', t);
      el('div', 'base', t);
      const up = el('div', 'up', t);
      const face = (extra) => '<i class="hd' + (it.head ? ' hat' : '') + (it.extra ? ' red' : '') + '"></i><i class="bd"></i>' + (extra || '');
      // Shen Yan holds a small pen at hand height; his pointing arm is raised by the record stage
      el('div', 'fc ft', up, face(it.hero ? '<i class="hpen"></i><i class="arm"></i>' : '')); el('div', 'fc bk', up, face());
      if (it.hero) t.classList.add('shen');
      if (it.extra) { t.classList.add('extra'); t.style.display = 'none'; }
      it.el = t; it.up = up;
    }
  });

  // text lying on the left page, margin note and the printed roll on the right. Every Chinese line has its own English caption.
  const F = C.FACT;
  const txt = el('div', 'txt', world,
    '<div class="ln old" lang="zh">' + F.old.zh.replace('灰', '<span class="hui">灰</span>') + '</div><div class="cap">' + F.old.en + '</div>' +
    '<div class="ln neu" lang="zh">' + F.neu.zh + '</div><div class="cap capn">' + F.neu.en + '</div>');
  txt.style.top = '0px'; txt.style.transform = 'translate3d(-474px,190px,4px)';
  const note = el('div', 'note', world,
    '<div class="hw" lang="zh">' + F.note.zh + '</div>' +
    '<svg width="400" height="22" viewBox="0 0 400 22"><path d="M2 14 C30 2 60 22 98 10 S160 3 205 13 S280 20 330 9 S380 8 396 12"/></svg>' +
    '<div class="cap">margin note, in no one\'s hand: “' + F.note.en + '”</div>' +
    '<div class="hw last" lang="zh">' + F.noteLast.zh + '</div><div class="cap last">' + F.noteLast.en + '</div>');
  note.style.transform = 'translate3d(48px,150px,4px)';
  const roll = el('div', 'roll', world, '<div class="zh" lang="zh"></div><div class="en"></div>');
  roll.style.transform = 'translate3d(44px,282px,4px)';
  const rollZh = roll.firstChild, rollEn = roll.lastChild;
  // the residue note (an undo leaves it) and Shen Yan's desk, which stands under him only while he sits writing in the old world
  const rnote = el('div', 'note resid', world, '<div class="hw" lang="zh">' + F.residue.zh + '</div><div class="cap">margin note, in no one\'s hand: “' + F.residue.en + '”</div>');
  rnote.style.transform = 'translate3d(48px,150px,4px)';
  const desk = box(world, { cls: 'desk', x: HERO.x - 20, y: HERO.y + 4, z: 0, w: 40, d: 11, h: 10,
    c: { t: '#8a6a3c', s: '#5b4426', n: '#4a371e', w: '#6b5230', e: '#3d2d18' } });
  // the red ring that unfolds under the pen at the record stage
  const penRing = el('div', 'pen-ring', world);

  // the pen: a lacquered barrel with a brass tip, nib at its origin
  const pen = el('div', 'pen', world);
  const penBody = box(pen, { cls: '', x: 16, y: -3.5, z: 0, w: 120, d: 7, h: 7, c: { t: '#2c211c', s: '#1a1210', n: '#1a1210', w: '#3a2c24', e: '#120c0a' } });
  box(pen, { cls: 'brass', x: 0, y: -2, z: 0, w: 18, d: 4, h: 4 });
  box(pen, { cls: 'brass', x: 70, y: -4, z: 0, w: 6, d: 8, h: 8 });

  // ---------- model + camera ----------
  const machine = C.createMachine({ reduced: q.get('reduced') === '1' || (!q.has('reduced') && mql.matches) });
  const cm = { yaw: parseFloat(q.get('yaw') || '-12'), pitch: parseFloat(q.get('pitch') || '54'), zoom: parseFloat(q.get('zoom') || '1'), uy: 0, up: 0, sway: 0 };
  const frozenCam = debug || q.has('yaw') || q.has('pitch');
  const SAVE = 'rewrite-v2.world';
  const store = {
    get() { try { return localStorage.getItem(SAVE); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(SAVE, v); } catch (e) { /* storage blocked: fine */ } },
  };

  if (q.has('state')) machine.setState(q.get('state') === 'new' ? 'new' : 'old');
  else if (q.has('t')) machine.scrub(parseFloat(q.get('t')));
  else if ((store.get() || '').split('+')[0] === 'new') machine.restore('new');
  if (q.has('residue')) machine.setResidue(q.get('residue') !== '0');
  else if ((store.get() || '').split('+').includes('residue')) machine.setResidue(true);
  if (q.has('w')) machine.setWrite(parseFloat(q.get('w')));
  if (q.has('haunt')) machine.forceHaunt(parseFloat(q.get('haunt')));
  if (q.has('roll')) machine.forceRoll(parseFloat(q.get('roll')));
  if (q.has('record')) machine.forceRecord(parseFloat(q.get('record')));
  if (machine.reduced) document.body.classList.add('reduced');

  // ---------- render ----------
  const last = { yaw: null, key: '' };
  const imps = W.items.filter((i) => i.kind === 'person' && !i.hero && !i.extra);
  const EXTRA = W.items.find((i) => i.extra); // the roll call lights these in item order
  const cache = { n: -1, lit: -1, pulse: -1, inscr: '', facing: '' };
  const folded = () => imps.filter((i) => i.val > 0.95).length;
  let ghostRaf = 0;
  const setV = (e, name, v) => e.style.setProperty(name, v);

  function crossfade() {
    document.querySelectorAll('.ghost').forEach((g) => g.remove());
    const g = world.cloneNode(true); g.removeAttribute('id'); g.className = 'ghost';
    cam.appendChild(g);
    const t0 = performance.now();
    cancelAnimationFrame(ghostRaf);
    const tick = (now) => {
      const f = Math.min(1, (now - t0) / 700);
      g.style.setProperty('--fade', (1 - f).toFixed(3));
      if (f < 1) ghostRaf = requestAnimationFrame(tick); else g.remove();
    };
    ghostRaf = requestAnimationFrame(tick);
  }

  function render(force) {
    const v = machine.view();
    const td = v.td, hs = C.hauntState(v.haunt);
    // after an undo Shen Yan faces the camera in the restored old world; the compare (the old world as it was) puts him back at his desk
    const resFace = machine.residue ? (1 - machine.c) * (1 - C.smooth(C.progress(td, 0, 0.15))) : 0;
    const hh = Math.max(v.haunt, resFace), hsH = C.hauntState(hh);
    const facing = hh > 0.5 ? 'camera' : td < 0.5 ? 'page' : 'away';
    if (cache.facing !== facing) { world.classList.toggle('scribe', facing === 'page'); cache.facing = facing; }
    const yaw = cm.yaw + cm.uy + cm.sway;
    const pitch = Math.max(28, Math.min(80, cm.pitch + cm.up));
    const vw = window.innerWidth, vh = window.innerHeight;
    const sc = Math.min(vw / 1230, vh / 900) * cm.zoom;
    cam.style.transform = 'scale(' + sc.toFixed(4) + ') rotateX(' + pitch.toFixed(2) + 'deg) rotateZ(' + yaw.toFixed(2) + 'deg)';

    if (machine.reduced) {
      const key = td.toFixed(2) + '|' + (v.haunt > 0.02 ? 1 : 0) + '|' + (machine.w >= 1 ? 1 : machine.w > 0 ? 0.5 : 0) + '|' + machine.c;
      if (last.key && key !== last.key && !force) crossfade();
      last.key = key;
    } else { last.key = ''; document.querySelectorAll('.ghost').forEach((g) => g.remove()); }
    const wq = machine.reduced ? (machine.w >= 1 ? 1 : machine.w > 0 ? 0.5 : 0) * (1 - machine.c) : v.w;

    W.items.forEach((it) => {
      const val = C.itemValue(it, td);
      if (it.kind === 'building' || it.kind === 'stone') {
        const k = val;
        const gone = k < 0.004;
        if (it.gone !== gone) { it.el.classList.toggle('gone', gone); it.gone = gone; }
        if (!gone && it.k !== k) { setV(it.el, '--k', k.toFixed(4)); it.k = k; }
        if (gone && it.k !== 0) { setV(it.el, '--k', 0); it.k = 0; }
      } else if (it.kind === 'ridge') {
        const gone = val < 0.004;
        if (it.gone !== gone) { it.el.classList.toggle('gone', gone); it.gone = gone; }
        if (!gone && it.k !== val) { setV(it.el, '--k', val.toFixed(4)); it.k = val; }
      } else if (it.kind === 'crease') {
        if (it.k !== val) { setV(it.el, '--o', val.toFixed(3)); it.el.style.display = val < 0.004 ? 'none' : ''; it.k = val; }
      } else if (it.kind === 'ink') {
        if (it.k !== val) { setV(it.el, '--p', val.toFixed(4)); it.el.style.display = val > 0.999 ? 'none' : ''; it.k = val; }
      } else if (it.kind === 'tuft') {
        if (it.k !== val) { setV(it.el, '--k', val.toFixed(4)); it.el.style.display = val < 0.004 ? 'none' : ''; it.k = val; }
      } else if (it.kind === 'person') {
        it.val = val;
        const o = 1 - C.smooth(C.progress(val, 0.7, 0.3));
        it.up.style.transform = 'rotateX(' + (-90 * (1 - val)).toFixed(2) + 'deg)';
        setV(it.el, '--o', o.toFixed(3));
        if (it.imp) { const io = C.smooth(C.progress(val, 0.55, 0.4)); setV(it.imp, '--o', io.toFixed(3)); it.imp.style.display = io < 0.01 ? 'none' : ''; }
        it.el.style.display = o < 0.01 || (it.extra && !machine.residue) ? 'none' : '';
        const heading = it.hero ? C.heroHeading(td, hh) : it.extra ? 180 : it.face * 40;
        const s = it.hero ? hsH.scale : it.extra ? 1.7 : 1;
        it.el.style.transform = 'translate3d(' + it.x + 'px,' + it.y + 'px,0) rotateZ(' + (-yaw + heading).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
        if (it.hero) {
          const ring = it.el.querySelector('.ring'); setV(ring, '--o', hsH.ring.toFixed(3));
          setV(it.el, '--rec', v.record.toFixed(3));
          // the mark is faint once the world is new and sharpens as the haunt rises
          const ao = C.smooth(C.progress(td, 0.8, 0.2)) * (0.34 + 0.66 * hsH.ring);
          setV(it.anom, '--o', ao.toFixed(3)); it.anom.style.display = ao < 0.01 ? 'none' : '';
        }
      }
    });
    setV(meadow, '--o', C.meadow(td).toFixed(3));

    // the roll: 33 - folded people; at the record stage Shen Yan corrects it by hand to two
    const two = v.record >= 0.5;
    const n = C.rollCount(folded(), machine.residue, two);
    if (cache.n !== n || cache.two !== two) {
      const rt = C.rollText(n);
      rollZh.textContent = rt.zh; rollEn.textContent = rt.en; roll.classList.toggle('fixed', two);
      cache.n = n; cache.two = two; cache.rt = rt;
    }
    if (cache.lit !== v.lit) {
      if (cache.lit >= 0 && imps[cache.lit]) imps[cache.lit].imp.classList.remove('lit');
      if (v.lit >= 0 && imps[v.lit]) imps[v.lit].imp.classList.add('lit');
      cache.lit = v.lit;
    }
    const pq = v.pulse.toFixed(2);
    if (cache.pulse !== pq) { world.style.setProperty('--pulse', pq); cache.pulse = pq; }
    setV(world, '--rec', v.record.toFixed(3));
    const ml = C.smooth(C.progress(v.record, 0.7, 0.3));
    setV(note, '--ml', ml.toFixed(3));
    setV(penRing, '--o', C.smooth(C.progress(v.record, 0, 0.5)).toFixed(3));
    const ins = v.inscr > 0.01;
    if (ins !== cache.inscr) {
      $('inscr').innerHTML = ins ? '<span class="zh" lang="zh">' + F.inscription.zh + '</span><span class="en">' + F.inscription.en + '</span>' : '';
      cache.inscr = ins;
    }
    if (ins) $('inscr').style.opacity = v.inscr.toFixed(3);
    $('inscr').style.display = ins ? '' : 'none';

    const ls = C.lineState(td, wq);
    setV(txt, '--strike', ls.strike.toFixed(3)); setV(txt, '--oldO', ls.oldFade.toFixed(3)); setV(txt, '--nr', ls.newReveal.toFixed(3));
    setV(note, '--m', hs.margin.toFixed(3));
    const rv = machine.residue ? 1 - C.smooth(C.progress(td, 0.05, 0.2)) : 0;
    setV(rnote, '--m', rv.toFixed(3)); rnote.style.display = rv < 0.01 ? 'none' : '';
    dock.dataset.resid = String(rv > 0.5);

    const ps = C.penState(td, wq);
    const px = -474 + 8 + ps.x * 200, py = 214 + 100;
    // after the record stage starts the pen lies where it ended its path (the red ring is drawn under it)
    const lying = v.record > 0.01;
    pen.style.display = ps.visible < 0.5 && !lying ? 'none' : '';
    // at rest the pen lies on the table beside the spine, clear of every printed line, with the red ring directly under its nib
    pen.style.transform = lying ? 'translate3d(-660px,210px,-37px) rotateZ(-90deg)'
      : 'translate3d(' + px.toFixed(1) + 'px,' + py + 'px,' + (3 + ps.lift).toFixed(1) + 'px) rotateZ(-38deg) rotateY(-30deg)';
    penRing.style.transform = 'translate3d(-660px,150px,-40.5px)';

    // 2D dock
    const showNew = td >= 0.15;
    const f = showNew ? F.neu : F.old;
    if (dock.dataset.fact !== (showNew ? 'new' : 'old')) { $('factZh').textContent = f.zh; $('factEn').textContent = f.en; dock.dataset.fact = showNew ? 'new' : 'old'; }
    const echo = v.haunt > 0.5 && td > 0.9;
    dock.dataset.echo = String(echo); dock.dataset.state = machine.state; dock.dataset.last = String(ml > 0.5);
    const MSG = {
      OLD: ['旧城在页上。按住落笔，改写这一句。', 'The old city stands on the page. Hold to rewrite the line.'],
      WRITING: ['落笔中，请继续按住。中途松手，笔便抬起。', 'Writing... keep holding. Let go early and the pen lifts.'],
      REWRITING: ['句子已定。城正从这一句向外被改写。', 'The line is set. The city is being rewritten outward from it.'],
      NEW: ['空城。撤回（Z），或按住 C 对照。', 'The empty city. Undo (Z) or compare (hold C).'],
      TURN: ['他转过身来，面朝镜头。', 'He turns to face you.'],
      ROLL: ['他在点名。', 'He is calling the roll.'],
      RECORD: ['册载：二人。', 'On the roll: two.'],
      UNDOING: ['城升起了。', 'The city rises.'],
      RISEN: ['城升起了。再按住落笔，可再改写这一句。', 'The city rises. Hold to rewrite the line again.'],
      SCRUB: ['在两个世界之间拖动。', 'Scrubbing between the two worlds.'],
    };
    const key = machine.state === 'OLD' && machine.residue ? 'RISEN' : machine.state === 'NEW' ? (v.record > 0.5 ? 'RECORD' : v.rollIdx > 0 ? 'ROLL' : v.haunt > 0.02 ? 'TURN' : 'NEW') : machine.state;
    if (dock.dataset.msg !== key) {
      dock.dataset.msg = key;
      $('statusZh').textContent = MSG[key][0]; $('statusEn').textContent = MSG[key][1];
    }
    $('compareBtn').setAttribute('aria-pressed', String(machine.comparing));
    $('penBtn').classList.toggle('on', machine.state === 'WRITING');
    if (!scrubbing) $('scrub').value = Math.round(machine.t * 1000);
  }

  // ---------- inputs ----------
  let scrubbing = false;
  const press = () => { machine.press(); };
  const release = () => { machine.release(); };
  $('penBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => $('penBtn').addEventListener(n, release));
  $('undoBtn').addEventListener('click', () => machine.undo());
  const cmp = $('compareBtn');
  cmp.addEventListener('pointerdown', (e) => { e.preventDefault(); machine.setCompare(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => cmp.addEventListener(n, () => machine.setCompare(false)));
  const sc = $('scrub');
  sc.addEventListener('input', () => { scrubbing = true; machine.scrub(sc.value / 1000); persist(); });
  sc.addEventListener('change', () => { scrubbing = false; });
  const rb = $('reduceBtn');
  const syncReduce = () => { rb.setAttribute('aria-pressed', String(machine.reduced)); document.body.classList.toggle('reduced', machine.reduced); };
  rb.addEventListener('click', () => { machine.setReduced(!machine.reduced); syncReduce(); });
  syncReduce();
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.target && e.target.type === 'range' && (k === ' ' || k === 'enter')) return;
    if (k === ' ' || k === 'enter') { e.preventDefault(); if (!e.repeat) press(); }
    else if (k === 'z') machine.undo();
    else if (k === 'c') machine.setCompare(true);
    else if (k === 'r') rb.click();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') release();
    else if (k === 'c') machine.setCompare(false);
  });
  window.addEventListener('blur', () => { release(); machine.setCompare(false); });
  // orbit and zoom
  let drag = null;
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, uy: cm.uy, up: cm.up }; stage.classList.add('drag'); try { stage.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
  stage.addEventListener('pointermove', (e) => { if (!drag) return; cm.uy = Math.max(-75, Math.min(75, drag.uy + (e.clientX - drag.x) * 0.25)); cm.up = Math.max(-26, Math.min(26, drag.up - (e.clientY - drag.y) * 0.15)); });
  const endDrag = () => { drag = null; stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); cm.zoom = Math.max(0.6, Math.min(2.2, cm.zoom * (e.deltaY < 0 ? 1.08 : 0.926))); }, { passive: false });
  window.addEventListener('resize', () => render(true));

  // ---------- loop ----------
  const saveKey = () => machine.settled + (machine.residue ? '+residue' : '');
  let prev = performance.now(), clock = 0, savedAs = saveKey();
  function persist() { const k = saveKey(); if (k !== savedAs) { savedAs = k; if (!debug) store.set(k); } }
  function frame(now) {
    const dt = Math.min(1000, now - prev); prev = now; clock += dt;
    machine.step(dt);
    if (!frozenCam && !machine.reduced) cm.sway = 9 * Math.sin(clock / 1000 * 2 * Math.PI / 42);
    else cm.sway = 0;
    persist();
    render(false);
    requestAnimationFrame(frame);
  }
  render(true);
  requestAnimationFrame((n) => { prev = n; frame(n); });

  if (q.get('autoplay') === '1') {
    setTimeout(press, 1500);
    setTimeout(release, 1500 + C.TIMING.holdMs + 400);
  }

  window.__slice = {
    setProgress(t) { machine.scrub(t); persist(); render(true); },
    getState() {
      const v = machine.view();
      const n = { buildings: 0, people: 0, stones: 0, tufts: 0, ink: 0, ridges: 0, creases: 0, folds: 0, footprints: 0 };
      W.items.forEach((it) => {
        const val = C.itemValue(it, v.td);
        if (it.kind === 'building' && val > 0.5) n.buildings++;
        if (it.kind === 'person' && val < 0.5 && (!it.extra || machine.residue)) n.people++;
        if (it.kind === 'stone' && val > 0.5) n.stones++;
        if (it.kind === 'tuft' && val > 0.5) n.tufts++;
        if (it.kind === 'ink' && val < 0.5) n.ink++;
        if (it.kind === 'ridge' && val > 0.5) n.ridges++;
        if (it.kind === 'crease' && val > 0.5) n.creases++;
        if (it.kind === 'person' && !it.hero && !it.extra && val > 0.95) n.folds++;
        if (it.kind === 'building' && val < 0.004) n.footprints++;
      });
      const hero = W.items.find((i) => i.hero);
      const hsNow = C.hauntState(v.haunt), ml = C.smooth(C.progress(v.record, 0.7, 0.3));
      const rt = C.rollText(cache.n);
      return { residue: machine.residue, extraVisible: machine.residue && EXTRA.el.style.display !== 'none', heroFacing: cache.facing,
        residueNoteOn: dock.dataset.resid === 'true', roll: cache.n, rollZh: rt.zh, rollEn: rt.en, rollIdx: v.rollIdx, litIndex: v.lit, record: v.record, pulse: v.pulse,
        marginOn: hsNow.margin > 0.5, lastOn: ml > 0.5, ringOn: v.record > 0.5, inscriptionOn: v.inscr > 0.01,
        inscription: $('inscr').textContent, state: machine.state, t: machine.t, td: v.td, w: machine.w, c: machine.c, haunt: machine.haunt, reduced: machine.reduced,
        heroHeading: C.heroHeading(v.td, v.haunt), yaw: cm.yaw + cm.uy + cm.sway, pitch: cm.pitch + cm.up, zoom: cm.zoom, counts: n, heroFold: C.itemValue(hero, v.td) };
    },
    setRoll(i) { machine.forceRoll(i); render(true); },
    setRecord(r) { machine.forceRecord(r); render(true); },
    setHaunt(h) { machine.forceHaunt(h); render(true); },
    setWrite(w) { machine.setWrite(w); render(true); },
    setReduced(on) { machine.setReduced(on); syncReduce(); render(true); },
    press, release, undo() { machine.undo(); }, compare(on) { machine.setCompare(on); },
  };
})();
