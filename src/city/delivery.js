// Deliveries: a simple food-delivery game on the motorbike, on the Thủ Thiêm side (no route finding needed: every stop is
// on this bank). Press "Deliver food" (or O while playing): an order comes in, a warm beam marks the food place, ride into
// its ring slower than 30 km/h and the box on the rack fills; a lime beam then marks where it goes. An arrow at the top
// points the way with the distance and the time left. On time earns up to three stars and a tip; the next order follows.
// The food places are ones built in the city (the market food truck, the grill under the white umbrella, the café deck,
// the kiosk by the Riverstage); the drop-offs are its landmarks. No delivery app's name or colours are used.
import * as THREE from 'three';
import { chime } from './sound.js';

const PICKUPS = [
  { food: 'Bánh mì', from: 'the food truck by the market', at: [133.5, 206] },
  { food: 'Grilled skewers', from: 'the grill under the white umbrella', at: [158.3, 170] },
  { food: 'Cà phê sữa đá', from: 'the café on the riverside deck', at: [66, 331] },
  { food: 'Coffee and cakes', from: 'the kiosk by the Riverstage park', at: [170, 352] },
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
  for (const m of [beam, ring, disc]) { m.renderOrder = 3; m.frustumCulled = false; }
  g.add(beam, ring, disc);
  g.visible = false;
  g.userData = { ring, beam };
  return g;
}

const money = (n) => n.toLocaleString('vi-VN') + ' ₫';
const clock = (s) => { const t = Math.max(0, Math.ceil(s)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

export function buildDelivery({ scene, camera, player, start }) {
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
  const say = (html, seconds = 2.6) => { toast.innerHTML = html; toast.classList.add('show'); toastT = seconds; };

  const newOrder = () => {
    const w = player.where();
    for (let tries = 0; tries < 20; tries++) {
      let i = Math.floor(Math.random() * PICKUPS.length);
      if (i === lastPick) i = (i + 1) % PICKUPS.length;
      const p = PICKUPS[i];
      const far = DROPS.filter((d) => { const k = Math.hypot(d.at[0] - p.at[0], d.at[1] - p.at[1]); return k > 120 && k < 560; });
      const d = far[Math.floor(Math.random() * far.length)];
      const P = d && player.spotNear(...p.at), D = d && player.spotNear(...d.at);
      if (!P || !D) continue;
      lastPick = i;
      order = { p, d, P, D };
      // time: the way there and on, at about 10 m/s with 35% added for going round things, plus 25 s
      const way = Math.hypot(P.x - w.x, P.z - w.z) + Math.hypot(D.x - P.x, D.z - P.z);
      limit = left = Math.round(25 + (way * 1.35) / 10);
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
    on = true;
    earned = done = 0;
    wait = 0;
    document.body.classList.add('delivering');
    button.textContent = 'Stop delivering';
    if (!newOrder()) end();
  };
  const end = () => {
    if (!on) return;
    on = false;
    pick.visible = drop.visible = false;
    player.cargo = false;
    document.body.classList.remove('delivering');
    button.textContent = 'Deliver food';
    if (done) say(`<small>Shift over</small><b>${done} ${done === 1 ? 'order' : 'orders'}</b><span>${money(earned)} earned</span>`, 3.2);
  };
  button.onclick = () => { (on ? end : begin)(); button.blur(); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyO' && player.active && !e.repeat && !e.metaKey && !e.ctrlKey) (on ? end : begin)(); });

  const fwd = new THREE.Vector3();
  return {
    get on() { return on; },
    // for tests
    state: () => ({ stage, wait, left, limit, done, earned, P: order?.P, D: order?.D }),
    begin, end,
    update(dt, t) {
      document.body.classList.toggle('in-play', player.active);
      if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('show');
      if (!on) return;
      if (!player.active) { end(); return; }
      for (const b of [pick, drop]) if (b.visible) {
        const s = 1 + Math.sin(t * 3.2) * 0.05;
        b.userData.ring.scale.set(s, s, 1);
        b.userData.beam.material.opacity = 0.6 + Math.sin(t * 2.1) * 0.12;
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
          chime('pickup');
          say(`<small>Picked up</small><b>${order.p.food}</b><span>now to ${order.d.to}</span>`);
        } else {
          const share = left / limit, stars = share >= 0.4 ? 3 : share >= 0.15 ? 2 : 1;
          const base = 12000 + Math.round(Math.hypot(order.D.x - order.P.x, order.D.z - order.P.z) / 50) * 1000;
          const pay = left > 0 ? base + stars * 5000 : Math.round(base / 2000) * 1000;
          earned += pay;
          done++;
          player.cargo = false;
          drop.visible = false;
          wait = PAUSE;
          chime(left > 0 ? 'done' : 'late');
          say(`<small>${left > 0 ? 'Delivered' : 'Delivered late'}</small><b class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></b><span>+${money(pay)}</span>`, PAUSE);
        }
      } else if (there) say('<small>Too fast</small><b>Slow down</b><span>under 30 km/h to stop here</span>', 0.6);
      // the panel: what, where, how far, how long; the arrow turns to the target as seen from the camera
      camera.getWorldDirection(fwd);
      const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      const ang = Math.atan2(-dx * fz + dz * fx, dx * fx + dz * fz);
      arrow.style.transform = `rotate(${ang}rad)`;
      kind.textContent = stage === 'pickup' ? 'Pick up' : 'Deliver';
      food.textContent = order.p.food;
      where.textContent = stage === 'pickup' ? order.p.from : order.d.to;
      dist.textContent = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
      time.textContent = left > 0 ? clock(left) : 'late';
      panel.classList.toggle('hurry', left < 10);
      tally.textContent = `${done} done · ${money(earned)}`;
    },
  };
}
