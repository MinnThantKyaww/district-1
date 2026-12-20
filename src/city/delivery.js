// Deliveries: a simple food-delivery game on the motorbike. Most stops are on the Thủ Thiêm side; about one order in three
// goes over the Ba Son bridge to District 1 (longer time, bigger tip). Press "Deliver food" (or O while playing): an order comes in, a warm beam marks the food place, ride into
// its ring slower than 30 km/h and the box on the rack fills; a lime beam then marks where it goes. An arrow at the top
// points along the way by road (minimap.js finds it and draws it on the round map) with the distance and the time left.
// The customer waits at the door: one of the other characters, standing. On time earns up to three stars and a tip; the next order follows.
// The food places are ones built in the city (the market food truck, the grill under the white umbrella, the café deck,
// the kiosk by the Riverstage); the drop-offs are its landmarks. No delivery app's name or colours are used.
import * as THREE from 'three';
import { chime } from './sound.js';

const PICKUPS = [
  { food: 'Bánh mì', from: 'the food truck by the market', at: [133.5, 206] },
  { food: 'Grilled skewers', from: 'the grill under the white umbrella', at: [158.3, 170] },
  { food: 'Cà phê sữa đá', from: 'the café on the riverside deck', at: [66, 331] },
  { food: 'Coffee and cakes', from: 'the kiosk by the Riverstage park', at: [170, 352] },
  // in District 1, at the Bạch Đằng waterbus station (bachdang.js: the tea house with its lawn, and the teal café joined to the hall)
  { food: 'Trà sữa', from: 'the tea house by the Bạch Đằng wharf', at: [-267, 569], d1: true },
  { food: 'Cà phê muối', from: 'the teal café by the waterbus station', at: [-272, 553], d1: true },
];
const DROPS = [
  { to: 'The Opera Residence', at: [312, 280] },
  { to: 'The Galleria Residence', at: [430, 96] },
  { to: 'The planning exhibition centre', at: [252, 452] },
  { to: 'The old village temple', at: [108, 475.6] },
  { to: 'SKY LED Thủ Thiêm', at: [56, 628] },
  { to: 'The pickleball courts', at: [235.6, 267.7] },
  { to: 'The lotus pond garden', at: [219, -2.9] },
  { to: 'The meadow with the deer', at: [335, -97] },
  // over the bridge, in District 1
  { to: 'Mê Linh Square', at: [-325, 522], d1: true },
  { to: 'The Hilton Saigon', at: [-397, 543], d1: true },
  { to: 'the ferry walk on Bạch Đằng', at: [-297, 745], d1: true },
  { to: 'Pier 3 on the Saigon River', at: [-324, 922], d1: true },
  { to: 'the Bạch Đằng landing', at: [-303, 1011], d1: true },
];
const REACH = 4.2;     // metres from the middle of a ring that count as there (the ring is 4 m across the middle)
const SLOW = 30;       // km/h: slow down this much in a ring to pick up or hand over
const PAUSE = 3.2;     // seconds between orders

