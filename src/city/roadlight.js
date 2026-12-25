// Street light at night on the mapped main roads: a warm pool on the carriageway every ~40 m and a small halo at lamp height.
// One instanced pair of meshes for the whole city (see glow.js), only visible after dark. Lamp positions are by rule, not surveyed.
import * as THREE from 'three';
import { lightPools } from './glow.js';
import { distToLine, walkLine, v3, cyl, rod, box, paint, merge, solid, instances } from './kit.js';
import { glowAtNight } from './paint.js';
import { ROAD } from './layout.js';
import { ROAD_WIDTH } from './far.js';
import { STREET_WAYS } from './streets.js';
import { marinaRoadHalf } from './marinaRoad.js';
import { merRoadClear } from './nexus.js';
import { merLawn } from './lemeridien.js';

const WIDE = { trunk: 20, primary: 19, secondary: 15, tertiary: 12, trunk_link: 12, primary_link: 11, secondary_link: 10, tertiary_link: 9, residential: 9, unclassified: 9 };   // (residential and unclassified added: a dark road at the edge of the drone view)
const GAP = 34;

// a tall grey pole at the kerb with one curved gooseneck arm and a flat cobra-head lamp over the carriageway (photo search: Ho Chi Minh City street lamps)
function poleGeometry() {
  const arm = new THREE.CatmullRomCurve3([v3(0, 8.6, 0), v3(0.25, 9.8, 0), v3(1.0, 10.6, 0), v3(2.0, 10.95, 0), v3(3.0, 10.9, 0)]);
  const parts = [cyl(0.3, 0.34, 0.5, 0x8d939a, 0, 0.25, 0, 8), cyl(0.1, 0.17, 10.2, 0xaeb4ba, 0, 5.1, 0, 8), paint(new THREE.TubeGeometry(arm, 10, 0.06, 5), 0xaeb4ba), box(1.0, 0.16, 0.36, 0x7f868d, 3.25, 10.85, 0)];
  return merge(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }));
}
const headGeometry = () => new THREE.BoxGeometry(0.8, 0.06, 0.26).translate(3.25, 10.75, 0);

// how far each road's asphalt really reaches from its centre line (the same tables the ground and the streets are drawn from)
const reach = (id, kind) => Math.max(ROAD_WIDTH[kind] ?? 5, id in STREET_WAYS ? STREET_WAYS[id] + 3 : 0) / 2;

