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

// One-way carriageways. The map data has no one-way tags, but a divided road comes as two lines whose points run in the
// direction of travel: on 824 of the main-road pieces the line running the other way lies 5-35 m to the LEFT, as it must
// with traffic on the right (Vietnam), and on only 10 to the right. So a main-road piece with such a twin on its left is
// one-way in the order of its points. Returns a set of "road:piece" keys.
function oneWays(roads) {
  const segs = [], cells = new Map(), C = 40;
  roads.forEach((r, ri) => {
    if (!MAJOR.has(r.kind)) return;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], l = Math.hypot(bx - ax, bz - az);
      if (l < 0.5) continue;
      const s = { ri, i, dx: (bx - ax) / l, dz: (bz - az) / l, mx: (ax + bx) / 2, mz: (az + bz) / 2, l };
      segs.push(s);
      const k = Math.floor(s.mx / C) + ',' + Math.floor(s.mz / C);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(s);
    }
  });
  const out = new Set();
  for (const s of segs) {
    const cx = Math.floor(s.mx / C), cz = Math.floor(s.mz / C);
    find: for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of cells.get((cx + a) + ',' + (cz + b)) ?? []) {
      if (o.ri === s.ri || s.dx * o.dx + s.dz * o.dz > -0.9) continue;
      const ex = o.mx - s.mx, ez = o.mz - s.mz, left = ex * s.dz - ez * s.dx;   // (dz, -dx) points to the left of the way
      if (Math.abs(ex * s.dx + ez * s.dz) > s.l / 2 + 10 || left < 5 || left > 35) continue;
      out.add(s.ri + ':' + s.i);
      break find;
    }
  }
  return out;
}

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
  const join = (a, b, cost = 1, back = cost) => {
    if (a === b) return;
    const d = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]);
    links[a].push(b, d * cost); links[b].push(a, d * back);
  };
  const oneWay = oneWays(map.roads);
  map.roads.forEach((r, ri) => {
    if (SKIP.has(r.kind)) return;
    let prev = -1;
    r.pts.forEach(([x, z], k) => {
      if (!onMap(x, z, 4)) { prev = -1; return; }
      const i = node(x, z);
      if (!FOOT.has(r.kind)) street[i] = 1;
      const cost = FOOT.has(r.kind) ? 1.8 : 1;
      if (prev >= 0) join(prev, i, cost, oneWay.has(ri + ':' + (k - 1)) ? cost * AGAINST : cost);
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
      if (prev >= 0) join(prev, i);
      prev = i;
    }
    const last = line.at(-1), li = node(last.x, last.z);
    own.add(li); join(prev, li);
    for (const i of own) file(i);
    for (const end of [line[0], last]) {
      const e = node(end.x, end.z), r = nearest(end.x, end.z, 60, own);
      if (r >= 0) join(e, r);
    }
  }

  // A* from (x, z) to (tx, tz): a list of [x, z] points, or null if there is no way within reach of a road
  const route = (x, z, tx, tz) => {
    const s = nearest(x, z), g = nearest(tx, tz);
    if (s < 0 || g < 0) return null;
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
    cost[s] = 0;
    push(s, Math.hypot(xs[s] - xs[g], zs[s] - zs[g]));
    while (heap.length) {
      const i = pop();
      if (done[i]) continue;
      if (i === g) break;
      done[i] = 1;
      const L = links[i];
      for (let k = 0; k < L.length; k += 2) {
        const j = L[k], c = cost[i] + L[k + 1];
        if (c < cost[j]) { cost[j] = c; from[j] = i; push(j, c + Math.hypot(xs[j] - xs[g], zs[j] - zs[g])); }
      }
    }
    if (!Number.isFinite(cost[g])) return null;
    const out = [[tx, tz]];
    for (let i = g; i >= 0; i = from[i]) out.push([xs[i], zs[i]]);
    out.push([x, z]);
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
    oneWays: oneWay.size,   // for tests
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
