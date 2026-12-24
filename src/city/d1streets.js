// District 1 between the Trần Hưng Đạo square and the Ba Son bridge: paved city ground in place of bare lawn, and the plain map roads
// given kerbs, edge lines, lane dashes and zebra crossings (the real streets have them; positions of the crossings are by rule, not surveyed).
import { harbourJunction } from './harbourJunction.js';
import * as THREE from 'three';
import { box, merge, mesh, inside, rng, batch } from './kit.js';
import { grainGround } from './textures.js';
import { plant, shadeTree } from './plants.js';
import { pavers } from './residence.js';
import { STATUE, inCircleTowers, inMelinhDoors, inVcbFront, onCrossing } from './circletowers.js';
import { inMelinhLot } from './melinhsite.js';

// west of Tôn Đức Thắng's river frontage, from below the square to the bridge landing
export const D1_PAVED = [[-520, -270], [-300, -270], [-262, -60], [-288, 380], [-292, 470], [-350, 640], [-520, 640]];
// and the streets south of the square to beyond the Majestic (satellite: city blocks, no lawn): up to Tôn Đức Thắng's west kerb
export const D1_SOUTH = [[-520, 640], [-520, -270], [-700, -270], [-700, 1000], [-700, 1150], [-610, 1190], [-540, 1178], [-482, 1156], [-474, 1158], [-424, 1137], [-403, 1122], [-390, 1097], [-382, 1060], [-368, 1036], [-363, 1003], [-361.5, 972], [-354.5, 900], [-347.5, 776], [-341.5, 705], [-333.5, 594], [-341.5, 612], [-350, 640]];
export const inD1Paved = (x, z) => inside(D1_PAVED, x, z) || inside(D1_SOUTH, x, z);
const inNorth = (x, z) => inside(D1_PAVED, x, z);

const WIDTH = { primary: 18, secondary: 14, tertiary: 11, residential: 7, unclassified: 7 };
const Y = 0.315;

