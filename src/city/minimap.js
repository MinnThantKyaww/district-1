// The mini-map while you play (round, top right under the buttons) and the way by road for deliveries.
// The map is drawn once from the map data (water, parks, buildings, roads and the Ba Son bridge) and turned so the way
// you face is up. The way: the roads from the map data joined where they share a point, plus the bridge deck and its
// District 1 ramps tied to the nearest road at each end; the shortest way (A*) from you to a stop, recomputed when you
// leave it. delivery.js asks for the way, aims its arrow along it and draws it here.
import { onMap, mapBounds } from './far.js';

const PX = 1.25;          // metres per pixel of the drawn map
const SHOW = 160;         // metres from you to the edge of the round map
const SIZE = 196;         // its size on screen, in CSS pixels
const SKIP = new Set(['steps', 'proposed']);
const FOOT = new Set(['footway', 'path', 'pedestrian', 'cycleway', 'track', 'bridleway', 'corridor']);
const MAJOR = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const AGAINST = 5;   // going the wrong way up a one-way carriageway counts five times its length (allowed, but only as a last resort)

// One-way streets come from OpenStreetMap's oneway and roundabout tags (`one: 1` on a road in bason.json, added by
// scripts/make-map.py; streets marked open to motorbikes both ways are left two-way). One way = the order of its points.

