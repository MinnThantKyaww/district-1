// Deliveries: a food-delivery game on the motorbike, run from a phone app at the bottom right (buildDelivery, below).
// Most stops are on the Thủ Thiêm side; about one order in three goes over the Ba Son bridge to District 1 (longer
// time, bigger pay). A warm beam marks the food place: ride into its ring slower than 30 km/h and the box on the rack
// fills; a lime beam then marks where it goes. An arrow at the top points along the way by road (minimap.js finds it
// and draws it on the round map) with the distance and the time left. The customer waits at the door and takes the box.
// The food places are ones built in the city; the drop-offs are its landmarks. No real delivery app's name or colours
// are used: the app has no brand name, only its status line.
import * as THREE from 'three';
import { sfx } from './sound.js';
import { mountMotion } from './phonemount.js';

// stop: where the ring goes, for places with no street right in front (tested: open sky, no wall within 3 m, and the bike can ride there
// from the street). Without it the ring goes on the nearest street. A ring must never land in a building, a fenced court or a pond.
const PICKUPS = [
  { food: 'Bánh mì', from: 'the food truck by the market', at: [133.5, 206], stop: [111.9, 195.4] },
  { food: 'Grilled skewers', from: 'the grill under the white umbrella', at: [158.3, 170] },
  { food: 'Cà phê sữa đá', from: 'the café on the riverside deck', at: [66, 331] },
  { food: 'Coffee and cakes', from: 'the kiosk by the Riverstage park', at: [170, 352], stop: [157.8, 348] },
  // in District 1, at the Bạch Đằng waterbus station (bachdang.js: the tea house with its lawn, and the teal café joined to the hall)
  { food: 'Trà sữa', from: 'the tea house by the Bạch Đằng wharf', at: [-267, 569], d1: true },
  { food: 'Cà phê muối', from: 'the teal café by the waterbus station', at: [-272, 553], d1: true },
];
const DROPS = [
  { to: 'The Opera Residence', at: [312, 280], stop: [363, 300], easy: true },
  { to: 'The Galleria Residence', at: [430, 96], stop: [404.1, 41.1] },
  { to: 'The planning exhibition centre', at: [252, 452], stop: [252.1, 428.4] },
  { to: 'The old village temple', at: [108, 475.6] },
  { to: 'SKY LED Thủ Thiêm', at: [56, 628] },
  { to: 'The pickleball courts', at: [235.6, 267.7], stop: [237.8, 274.7] },
  { to: 'The lotus pond garden', at: [219, -2.9], stop: [266, -3] },
  { to: 'The meadow with the deer', at: [335, -97], stop: [347, -102] },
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

// the people who order, and what they write (names are common Vietnamese forms of address; nobody real)
const CUSTOMERS = ['Chị Lan', 'Anh Minh', 'Cô Hoa', 'Anh Tuấn', 'Bé Na', 'Chú Bảy', 'Chị Thảo', 'Anh Khoa', 'Cô Mai', 'Anh Duy'];
const NOTES = ['Extra chilli, please', 'Call me when you arrive', 'Leave it with the guard', 'Two straws, please', 'Less ice, please',
  'I am by the gate', 'Ring the bell twice', 'No onions, thank you', 'Fast please, I am starving', 'Bring napkins, please'];
const THANKS = {
  3: ['Nhanh quá! So fast, thank you!', 'Still hot! Three stars from me.', 'Wow, that was quick. Cảm ơn!'],
  2: ['Cảm ơn! Still warm.', 'Thanks, right on time.', 'Good ride, thank you.'],
  1: ['A bit slow, but thanks.', 'Made it, thank you.', 'Cảm ơn, it is OK.'],
  0: ['It got cold…', 'Late, but I am too hungry to mind.', 'Next time, a bit faster?'],
};
// some orders carry a tag: a rush (less time, half as much again), a big tipper, or a fragile one (no crashes)
const TAGS = [
  { id: 'rush', label: 'Rush', note: 'Less time · ×1.5 pay', time: 0.75, pay: 1.5 },
  { id: 'tip', label: 'Big tipper', note: '+10.000 ₫ tip on time', time: 1, pay: 1, tip: 10000 },
  { id: 'fragile', label: 'Fragile', note: 'Soup: no crashes', time: 1, pay: 1.25 },
];
const GOAL = 150000;     // đồng: the day's target (a "goal reached" note and the earnings turn lime; the phone tracks shift progress)
const OFFER_TIME = 15;   // seconds to take or skip an order before it goes to someone else
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const km = (m) => (m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km');
const starsHtml = (n) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
// the same stars landing one by one, each on its own note (the star sounds start at 0.38 s, 0.17 s apart)
const starsLive = (n) => `<span class="stars live">${Array.from({ length: n }, (_, k) => `<em style="--k:${k}">★</em>`).join('')}<i>${'★'.repeat(3 - n)}</i></span>`;

// a round dial that empties as the time runs out (the offer's countdown): its html, and setting it (seconds left, share left 0-1, nearly out)
const RING_LENGTH = 276.5;
const knobHtml = (name = '') => `<div class="knob ${name}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="val" cx="50" cy="50" r="44"/></svg><b></b></div>`;
const setKnob = (el, seconds, share, low) => {
  if (!el) return;
  const text = seconds > 0 ? (seconds > 99 ? clock(seconds) : String(Math.ceil(seconds))) : '0', k = Math.max(0, Math.min(1, share)).toFixed(3), label = el.lastElementChild;
  if (label.textContent !== text) { label.textContent = text; el.classList.toggle('long', text.length > 2); el.classList.toggle('low', low); }
  if (el.dataset.k !== k) {
    el.dataset.k = k;
    const ring = el.querySelector('.val');
    ring.style.strokeDashoffset = (RING_LENGTH * (1 - k)).toFixed(1);
    ring.style.opacity = k > 0.004 ? 1 : 0;
  }
};

// The delivery app on a phone at the bottom right while you play (no brand name, only the status line; was "Hẻm Express", hẻm being Saigon's
// alleys). It peeks up with one line of status and slides up when something needs you: an order coming in (a ring,
// a 15 s timer, Accept or Skip), the rating after a hand-over, the shift's sum when you go offline. O opens or tucks it, Shift+O or the Go offline button goes offline;
// Enter is the green button, Backspace the other. Going online starts orders coming; each brings a customer's name and
// note, sometimes a tag (rush, big tipper, fragile). On-time deliveries in a row build a streak that adds to the tip, and
// a bar fills toward the day's goal. The panel at the top keeps the arrow, the distance and the time while you ride.
export function buildDelivery({ scene, camera, player, start, nav }) {
  const group = new THREE.Group();
  const pick = beacon(0xffa640), drop = beacon(0xd9f25a);
  group.add(pick, drop);
  scene.add(group);

  // ---- the order panel at the top (arrow, what, where, how far, how long) and a note for "slow down" ----
  const panel = document.createElement('div');
  panel.id = 'order';
  panel.className = 'glass';
  panel.innerHTML = '<svg class="arrow" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 L32 32 L20 25 L8 32 Z"/></svg>'
    + '<div class="what"><b class="dist"></b><span></span></div><div class="nums"><span class="time"></span></div>';
  const toast = document.createElement('div');
  toast.id = 'order-toast';
  // ---- the phone ----
  const phone = document.createElement('div');
  phone.id = 'phone';
  phone.innerHTML = `<div class="bezel"><div class="status"><span class="clock"></span><i class="notch"></i><span class="sig"><i></i><i></i><i></i><i></i></span></div>
    <header>
      <button class="dispatch" aria-controls="delivery-screen" aria-expanded="false">
        <span class="brand"><small class="line"></small></span>
        <span class="countdown"></span><svg class="expand" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 13l6-6 6 6"/></svg>
      </button>
      <div class="target"><span>Shift goal</span><span class="today"></span><span class="goal"></span></div>
      <div class="goalpill" role="progressbar" aria-label="Shift earnings" aria-valuemin="0" aria-valuemax="100"><div class="pill"><i class="fill"></i></div></div>
      <button class="start" data-act="online" title="Start delivering food (O)">Start delivery<kbd>O</kbd><svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 9h15m-6-6 6 6-6 6"/></svg></button>
      <button class="stop" data-act="offline" title="Go offline (Shift + O)"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 1.8v5.6"/><path d="M4.6 4.2a5 5 0 1 0 6.8 0"/></svg>Go offline<kbd>Shift O</kbd></button>
    </header>
    <main id="delivery-screen" class="screen"></main><i class="glare" aria-hidden="true"></i></div>
    <canvas class="cradle" aria-hidden="true"></canvas>`;
  // the marker over the stop: it sits on the stop while it is on screen, and on the edge of the screen pointing to it
  // when it is not (or behind you); a pop of the pay or "picked up" in the upper middle; a glow round the screen's edge
  const mark = document.createElement('div');
  mark.id = 'waypoint';
  mark.innerHTML = '<i class="edge"></i><span class="pin"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"></svg></span><span class="lbl"><small></small><b></b></span>';
  const popEl = document.createElement('div');
  popEl.id = 'paypop';
  const glow = document.createElement('div');
  glow.id = 'edgeglow';
  document.body.append(panel, toast, phone, mark, popEl, glow);
  const ICONS = { pick: '<path d="M5 8h14l1.4 11a1.6 1.6 0 0 1-1.6 1.8H5.2A1.6 1.6 0 0 1 3.6 19L5 8ZM8.5 11V6.5a3.5 3.5 0 0 1 7 0V11"/>', drop: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>' };
  const pop = (html, kind) => { popEl.innerHTML = html; popEl.className = ''; void popEl.offsetWidth; popEl.className = 'show ' + kind; };
  // ---- money coming in: the sum counts up in the pop and on the phone, coins fly from the pop to the phone's earnings line, and that line
  // and its bar then climb to the new total ----
  let shown = 0, tally = null;   // shown: the earnings the phone shows; tally: { pay, t, from } while a payment counts up
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cashIn = (pay, late) => {
    tally = { pay, from: shown, t: 0 };
    if (calm.matches) return;
    setTimeout(() => {   // once the phone is up, so the coins know where to land
      const a = popEl.getBoundingClientRect(), b = phone.querySelector('.today').getBoundingClientRect();
      if (!b.width) return;
      const x0 = a.left + a.width / 2, y0 = a.top + a.height * 0.7, dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
      for (let k = 0; k < (late ? 3 : 9); k++) {
        const c = document.createElement('i');
        c.className = 'coin'; c.textContent = '₫';
        c.style.left = x0 + 'px'; c.style.top = y0 + 'px';
        document.body.append(c);
        const sx = (Math.random() - 0.5) * 150, sy = -30 - Math.random() * 60;
        c.animate([
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
          { transform: `translate(calc(-50% + ${sx}px),calc(-50% + ${sy}px)) scale(1) rotateY(180deg)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.5)' },
          { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.55) rotateY(720deg)`, opacity: 0.9 },
        ], { duration: 820, delay: k * 45, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both' }).onfinish = () => c.remove();
      }
    }, 260);
  };
  const count = (dt) => {
    if (!tally) return;
    tally.t += dt;
    const ease = (u) => { const k = Math.min(1, Math.max(0, u)); return 1 - (1 - k) ** 3; };
    const a = calm.matches ? 1 : ease(tally.t / 0.75), b = calm.matches ? 1 : ease((tally.t - 0.95) / 0.8);
    for (const el of document.querySelectorAll('.tally')) el.textContent = '+' + money(Math.round(tally.pay * a / 1000) * 1000);
    const line = phone.querySelector('.today');
    line.classList.toggle('landing', b > 0 && b < 1);
    shown = tally.from + tally.pay * b;
    line.textContent = money(Math.round(shown / 1000) * 1000);
    phone.querySelector('.goalpill .fill').style.setProperty('--w', Math.min(100, shown / GOAL * 100).toFixed(1) + '%');
    if (b >= 1) { shown = tally.from + tally.pay; tally = null; }
  };
  const flash = (kind) => { glow.className = ''; void glow.offsetWidth; glow.className = 'show ' + kind; };
  const v3 = new THREE.Vector3();
  const placeMark = (T, kindName, togo) => {
    v3.set(T.x, T.y + 3.4, T.z).project(camera);
    const W = innerWidth, H = innerHeight, behind = v3.z > 1;
    let x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H;
    if (behind) { x = W - x; y = H - y; }
    // the box it may sit in: clear of the top panel, the phone and the dock
    const L = 46, R = W - 46, Tp = 168, B = H - (coach.classList.contains('on') ? 172 : 130);   // above the first-ride guide while it shows
    let on = !behind && x > L && x < R && y > Tp && y < B;
    let ang = 0;
    if (!on) {   // pin it to the edge of that box, on the line from its middle toward the stop (behind you: at the bottom)
      const cx = W / 2, cy = (Tp + B) / 2, dx = x - cx;
      let dy = y - cy;
      if (behind) dy = Math.abs(dy) + 1;
      const k = Math.min((R - cx) / Math.abs(dx || 1e-6), (B - cy) / Math.abs(dy || 1e-6));
      x = cx + dx * k; y = cy + dy * k;
      ang = Math.atan2(dy, dx);
    }
    // Keep the pin and its direction arrow outside the raised handset.
    let right = W;
    if (x > W - 460) {
      const rect = phone.getBoundingClientRect();
      if (y > rect.top - 48 && y < rect.bottom + 48) {
        right = rect.left - 18;
        if (x > right - 40) {
          if (right > 182) {
            x = right - 40;
            if (on) ang = 0;
          } else {
            x = Math.min(x, W - 46);
            y = Math.max(Tp, rect.top - 52);
            if (on) ang = Math.PI/2;
            right = W;
          }
          on = false;
        }
      }
    }
    mark.classList.toggle('inward', x > right - 118 && x >= 118);
    mark.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
    mark.classList.toggle('off', !on);
    mark.style.setProperty('--ang', ang + 'rad');
    if (mark.dataset.kind !== kindName) { mark.dataset.kind = kindName; mark.querySelector('.ico').innerHTML = ICONS[kindName]; mark.querySelector('small').textContent = kindName === 'pick' ? 'Pick up' : 'Drop off'; }
    mark.querySelector('b').textContent = togo < 1000 ? Math.round(togo) + ' m' : (togo / 1000).toFixed(1) + ' km';
    mark.classList.toggle('near', togo < 14);
  };
  const $ = (q, el = panel) => el.querySelector(q);
  const arrow = $('.arrow'), where = $('.what span'), dist = $('.dist'), time = $('.time');
  const screen = $('.screen', phone), today = $('.today', phone), line = $('.line', phone);
  const countdown = $('.countdown', phone);
  const clockEl = $('.clock', phone);

  // phase: 'off' (offline), 'wait' (online, an order is on its way), 'offer' (take it or skip it), 'pickup', 'drop', 'rated'
  let on = false, phase = 'off', stage = 'pickup', order = null, offer = null, left = 0, limit = 1, wait = 0, offerT = 0;
  let lastTick = 0, earned = 0, done = 0, starSum = 0, streak = 0, best = 0, pays = [], goalHit = false, lastPick = -1, toastT = 0, crashes = 0, rated = null, summary = null;
  let way = null, wayT = 0, crossed = false;   // the way by road to the stop you are going to; seconds since it was found
  let leg = {};                                  // the stretch being ridden: its full length and how much of it is done
  let raised = false, raisedT = 0;               // the phone up (open) or tucked; raisedT: seconds until it tucks itself
  const plan = (w, T) => { way = nav?.route(w.x, w.z, T.x, T.z, w.y, T.y) ?? null; wayT = 0; };
  const say = (html, seconds = 2.6) => { toast.innerHTML = html; toast.classList.add('show'); toastT = seconds; };
  // on the bike the phone sits in its handlebar mount and rides with the bike (phonemount.js)
  const mount = mountMotion(phone, player, scene);
  const raise = (up, seconds = 0) => {
    if (up && !raised) sfx('swoosh');
    const toggle = phone.querySelector('.dispatch');
    toggle.setAttribute('aria-expanded', String(up));
    if (!up && phone.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    raised = up;
    raisedT = seconds;
    phone.classList.toggle('up', up);
    document.body.classList.toggle('phone-up', up);
  };

  // ---- an order: a food place on your bank, a drop-off, both on the street, with its pay and time worked out ----
  const makeOffer = () => {
    const w = player.where();
    for (let tries = 0; tries < 20; tries++) {
      const all = PICKUPS.map((_, k) => k).filter((k) => k !== lastPick);
      const far = (k) => Math.hypot(PICKUPS[k].at[0] - w.x, PICKUPS[k].at[1] - w.z);
      const bank = !PICKUPS[all.reduce((a, k) => (far(k) < far(a) ? k : a))].d1;
      const close = all.filter((k) => !PICKUPS[k].d1 === bank);
      const pool = close.length ? close : all;
      // a first order is an easy one: the nearest food place and a short ride on the same bank (it could be the Hilton, 1.9 km over the bridge)
      const first = !coached && done === 0 && tries < 4;
      const lead = (k) => far(k) + ((PICKUPS[k].at[0] - w.x) * Math.sin(w.ry) + (PICKUPS[k].at[1] - w.z) * Math.cos(w.ry) < 12 ? 150 : 0);   // ahead of you rather than behind
      const i = first ? [...pool].sort((a, b) => lead(a) - lead(b))[tries % pool.length] : pickOne(pool), p = PICKUPS[i];
      // about one order in three (never two in a row) goes over the bridge to the other bank
      const over = nav && !first && !crossed && Math.random() < 0.34;
      let drops = DROPS.filter((d) => (over ? !d.d1 !== !p.d1 : !d.d1 === !p.d1 && (() => { const k = Math.hypot(d.at[0] - p.at[0], d.at[1] - p.at[1]); return k > 120 && k < 560; })()));
      // over the bridge: only the two drop-offs nearest by road, so a crossing stays about two to three minutes
      // (Pier 3 and the Bạch Đằng landing, far down the waterfront, were taking about five)
      if (over && drops.length > 2) {
        drops = drops.map((d) => [d, wayLength(nav.route(p.at[0], p.at[1], d.at[0], d.at[1])) || Infinity])
          .sort((a, b) => a[1] - b[1]).slice(0, 2).map(([d]) => d);
      }
      if (first) { const plain = drops.filter((d) => !d.stop || d.easy); if (plain.length) drops = plain; }   // handed over at the kerb, not in among trees
      const d = first ? drops.sort((a, b) => Math.hypot(a.at[0] - p.at[0], a.at[1] - p.at[1]) - Math.hypot(b.at[0] - p.at[0], b.at[1] - p.at[1]))[0] : pickOne(drops);
      // no street within reach and no tested spot: no order there, rather than a ring inside the place itself
      const stop = (o) => { const s = o.stop ?? nav?.kerb(...o.at); return s ? player.spotNear(...s) : null; };
      const P = d && stop(p), D = d && stop(d);
      if (!P || !D) continue;
      const leg = (a, b) => wayLength(nav?.route(a.x, a.z, b.x, b.z, a.y, b.y)) || Math.hypot(b.x - a.x, b.z - a.z) * 1.35;
      const there = leg(w, P), onward = leg(P, D);
      const tag = Math.random() < 0.35 ? pickOne(TAGS) : null;
      const base = Math.round((12000 + Math.round(onward / 50) * 1000) * (tag?.pay ?? 1) / 1000) * 1000;
      return { i, p, d, P, D, there, length: onward, over: !d.d1 !== !p.d1, tag, base, top: base + 15000 + (tag?.tip ?? 0),
        limit: Math.round((25 + (there + onward) / 9) * (tag?.time ?? 1) * (first ? 1.7 : 1)), who: pickOne(CUSTOMERS), note: pickOne(NOTES) };
    }
    return null;
  };
  const ring = () => {
    offer = makeOffer();
    if (!offer) { wait = 2; return; }
    phase = 'offer';
    offerT = OFFER_TIME;
    sfx('ring');
    mount.buzz();
    raise(true);
    paint();
  };
  const accept = () => {
    if (phase !== 'offer' || !offer) return false;
    order = offer; offer = null;
    lastPick = order.i;
    crossed = order.over;
    limit = left = order.limit;
    crashes = 0;
    plan(player.where(), order.P);
    player.customer(null);
    phase = stage = 'pickup';
    pick.position.set(order.P.x, order.P.y, order.P.z);
    pick.visible = true;
    drop.visible = false;
    player.cargo = false;
    sfx('accept');
    raise(false);
    paint();
    return true;
  };
  const skip = () => { if (phase !== 'offer') return; sfx('skip'); offer = null; phase = 'wait'; wait = 3; streak = 0; raise(false); paint(); };
  const cancel = () => {
    if (phase !== 'pickup' && phase !== 'drop') return;
    sfx('skip');
    pick.visible = drop.visible = false; player.cargo = false; player.customer(null); way = null; order = null;
    streak = 0; phase = 'wait'; wait = 4; raise(false); paint();
  };

  // ---- the first-ride guide: like the key prompts in driving games, one short step at a time at the bottom middle, each
  // gone as soon as you do it, shown until the first order is delivered and then never again (remembered in the browser) ----
  const COACH_KEY = 'district1.coached';
  let coached = (() => { try { return localStorage.getItem(COACH_KEY) === '1'; } catch { return false; } })();
  const coach = document.createElement('div');
  coach.id = 'coach';
  coach.innerHTML = '<span class="keys"></span><span class="say"><b></b><small></small></span><button class="skip" title="Hide the guide">Skip guide</button>';
  document.body.append(coach);
  coach.querySelector('.skip').onclick = () => finishCoach();
  const finishCoach = () => { coached = true; coach.classList.remove('on'); try { localStorage.setItem(COACH_KEY, '1'); } catch { /* ignore */ } };
  let coachNow = '', moved = 0, shownAt = 0, jumpAt = 0;
  const key = (k) => `<kbd>${k}</kbd>`;
  const STEPS = {
    walk: [key('B'), 'Press B to get on the bike', 'W A S D to walk · Space to jump · Esc to leave the game'],
    ride: [key('W') + key('A') + key('D'), 'Hold W to ride, A and D to steer', 'Shift goes faster · S brakes'],
    jump: ['<kbd class="space">Space</kbd>', 'Press the Space bar to jump', 'the faster you ride, the higher you jump'],
    start: [key('O'), 'Press O to start delivering food', 'or click Start delivery on the phone'],
    wait: ['<i class="dots"><i></i><i></i><i></i></i>', 'Looking for an order…', 'one comes in a few seconds'],
    offer: [key('Enter'), 'Press Enter to take the order', 'Backspace skips it'],
    pickup: ['<i class="pin pick"></i>', 'Ride to the orange marker', 'slow down inside the ring to pick up the food'],
    drop: ['<i class="pin drop"></i>', 'Now ride to the green marker', 'slow down inside the ring to hand it over'],
  };
  function coachStep(dt) {
    let want = '';
    if (!coached && player.active && !document.getElementById('loading')) {
      if (!player.riding) want = 'walk';
      else if (!on) { shownAt ||= performance.now(); if (player.kmh > 6) moved += dt; want = moved < 2.5 && performance.now() - shownAt < 8000 ? 'ride' : 'start';   // on to the jump after a short ride, or 8 s anyway (real seconds)
        if (want === 'start' && !player.hops) { jumpAt ||= performance.now(); if (performance.now() - jumpAt < 10000) want = 'jump'; } }   // on to O after the first jump, or 10 s anyway
      else if (phase === 'wait') want = done ? '' : 'wait';
      else if (phase === 'offer') want = 'offer';
      else if (phase === 'pickup' || phase === 'drop') want = stage;
    }
    if (want === coachNow) return;
    coachNow = want;
    coach.classList.toggle('on', !!want);
    if (!want) return;
    const [k, line1, line2] = STEPS[want];
    coach.querySelector('.keys').innerHTML = k;
    coach.querySelector('.say b').textContent = line1;
    coach.querySelector('.say small').textContent = line2;
    coach.classList.remove('pop'); void coach.offsetWidth; coach.classList.add('pop');
  }

  // ---- online and offline ----
  const begin = () => {
    if (on) return;
    start();   // main.js: on the bike, in the game
    if (!player.riding) return; // A pedestrian on the floating dock must return to shore first.
    on = true;
    earned = done = starSum = streak = best = shown = 0; tally = null;
    pays = [];
    goalHit = false; summary = null;
    phase = 'wait';
    wait = 1.6;
    document.body.classList.add('delivering');
    player.delivering = true;   // the dog sits sideways on a shift (player.js)
    sfx('online');
    raise(false);
    paint();
  };
  const end = () => {
    if (!on) return;
    on = false;
    pick.visible = drop.visible = false;
    player.cargo = false;
    player.customer(null);
    way = null; order = offer = null;
    document.body.classList.remove('delivering');
    player.delivering = false;
    sfx('offline');
    phase = 'off';
    summary = done ? { done, earned, stars: starSum / done, best, pays: pays.slice(-5) } : null;
    raise(!!summary, summary ? 5 : 0);
    paint();
  };

  // ---- what the phone shows: drawn again when the phase changes; the live numbers are set every frame in tick() ----
  const stopIcon = kind => `<svg class="stop-icon ${kind}" aria-hidden="true" viewBox="0 0 24 24">${ICONS[kind]}</svg>`;
  const route = (o) => `<ol class="route"><li>${stopIcon("pick")}<span><small>Pick up · ${km(o.there)}</small><b>${o.p.from}</b></span></li><li>${stopIcon("drop")}<span><small>Drop off · ${km(o.length)}${o.over ? ' · over the river' : ''}</small><b>${o.d.to}</b></span></li></ol>`;
  const quit = '<button class="quiet" data-act="offline" title="Go offline (Shift + O)">Go offline</button>';
  // the title line; the part after the dot shows only while the phone is tucked (open, the screen has the big numbers)
  let titled = '';
  const title = (main, rest = '') => { const k = main + rest; if (k === titled) return; titled = k; line.replaceChildren(main, Object.assign(document.createElement('span'), { className: 'rest', textContent: rest })); };
  const paint = () => {
    phone.dataset.phase = phase;
    countdown.textContent = phase === 'offer' ? OFFER_TIME + 's' : '';
    document.body.classList.toggle('on-job', phase === 'pickup' || phase === 'drop');
    lastTick = 0;   // the top panel shows only on the way
    phone.classList.toggle('online', on);
    today.textContent = money(Math.round(shown / 1000) * 1000);
    phone.querySelector('.goal').textContent = '/ ' + money(GOAL);
    const share = Math.min(100, shown / GOAL * 100), pill = phone.querySelector('.goalpill');
    pill.setAttribute('aria-valuenow', Math.round(share));
    pill.querySelector('.fill').style.setProperty('--w', share.toFixed(1) + '%');
    let html = '';
    if (phase === 'off') {
      html = summary
        ? `<div class="sheet"><div class="card"><small>Shift earnings</small><b>${money(earned)}</b>
            <div class="figs"><span><b>${done}</b>${done === 1 ? 'order' : 'orders'}</span>
            <span><b>${starsHtml(Math.round(starSum / done))}</b>rating</span></div>
            <div class="cols" aria-hidden="true"${summary.pays.length < 2 ? ' hidden' : ''}>${summary.pays.map((pay, i, all) => {   // the last five orders as columns, the best one brighter
          const most = Math.max(...all);
          return `<span class="${pay === most ? 'top' : ''}" style="--h:${Math.round(30 + 58 * (pay / most) ** 1.6)}px;animation-delay:${i * 90}ms"><em>${Math.round(pay / 1000)}k</em></span>`;
        }).join('')}</div></div>`
        : `<div class="sheet"><ol class="route"><li>${stopIcon("pick")}<span><b>Pick up at the orange ring</b><small>Slow to 30 km/h or less inside the ring.</small></span></li>`
          + `<li>${stopIcon("drop")}<span><b>Deliver to the green ring</b><small>Finish on time to build a tip streak.</small></span></li></ol>`;
      html += '<button class="go" data-act="online">' + (summary ? 'Start new shift' : 'Start delivery') + '</button></div>';
      title(summary ? 'Shift complete' : 'Food delivery');
    } else if (phase === 'wait') {
      html = '<div class="radar"><i></i><i></i><i></i><b></b></div><div class="find"><b>Looking for orders near you</b><small>Keep riding, the phone opens when one comes in.</small></div>'
        + `<div class="foot">${quit}</div>`;   // tucked, the same button sits in the header
      title('Finding orders');
    } else if (phase === 'offer') {
      // like the real offer cards: the dish, a two-stop route, the fare, a quiet Skip and a wide Accept that counts down inside itself
      const o = offer;
      html = `<div class="pay"><div><b>${money(o.top)}</b><small>up to · ${clock(o.limit)} to deliver</small></div>${knobHtml('offer-left')}</div>`
        + `<div class="sheet offer"><b class="food">${o.p.food}</b>${o.tag ? `<p class="extra"><b>${o.tag.label}</b>${o.tag.note}</p>` : ''}`
        + route(o)
        + '<div class="two"><button class="ghost" data-act="skip">Skip</button><button class="go accept" data-act="accept"><span>Accept</span></button></div></div>';
      title('New order');
    } else if (phase === 'pickup' || phase === 'drop') {
      const o = order, two = phase === 'drop';
      title(two ? 'Deliver' : 'Pick up');
      // one big thing (how far), the time beside it, one line that fills along the whole order; then where, who, and two quiet buttons
      html = `<div class="trip"><div class="nums"><b class="far"></b><span class="left"></span></div>`
        + `<div class="track" role="progressbar" aria-label="Order progress" aria-valuemin="0" aria-valuemax="100"><i class="run"></i><span class="at shop${two ? ' done' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.pick}</svg></span><span class="at home"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.drop}</svg></span></div></div>`
        + `<div class="sheet"><div class="job"><small>${o.p.food} ${two ? 'to' : 'from'}</small><b>${two ? o.d.to : o.p.from}</b></div>`
        + `<div class="who"><span class="av">${o.who.split(' ').pop()[0]}</span><span><b>${o.who}</b><em>${o.note}</em></span></div>`
        + (o.tag ? `<p class="extra"><b>${o.tag.label}</b>${o.tag.note}</p>` : '')
        + `<div class="foot">${quit}<button class="quiet cancel" data-act="cancel" title="Cancel this order (Backspace with the phone open)">Cancel order</button></div></div>`;
    } else if (phase === 'rated') {
      const r = rated;
      html = `<div class="sheet"><div class="rated">${starsLive(r.stars)}<b class="cash tally">+${money(tally ? 0 : r.pay)}</b>`
        + `${r.bonus ? `<span class="bonus">incl. ${money(r.bonus)} streak bonus</span>` : ''}${r.streak > 1 ? `<span class="streak">Streak ×${r.streak}</span>` : ''}</div>`
        + `<div class="who"><span class="av">${r.who.split(' ').pop()[0]}</span><span><b>${r.who}</b><em>${r.thanks}</em></span></div></div>`;
      title(r.late ? 'Delivered late' : 'Delivered', ` · +${money(r.pay)}`);
    }
    screen.innerHTML = html;
    phone.classList.toggle('goal-hit', goalHit);
  };
  phone.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) sfx('tap');
    if (act === 'online') begin();
    else if (act === 'offline') end();
    else if (act === 'accept') accept();
    else if (act === 'skip') skip();
    else if (act === 'cancel') cancel();
    else if (e.target.closest('header,.status')) raise(!raised);
  });
  addEventListener('keydown', (e) => {
    if (!player.active || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('picking')) return;
    // O: offline, it starts the shift at once (the one key to start playing); otherwise it shows or hides the phone
    if (e.key === 'Enter' && e.target.closest?.('#phone button')) return;
    if (e.code === 'KeyO' && e.shiftKey) { if (!on) return; sfx('tap'); end(); }   // Shift+O: go offline from anywhere, no need to open the phone
    else if (e.code === 'KeyO') { sfx('tap'); if (!on) begin(); else raise(!raised); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (phase === 'offer') accept();
      else if (phase === 'off' && raised) begin();
      else return;
    } else if (e.code === 'Backspace') {
      if (phase === 'offer') skip();
      else if (raised && phase === 'wait') end();
      else if (raised && (phase === 'pickup' || phase === 'drop')) cancel();
      else return;
    } else return;
    e.preventDefault();
  });
  paint();

  const fwd = new THREE.Vector3();
  return {
    get on() { return on; },
    // for tests
    state: () => ({ phase, stage: phase === 'pickup' || phase === 'drop' ? stage : phase, wait, left, limit, done, earned, streak, offerT, raised, tag: (offer ?? order)?.tag?.id ?? null,
      P: order?.P ?? offer?.P, D: order?.D ?? offer?.D, to: (order ?? offer)?.d.to, way: way?.length ?? 0, wayLength: Math.round(wayLength(way)) }),
    begin, end, accept, skip, cancel, raise,
    update(dt, t) {
      document.body.classList.toggle('in-play', player.active);
      mount.update(dt, raised);
      if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('show');
      if (raisedT > 0 && (raisedT -= dt) <= 0) raise(false);
      // the round map while you play, turned to the camera, with the way and the stop when delivering
      let path = null;
      if (player.active) {
        const w = player.where();
        camera.getWorldDirection(fwd);
        const T = on && order && (phase === 'pickup' || phase === 'drop') ? (stage === 'pickup' ? order.P : order.D) : null;
        if (T && way) {
          const a = along(way, w.x, w.z);
          wayT += dt;
          if (a.off > 25 && wayT > 2) plan(w, T);   // off the way by more than 25 m: find a new one (at most every 2 s)
          path = a;
        }
        nav?.draw(t, w.x, w.z, w.ry, Math.atan2(fwd.x, fwd.z), path?.rest ?? null, T ? [T.x, T.z] : null, stage === 'pickup' ? '#ffa640' : '#d9f25a');
        const now = new Date();
        clockEl.textContent = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
      }
      coachStep(dt);
      count(dt);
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
      if (phase === 'wait') { if ((wait -= dt) <= 0) ring(); return; }
      if (phase === 'rated') { if ((wait -= dt) <= 0) { phase = 'wait'; wait = 2.5 + Math.random() * 3; paint(); } return; }
      if (phase === 'offer') {
        offerT -= dt;
        const k = Math.max(0, offerT / OFFER_TIME), btn = $('.accept', phone);
        if (btn) btn.style.setProperty('--k', k.toFixed(3));   // the Accept button empties as the time runs out
        const sec = Math.ceil(offerT);
        setKnob($('.offer-left', phone), offerT, k, offerT <= 5);
        if (countdown.textContent !== sec + "s") countdown.textContent = Math.max(0, sec) + 's';
        if (sec !== lastTick && sec <= 5 && sec > 0) { lastTick = sec; sfx('tick', sec <= 3 ? 1 : 0); }
        if (offerT <= 0) skip();
        return;
      }
      if (player.down && order?.tag?.id === 'fragile' && !crashes) { crashes = 1; say('<small>Fragile</small><b>The soup spilled</b><span>no fragile bonus on this one</span>', 2.4); }
      left -= dt;
      { const sec = Math.ceil(left); if (sec !== lastTick && sec <= 10 && sec > 0) { lastTick = sec; sfx('tick', sec <= 3 ? 1 : 0); } }
      const w = me, T = stage === 'pickup' ? order.P : order.D;
      const dx = T.x - w.x, dz = T.z - w.z, d = Math.hypot(dx, dz);
      const there = d < REACH && Math.abs(w.y - T.y) < 3;
      if (there && player.kmh <= SLOW) {
        if (stage === 'pickup') {
          phase = stage = 'drop';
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
          sfx('pickup');
          flash('pick');
          pop(`<small>Picked up</small><b>${order.p.food}</b>`, 'pick');
          paint();
        } else {
          const share = left / limit, late = left <= 0;
          const stars = late ? 0 : share >= 0.4 ? 3 : share >= 0.15 ? 2 : 1;
          streak = stars >= 2 ? streak + 1 : 0;
          best = Math.max(best, streak);
          const fragileLost = order.tag?.id === 'fragile' && crashes;
          const base = fragileLost ? Math.round(order.base / 1.25 / 1000) * 1000 : order.base;
          const bonus = streak > 1 ? Math.min(5, streak - 1) * 2000 : 0;
          const pay = late ? Math.round(base / 2000) * 1000 : base + stars * 5000 + (order.tag?.tip ?? 0) + bonus;
          earned += pay;
          pays.push(pay);
          done++;
          starSum += Math.max(1, stars);
          if (!player.guest) player.cargo = false;   // with a customer there, the box goes when it is handed over (player.js)
          drop.visible = false;
          way = null;
          const g = player.guest;
          if (g) {   // the customer takes the box, walks off toward the door (or away from the bike) and fades
            const [hx, hz] = order.d.at;
            let ex = hx - g[0], ez = hz - g[2];
            if (Math.hypot(ex, ez) < 2) { ex = g[0] - w.x; ez = g[2] - w.z; }
            const el = Math.hypot(ex, ez) || 1;
            player.customerLeave(g[0] + (ex / el) * 4, g[2] + (ez / el) * 4);
          }
          if (!coached) finishCoach();   // the first order is done: the guide has done its job
          rated = { stars, pay, late, bonus: late ? 0 : bonus, streak, who: order.who, thanks: pickOne(THANKS[stars]) };
          order = null;
          phase = 'rated';
          wait = 4.5;
          if (late) sfx('late');
          else { sfx('cash'); for (let k = 0; k < stars; k++) setTimeout(() => sfx('star', k), 380 + k * 170); if (streak > 1) setTimeout(() => sfx('streak'), 420 + stars * 170); }
          flash(late ? 'late' : 'drop');
          pop(`${starsLive(stars)}<b class="tally">+${money(0)}</b>${streak > 1 && !late ? `<small>Streak ×${streak}</small>` : ''}`, late ? 'late' : 'drop');
          if (!goalHit && earned >= GOAL) { goalHit = true; setTimeout(() => sfx('goal'), 1100); say(`<small>Goal reached</small><b>${money(GOAL)} today</b><span>keep riding for more</span>`, 3.4); }
          raise(true, 4.2);
          if (tally) shown = tally.from + tally.pay;
          cashIn(pay, late);
          paint();
          return;
        }
      } else if (there) { if (toastT <= 0) sfx('nope'); say('<small>Too fast</small><b>Slow down</b><span>under 30 km/h to stop here</span>', 0.6); }
      if (!order) return;
      // the panel: what, where, how far, how long; the arrow turns, as seen from the camera, to a point about 30 m on
      // along the way by road (straight to the stop once it is close, or if there is no way)
      const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      const close = !path || d < 40;
      const ax = close ? dx : path.aim[0] - w.x, az = close ? dz : path.aim[1] - w.z;
      const ang = Math.atan2(-ax * fz + az * fx, ax * fx + az * fz);
      const togo = close ? d : path.left;
      arrow.style.transform = `rotate(${ang}rad)`;
      { const place = stage === 'pickup' ? order.p.from : order.d.to; where.textContent = place[0].toUpperCase() + place.slice(1); }
      dist.textContent = togo < 1000 ? Math.round(togo) + ' m' : (togo / 1000).toFixed(1) + ' km';
      time.textContent = left > 0 ? clock(left) : 'late';
      panel.classList.toggle('hurry', left < 15);
      placeMark(T, stage === 'pickup' ? 'pick' : 'drop', togo);
      // the phone's big numbers, and the order line: the first half is the way to the food, the second the way to the customer
      if (leg.stage !== stage || leg.order !== order) leg = { stage, order, full: Math.max(togo, 1), k: 0 };
      if (togo > leg.full) { leg.full = togo; leg.k = 0; }   // the way was not known yet, or it got longer
      else if (togo > 0) leg.k = Math.max(leg.k, 1 - togo / leg.full);
      const far = $('.trip .far', phone);
      if (far) {
        const timeLeft = left > 0 ? clock(left) + ' left' : 'late', leftEl = $('.trip .left', phone), track = $('.track', phone), part = ((stage === 'pickup' ? 0 : 50) + leg.k * 50).toFixed(1);
        if (far.textContent !== km(togo)) far.textContent = km(togo);
        if (leftEl.textContent !== timeLeft) { leftEl.textContent = timeLeft; leftEl.classList.toggle('low', left < 15); }
        if (track.dataset.k !== part) { track.dataset.k = part; track.style.setProperty('--p', part + '%'); track.setAttribute('aria-valuenow', Math.round(part)); }
      }
      title(stage === 'pickup' ? 'Pick up' : 'Deliver', ` · ${km(togo)} · ${left > 0 ? clock(left) : 'late'}`);
    },
  };
}