export function d1Streets(map) {
  const g = new THREE.Group();
  g.add(harbourJunction(map));
  // the ground: pale grey city paving under everything else (mapped parks sit a little above it and stay green)
  const tile = pavers(0xb9b4a9, 128, 64, 0.05, '#8d897f');
  tile.repeat.set(1 / 3.2, 1 / 1.6);
  const shape = new THREE.Shape(D1_PAVED.map(([x, z]) => new THREE.Vector2(x, -z)));
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), grainGround(new THREE.MeshStandardMaterial({ map: tile, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
  ground.position.y = 0.022; ground.receiveShadow = true; g.add(ground);
  { const s = new THREE.Shape(D1_SOUTH.map(([x, z]) => new THREE.Vector2(x, -z))), south = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), ground.material); south.position.y = 0.022; south.receiveShadow = true; g.add(south); }

  const segs = [];
  map.roads.forEach((r, id) => {
    const w = WIDTH[r.kind]; if (!w) return;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L > 0.5) segs.push({ id, ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, w });
    }
  });
  // true where another way's asphalt covers this point, so paint and kerbs stop at junctions
  const crossed = (x, z, s, pad) => segs.some((o) => {
    if (o.id === s.id) return false;
    const t = (x - o.ax) * o.ux + (z - o.az) * o.uz;
    if (t < -1 || t > o.L + 1) return false;
    const d = Math.abs((x - o.ax) * o.uz - (z - o.az) * o.ux);
    if (Math.abs(o.ux * s.ux + o.uz * s.uz) > 0.95) return d < o.w / 2 - 1.2;   // the same street carrying on
    return d < o.w / 2 + pad;
  });
  const paint = [], kerb = [], zebra = [], done = [], gutter = [];
  const flat = (w, l, x, z, ry) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).rotateY(ry).translate(x, Y, z);
  for (const s of segs) {
    const mx = s.ax + s.ux * s.L / 2, mz = s.az + s.uz * s.L / 2;
    if ((mx > -288 || mx < -520 || mz < -270 || mz > 640) && !(mz > 380 && inside(D1_SOUTH, mx, mz) && s.id !== 126 && s.id !== 149)) continue;   // the river road has its own detail
    const ry = Math.atan2(s.ux, s.uz), nx = -s.uz, nz = s.ux, half = s.w / 2;
    for (let t = 0; t < s.L; t += 2) {
      const len = Math.min(2, s.L - t), x = s.ax + s.ux * (t + len / 2), z = s.az + s.uz * (t + len / 2);
      // North of the square the continuous approach striping is in nexus.js.
      if ((s.id === 895 || s.id === 980) && z < 436) continue;
      if ((s.id === 238 || s.id === 1723) && z >= 594) continue;
      // a kerb or line piece is left out where any part of it would lie on asphalt, of another street or the next bend of this one
      const onAsphalt = (px, pz, inset) => [-0.5, 0, 0.5].some((k) => {
        const qx = px + s.ux * len * k, qz = pz + s.uz * len * k;
        return segs.some((o) => {
          if (o === s) return false;
          const mx = qx - o.ax - o.ux * o.L / 2, mz = qz - o.az - o.uz * o.L / 2, far = (o.L + o.w) / 2 + 1;
          if (mx * mx + mz * mz > far * far) return false;   // too far to reach
          const t = Math.max(0, Math.min(o.L, (qx - o.ax) * o.ux + (qz - o.az) * o.uz));
          return Math.hypot(qx - o.ax - o.ux * t, qz - o.az - o.uz * t) < o.w / 2 - inset;
        });
      });
      for (const side of [-1, 1]) {
        // These opposing edges are less than a kerb apart. Use one painted
        // splitter below, leaving both junction mouths open.
        if ((s.id === 836 && side < 0) || (s.id === 491 && side > 0) ||
            (s.id === 980 && side > 0 && z > 444)) continue;
        const ex = x + nx * side * (half + 0.18), ez = z + nz * side * (half + 0.18);
        const statueCrossing = s.id === 230 && onCrossing(ex, ez);
        if (!statueCrossing && !onAsphalt(ex, ez, 0.15)) kerb.push(box(0.36, 0.14, len + 0.04, 0xc9c5ba, ex, 0.32, ez, ry));
        const lx = x + nx * side * (half - 0.55), lz = z + nz * side * (half - 0.55);
        if (!statueCrossing && !onAsphalt(lx, lz, 0.8)) paint.push(flat(0.14, len + 0.04, lx, lz, ry));
      }
      if (s.w >= 11 && t % 6 === 0 && !crossed(x, z, s, 3) && !onCrossing(x, z)) paint.push(flat(0.16, len * 1.4, x, z, ry));
    }
    // a zebra where the street meets the square
    for (let t = 0; t < s.L; t += 1) {
      const x = s.ax + s.ux * t, z = s.az + s.uz * t, d = Math.hypot(x - STATUE.x, z - STATUE.z);
      if (Math.abs(d - 72) > 0.6 || done.some(([a, b]) => Math.hypot(a - x, b - z) < 24) || crossed(x, z, s, 1)) continue;
      done.push([x, z]);
      for (let o = -half + 0.9; o <= half - 0.9; o += 1.1) zebra.push(flat(0.55, 3.6, x + nx * o, z + nz * o, ry));
    }
  }
  // A tapered painted island between the two roads, clear of the bike lane.
  const stripe = (x, z, bx, bz, width = 0.15) => paint.push(flat(width,
    Math.hypot(bx - x, bz - z), (x + bx) / 2, (z + bz) / 2, Math.atan2(bx - x, bz - z)));
  for (const side of [-1, 1]) {
    stripe(-346, 455.5, -335, 454.4 + side * 0.72);
    stripe(-335, 454.4 + side * 0.72, -323, 454.5);
  }
  for (let i = -4; i <= 4; i++) {
    const x = -335 + i * 2, z = 454.4 + (i < 0 ? -i * 0.2 : i / 60);
    const r = 0.64 * (1 - Math.abs(i) / 5.5);
    stripe(x - r, z - r, x + r, z + r, 0.21);
  }
  // The waterfront carriageways overlap. Paint the combined width once,
  // following their outside edges from the square to the third pier.
  const eastWay = map.roads[238].pts.slice().reverse();
  const westWay = [...map.roads[1723].pts, ...map.roads[149].pts.slice(1)];
  const edgeX = (way, z) => {
    const i = way.findIndex((p) => p[1] >= z);
    const [x0, z0] = way[i - 1], [x1, z1] = way[i];
    return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
  };
  for (let z = 594; z < 999; z += 3) {
    const left = edgeX(westWay, z) - 9, right = edgeX(eastWay, z) + 9;
    const width = right - left, mid = (left + right) / 2;
    const slope = (edgeX(eastWay, z + 3) - edgeX(eastWay, z)) / 3;
    const angle = Math.atan(slope), len = 3 * Math.hypot(1, slope);
    const crossing = Math.abs(z + 1.5 - 787.3) < 4;
    const turn = (z >= 756 && z < 777) || (z >= 879 && z < 906);
    for (const side of [-1, 1]) {
      if (side < 0 && turn) continue;
      const outer = side < 0 ? left : right;
      const next = side < 0 ? edgeX(westWay, z + 3) - 9 : edgeX(eastWay, z + 3) + 9;
      const x = (outer + next) / 2;
      if (!crossing) stripe(outer - side * 0.44, z, next - side * 0.44, z + 3);
      const parkEntry = side > 0 && z === 651;
      if (!crossing && !parkEntry) {
        kerb.push(box(0.3, 0.2, Math.hypot(next - outer, 3) + 0.01,
          0xbab6ad, x + side * 0.15, 0.3, z + 1.5, Math.atan2(next - outer, 3)));
      }
      // A flush gutter ties the painted edge to the granite kerb.
      if (side > 0 && z >= 594 && !crossing && !parkEntry) {
        gutter.push(box(.28,.021,Math.hypot(next-outer,3)+.005,0x777976,
          x-.05,.299,z+1.5,Math.atan2(next-outer,3)));
      }
      if (!crossing && z % 9 === 0) for (const lane of [1, 2])
        paint.push(flat(0.16, len, mid + slope * 1.5 + side * width * lane / 6, z + 1.5, angle));
    }
    if (!turn && !crossing) for (const offset of [-0.16, 0.16])
      paint.push(flat(0.12, len + 0.02, mid + offset + slope * 1.5, z + 1.5, angle));
  }
  // Follow the mapped bend toward Khánh Hội, leaving the junction open.
  const bend = [...map.roads[126].pts.slice(1).reverse()];
  let run = 0;
  for(let i=1;i<bend.length;i++){
    const [x,z]=bend[i-1], [X,Z]=bend[i], dx=X-x, dz=Z-z, len=Math.hypot(dx,dz);
    const angle=Math.atan2(dx,dz), nx=dz/len, nz=-dx/len;
    for(const offset of [-8.45,8.45]){
      stripe(x+nx*offset,z+nz*offset,X+nx*offset,Z+nz*offset);
    }
    for(let d=(9-run%9)%9;d<len;d+=9){
      const span=Math.min(3,len-d), u=(d+span/2)/len;
      for(const offset of [-3,3]) paint.push(flat(.16,span,x+u*dx+nx*offset,z+u*dz+nz*offset,angle));
    }
    run+=len;
  }
  // Existing pedestrian way 1074 crosses both carriageways.
  for (let x = -347; x <= -320; x += 1.12)
    zebra.push(flat(0.55, 3.6, x, 787.2 + (x + 334) * 0.08, -0.08));
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  const marks = [...paint, ...zebra];
  if (marks.length) { const m = new THREE.Mesh(merge(marks), paintMat); m.receiveShadow = true; g.add(m); }
  if (gutter.length) g.add(mesh(merge(gutter), undefined, false));
  if (kerb.length) g.add(mesh(merge(kerb), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), false));
  // big shade trees on the pavement outside the ring road round the square (drone photos); spots by rule
  const ringTrees = [], tr = rng(91);
  for (let r = 62; r <= 82; r += 3) for (let a = -1.75; a <= 1.75; a += 3.2 / r) {
    const x = STATUE.x - Math.cos(a) * r, z = STATUE.z + Math.sin(a) * r;
    const gap = Math.min(...segs.map((s) => { const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz)); return Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t) - s.w / 2; }));
    if (gap < 1.6 || gap > 6 || inCircleTowers(x, z) || inMelinhDoors(x, z) || inVcbFront(x, z) || inMelinhLot(x, z, 2) || map.buildings.some((b) => inside(b, x, z)) || ringTrees.some((t) => Math.hypot(t.x - x, t.z - z) < 6.5)) continue;
    ringTrees.push({ x, y: 0.02, z, ry: tr() * 6.3, s: 0.85 + tr() * 0.3 });
  }
  // Keep the red cafe visible across the north side of the square.
  for (let i = ringTrees.length - 1; i >= 0; i--) {
    const { x, z } = ringTrees[i];
    if (x > -346 && x < -328 && z > 439 && z < 447) ringTrees.splice(i, 1);
  }
  if (ringTrees.length) g.add(plant(shadeTree(87, [0x3f7f22, 0x5c9c2a]), ringTrees, false));
  batch(g);
  return g;
}

