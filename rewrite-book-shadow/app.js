// Book + Shadow app: wires the machine to the page. window.__bs exposes state, fingerprint and light control for tests.
(function () {
  'use strict';
  const C = BSCore, P = BSPaint;
  const q = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } } };
  const KEY = 'bs.world', SCAR = 'bs.scar';
  const stage = $('stage'), g = stage.getContext('2d'), wrap = $('bookWrap');
  const fpC = P.mk(32, 18), fpG = fpC.getContext('2d', { willReadFrequently: true });
  const body = document.body, root = document.documentElement;

  const mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  const reducedParam = q.get('reduced');
  const m = C.createMachine({ reduced: reducedParam != null ? reducedParam === '1' : !!(mq && mq.matches) });
  const frozen = ['t', 'w', 'state', 'haunt', 'ending'].some((k) => q.has(k));
  if (q.has('fresh')) { store.del(KEY); store.del(SCAR); }
  if (q.get('scar') === '1' || (!q.has('fresh') && store.get(SCAR) === '1')) m.scar = true;
  if (frozen) m.oc = 1e5;
  if (q.has('t')) m.setProgress(parseFloat(q.get('t')));
  else if (q.get('state') === 'new' || (!frozen && store.get(KEY) === 'new')) m.setProgress(1);
  if (q.has('w')) { m.state = 'WRITING'; m.w = parseFloat(q.get('w')); }
  if (q.has('haunt')) m.forceHaunt(parseFloat(q.get('haunt')));
  if (q.get('compare') === '1') { m.setCompare(true); m.c = 1; }
  if (q.has('anom')) m.forceAnomaly();
  if (q.get('lit') === '1') m.lit = true;
  if (q.get('flip')) m.flip = parseFloat(q.get('flip'));
  if (q.has('lamps')) { const n = parseInt(q.get('lamps'), 10) || 0; if (m.t > 0 || q.has('haunt')) m.forceLeaf(n); else m.forceLamps(n); }
  if (q.has('ending')) m.forceEnding(q.get('ending').toUpperCase());

  const light = { x: 860, y: 300, tx: 860, ty: 300 };
  if (q.has('lx')) { light.x = light.tx = parseFloat(q.get('lx')); }
  if (q.has('ly')) { light.y = light.ty = parseFloat(q.get('ly')); }
  let time = frozen ? 5 : 0, last = performance.now(), frame = 0, lastShade = null, lastWarp = null, lastTrail = 0, lastKS = null, lastLamps = [0, 0, 0], lastTurn = 0, lagCur = 0, lastInput = -1e9, drifting = false, lastNote = '', ftSum = 0, ftMax = 0, ftN = 0;

  const STATE_SR = {
    RECON: ['落笔。纸页正在改写。', 'Writing. The leaf is being rewritten.'],
    NEW: ['新历史已成。这座城从来没有城门，黄昏也没有守门人。', 'The new history is set. This city never had a gate, and dusk never had a gatekeeper.'],
    OLD: ['旧世界。城门每日黄昏关闭，守门人点亮三盏灯。', 'The old world. Every dusk the city gate was shut, and the gatekeeper lit three lamps.'],
  };
  const LAMP_CAP = [['第一盏。', 'The first lamp.'], ['第二盏。', 'The second.'], ['第三盏，是留给读书人的。', 'The third is for whoever is reading.']];
  const ROSTER = {
    shade: ['守门人名册 0 · 纸背的影 1', 'Gatekeepers on the roll: none. Shades on the back of the leaf: one.', '守门人名册：零。纸背的影：一。'],
    scar: ['守门人名册 1 · 纸背的影 0', 'Gatekeepers on the roll: one. Shades on the back of the leaf: none.', '守门人名册：一。纸背的影：零。'],
  };
  const MIRROR = ['黄昏，也有守门人。', 'Dusk has its gatekeeper after all.'];
  let lastState = m.state, lastCur = '', lastAnom = '0', lastRoster = '', lastLeaf = 0, lastEnd = '', inscrSaid = false;
  // screen readers get the two languages as separate children, each with its own lang, instead of one mixed string
  function announce(zh, en) { $('srZh').textContent = zh; $('srEn').textContent = en; }
  function setPair(zhId, enId, pair) { $(zhId).textContent = pair[0]; $(enId).textContent = pair[1]; }
  function render() {
    const v = m.view(), td = v.td;
    const n = m.reduced ? C.smooth(td) : C.span(td, 0.3, 0.7);
    const glow = m.glow();
    const turn = m.t > 0 ? C.smooth(m.c) : 0, lamps0 = m.lamps(), ks = C.smooth(m.c); // comparing shows the old world with every lamp lit and the keeper finished
    const lampsShown = lamps0.map((x) => x + (1 - x) * ks), kxShown = m.keeperX() + (C.KX - m.keeperX()) * ks;
    const out = P.draw(g, {
      td, time: m.reduced ? 0 : time, glow, light: { x: light.x, y: light.y }, w: m.w, haunt: v.haunt, flip: m.flip,
      lamps: lampsShown, smoke: m.lampSmoke(), kx: kxShown, arm: m.keeperArm(), turn: turn, scar: m.scar, bl: m.bl, face: m.face, mirror: m.mirror,
      reduced: m.reduced, anomK: m.anomK(), inkA: m.t > 0 ? 1 - 0.8 * C.span(td, 0.04, 0.34) : m.w, pen: m.t > 0 ? 1 - C.span(m.t, 0, 0.1) : (m.w > 0 ? 1 : 0),
    });
    lastShade = out.shade; lastWarp = out.warp; lastTrail = out.trail; lastKS = out.keeperShadow; lastLamps = lampsShown; lastTurn = turn;
    const fadeText = m.flipping && !m.reduced ? 1 - Math.sin(Math.PI * m.flip) : 1;
    $('factNew').style.opacity = (n * fadeText).toFixed(3); $('factOld').style.opacity = ((1 - n) * fadeText).toFixed(3);
    $('capNew').style.opacity = n.toFixed(3); $('capOld').style.opacity = (1 - n).toFixed(3);
    $('fact').style.opacity = fadeText.toFixed(3);
    root.style.setProperty('--w', (m.state === 'WRITING' || m.state === 'OLD' ? m.w : Math.min(m.w, 1 - C.span(m.t, 0.1, 0.4))).toFixed(4));
    body.dataset.state = m.state; body.dataset.reduced = String(m.reduced); body.dataset.compare = String(m.compare);
    $('stateTag').textContent = m.state;
    $('compareBtn').setAttribute('aria-pressed', String(m.compare)); $('reduceBtn').setAttribute('aria-pressed', String(m.reduced));
    $('turnBtn').disabled = !(m.state === 'HAUNT' && m.haunt > 0.5 && !m.flipping);
    $('waitBtn').disabled = m.state !== 'NEW';
    const an = m.anomaly === 1 ? '1' : '0';
    if (an !== lastAnom) { lastAnom = an; $('anomNote').hidden = an === '0'; if (an === '1') announce('影子答错了方向：它背向烛光倾斜。', 'The shade answers the wrong way: it leans away from the candle.'); }
    const roster = v.haunt > 0.5 ? 'shade' : (m.scar && m.t === 0 && (m.state === 'OLD' || m.state === 'WRITING') ? 'scar' : '');
    if (roster !== lastRoster) {
      lastRoster = roster; $('note').hidden = roster === ''; // a stored scar is shown silently on load: it is a memory, not an event
      if (roster) { const r = ROSTER[roster]; $('noteZh').textContent = r[0]; $('noteEn').textContent = r[1]; }
      if (roster && (roster === 'shade' || frame > 0)) { const r = ROSTER[roster]; announce(roster === 'shade' ? '纸背浮出一个影子。' + r[2] : '城门回来了。' + r[2], roster === 'shade' ? 'A shade has appeared on the back of the leaf. ' + r[1] : 'The gate is back. ' + r[1]); }
    }
    // lamp captions at the bottom of the book; the third one and the mirrored ink end the story (ending A)
    const leafShow = m.leaf > 0 && v.haunt > 0.5 && m.bl[m.leaf - 1] > 0.3 ? m.leaf : 0;
    if (leafShow) setPair('lampZh', 'lampEn', LAMP_CAP[leafShow - 1]); $('lampCap').hidden = !leafShow;
    if (leafShow !== lastLeaf) { lastLeaf = leafShow; if (leafShow) announce(LAMP_CAP[leafShow - 1][0], LAMP_CAP[leafShow - 1][1]); }
    const mirrorOn = m.mirror > 0.5 && v.haunt > 0.5; $('mirrorInk').hidden = !mirrorOn;
    const endNow = m.endingNow(); if (endNow !== lastEnd) { lastEnd = endNow; if (endNow === 'A') announce('纸背透出一行镜像的墨：' + MIRROR[0], 'Mirrored ink shows through from the back of the leaf: ' + MIRROR[1]); }
    // the one pen-down inscription, once per page load
    const ip = m.inscrT > 0 ? 1 - m.inscrT / C.INSCR_MS : 1, io = m.inscrT > 0 ? (m.reduced ? 1 : C.smooth(ip / 0.12) * (1 - C.smooth((ip - 0.8) / 0.2))) : 0;
    $('inscr').style.opacity = io.toFixed(3); $('inscr').hidden = io <= 0.001;
    let inscZh = '', inscEn = ''; if (m.inscrT > 0 && !inscrSaid) { inscrSaid = true; inscZh = '既已写下，便将如此。'; inscEn = 'So it is written, so it shall be.'; } // read together with the state message so neither overwrites the other
    if (m.state !== lastState && STATE_SR[m.state]) announce(STATE_SR[m.state][0] + inscZh, STATE_SR[m.state][1] + (inscEn && ' ' + inscEn)); else if (inscZh) announce(inscZh, inscEn);
    lastState = m.state;
    const cur = n > 0.5 ? 'factNew' : 'factOld';
    if (cur !== lastCur) { lastCur = cur; $('fact').setAttribute('aria-labelledby', cur); }
    frame++;
  }

  let persisted = null;
  function persist() {
    if (frozen) return; if (m.scar) store.set(SCAR, '1');
    if (m.state === persisted) return; persisted = m.state;
    if (m.state === 'NEW') store.set(KEY, 'new'); else if (m.state === 'REVERTING' || m.state === 'OLD') store.del(KEY);
  }

  function tick(now) {
    const dt = Math.min(100, now - last); last = now;
    if (!frozen) { time += dt / 1000; m.step(dt); persist(); }
    // cost of the pen (lag): once the leaf has been written the candle trails the pointer a little more, and drifts toward the shade once the second lamp is lit
    const lagT = !m.reduced && m.t > 0 && m.state !== 'REVERTING' ? C.LAG_MS : 0; lagCur = frozen ? lagT : lagCur + C.clamp(lagT - lagCur, -dt * 0.05, dt * 0.05);
    drifting = false;
    if (!frozen && !m.reduced && m.leaf === 2 && m.drift > 0 && m.state === 'HAUNT' && !m.compare && !m.flipping && now - lastInput > C.DRIFT_IDLE_MS) {
      const sx = P.SHADE.x, sy = P.SHADE.y - 70, dx = sx - light.tx, dy = sy - light.ty, d = Math.hypot(dx, dy);
      if (d <= C.DRIFT_REACH) m.arrive(); else { const st = Math.min(d, C.DRIFT_SPEED * m.drift * dt / 1000); light.tx += dx / d * st; light.ty += dy / d * st; drifting = true; }
    }
    const k = 1 - Math.exp(-dt / (140 + lagCur)); light.x += (light.tx - light.x) * k; light.y += (light.ty - light.y) * k;
    const t0 = performance.now(); render(); const ft = performance.now() - t0; ftSum += ft; ftN++; if (ft > ftMax) ftMax = ft;
    requestAnimationFrame(tick);
  }

  // ---- input ----
  // key auto-repeat moves the candle but never arms the anomaly
  const setLight = (x, y, auto) => { m.poke(); lastInput = performance.now(); const nx = C.clamp(x, 150, 1130), ny = C.clamp(y, 100, 600); if (!auto) m.lightMoved(Math.hypot(nx - light.tx, ny - light.ty), { x: light.tx, y: light.ty }, { x: nx, y: ny }, Math.hypot(nx - P.SHADE.x, ny - (P.SHADE.y - 70))); light.tx = nx; light.ty = ny; };
  window.addEventListener('keydown', (e) => {
    const onBtn = e.target && e.target.closest && e.target.closest('button');
    if (onBtn && (e.code === 'Space' || e.key === 'Enter')) return;
    if (e.code === 'Space' || (e.key === 'Enter' && e.target === $('fact'))) { e.preventDefault(); if (!e.repeat) m.press(); }
    else if (e.key === 'c' || e.key === 'C') { if (!e.repeat) m.setCompare(true); }
    else if (e.key === 'z' || e.key === 'Z') m.revert();
    else if (e.key === 'p' || e.key === 'P') m.turnPage();
    else if (e.key === 'h' || e.key === 'H') m.summon();
    else if (e.key.indexOf('Arrow') === 0) { e.preventDefault(); const d = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[e.key]; setLight(light.tx + d[0], light.ty + d[1], e.repeat); }
    else if (e.key !== 'Tab' && e.key !== 'Shift') m.poke();
  });
  window.addEventListener('keyup', (e) => {
    const onBtn = e.target && e.target.closest && e.target.closest('button');
    if (onBtn && (e.code === 'Space' || e.key === 'Enter')) return;
    if (e.code === 'Space' || e.key === 'Enter') { if (e.code === 'Space') e.preventDefault(); m.release(); }
    else if (e.key === 'c' || e.key === 'C') m.setCompare(false);
  });
  const fact = $('fact');
  fact.addEventListener('pointerdown', (e) => { e.preventDefault(); try { fact.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } m.press(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((nm) => fact.addEventListener(nm, () => m.release()));
  wrap.addEventListener('pointermove', (e) => { // on narrow screens the canvas is cropped (object-fit: cover, centred), so map through the visible part
    const r = stage.getBoundingClientRect(), vw = Math.min(P.W, P.H * r.width / r.height), vx = (P.W - vw) / 2;
    setLight(vx + (e.clientX - r.left) / r.width * vw, (e.clientY - r.top) / r.height * P.H);
  });
  $('compareBtn').addEventListener('click', () => m.setCompare(!m.compare));
  $('revertBtn').addEventListener('click', () => m.revert());
  $('turnBtn').addEventListener('click', () => m.turnPage());
  $('waitBtn').addEventListener('click', () => m.summon());
  $('reduceBtn').addEventListener('click', () => m.setReduced(!m.reduced));
  if (mq && mq.addEventListener) mq.addEventListener('change', (e) => { if (reducedParam == null) m.setReduced(e.matches); });

  window.__bs = {
    getState() {
      const s = lastShade;
      return {
        state: m.state, t: m.t, td: m.view().td, w: m.w, c: m.c, haunt: m.haunt, flip: m.flip, turns: m.turns, compare: m.compare, reduced: m.reduced, frame,
        persisted: store.get(KEY), glow: m.glow(), light: { x: light.x, y: light.y },
        shade: s ? { x: s.x, y: s.y, toward: s.toward, lean: s.lean, arm: s.arm, castX: s.castX, castY: s.castY, bounds: s.bounds, echo: s.echo } : null,
        anomaly: m.anomaly, anomK: m.anomK(), warp: lastWarp, trail: lastTrail, anomVisible: !$('anomNote').hidden,
        factNew: getComputedStyle($('factNew')).opacity, factOld: getComputedStyle($('factOld')).opacity,
        noteVisible: !$('note').hidden, roster: $('noteZh').textContent, rosterEn: $('noteEn').textContent,
        lamps: lastLamps.slice(), lampsOn: lastLamps.filter((x) => x >= 0.5).length, leaf: m.leaf, leafLamps: m.bl.slice(), drift: m.drift, drifting, lag: Math.round(lagCur), ending: m.endingNow(), scar: m.scar, face: m.face,
        lampCaption: $('lampCap').hidden ? '' : $('lampZh').textContent + ' ' + $('lampEn').textContent, mirrorInk: { visible: !$('mirrorInk').hidden, alpha: m.mirror, zh: MIRROR[0], en: MIRROR[1], text: $('mirrorInk').textContent },
        keeperFacing: lastTurn > 0.9 ? 'out' : 'right', keeperShadow: lastKS ? { dir: lastKS.dir, candleDir: lastKS.candleDir, normalDir: lastKS.normalDir, x: lastKS.x, scar: m.scar } : null,
        inscription: { visible: !$('inscr').hidden, count: m.inscrCount, text: $('inscr').textContent }, turnEnabled: !$('turnBtn').disabled, frameMs: { avg: ftN ? ftSum / ftN : 0, max: ftMax, n: ftN },
      };
    },
    fingerprint() { fpG.drawImage(stage, 0, 0, 32, 18); const d = fpG.getImageData(0, 0, 32, 18).data, out = []; for (let i = 0; i < d.length; i += 4) out.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); return out; },
    setLight(x, y, snap) { setLight(x, y); if (snap) { light.x = light.tx; light.y = light.ty; } },
    setProgress(t) { m.setProgress(t); },
    forceLamps(n) { m.forceLamps(n); }, forceLeaf(n) { m.forceLeaf(n); }, forceEnding(e) { m.forceEnding(e); },
    probe() { const p = P.probe(), d = stage.getContext('2d').getImageData(0, 0, P.W, P.H).data, at = (o) => { let sum = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = ((Math.round(o.y) + dy) * P.W + Math.round(o.x) + dx) * 4; sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; } return sum / 9; }; return { hole: at(p.hole), body: at(p.body), pts: p }; },
  };
  requestAnimationFrame(tick);
})();