export function buildMinimap({ map, bridge }) {
  // ---- the way by road ----
  const xs = [], zs = [], links = [], key = new Map(), street = [];   // street[i]: a road for traffic passes node i
  const node = (x, z) => {
    const k = Math.round(x * 2) + ',' + Math.round(z * 2);
    let i = key.get(k);
    if (i === undefined) { i = xs.length; key.set(k, i); xs.push(x); zs.push(z); links.push([]); street.push(0); }
    return i;
  };
  // cost: footways count 1.8 times their length, so the way keeps to streets where it can; back: the cost from b to a
  const segs = [];   // the stretches a rider can be on: { a, b, cost, back, foot, deck, y }
  const join = (a, b, cost = 1, back = cost, on = null) => {
    if (a === b) return;
    if (on) segs.push({ a, b, cost, back, ...on });
    const d = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]);
    links[a].push(b, d * cost); links[b].push(a, d * back);
  };
  map.roads.forEach((r, ri) => {
    if (SKIP.has(r.kind)) return;
    let prev = -1;
    r.pts.forEach(([x, z], k) => {
      if (!onMap(x, z, 4)) { prev = -1; return; }
      const i = node(x, z);
      if (!FOOT.has(r.kind)) street[i] = 1;
      const cost = FOOT.has(r.kind) ? 1.8 : 1;
      if (prev >= 0) join(prev, i, cost, r.one ? cost * AGAINST : cost, { foot: FOOT.has(r.kind) });
      prev = i;
    });
  });
  // a quick lookup of nodes by 25 m cells
  const CELL = 25, cells = new Map();
  const cellOf = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  const file = (i) => { const c = cellOf(xs[i], zs[i]); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(i); };
  for (let i = 0; i < xs.length; i++) file(i);
  const nearest = (x, z, reach = 75, not = null, streets = false) => {
    let best = -1, bd = reach;
    const r = Math.ceil(reach / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      for (const i of cells.get((cx + a) + ',' + (cz + b)) ?? []) {
        if ((not && not.has(i)) || (streets && !street[i])) continue;
        const d = Math.hypot(xs[i] - x, zs[i] - z);
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  };
  // the bridge deck and its ramps, each tied at both ends to the nearest road that is not part of itself
  const decks = bridge ? [bridge.centre, ...(bridge.ramps ?? [])] : [];
  for (const line of decks) {
    if (!line?.length) continue;
    const own = new Set();
    let prev = -1;
    for (let k = 0; k < line.length; k += 2) {
      const p = line[k], i = node(p.x, p.z);
      own.add(i);
      if (prev >= 0) join(prev, i, 1, 1, { deck: true, y: p.y });
      prev = i;
    }
    const last = line.at(-1), li = node(last.x, last.z);
    own.add(li); join(prev, li, 1, 1, { deck: true, y: last.y });
    for (const i of own) file(i);
    for (const end of [line[0], last]) {
      const e = node(end.x, end.z), r = nearest(end.x, end.z, 60, own);
      if (r >= 0) join(e, r);
    }
  }

  // A* from (x, z) to (tx, tz): a list of [x, z] points, or null if there is no way within reach of a road
  // The way starts and ends at the nearest place ALONG a road, not at the nearest corner point of one: road points lie up to 50 m apart, so a
  // rider in mid-block was tied to some footpath's point beside the road and sent 950 m round for a stop 35 m ahead. Footways count 8 m
  // farther than streets, only the roads that hang together are used, and y tells the bridge deck from the road under it
  const group = new Int32Array(xs.length).fill(-1);
  let main = 0;
  { let most = 0;
    for (let s = 0, g = 0; s < xs.length; s++) if (group[s] < 0) {
      const stack = [s]; let size = 0; group[s] = g;
      while (stack.length) { const i = stack.pop(); size++; for (let k = 0; k < links[i].length; k += 2) if (group[links[i][k]] < 0) { group[links[i][k]] = g; stack.push(links[i][k]); } }
      if (size > most) { most = size; main = g; }
      g++;
    } }
  const snap = (x, z, y = 0, reach = 90) => {
    let best = null, bd = reach;
    for (const s of segs) {
      if (group[s.a] !== main || (s.deck ? Math.abs(s.y - y) > 4 : y > 6)) continue;
      const ax = xs[s.a], az = zs[s.a], dx = xs[s.b] - ax, dz = zs[s.b] - az, L = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), px = ax + dx * u, pz = az + dz * u;
      const d = Math.hypot(px - x, pz - z) + (s.foot ? 8 : 0);
      if (d < bd) { bd = d; best = { s, u, x: px, z: pz, len: Math.sqrt(L) }; }
    }
    return best;
  };
  const route = (x, z, tx, tz, y = 0, ty = 0) => {
    const S = snap(x, z, y), G = snap(tx, tz, ty);
    if (!S || !G) return null;
    const n = xs.length, cost = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    const heap = [], hv = [];
    const push = (i, f) => { heap.push(i); hv.push(f); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (hv[p] <= hv[c]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; [hv[p], hv[c]] = [hv[c], hv[p]]; c = p; } };
    const pop = () => {
      const top = heap[0], lh = heap.pop(), lv = hv.pop();
      if (heap.length) {
        heap[0] = lh; hv[0] = lv;
        let c = 0;
        for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && hv[l] < hv[m]) m = l; if (r < heap.length && hv[r] < hv[m]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; [hv[m], hv[c]] = [hv[c], hv[m]]; c = m; }
      }
      return top;
    };
    const guess = (i) => Math.hypot(xs[i] - G.x, zs[i] - G.z);
    const set = (i, c) => { if (c < cost[i]) { cost[i] = c; push(i, c + guess(i)); } };
    set(S.s.a, S.u * S.len * S.s.back); set(S.s.b, (1 - S.u) * S.len * S.s.cost);
    let end = -1, least = Infinity;   // the node before the last stretch, and the whole cost through it (-2: both ends lie on one stretch)
    if (S.s === G.s) { least = Math.abs(G.u - S.u) * S.len * (G.u >= S.u ? S.s.cost : S.s.back); end = -2; }
    while (heap.length) {
      if (hv[0] >= least) break;
      const i = pop();
      if (done[i]) continue;
      done[i] = 1;
      if (i === G.s.a && cost[i] + G.u * G.len * G.s.cost < least) { least = cost[i] + G.u * G.len * G.s.cost; end = i; }
      if (i === G.s.b && cost[i] + (1 - G.u) * G.len * G.s.back < least) { least = cost[i] + (1 - G.u) * G.len * G.s.back; end = i; }
      const L = links[i];
      for (let k = 0; k < L.length; k += 2) {
        const j = L[k], c = cost[i] + L[k + 1];
        if (c < cost[j]) { cost[j] = c; from[j] = i; push(j, c + guess(j)); }
      }
    }
    if (!Number.isFinite(least)) return null;
    const out = [[tx, tz], [G.x, G.z]];
    if (end >= 0) for (let i = end; i >= 0; i = from[i]) out.push([xs[i], zs[i]]);
    out.push([S.x, S.z], [x, z]);
    return out.reverse();
  };

  // ---- the drawn map ----
  const b = mapBounds() ?? { x0: -900, x1: 700, z0: -700, z1: 1500 };
  const W = Math.ceil((b.x1 - b.x0) / PX), H = Math.ceil((b.z1 - b.z0) / PX);
  const base = document.createElement('canvas');
  base.width = W; base.height = H;
  const g = base.getContext('2d');
  const X = (x) => (x - b.x0) / PX, Z = (z) => (z - b.z0) / PX;
  const shape = (pts, fill) => { if (pts.length < 3) return; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fillStyle = fill; g.fill(); };
  g.fillStyle = '#1d2a30'; g.fillRect(0, 0, W, H);
  for (const p of map.green) shape(p, '#26432f');
  shape(map.river, '#235d78');
  for (const p of map.water) shape(p, '#235d78');
  for (const p of map.buildings) shape(p, '#3d4752');
  g.lineCap = g.lineJoin = 'round';
  const width = { trunk: 14, primary: 12, secondary: 10, tertiary: 8, trunk_link: 8, primary_link: 8, secondary_link: 7, residential: 6, living_street: 5, service: 4, busway: 5, pedestrian: 4, footway: 2.4, path: 2.4, track: 3 };
  for (const r of map.roads) {
    if (SKIP.has(r.kind)) continue;
    g.beginPath();
    r.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.strokeStyle = r.kind === 'footway' || r.kind === 'path' ? '#7d8a86' : '#a3abb2';
    g.lineWidth = (width[r.kind] ?? 4) / PX;
    g.stroke();
  }
  for (const line of decks) {
    if (!line?.length) continue;
    g.beginPath();
    line.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))));
    g.strokeStyle = '#c9ced3'; g.lineWidth = (line === bridge.centre ? 20 : 9) / PX; g.stroke();
  }

  // ---- on screen ----
  const view = document.createElement('canvas');
  view.id = 'minimap';
  const dpr = Math.min(2, devicePixelRatio || 1);
  view.width = view.height = SIZE * dpr;
  document.body.appendChild(view);
  const v = view.getContext('2d');
  let next = 0;
  return {
    route,
    oneWays: map.roads.filter((r) => r.one).length,   // for tests
    // the nearest point on a street (a road for traffic) within reach of (x, z), as [x, z], or null:
    // delivery stops are put there, in front of the place, where the bike can always get to them
    kerb: (x, z, reach = 45) => { const i = nearest(x, z, reach, null, true); return i < 0 ? null : [xs[i], zs[i]]; },
    // draw the map around (x, z), turned so the camera's heading (yaw, radians, three.js y rotation) is up;
    // the way and the stop when there are some
    draw(now, x, z, facing, yaw, way, stop, color) {
      if (now < next && next - now < 1) return;   // (a clock that jumped back does not stop it)
      next = now + 1 / 15;   // fifteen times a second is plenty
      const s = SIZE * dpr, k = s / 2 / (SHOW / PX);   // screen pixels per map pixel
      v.save();
      v.clearRect(0, 0, s, s);
      v.beginPath(); v.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2); v.clip();
      v.fillStyle = '#1d2a30'; v.fillRect(0, 0, s, s);
      v.translate(s / 2, s / 2);
      v.rotate(Math.PI + yaw);   // the map's +z is down; turn it so where the camera looks is up
      v.scale(k, k);
      v.drawImage(base, -X(x), -Z(z));
      const P = (px, pz) => [X(px) - X(x), Z(pz) - Z(z)];
      if (way?.length > 1) {
        v.beginPath();
        way.forEach(([px, pz], i) => { const [a, c] = P(px, pz); i ? v.lineTo(a, c) : v.moveTo(a, c); });
        v.lineCap = v.lineJoin = 'round';
        v.strokeStyle = '#0b1216'; v.globalAlpha = 0.7; v.lineWidth = 9 / k; v.stroke();   // a dark edge so the line reads on any ground
        v.strokeStyle = color; v.globalAlpha = 1; v.lineWidth = 5 / k; v.stroke();
      }
      v.restore();
      // the stop: on the map, or a dot on the rim pointing to it
      if (stop) {
        const dx = stop[0] - x, dz = stop[1] - z, a = Math.PI + yaw;
        let sx = (dx * Math.cos(a) - dz * Math.sin(a)) / PX * k, sy = (dx * Math.sin(a) + dz * Math.cos(a)) / PX * k;
        const r = Math.hypot(sx, sy), lim = s / 2 - 9 * dpr;
        if (r > lim) { sx *= lim / r; sy *= lim / r; }
        const pulse = (now * 1.2) % 1;   // a ring that swells out from the stop and fades
        v.beginPath(); v.arc(s / 2 + sx, s / 2 + sy, (7 + pulse * 9) * dpr, 0, Math.PI * 2);
        v.globalAlpha = 1 - pulse; v.lineWidth = 2 * dpr; v.strokeStyle = color; v.stroke(); v.globalAlpha = 1;
        v.beginPath(); v.arc(s / 2 + sx, s / 2 + sy, 6.5 * dpr, 0, Math.PI * 2);
        v.fillStyle = color; v.fill(); v.lineWidth = 2 * dpr; v.strokeStyle = '#101820'; v.stroke();
      }
      // you: an arrow in the middle, turned by how you face against the camera
      v.save();
      v.translate(s / 2, s / 2);
      v.rotate(yaw - facing);
      v.beginPath(); v.moveTo(0, -9 * dpr); v.lineTo(6.5 * dpr, 7 * dpr); v.lineTo(0, 3.5 * dpr); v.lineTo(-6.5 * dpr, 7 * dpr); v.closePath();
      v.fillStyle = '#ffffff'; v.fill(); v.lineWidth = 1.5 * dpr; v.strokeStyle = '#101820'; v.stroke();
      v.restore();
      // a north mark on the rim
      const n = Math.PI + yaw;
      v.fillStyle = '#e6f45c'; v.font = `700 ${10 * dpr}px system-ui`; v.textAlign = 'center'; v.textBaseline = 'middle';
      v.fillText('N', s / 2 + Math.sin(n) * (s / 2 - 10 * dpr), s / 2 - Math.cos(n) * (s / 2 - 10 * dpr));
    },
  };
}