// The mapped footprints leave many blocks empty here, where the real city is packed with narrow houses and low offices. Fill them with small
// footprints aligned to the nearest street (invented, not surveyed); far.js builds them with the same facades and roofs as the mapped ones.
export function d1Infill(map) {
  const segs = [];
  for (const r of map.roads) for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
    if (L > 0.5) segs.push({ ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, hw: (WIDTH[r.kind] ?? 5) / 2 });
  }
  const near = (x, z) => {   // clearance past the nearest kerb, and that street's direction
    let best = 1e9, seg = segs[0];
    for (const s of segs) {
      const mx = x - s.ax - s.ux * s.L / 2, mz = z - s.az - s.uz * s.L / 2, far = best + s.hw + s.L / 2;
      if (far > 0 && mx * mx + mz * mz > far * far) continue;   // cannot be nearer than the best so far
      const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz));
      const d = Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t) - s.hw;
      if (d < best) { best = d; seg = s; }
    }
    return [best, seg];
  };
  const taken = map.buildings.map((ring) => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return [Math.min(...xs) - 3, Math.min(...zs) - 3, Math.max(...xs) + 3, Math.max(...zs) + 3]; })
    .filter(([x0, z0, x1, z1]) => x1 > -540 && x0 < -260 && z1 > -290 && z0 < 660);
  const random = rng(512), out = [];
  for (let gx = -510; gx <= -300; gx += 6) for (let gz = -262; gz <= 632; gz += 6) {
    const x = gx + random.range(-2, 2), z = gz + random.range(-2, 2), [clear, s] = near(x, z);
    if (clear < 9) continue;
    const w = random.range(7, 14), d = random.range(10, 17), ux = s.ux, uz = s.uz;
    const corner = (a, b) => [x + ux * a - uz * b, z + uz * a + ux * b];
    const ring = [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)];
    const probe = [...ring, corner(0, 0), corner(0, -d / 2), corner(0, d / 2), corner(-w / 2, 0), corner(w / 2, 0)];
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), x1 = Math.max(...xs), z1 = Math.max(...zs);
    if (probe.some(([px, pz]) => !inNorth(px, pz) || near(px, pz)[0] < 6 || Math.hypot(px - STATUE.x, pz - STATUE.z) < 92 || inMelinhLot(px, pz, 4) || inCircleTowers(px, pz) || map.green.some((g) => inside(g, px, pz)))) continue;
    if (taken.some(([a, b, c, e]) => x0 < c && x1 > a && z0 < e && z1 > b)) continue;
    taken.push([x0 - 0.6, z0 - 0.6, x1 + 0.6, z1 + 0.6]);
    out.push(ring);
  }
  return out;
}
