// the rider: steers along the game's own road way with W A S D, brakes in the rings, jumps on straights
(() => {
  const w = __w, P = w.player, D = w.delivery, held = w.held; let t = 0, seg = 0, lastJump = 0, seen = {}, still = 0, doneAt = 0;
  const near = (way, x, z) => { let b = [1e9, 0, 0]; for (let i = 0; i + 1 < way.length; i++) { const [ax, az] = way[i], [bx, bz] = way[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * u - x, az + dz * u - z); if (d < b[0]) b = [d, i, u]; } return b; };
  const ahead = (way, x, z, m) => { let [, i, u] = near(way, x, z), [ax, az] = way[i], [bx, bz] = way[i + 1] ?? way[i], px = ax + (bx - ax) * u, pz = az + (bz - az) * u; while (i + 1 < way.length) { const [qx, qz] = way[i + 1], l = Math.hypot(qx - px, qz - pz); if (l >= m) return [px + (qx - px) * m / l, pz + (qz - pz) * m / l, false]; m -= l; px = qx; pz = qz; i++; } return [px, pz, true]; };
  if (!w._leap2) { w._leap2 = 1; if (w._render0) w._render = w._render0; w._render0 = w._render; w._render = function (...a) { const c = window.__cam, k = w.camera, p0 = k.position.clone(), q0 = k.quaternion.clone(), f0 = k.fov; if (c) { k.position.set(...c[0]); k.up.set(0, 1, 0); k.lookAt(...c[1]); if (k.fov !== c[2]) { k.fov = c[2]; k.updateProjectionMatrix(); } k.updateMatrixWorld(true); } w._render0.apply(this, a); if (c) { k.position.copy(p0); k.quaternion.copy(q0); k.fov = f0; k.updateProjectionMatrix(); k.updateMatrixWorld(true); } }; }
  window.__cam = null; if (!document.getElementById('filmcss2')) { document.getElementById('filmcss')?.remove(); const e = document.createElement('style'); e.id = 'filmcss2'; e.textContent = 'body.film * { visibility: hidden !important } body.film canvas.filmcanvas { visibility: visible !important }'; document.head.append(e); w.renderer.domElement.classList.add('filmcanvas'); } document.body.classList.remove('film');
  let way = null, goal = null; window.__slow = 1; __v._s ??= __v.step; __v.step = function (ms) { return __v._s.call(this, ms * (window.__slow || 1)); }; window.__anim0 ??= window.__anim; window.__anim = (ms) => window.__anim0(ms * (window.__slow || 1));
  const press = (k, on) => on ? held.add(k) : held.delete(k);
  window.__fresh = () => { goal = null; };
  window.__drive = (ms) => {
    ms *= window.__slow; t += ms / 1000; let S = D.state(), me = P.where(), note = '';
    if (!window.__plan) return { t, phase: S.phase, note: 'no plan' };
    note = window.__plan({ t, S, me, P, D, w }) || '';
    if (note === 'end') return { end: 1, t };
    me = P.where(); S = D.state();
    const T = S.phase === 'pickup' ? S.P : S.phase === 'drop' ? S.D : null;
    if (T) {
      if (!goal || goal.x !== T.x || goal.z !== T.z) { goal = { x: T.x, z: T.z }; way = w.nav.route(me.x, me.z, T.x, T.z) ?? [[me.x, me.z], [T.x, T.z]]; way = way.map(q => [q[0] ?? q.x, q[1] ?? q.z]); way.push([T.x, T.z]); if (window.__straight) way = [[me.x, me.z], window.__aim ?? [T.x, T.z]]; }
      const d = Math.hypot(T.x - me.x, T.z - me.z), v = P.kmh / 3.6; let [ax, az] = d < 14 ? [T.x, T.z] : ahead(way, me.x, me.z, 5 + v * 0.65); const lane = d < 20 || window.__straight ? 0 : (window.__lane ?? 0) + (seen.round > 0 ? 2.2 : 0); if (lane) { const h = Math.atan2(ax - me.x, az - me.z); ax -= Math.cos(h) * lane; az += Math.sin(h) * lane; }
      let e = Math.atan2(ax - me.x, az - me.z) - me.ry; e = Math.atan2(Math.sin(e), Math.cos(e));
      const [fx, fz] = ahead(way, me.x, me.z, 12 + v * 1.7); let bend = Math.atan2(fx - me.x, fz - me.z) - me.ry; bend = Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend)));
      press('KeyA', e > 0.045); press('KeyD', e < -0.045);
      const S0 = Math.sin(me.ry), C0 = Math.cos(me.ry); let room = 99; for (const q of P.near(me.x + S0 * 7, me.z + C0 * 7).traffic) { const dx = q[0] - me.x, dz = q[2] - me.z, f = dx * S0 + dz * C0, l = Math.abs(dx * C0 - dz * S0); if (f > 0.5 && l < 1.9) room = Math.min(room, f); }
      if (room < 8 && v < 0.6 && !window.__leap) seen.stuck = (seen.stuck ?? 0) + ms / 1000; else seen.stuck = 0; if (seen.stuck > 0.5) seen.round = 2.5; else if (seen.round > 0) seen.round -= ms / 1000; seen.room = Math.round(room); const want = Math.min(room < 18 && !window.__leap ? (seen.round > 0 ? 3 : Math.max(0, (room - 5) * 0.8)) : 99, d < 34 ? 2.5 + d * 0.28 : 99, bend > 0.8 ? 5 : bend > 0.35 ? 9 : (window.__top ?? 17));
      if (window.__leap) { press('ShiftLeft', !P.lift); if (window.__line) way = window.__line; } press('KeyW', v < want); press('KeyS', v > want + 1.5);
      seen.d = Math.round(d);
    } else { for (const k of ['KeyA', 'KeyD', 'KeyS']) press(k, false); if (S.phase === 'rated') { press('KeyW', false); press('KeyS', P.kmh > 3); } }
    return { t: +t.toFixed(2), phase: S.phase, d: seen.d, room: seen.room, kmh: Math.round(P.kmh), at: [Math.round(me.x), Math.round(me.z)], note, w: +held.has('KeyW'), lift: +(P.lift ?? 0).toFixed(2), down: P.down, scene: window.__scene, skip: window.__skip };
  };
})();
// the scenes: 1 take an order and fetch the coffee, 2 over the bridge with a jump, 3 hand it over in District 1
(() => {
  const w = __w; w.opt = window.__opt; w.held.clear(); window.__leap = false; window.__line = null; window.__skip = true; let scene = 0, from = 0, did = {}, rnd = Math.random;
  const xy = (r) => r.map(q => [q[0] ?? q.x, q[1] ?? q.z]);
  // the spot `m` metres before the end of a way, and the heading there
  const back = (way, m) => { for (let i = way.length - 1; i > 0; i--) { const [bx, bz] = way[i], [ax, az] = way[i - 1], l = Math.hypot(bx - ax, bz - az); if (l >= m) { const u = m / l; return [bx + (ax - bx) * u, bz + (az - bz) * u, Math.atan2(bx - ax, bz - az)]; } m -= l; } const [a, b] = way; return [a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; };
  const stand = (P, x, z, ry, side = 0) => { x -= Math.cos(ry) * side; z += Math.sin(ry) * side; P.place(x, z, ry); window.__fresh(); const q = P.where(), s = Math.sin(ry), c = Math.cos(ry); w.look([x - s * 5 - c * 0.9, q.y + 2.35, z - c * 5 + s * 0.9], [x, q.y + 1.45, z], 62); };
  // ring until the order is the one wanted: coffee from the riverside café to Mê Linh Square (or, to forget the last pick, any other)
  const order = (P, D, t, want) => { for (const a of [0.6, 0.35, 0.1, 0.85, 0.5, 0.2, 0.7]) for (const b of [0, 0.6]) { const q = [a, want ? 0.1 : 0.9, b, 0.99, 0.5, 0.5]; Math.random = () => q.length ? q.shift() : 0.5; for (let i = 0; i < 9 && D.state().phase === 'wait'; i++) D.update(0.6, t); Math.random = rnd; const o = D.state(); if (o.phase !== 'offer') continue; const cafe = Math.hypot(o.P.x - 106.7, o.P.z - 334.4) < 6; if (want ? cafe && /Linh/.test(o.to) && !o.tag : !cafe) return o.to + ' ' + o.tag; D.skip(); } return 'NONE'; };
  const jump = (n) => { if (!did[n]) { did[n] = 1; w.player.jump(); return 'jump'; } };
  const once = (n, f) => { if (!did[n]) { did[n] = 1; f(); return n; } };
  window.__plan = ({ t, S, me, P, D }) => {
    window.__scene = scene; if (scene > (w.opt.last ?? 9)) return 'end'; const s = t - from, next = () => { scene++; from = t; window.__skip = true; };
    if (scene === 0) { window.__skip = true; window.__straight = false; window.__aim = null; if (w.opt.first && once('me', () => { P.characters.choose('avatar'); D.end(); D.begin(); order(P, D, t, false); D.accept(); D.cancel(); D.end(); })) return 'me'; if (w.opt.first === 4) { if (s < 0.5) return; if (once('q', () => { if (!P.riding) P.toggleBike(); D.begin(); did.o = order(P, D, t, true); D.accept(); const o = D.state().P; P.place(o.x, o.z, 0); })) return 'quick ' + did.o; if (S.phase === 'drop') { scene = w.opt.go ?? 4; from = t; } return; } if (w.opt.first) { if (s < 0.5) return; if (!P.riding) P.toggleBike(); scene = w.opt.first; from = t; return; }   // the bike parked at the spot, you a few steps behind it
      const [x, z, ry] = w.opt.spot; if (once('setup', () => { D.end(); if (!P.active) w.view('bike'); if (!P.riding) P.toggleBike(); P.characters.choose('hiker'); P.place(x, z, ry); D.begin(); did.pre = order(P, D, t, false); D.accept(); D.cancel(); D.end(); P.toggleBike(); const b = -2.6, l = 1.25; P.setAt(x + Math.sin(ry) * b + Math.cos(ry) * l, z + Math.cos(ry) * b - Math.sin(ry) * l); P.face(ry); })) return 'setup';
      if (s > 0.5) next(); return; }
    if (scene === 1) {   // choose your rider (C), walk up to the bike, one full turn round you, then get on (B)
      const [x, z, ry] = w.opt.spot, key = (code) => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
      if (s > 0.4) window.__skip = false;
      const E = (a, b) => { const u = Math.max(0, Math.min(1, (s - a) / (b - a))); return u * u * (3 - 2 * u); };
      const turnAt = did.there ? did.there - from + 0.25 : 1e9, u = E(turnAt, turnAt + 5.8), PI = Math.PI;
      if (!did.on) { const phi = PI * 0.86 * (1 - E(5.6, 6.9)) + 2 * PI * u, a = ry + PI + phi, mid = Math.sin(PI * u), R = 4.5 - 0.5 * mid - 0.5 * E(0.4, 6), h = 1.75 - 0.35 * mid, bx = did.there ? 0.42 * E(turnAt, turnAt + 1.4) : 0; const tx = me.x - Math.cos(ry) * bx, tz = me.z + Math.sin(ry) * bx; w.look([tx + Math.sin(a) * R, me.y + h, tz + Math.cos(a) * R], [tx, me.y + 1.12, tz], 52); }
      if (s > 1.2 && once('cards', () => key('KeyC'))) return 'cards';
      if (s > 2.3 && once('c4', () => key('Digit4'))) return 'card';
      if (s > 3.2 && once('c3', () => key('Digit3'))) return 'card';
      if (s > 4.1 && once('c2', () => key('Digit2'))) return 'card';
      if (s > 5.4 && once('shut', () => key('Enter'))) return 'shut';
      const go = (x - me.x) * Math.sin(ry) + (z - me.z) * Math.cos(ry);
      if (s > 6.8 && !did.there) { if (go > 0.05) w.held.add('KeyW'); else { w.held.delete('KeyW'); did.there = t; } }
      if (s > turnAt + 5.9 && !did.on) { did.on = t; P.setAt(x, z); P.face(ry); P.toggleBike(); const q = P.where(), S1 = Math.sin(ry), C1 = Math.cos(ry); w.look([x - S1 * 5, q.y + 2.2, z - C1 * 5], [x, q.y + 1.45, z], 58); return 'on'; }
      if (did.on && t - did.on > 0.5) w.held.add('KeyW'); if (did.on && t - did.on > 2.2) { w.held.clear(); next(); did.cut = 1; } return;
    }
    if (scene === 2) {
      window.__top = 15; if (once('road', () => { const k = w.nav.kerb(66, 331), way = xy(w.nav.route(130, 150, k[0], k[1])); const [x, z, ry] = back(way, 62); window.__lane = w.opt.lane ?? 2.4; stand(P, x, z, ry, window.__lane); did.r = [x, z, ry, k]; })) return 'road ' + JSON.stringify(did.r);
      if (s > 0.35) window.__skip = false; if (s < 0.35) return;
      if (s > 0.9 && once('online', () => D.begin())) return 'online';
      if (s > 2.1 && S.phase === 'wait' && !did.offer) { did.offer = 1; return 'offer ' + order(P, D, t, true); }
      if (s > 4.4 && S.phase === 'offer' && once('yes', () => D.accept())) return 'accept';
      if (S.phase === 'drop') { if (!did.got) { did.got = t; window.__straight = true; window.__aim = [me.x + Math.sin(me.ry) * 80, me.z + Math.cos(me.ry) * 80]; window.__fresh(); } if (t - did.got > 1.7) next(); }
      if (s > 26) return 'end'; return;
    }
    if (scene === 3) {   // over the bridge: catch up with a car in its own lane and jump right over its roof
      const ux = -0.888, uz = -0.46, line = (o) => [[-65 - 400 * ux - o * 0.46, -19.5 - 400 * uz + o * 0.888], [-65 + 400 * ux - o * 0.46, -19.5 + 400 * uz + o * 0.888]];
      const pos = (c) => { const e = c.m.elements, x = e[12] + 65, z = e[14] + 19.5; return [x * ux + z * uz, -x * 0.46 + z * 0.888, e[13]]; };
      if (!did.deck) { window.__skip = true; const go = (() => {
        const cars = []; w.scene.traverse(o => { const q = o.userData.traffic; if (q && q.box.max.y > 1.2 && q.box.max.y < 1.95 && q.box.max.z - q.box.min.z < 6 && q.box.max.x - q.box.min.x < 6 && Math.max(q.box.max.z - q.box.min.z, q.box.max.x - q.box.min.x) > 3.2) for (const m of q.matrices) cars.push({ m, box: q.box }); });
        const L = w.opt.gap ?? 24, fit = cars.map(c => ({ c, p: pos(c) })).filter(({ p }) => p[1] < -4 && p[1] > -13 && p[2] > 8 && p[0] > (w.opt.from ?? -95) && p[0] < (w.opt.to ?? 12)).map(q => ({ ...q, free: Math.min(99, ...cars.filter(k => k !== q.c).map(pos).filter(p => Math.abs(p[1] - q.p[1]) < 2.4 && p[0] > q.p[0] - L - 6).map(p => p[0] < q.p[0] ? 0 : p[0] - q.p[0])) })).map(q => ({ ...q, free: q.free > 38 ? 38 : q.free })).sort((a, b) => b.free - a.free || a.p[1] - b.p[1]); if (!(fit[0]?.free > 34) && s < 40) return false;
        did.n = [cars.length, fit.length, fit[0]?.p.map(Math.round), fit[0]?.free]; const q = fit[0]; did.car = q?.c; did.h = q?.c.box.max.y; const o = q ? q.p[1] : -9.6, s0 = q ? q.p[0] - L : -62;
        window.__leap = true; window.__line = line(o); window.__top = 25; stand(P, -65 + s0 * ux - o * 0.46, -19.5 + s0 * uz + o * 0.888, Math.atan2(ux, uz)); return true; })(); if (go) { did.deck = 1; from = t; return 'deck ' + JSON.stringify([did.n, did.h, +s.toFixed(1)]); } return; }
      if (s > 0.8) window.__skip = false;
      const x = me.x + 65, z = me.z + 19.5, my = x * ux + z * uz, v = P.kmh / 3.6;
      if (did.car && !did.over) { const p = pos(did.car), dt0 = t - (did.pt ?? t), cv = did.ps !== undefined && dt0 > 0 ? (p[0] - did.ps) / dt0 : 10; did.ps = p[0]; did.pt = t; window.__line = line(p[1]); const f = p[0] - my, rel = v - cv; did.f = [f, rel, cv].map(a => +a.toFixed(1)); if (f < 3.6 + rel * 0.27) { did.over = t; window.__slow = 0.42; P.jump(); return 'jump over ' + JSON.stringify(did.f); } }
      if (did.over && !did.down) { const p = pos(did.car), C = w.opt.cam ?? [-1.5, 4.6, 1.9, 64], k = 0.5 * (t - did.over), m = p[0] + C[0] + k * 2, o = p[1] + C[1], at = (a, b) => [-65 + a * ux - b * 0.46, -19.5 + a * uz + b * 0.888], [cx, cz] = at(m, o), y0 = p[2], [bx, bz] = at((my * 0.7 + p[0] * 0.3), p[1]); window.__cam = [[cx, y0 + C[2], cz], [bx, y0 + 1.1 + 0.5 * (P.lift ?? 0), bz], C[3]]; document.body.classList.add('film'); }
      if (did.over && !P.lift && t - did.over > 0.4 && !did.down) { did.down = t; window.__slow = 0.42; window.__top = 16; return 'landed ' + JSON.stringify([+(t - did.over).toFixed(2), P.down, Math.round(pos(did.car)[0] - my)]); }
      if (did.down && t - did.down > 0.16 || s > 11) { window.__cam = null; document.body.classList.remove('film'); window.__leap = false; window.__line = null; window.__slow = 1; w.held.delete('ShiftLeft'); next(); } return;
    }
    if (scene === 4) {
      if (once('town', () => { const way = xy(w.nav.route(...(w.opt.town ?? [-318, 700]), S.D.x, S.D.z)); const [x, z, ry] = back(way, w.opt.back ?? 58); did.way = way.slice(-4).map(q => q.map(Math.round)); did.at = [x, z, ry, S.to]; window.__straight = !!w.opt.straight; window.__aim = null; const C = Math.cos(ry), N = Math.sin(ry), free = (o) => Math.min(60, ...P.near(x + N * 14, z + C * 14).traffic.concat(P.near(x + N * 40, z + C * 40).traffic).map(q => { const dx = q[0] - (x - C * o), dz = q[2] - (z + N * o), f = dx * N + dz * C, l = Math.abs(dx * C - dz * N); return l < 1.9 && f > -8 ? Math.max(0, f) : 60; })); const side = [0, 2.6, -2.6].map(o => [o, free(o)]).sort((a, b) => b[1] - a[1])[0]; did.side = side; window.__lane = side[0]; stand(P, x, z, ry, side[0]); })) return 'town ' + JSON.stringify([did.at, did.way, did.side]);
      if (s > 2.6 && P.kmh > 20 || s > 9) window.__skip = false; if (s < 60) { const e = document.getElementById('paypop'); if (e && window.__skip && s > 2.3) e.className = ''; }
      if (S.phase === 'rated') { did.paid ??= t; if (t - did.paid > 4.2) return 'end'; } if (s > 26) return 'end';
    }
  };
})();