// a column of light that fades upward, a ring on the ground and a soft disc inside it
function beacon(color) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const x = c.getContext('2d'), grad = x.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0.75)');
  x.fillStyle = grad; x.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  const glow = { color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false };
  // the beam is blended, not added, so it keeps its colour against a bright sky (added light turned it white)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 44, 24, 1, true), new THREE.MeshBasicMaterial({ ...glow, blending: THREE.NormalBlending, map: tex, opacity: 0.7 }));
  beam.position.y = 22;
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.0, 56), new THREE.MeshBasicMaterial({ ...glow, opacity: 0.95 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 56), new THREE.MeshBasicMaterial({ ...glow, opacity: 0.16 }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.06;
  // a faint copy of the beam drawn over everything, so it still shows behind roofs and trees
  const ghost = new THREE.Mesh(beam.geometry, new THREE.MeshBasicMaterial({ ...glow, blending: THREE.NormalBlending, map: tex, opacity: 0.22, depthTest: false }));
  ghost.position.y = 22;
  for (const m of [beam, ring, disc, ghost]) { m.renderOrder = 3; m.frustumCulled = false; }
  ghost.renderOrder = 4;
  g.add(beam, ring, disc, ghost);
  g.visible = false;
  g.userData = { ring, beam, ghost };
  return g;
}

const money = (n) => n.toLocaleString('vi-VN') + ' ₫';
const clock = (s) => { const t = Math.max(0, Math.ceil(s)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

// the nearest point of a way (a list of [x, z]) to (x, z): how far off it you are, the metres still to go along it,
// a point about 30 m further on to aim at, and the rest of the way from you
function along(way, x, z) {
  let off = Infinity, bi = 0, bt = 0;
  for (let i = 0; i < way.length - 1; i++) {
    const [ax, az] = way[i], [bx, bz] = way[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
    const d = Math.hypot(x - ax - ex * t, z - az - ez * t);
    if (d < off) { off = d; bi = i; bt = t; }
  }
  const [ax, az] = way[bi], [bx, bz] = way[bi + 1];
  const nx = ax + (bx - ax) * bt, nz = az + (bz - az) * bt;
  const rest = [[x, z], [nx, nz], ...way.slice(bi + 1)];
  let left = 0, aim = null, need = 30;
  for (let i = 1; i < rest.length - 1; i++) {
    const [px, pz] = rest[i], [qx, qz] = rest[i + 1], l = Math.hypot(qx - px, qz - pz);
    left += l;
    if (!aim) { if (l >= need) aim = [px + (qx - px) * (need / l), pz + (qz - pz) * (need / l)]; else need -= l; }
  }
  return { off, left, aim: aim ?? way.at(-1), rest };
}
const wayLength = (w) => { let l = 0; for (let i = 1; i < (w?.length ?? 0); i++) l += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); return l; };

export function buildDelivery({ scene, camera, player, start, nav }) {
  const group = new THREE.Group();
  const pick = beacon(0xffa640), drop = beacon(0xd9f25a);
  group.add(pick, drop);
  scene.add(group);

  // the button, the order panel at the top and the message in the middle
  const button = document.createElement('button');
  button.id = 'deliver';
  button.type = 'button';
  button.tabIndex = -1;
  button.className = 'glass';
  button.textContent = 'Deliver food';
  const panel = document.createElement('div');
  panel.id = 'order';
  panel.className = 'glass';
  panel.innerHTML = '<svg class="arrow" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 L32 32 L20 25 L8 32 Z"/></svg>'
    + '<div class="what"><small></small><b></b><span></span></div><div class="nums"><b class="dist"></b><span class="time"></span></div><div class="tally"></div>';
  const toast = document.createElement('div');
  toast.id = 'order-toast';
  document.body.append(button, panel, toast);
  const $ = (q) => panel.querySelector(q);
  const arrow = $('.arrow'), kind = $('.what small'), food = $('.what b'), where = $('.what span'), dist = $('.dist'), time = $('.time'), tally = $('.tally');

  let on = false, stage = 'pickup', order = null, left = 0, limit = 1, wait = 0, earned = 0, done = 0, lastPick = -1, toastT = 0;
  let way = null, wayT = 0, crossed = false;   // crossed: the last order went over the river   // the way by road to the stop you are going to; seconds since it was found
  const plan = (w, T) => { way = nav?.route(w.x, w.z, T.x, T.z) ?? null; wayT = 0; };
  const say = (html, seconds = 2.6) => { toast.innerHTML = html; toast.classList.add('show'); toastT = seconds; };

  const newOrder = () => {
    const w = player.where();
    for (let tries = 0; tries < 20; tries++) {
      // a food place on your bank of the river (the bank of the food place nearest you), so a new order does not start across the bridge
      const all = PICKUPS.map((_, k) => k).filter((k) => k !== lastPick);
      const dist = (k) => Math.hypot(PICKUPS[k].at[0] - w.x, PICKUPS[k].at[1] - w.z);
      const bank = !PICKUPS[all.reduce((a, k) => (dist(k) < dist(a) ? k : a))].d1;
      const close = all.filter((k) => !PICKUPS[k].d1 === bank);
      const pool = close.length ? close : all;
      const i = pool[Math.floor(Math.random() * pool.length)];
      const p = PICKUPS[i];
      // about one order in three (and never two in a row) goes over the bridge to the other bank
      const over = nav && !crossed && Math.random() < 0.34;
      const far = DROPS.filter((d) => (over ? !d.d1 !== !p.d1 : !d.d1 === !p.d1 && (() => { const k = Math.hypot(d.at[0] - p.at[0], d.at[1] - p.at[1]); return k > 120 && k < 560; })()));
      const d = far[Math.floor(Math.random() * far.length)];
      // each stop on the street in front of the place (where the bike can always get to it), or at the place itself
      const stop = (at) => player.spotNear(...(nav?.kerb(...at) ?? at));
      const P = d && stop(p.at), D = d && stop(d.at);
      if (!P || !D) continue;
      // the length of both legs by road (or as the crow flies, with 35% for going round things, if there is no way)
      const leg = (a, b) => wayLength(nav?.route(a.x, a.z, b.x, b.z)) || Math.hypot(b.x - a.x, b.z - a.z) * 1.35;
      const there = leg(w, P), onward = leg(P, D);
      lastPick = i;
      crossed = !d.d1 !== !p.d1;
      order = { p, d, P, D, length: onward };
      // time: both legs at about 9 m/s, plus 25 s
      limit = left = Math.round(25 + (there + onward) / 9);
      plan(w, P);
      player.customer(null);
      stage = 'pickup';
      pick.position.set(P.x, P.y, P.z);
      pick.visible = true;
      drop.visible = false;
      player.cargo = false;
      chime('order');
      say(`<small>New order</small><b>${p.food}</b><span>from ${p.from}, for ${d.to}</span>`);
      return true;
    }
    return false;
  };

  const begin = () => {
    if (on) return;
    start();   // main.js: on the bike, in the game
    if (!player.riding) return; // A pedestrian on the floating dock must return to shore first.
    on = true;
    earned = done = 0;
    wait = 0;
    document.body.classList.add('delivering');
    player.delivering = true;   // the dog sits sideways on a shift (player.js)
    button.textContent = 'Stop delivering';
    if (!newOrder()) end();
  };
  const end = () => {
    if (!on) return;
    on = false;
    pick.visible = drop.visible = false;
    player.cargo = false;
    player.customer(null);
    way = null;
    document.body.classList.remove('delivering');
    player.delivering = false;
    button.textContent = 'Deliver food';
    if (done) say(`<small>Shift over</small><b>${done} ${done === 1 ? 'order' : 'orders'}</b><span>${money(earned)} earned</span>`, 3.2);
  };
  button.onclick = () => { (on ? end : begin)(); button.blur(); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyO' && player.active && !e.repeat && !e.metaKey && !e.ctrlKey) (on ? end : begin)(); });

  const fwd = new THREE.Vector3();
  return {
    get on() { return on; },
    // for tests
    state: () => ({ stage, wait, left, limit, done, earned, P: order?.P, D: order?.D, to: order?.d.to, way: way?.length ?? 0, wayLength: Math.round(wayLength(way)) }),
    begin, end,
    update(dt, t) {
      document.body.classList.toggle('in-play', player.active);
      if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('show');
      // the round map while you play, turned to the camera, with the way and the stop when delivering
      let path = null;
      if (player.active) {
        const w = player.where();
        camera.getWorldDirection(fwd);
        const T = on && wait <= 0 && order ? (stage === 'pickup' ? order.P : order.D) : null;
        if (T && way) {
          const a = along(way, w.x, w.z);
          wayT += dt;
          // off the way by more than 25 m: find a new one (at most every 2 s)
          if (a.off > 25 && wayT > 2) plan(w, T);
          path = a;
        }
        nav?.draw(t, w.x, w.z, w.ry, Math.atan2(fwd.x, fwd.z), path?.rest ?? null, T ? [T.x, T.z] : null, stage === 'pickup' ? '#ffa640' : '#d9f25a');
      }
      if (!on) return;
      if (!player.active) { end(); return; }
      const me = player.where();
      for (const b of [pick, drop]) if (b.visible) {
        const s = 1 + Math.sin(t * 3.2) * 0.05;
        b.userData.ring.scale.set(s, s, 1);
        // the beam thins out as you ride up, so the customer and the shop behind it show
        const near = THREE.MathUtils.smoothstep(Math.hypot(b.position.x - me.x, b.position.z - me.z), 6, 22);
        b.userData.beam.material.opacity = (0.6 + Math.sin(t * 2.1) * 0.12) * (0.15 + 0.85 * near);
        b.userData.ghost.material.opacity = 0.22 * near;
      }
      if (wait > 0) { if ((wait -= dt) <= 0 && !newOrder()) end(); panel.classList.add('idle'); return; }
      panel.classList.remove('idle');
      left -= dt;
      const w = player.where(), T = stage === 'pickup' ? order.P : order.D;
      const dx = T.x - w.x, dz = T.z - w.z, d = Math.hypot(dx, dz);
      const there = d < REACH && Math.abs(w.y - T.y) < 3;
      if (there && player.kmh <= SLOW) {
        if (stage === 'pickup') {
          stage = 'drop';
          player.cargo = true;
          pick.visible = false;
          drop.position.set(order.D.x, order.D.y, order.D.z);
          drop.visible = true;
          plan(w, order.D);
          // the customer steps out of the place to the kerb: 3 m from the ring toward the door, facing the ring
          const [hx, hz] = order.d.at, hd = Math.hypot(hx - order.D.x, hz - order.D.z);
          const prev = way?.length > 2 ? way.at(-3) : [order.P.x, order.P.z];
          if (hd > 4) player.customer(player.spotNear(order.D.x + (hx - order.D.x) / hd * 3, order.D.z + (hz - order.D.z) / hd * 3) ?? order.D, order.D.x, order.D.z);
          else {   // no street in front: it waits 2.5 m past the ring's middle, on the far side from where you come
            const ex = order.D.x - prev[0], ez = order.D.z - prev[1], el = Math.hypot(ex, ez) || 1;
            player.customer(player.spotNear(order.D.x + (ex / el) * 2.5, order.D.z + (ez / el) * 2.5) ?? order.D, prev[0], prev[1]);
          }
          chime('pickup');
          say(`<small>Picked up</small><b>${order.p.food}</b><span>now to ${order.d.to}</span>`);
        } else {
          const share = left / limit, stars = share >= 0.4 ? 3 : share >= 0.15 ? 2 : 1;
          const base = 12000 + Math.round(order.length / 50) * 1000;
          const pay = left > 0 ? base + stars * 5000 : Math.round(base / 2000) * 1000;
          earned += pay;
          done++;
          if (!player.guest) player.cargo = false;   // with a customer there, the box goes when it is handed over (player.js)
          drop.visible = false;
          way = null;
          wait = PAUSE;
          // the customer takes the box, walks off toward the door (or away from the bike) and fades
          const g = player.guest;
          if (g) {
            const [hx, hz] = order.d.at;
            let ex = hx - g[0], ez = hz - g[2];
            if (Math.hypot(ex, ez) < 2) { ex = g[0] - w.x; ez = g[2] - w.z; }
            const el = Math.hypot(ex, ez) || 1;
            player.customerLeave(g[0] + (ex / el) * 4, g[2] + (ez / el) * 4);
          }
          chime(left > 0 ? 'done' : 'late');
          say(`<small>${left > 0 ? 'Delivered' : 'Delivered late'}</small><b class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></b><span>+${money(pay)}</span>`, PAUSE);
        }
      } else if (there) say('<small>Too fast</small><b>Slow down</b><span>under 30 km/h to stop here</span>', 0.6);
      // the panel: what, where, how far, how long; the arrow turns, as seen from the camera, to a point about 30 m on
      // along the way by road (straight to the stop once it is close, or if there is no way)
      const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      const close = !path || d < 40;
      const ax = close ? dx : path.aim[0] - w.x, az = close ? dz : path.aim[1] - w.z;
      const ang = Math.atan2(-ax * fz + az * fx, ax * fx + az * fz);
      const togo = close ? d : path.left;
      arrow.style.transform = `rotate(${ang}rad)`;
      kind.textContent = stage === 'pickup' ? 'Pick up' : 'Deliver';
      food.textContent = order.p.food;
      where.textContent = stage === 'pickup' ? order.p.from : order.d.to;
      dist.textContent = togo < 1000 ? Math.round(togo) + ' m' : (togo / 1000).toFixed(1) + ' km';
      time.textContent = left > 0 ? clock(left) : 'late';
      panel.classList.toggle('hurry', left < 10);
      tally.textContent = `${done} done · ${money(earned)}`;
    },
  };
}
