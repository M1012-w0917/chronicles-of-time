// Book + Shadow core: pure logic, no DOM. Browser global BSCore, or a CommonJS module for node.
// One number t (0 = old gate world, 1 = new open road) drives every puppet; nothing is swapped.
(function (root) {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const span = (t, a, b) => smooth((t - a) / (b - a));
  const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const HOLD_MS = 1200;
  const ANOM_MS = 1500, ANOM_MOVE = 260; // one deliberate misalignment: once the candle has travelled this far in HAUNT, the shade answers the wrong way for ANOM_MS
  // three lamps: the keeper walks the right wall and lights them one by one (arrival times in ms since the old world began), they go out one by one while the leaf is rewritten
  const LAMP_X = [840, 930, 1020], LAMP_T = [1200, 2900, 4600], KEEP_STAND = 30, KX = LAMP_X[2] - KEEP_STAND;
  const KEY_T = [0, 300, 1200, 1700, 2900, 3400, 4600], KEY_X = [760, 760, LAMP_X[0] - KEEP_STAND, LAMP_X[0] - KEEP_STAND, LAMP_X[1] - KEEP_STAND, LAMP_X[1] - KEEP_STAND, KX];
  const LAMP_MOVE = 200; // candle travel (canvas px) on the back of the leaf that lights the second lamp (and the third in reduced motion)
  const LAG_MS = 110; // extra smoothing added to the candle after the first pen-down (140 ms -> 250 ms time constant)
  const DRIFT_SPEED = 28, DRIFT_IDLE_MS = 1200, DRIFT_REACH = 70; // px/s at full strength, idle time before the drift resumes, distance to the shade at which the third lamp lights
  const INSCR_MS = 2800;
  const IDLE_MS = 20000, IDLE_REDUCED_MS = 8000; // new world waits this long with no input before the shade appears on its own

  function createMachine(opt) {
    const m = {
      state: 'OLD', holding: false, w: 0, t: 0, c: 0, haunt: 0, dwell: 0, compare: false,
      reduced: !!(opt && opt.reduced), oc: 0, oldFixed: -1, scar: false, inscrCount: 0, inscrT: 0, leaf: 0, bl: [0, 0, 0], face: 0, mirror: 0, drift: 0, lampAnchor: null, endA: false, endB: false, flip: 0, flipping: false, turns: 0, lit: false, anomaly: 0, anomT: 0, moveAcc: 0,
      press() { if (m.state === 'OLD' || m.state === 'WRITING') { m.state = 'WRITING'; m.holding = true; } },
      release() { m.holding = false; },
      revert() { if (m.t > 0 && m.state !== 'REVERTING') { m.state = 'REVERTING'; m.holding = false; m.w = 0; m.flipping = false; m.flip = 0; m.anomaly = 0; m.moveAcc = 0; m.scar = true; m.oc = 0; m.oldFixed = -1; m.turns = 0; m.leaf = 0; m.bl = [0, 0, 0]; m.face = 0; m.mirror = 0; m.drift = 0; m.lampAnchor = null; m.endA = false; m.endB = false; m.inscrT = 0; } },
      poke() { if (m.state === 'NEW') m.dwell = 0; },
      summon() { if (m.state === 'NEW') m.state = 'HAUNT'; },
      setCompare(v) { m.compare = !!v; },
      setReduced(v) { m.reduced = !!v; },
      turnPage() { if (m.state === 'HAUNT' && m.haunt > 0.5 && !m.flipping) { m.flipping = true; m.flip = 0; return true; } return false; },
      setProgress(t) { m.oc = 1e5; m.t = clamp(t); m.w = m.t > 0 ? 1 : 0; m.state = m.t >= 1 ? 'NEW' : m.t > 0 ? 'RECON' : 'OLD'; m.dwell = 0; m.haunt = 0; m.anomaly = 0; m.moveAcc = 0; },
      lightMoved(d, from, to, dist) { // d: path length of this move, from/to: candle positions, dist: distance of the new position to the shade
        if (m.state !== 'HAUNT' || m.haunt <= 0.5 || m.compare) return;
        if (m.anomaly === 0) { m.moveAcc += d; if (m.moveAcc >= ANOM_MOVE) { m.anomaly = 1; m.anomT = ANOM_MS; } }
        if (m.flipping) return;
        // lamp 2 needs the candle to end up LAMP_MOVE px from where it rested (net displacement, so jitter and wiggling do not count); in reduced motion there is no drift, so the third lamp needs the candle brought to the shade
        if (m.leaf === 1 && m.bl[0] >= 1) { if (!m.lampAnchor) m.lampAnchor = { x: from.x, y: from.y }; if (Math.hypot(to.x - m.lampAnchor.x, to.y - m.lampAnchor.y) >= LAMP_MOVE) { m.leaf = 2; m.lampAnchor = null; } }
        else if (m.reduced && m.leaf === 2 && dist <= DRIFT_REACH) m.arrive();
      },
      arrive() { if (m.state === 'HAUNT' && m.leaf === 2) { m.leaf = 3; m.endA = true; m.drift = 0; } },
      forceLeaf(n) { n = clamp(Math.round(n), 0, 3); m.lampAnchor = null; if (m.state !== 'HAUNT') m.forceHaunt(1); m.turns = n > 0 ? 1 : 0; m.leaf = n; m.bl = [0, 1, 2].map((i) => (i < n ? 1 : 0)); m.face = n >= 2 ? 1 : 0; m.mirror = n >= 3 ? 1 : 0; m.drift = 0; m.endA = n >= 3; },
      forceEnding(e) { if (e === 'A') m.forceLeaf(3); else if (e === 'B') { m.setProgress(0); m.scar = true; m.endB = true; } },
      forceLamps(n) { m.oldFixed = clamp(Math.round(n), 0, 3); },
      endingNow() { return m.endA ? 'A' : (m.scar && m.state === 'OLD' && m.t === 0) || m.endB ? 'B' : ''; },
      // lamp values 0..1 (old world): sequential lighting by the old-world clock, put out one by one by t while the leaf is rewritten; reduced motion shows 0, half, full steps
      lamps() {
        let v = m.oldFixed >= 0 ? [0, 1, 2].map((i) => (i < m.oldFixed ? 1 : 0)) : [0, 1, 2].map((i) => span(m.oc, LAMP_T[i] + 150, LAMP_T[i] + 600));
        if (m.t > 0 && m.state !== 'REVERTING') v = v.map((x, i) => Math.min(x, 1 - span(m.t, 0.05 + 0.14 * i, 0.17 + 0.14 * i)));
        return m.reduced ? v.map((x) => (x <= 0.02 ? 0 : x >= 0.98 ? 1 : 0.5)) : v;
      },
      lampSmoke() { return [0, 1, 2].map((i) => (m.t > 0 && m.state !== 'REVERTING' && !m.reduced ? 4 * span(m.t, 0.05 + 0.14 * i, 0.17 + 0.14 * i) * (1 - span(m.t, 0.05 + 0.14 * i, 0.17 + 0.14 * i)) : 0)); },
      keeperX() { if (m.reduced || m.oc >= KEY_T[KEY_T.length - 1]) return KX; for (let i = 1; i < KEY_T.length; i++) if (m.oc < KEY_T[i]) return KEY_X[i - 1] + (KEY_X[i] - KEY_X[i - 1]) * smooth((m.oc - KEY_T[i - 1]) / (KEY_T[i] - KEY_T[i - 1])); return KX; },
      keeperArm() { if (m.reduced || m.oc > LAMP_T[2] + 1200) return 0; return 0.45 * Math.max(...LAMP_T.map((T) => Math.exp(-(((m.oc - T - 300) / 350) ** 2)))); },
      forceAnomaly() { m.anomaly = 1; m.anomT = 1e9; },
      forceHaunt(h) { m.t = 1; m.w = 1; m.state = 'HAUNT'; m.haunt = clamp(h); },
      step(dt) {
        const s = m.state;
        m.oc += dt; if (m.inscrT > 0) m.inscrT = Math.max(0, m.inscrT - dt);
        if (s === 'WRITING') {
          if (m.holding) m.w = Math.min(1, m.w + dt / HOLD_MS); else m.w = Math.max(0, m.w - dt / 280);
          if (m.w >= 1) { m.state = 'RECON'; m.holding = false; m.t = 1e-4; m.inscrCount++; m.inscrT = m.inscrCount === 1 ? INSCR_MS : 0; m.endB = false; }
          else if (m.w <= 0 && !m.holding) m.state = 'OLD';
        } else if (s === 'RECON') {
          m.t += dt / (m.reduced ? 1500 : 4800);
          if (m.t >= 1) { m.t = 1; m.state = 'NEW'; m.dwell = 0; }
        } else if (s === 'NEW') {
          m.dwell += dt;
          if (m.dwell >= (m.reduced ? IDLE_REDUCED_MS : IDLE_MS)) m.state = 'HAUNT';
        } else if (s === 'HAUNT') {
          m.haunt = Math.min(1, m.haunt + dt / 2400);
        } else if (s === 'REVERTING') {
          m.t -= dt / 1800; m.haunt = Math.max(0, m.haunt - dt / 600);
          if (m.t <= 0) { m.t = 0; m.haunt = 0; m.w = 0; m.state = 'OLD'; }
        }
        const ct = m.compare && m.t > 0 ? 1 : 0;
        m.c += clamp(ct - m.c, -dt / 250, dt / 250);
        if (m.anomaly === 1) { m.anomT -= dt; if (m.anomT <= 0) { m.anomaly = 2; m.anomT = 0; } }
        if (m.flipping) { m.flip += dt / (m.reduced ? 700 : 1600); if (m.flip >= 1) { m.flipping = false; m.flip = 0; m.turns++; if (m.state === 'HAUNT' && m.leaf === 0) m.leaf = 1; } }
        // leaf-back lamps rise one at a time, the shade turns to face the reader once the second lamp is lit, the candle starts to drift after that
        m.bl = m.bl.map((x, i) => { const tg = m.leaf > i ? 1 : 0; return m.reduced ? tg : clamp(x + clamp(tg - x, -dt / 700, dt / 700)); });
        const ft = m.leaf >= 2 ? 1 : 0; m.face = m.reduced ? ft : clamp(m.face + clamp(ft - m.face, -dt / 1500, dt / 1500));
        const mt = m.endA ? 1 : 0; m.mirror = m.reduced ? mt : clamp(m.mirror + clamp(mt - m.mirror, -dt / 600, dt / 3000));
        if (m.leaf === 2 && !m.reduced && m.bl[1] >= 1 && !m.flipping) m.drift = Math.min(1, m.drift + dt / 3000); else if (m.leaf !== 2) m.drift = 0;
        if (s === 'REVERTING' && m.t <= 0) m.endB = true;
      },
      // shown world progress: comparing pulls the whole book back to the old world in the same camera
      view() { const k = 1 - smooth(m.c); return { td: m.t * k, haunt: m.haunt * k }; },
      // 0..1 strength of the wrong-way response; reduced motion holds it fully static for the whole window
      anomK() { if (m.anomaly !== 1) return 0; if (m.reduced) return 1; const p = 1 - m.anomT / ANOM_MS; return smooth(p / 0.12) * (1 - smooth((p - 0.78) / 0.22)); },
      glow() { return m.lit ? 1 : 0.04 + 0.96 * Math.max(smooth(m.w), span(m.t, 0, 0.12)); },
    };
    return m;
  }

  // the shade on the back of the paper casts TOWARD the candle (a real shadow falls away from it)
  function shadeVector(sx, sy, lx, ly) {
    const dx = lx - sx, dy = ly - sy, d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d, dist: d };
  }

  const api = { LAMP_X, LAMP_T, KX, LAMP_MOVE, LAG_MS, DRIFT_SPEED, DRIFT_IDLE_MS, DRIFT_REACH, INSCR_MS, clamp, smooth, span, hash, createMachine, shadeVector, HOLD_MS, ANOM_MS, ANOM_MOVE, IDLE_MS, IDLE_REDUCED_MS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BSCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