export function roadLights(map) {
  const spots = [], poles = [];
  // road pools: longer along the road than across it. 1.9 (was 1.45) so pools of lamps 34 m apart run into each other; with
  // the long soft fade below (2026-12-21) a pool no longer ends in what looks like a straight line across the lanes
  const ALONG = [1.9, 0.95];
  // every carriageway, so no pole stands on the asphalt of another road (dual carriageways and junctions put one road beside the next)
  const asphalt = [];
  map.roads.forEach((r, id) => {
    if (!(ROAD_WIDTH[r.kind] >= 7)) return;
    const hw = reach(id, r.kind);
    for (let i = 1; i < r.pts.length; i++) asphalt.push([r.pts[i - 1], r.pts[i], marinaRoadHalf(id, (r.pts[i - 1][0] + r.pts[i][0]) / 2, (r.pts[i - 1][1] + r.pts[i][1]) / 2) ?? hw]);
  });
  const onAsphalt = (x, z, pad) => asphalt.some(([[ax, az], [bx, bz], hw]) => {
    const m = hw + pad;
    if (Math.min(ax, bx) > x + m || Math.max(ax, bx) < x - m || Math.min(az, bz) > z + m || Math.max(az, bz) < z - m) return false;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < m;
  });
  // under a bridge: a ground-level pole there is 10 m tall, so its arm and lamp head poke up through the deck and hang in the air
  // over the lanes with no pole to hold them. The deck is about 26 m wide for the main bridge, 12 m for a side ramp.
  const decks = (map.bridge ?? []).map((b) => [b.pts, b.link ? 8 : 16]);
  const underDeck = (x, z) => decks.some(([pts, hw]) => {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      if (Math.min(ax, bx) > x + hw || Math.max(ax, bx) < x - hw || Math.min(az, bz) > z + hw || Math.max(az, bz) < z - hw) continue;
      const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw) return true;
    }
    return false;
  });
  const post = (ax, az, bx, bz, t, hwOwn, n) => {
    const L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L, side = n % 2 ? 1 : -1;
    const cx = -dz * side, cz = dx * side;   // the kerb side we stand on, as a direction from the centre line
    const off = hwOwn + 1.5, px = ax + (bx - ax) * t + cx * off, pz = az + (bz - az) * t + cz * off;
    if (onAsphalt(px, pz, 0.6) || underDeck(px, pz) || merLawn(px, pz) !== null) return;   // (not in the hotel's gardens)
    // The painted bank road diverges from the OSM centre line. Keep the
    // full base outside its 5.6 m half-width and keep the arm over traffic.
    for (let shift = 0; shift <= 6; shift += 0.5) {
      const x = px + cx * shift, z = pz + cz * shift;
      if (distToLine(ROAD, x, z) < 6.7) continue;
      if (shift && (onAsphalt(x, z, 0.6) || underDeck(x, z))) continue;
      const gate = Math.hypot(x + 288.65, z - 298.25) < 2 ? 7.4 : Math.hypot(x + 274.2, z - 243.4) < 2 ? 10 : 0;   // this one stood in the middle of the museum gate: 7.4 m up the road; the next one stood before The Landmark's portico: 10 m up
      if (Math.hypot(x + 194.04, z + 64.01) < 2) { poles.push({ x: x - 7.4, y: 0.1, z: z - 10, ry: Math.atan2(cz, -cx) }); break; }   // this one stood right in front of the coffee shop at The Waterfront: 12 m up the road
      if (Math.hypot(x + 342, z - 686.5) < 2) { poles.push({ x: x + 0.5, y: 0.1, z: z - 5.5, ry: Math.atan2(cz, -cx) }); break; }   // this one stood in the Riverside Hotel's door canopy: 5.5 m up the road
      poles.push({ x: x + gate * 0.25, y: 0.1, z: z - gate * 0.968, ry: Math.atan2(cz, -cx) });
      break;
    }
  };
  for (const r of map.roads) {
    const w = WIDE[r.kind], rid = map.roads.indexOf(r), hwOwn = reach(rid, r.kind);
    if (!w) continue;
    let carry = GAP / 2, n = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      for (let d = carry; d < L; d += GAP) { const t = d / L, sx = ax + (bx - ax) * t, sz = az + (bz - az) * t; if (merRoadClear(sx, sz)) { n++; carry = d + GAP - L; continue; } if (!underDeck(sx, sz)) spots.push({ x: sx, z: sz, y: 0.335, r: w * 1.3, halo: 0.9, hy: 10.7, ry: Math.atan2(-(bz - az), bx - ax), stretch: ALONG }); post(ax, az, bx, bz, t, marinaRoadHalf(rid, sx, sz) ?? hwOwn, n++); carry = d + GAP - L; }
      if (L < carry) carry -= L;
    }
  }
  // the Thủ Thiêm carriageway beside the park (drawn on the bank's own ground, not in the map roads)
  for (const p of walkLine(ROAD, 34, 17)) spots.push({ x: p.x, z: p.z, y: p.z < 268 ? 0.16 : 0.335,   // (this road lies at 0.08; higher, the light hung over it and stained wheels and shoes)
    r: 24, halo: 0.9, hy: 10.7, ry: Math.atan2(-p.dz, p.dx), stretch: ALONG });
  // the pools lie at 0.335, just over the asphalt (streets are drawn at 0.3 to 0.315); at 0.14 they were hidden under it
  const group = new THREE.Group();
  if (poles.length) {
    group.add(instances(poleGeometry(), solid, poles, false));
    group.add(instances(headGeometry(), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 0xf4f8ff, 1.8), poles, false));
  }
  // a road lamp lights a long band down the road (its optics throw along the kerb), so neighbouring pools join instead of
  // reading as round spots with dark gaps; the glint on dry asphalt stays faint (0.55 read as white puffs at eye height)
  group.add(lightPools(spots, { power: 0.5, color: 0xffdcae, falloff: 2.0, sheen: 0.26, fade: 0.15 }));   // falloff 2.0: each lamp's own brighter middle shows (1.6 read as one even wash)
  // 2026-12-20: the road pools sit on the lanes, so the pavement and verge under each pole stayed dark (the expo walk read
  // unlit). A real cobra-head spills a softer pool back over the footpath: one small pool just in front of each pole.
  const foot = poles.map((p) => ({ x: p.x - Math.cos(p.ry) * 1.2, y: 0.36, z: p.z + Math.sin(p.ry) * 1.2, r: 9, hy: 10.5, halo: 0 }));
  if (foot.length) group.add(lightPools(foot, { power: 0.3, color: 0xffdcae, falloff: 1.5, fade: 0.2 }));   // softer, no hot spot at the pole's foot
  return group;
}