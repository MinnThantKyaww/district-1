// The riverside lawn park of Bến Bạch Đằng south of the Katinat café (3 to 10 Tôn Đức Thắng), from the user's Street Views (Jun 2024):
// lawns cut by winding grey paths, a clipped hedge and framed trees along the kerb, dark-green twin lantern lamps, black bollard lights, rows
// of granite block seats, a paved entrance with a tall blue flower sculpture and a round flower bed, and a bus shelter. Plan shapes are judged
// from the photos, not surveyed. No brand names or route text.
import * as THREE from 'three';
import { box, cyl, ball, rod, v3, merge, mesh, instances, canvasTexture, rng, batch } from './kit.js';
import { plant, shadeTree, shrub, flowerClump, grassTuft, grassMaterial, leafMaterial } from './plants.js';
import { grainGround } from './textures.js';
import { glowAtNight } from './paint.js';

const Z0 = 580, Z1 = 718, ENTRY = 652, STOP = 616;   // STOP: the bus shelter
const lerp = (table, z) => { for (let i = 1; i < table.length; i++) if (z <= table[i][0]) { const [a, xa] = table[i - 1], [b, xb] = table[i]; return xa + (xb - xa) * Math.max(0, (z - a) / (b - a)); } return table.at(-1)[1]; };
const roadX = (z) => lerp([[575, -302.6], [610, -305.6], [650, -308.6], [690, -311.6], [730, -314.6]], z);       // the road kerb
const waterX = (z) => lerp([[575, -286.4], [627, -286.4], [636, -279.6], [647, -280.4], [690, -286.4], [730, -290]], z);   // where the river walk strip starts
export const inBdPark = (x, z) => z > Z0 - 2 && z < Z1 + 2 && x > roadX(z) - 1 && x < waterX(z) + 0.5;
const at = (u, z) => new THREE.Vector3(roadX(z) + u * (waterX(z) - roadX(z)), 0, z);
// scooters left at the kerb by the entrance and the bus shelter (drawn by life.js with the other parked bikes)
export const BDPARK_BIKES = [662, 663.2, 664.4, 665.6, 668, 669.2, 624, 625.3, 644].map((z) => ({ x: roadX(z) + 1.7, y: 0.26, z, ry: -Math.PI / 2, base: -Math.PI / 2 }));
// strollers on the paths and at the entrance, a few sitting on the stone blocks
export function bdParkPeople(crowd, lookFor) {
  const r = rng(977);
  const put = (p, face, pose, y = 0.25) => {
    const seed = 9600 + Math.floor(r() * 4000), matrix = new THREE.Matrix4().makeRotationY(face).setPosition(p.x, y, p.z);
    crowd.add(lookFor(seed, { pose, ...(pose === 'sit' ? { backpack: false } : {}) }), () => ({ matrix, phase: seed }));
  };
  for (const [u, z] of [[0.55, 590], [0.58, 591], [0.4, 606], [0.66, 621], [0.62, 622], [0.3, 650], [0.36, 650.8], [0.8, 655], [0.9, 648], [0.92, 649], [0.45, 670], [0.62, 695], [0.66, 696.4], [0.5, 709], [0.95, 660], [0.95, 600], [0.96, 686]]) put(at(u, z), r() * 6.3, r() < 0.3 ? 'phone' : 'stand');
  // travellers in front of the speed ferry terminal (the second wharf, at x -285, z 742; its doors face the road)
  for (const [x, z, f] of [[-294.2, 733, 1.6], [-294.6, 734.2, 1.4], [-295.5, 739, -0.5], [-293.6, 742.5, 1.57], [-294, 746, 3.1], [-294.3, 747.2, 0], [-296, 752, 1.9], [-293.5, 756, 1.57]]) put({ x, z }, f, r() < 0.3 ? 'phone' : 'stand', 0.2);
  for (const [u, z] of [[0.3, 588], [0.8, 626], [0.42, 630], [0.82, 690], [0.7, 710]]) put(at(u, z), Math.PI / 2, 'sit', 0.23);
}

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

// A paved ribbon along a curve, with UVs in metres. Control points can add grade.
function ribbon(pts, width, y) {
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.ceil(curve.getLength() / 1.2), pos = [], uv = [], idx = [], mid = [];
  let run = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), nx = -t.z, nz = t.x;
    run += prev ? p.distanceTo(prev) : 0; prev = p;
    pos.push(p.x + nx * width / 2, y+p.y, p.z + nz * width / 2, p.x - nx * width / 2, y+p.y, p.z - nz * width / 2);
    uv.push(0, run / 2.4, width / 2.4, run / 2.4);
    mid.push({ x: p.x, z: p.z, nx, nz, run });
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return { g, mid };
}

export function bdPark() {
  const g = new THREE.Group();
  const pr = rng(431);
  // ground: mown lawn between the kerb and the river walk
  const edge = [];
  for (let z = Z0; z <= Z1; z += 4) edge.push(new THREE.Vector2(roadX(z), -z));
  for (let z = Z1; z >= Z0; z -= 4) edge.push(new THREE.Vector2(waterX(z), -z));
  const lawn = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(edge)).rotateX(-Math.PI / 2), grainGround(new THREE.MeshStandardMaterial({ color: 0x659c38, roughness: 0.95 })));
  lawn.position.y = 0.23; lawn.receiveShadow = true; g.add(lawn);
  // paths: grey setts with a scatter of small pale squares
  const tile = canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#86888a'; c.fillRect(0, 0, w, h);
    const rr = rng(9);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const t = 128 + Math.floor(rr() * 24); c.fillStyle = `rgb(${t},${t + 2},${t + 3})`; c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); if (rr() < 0.09) { c.fillStyle = '#dcdcd6'; c.fillRect(x * 16 + 5, y * 16 + 5, 6, 6); } }
  });
  const pathMat = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.85, side: THREE.DoubleSide });
  const routes = [
    [at(0.55, Z0 + 1), at(0.34, 600), at(0.62, 622), at(0.5, ENTRY), at(0.3, 672), at(0.66, 696), at(0.45, Z1 - 1)],
    [at(0, 596), at(0.3, 603), at(0.7, 612), at(1, 615)],
    [at(1, 600), at(0.6, 632), at(0.2, 640), at(0, 636)],
    [at(1, 670), at(0.62, 668), at(0.28, 688), at(0, 694)],
    [at(0, 712), at(0.4, 706), at(0.75, 714), at(1, 716)],
  ];
  const lines = routes.map((r, i) => ribbon(r, i ? 2.4 : 3.0, 0.245 + i * 0.001));
  const plaza = ribbon([at(0, ENTRY), at(0.5, ENTRY), at(1, ENTRY)], 13, 0.252);
  for (const l of [...lines, plaza]) { const m = new THREE.Mesh(l.g, pathMat); m.receiveShadow = true; g.add(m); }
  { const apron = new THREE.Mesh(ribbon([new THREE.Vector3(roadX(STOP - 5.5) + 2.6, 0, STOP - 5.5), new THREE.Vector3(roadX(STOP) + 2.6, 0, STOP), new THREE.Vector3(roadX(STOP + 5.5) + 2.6, 0, STOP + 5.5)], 5.0, 0.256).g, pathMat); apron.receiveShadow = true; g.add(apron); }
  // Continue the entry paving through the verge to the quay footway.
  // Connect the other end of the park path to the Pier 2 forecourt.
  const entryLink = ribbon([
    v3(waterX(ENTRY)-.15,.253,ENTRY),
    v3(-279.3,.304,ENTRY+.08),
    v3(-276.45,.346,ENTRY+.34),
  ], 4.4, 0);
  const southEnd = at(.45,Z1-1);
  const ferryLink = ribbon([
    v3(southEnd.x,.248,southEnd.z-.18),
    v3(-303.24,.23,718.65),
    v3(-304.02,.175,721.2),
  ], 3.0, 0);
  const northEnd = at(.55,Z0+1);
  const stationLink = ribbon([
    v3(-294.45,.238,579.58),
    v3(northEnd.x,.25,Z0+.95),
  ], 2.82, 0);
  for (const link of [entryLink, ferryLink, stationLink]) {
    const ramp = new THREE.Mesh(link.g,pathMat);
    ramp.receiveShadow = true;
    g.add(ramp);
  }
  const atStop = (x, z, pad = 0) => Math.abs(z - STOP) < 5.5 + pad && x < roadX(z) + 5.2 + pad;
  const clearPaths = [...lines, ferryLink, stationLink];
  const onPath = (x, z, pad) => atStop(x, z, pad) || (Math.abs(z - ENTRY) < 6.5 + pad) || clearPaths.some((l) => l.mid.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5 + pad));

  const dark = [], green = [], stone = [], steel = [], glow = [], clipped = [], trees = [], tufts = [], reds = [], golds = [];
  // black bollard lights along both sides of the paths
  lines.forEach((l, i) => {
    let next = 2;
    for (const p of l.mid) {
      if (p.run < next) continue;
      next = p.run + 5.5;
      const side = (Math.round(p.run / 5.5) % 2 ? 1 : -1) * ((i ? 2.4 : 3.0) / 2 + 0.25), x = p.x + p.nx * side, z = p.z + p.nz * side;
      if (atStop(x, z, 0.5) || Math.abs(z - ENTRY) < 7 || x < roadX(z) + 2 || x > waterX(z) - 0.4) continue;
      dark.push(cyl(0.09, 0.1, 0.75, 0x1d2024, x, 0.6, z, 8));
      glow.push(cyl(0.095, 0.095, 0.1, 0xfff0c8, x, 0.9, z, 8));
    }
  });
  // the kerb: a dense clipped hedge, and framed street trees behind it
  for (let z = Z0 + 1; z < Z1 - 1; z += 0.75) {
    const x = roadX(z) + 1.0;
    if (onPath(x, z, 0.2)) continue;
    clipped.push({ x: x + (pr() - 0.5) * 0.15, y: 0.15, z, ry: pr() * 6.3, s: 1.1 + pr() * 0.2, sy: 0.68 });
  }
  for (let z = Z0 + 7; z < Z1 - 3; z += 14) {
    const x = roadX(z) + 2.9;
    if (onPath(x, z, 1)) continue;
    trees.push({ x, y: 0.23, z, ry: pr() * 6.3, s: 0.85 + pr() * 0.2 });
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) steel.push(cyl(0.035, 0.035, 2.6, 0x9aa0a4, x + dx, 1.5, z + dz, 6));
    for (const y of [1.2, 2.55]) for (const o of [-0.6, 0.6]) steel.push(box(1.26, 0.05, 0.05, 0x9aa0a4, x, y, z + o), box(0.05, 0.05, 1.26, 0x9aa0a4, x + o, y, z));
  }
  // dark green posts with two hanging lanterns under curled arms
  const lantern = (x, z) => {
    green.push(cyl(0.09, 0.15, 4.4, 0x1f3d30, x, 2.4, z, 8), cyl(0.24, 0.26, 0.4, 0x1f3d30, x, 0.45, z, 10), ball(0.14, 0x1f3d30, x, 4.68, z, 1));
    for (const o of [-1, 1]) {
      green.push(rod(v3(x, 4.2, z), v3(x, 4.75, z + o * 0.35), 0.035, 0.035, 0x1f3d30, 6), rod(v3(x, 4.75, z + o * 0.35), v3(x, 4.6, z + o * 0.72), 0.035, 0.03, 0x1f3d30, 6), cyl(0.05, 0.3, 0.2, 0x1f3d30, x, 4.45, z + o * 0.72, 10));
      glow.push(cyl(0.22, 0.12, 0.28, 0xfff2d0, x, 4.2, z + o * 0.72, 10));
    }
  };
  for (const [u, z] of [[0.22, 588], [0.8, 598], [0.45, 614], [0.82, 640], [0.18, 662], [0.8, 665], [0.55, 684], [0.2, 702], [0.82, 704], [0.55, 712]]) { const p = at(u, z); if (!onPath(p.x, p.z, 0.3) || Math.abs(z - ENTRY) < 14) lantern(p.x, p.z); }
  // rows of granite block seats
  for (const [u, z, turn] of [[0.3, 588, 0.2], [0.72, 589, 0], [0.18, 618, 1.4], [0.8, 626, 0.1], [0.42, 630, 0], [0.7, 682, 0.3], [0.2, 678, 1.5], [0.82, 690, 0], [0.3, 708, 0.1], [0.7, 710, 0]]) {
    const p = at(u, z), n = 3 + Math.floor(pr() * 3);
    for (let k = 0; k < n; k++) { const d = (k - (n - 1) / 2) * 0.66, x = p.x + Math.sin(turn) * d, zz = p.z + Math.cos(turn) * d; if (!onPath(x, zz, -0.6)) stone.push(box(0.48, 0.46, 0.48, 0x55585c, x, 0.46, zz, turn)); }
  }
  // tufts across the lawns
  for (let k = 0; k < 650; k++) { const z = Z0 + pr() * (Z1 - Z0), p = at(0.14 + pr() * 0.84, z); if (!onPath(p.x, p.z, 0.3)) tufts.push({ x: p.x, y: 0.22, z: p.z, ry: pr() * 6.3, s: 0.32 + pr() * 0.22 }); }
  // the entrance: a round flower bed in the paving, the flower sculpture, a green bin
  {
    const c = at(0.62, ENTRY - 2.5);
    stone.push(cyl(2.7, 2.7, 0.22, 0xb9b6ac, c.x, 0.34, c.z, 32), cyl(2.45, 2.45, 0.24, 0x3f7a2c, c.x, 0.36, c.z, 32));
    for (let k = 0; k < 170; k++) { const a = pr() * 6.3, r = Math.sqrt(pr()) * 2.3; (r < 1.1 ? golds : reds).push({ x: c.x + Math.cos(a) * r, y: 0.46, z: c.z + Math.sin(a) * r, ry: pr() * 6, s: 0.55 + pr() * 0.3 }); }
    const s = at(0.14, ENTRY + 3), BLUE = 0x2b62b8;
    stone.push(box(1.6, 0.55, 2.0, 0x2f6d2a, s.x, 0.52, s.z));
    const curve = [0, 1, 2, 3, 4, 5, 6].map((k) => v3(s.x, 0.8 + k * 0.98, s.z + 0.55 - Math.sin(k / 6 * 2.2) * 1.15));
    for (let k = 1; k < curve.length; k++) {
      const a = curve[k - 1], b = curve[k], w = 0.34 - k * 0.028;
      steel.push(rod(a, b, w, w - 0.02, BLUE, 8), rod(v3(a.x, a.y, a.z + w), v3(b.x, b.y, b.z + w - 0.02), 0.07, 0.07, 0xf2f4f6, 6));
    }
    const tip = curve.at(-1);
    for (let k = 0; k <= 12; k++) { const a = -1.35 + k * 0.225, end = v3(tip.x, tip.y + Math.cos(a) * 1.7, tip.z + Math.sin(a) * 1.7); steel.push(rod(tip, end, 0.03, 0.02, 0xc9ced3, 5), ball(0.07, 0xc9ced3, end.x, end.y, end.z, 0)); }
    for (const k of [6, 4, 2]) { const p = curve[k]; for (let q = 0; q < 6; q++) { const a = q * 1.05; stone.push(ball(0.25, 0xc92f3c, p.x - 0.05, p.y + Math.cos(a) * 0.3, p.z - 0.5 + Math.sin(a) * 0.3, 1)); } stone.push(ball(0.13, 0xf2c230, p.x - 0.22, p.y, p.z - 0.5, 1)); }
    stone.push(cyl(0.62, 0.62, 0.12, 0xe8a21c, s.x - 0.15, curve[3].y + 0.4, curve[3].z + 0.75, 24, 0, Math.PI / 2));
    const b = at(0.06, ENTRY + 0.6);
    stone.push(box(0.65, 1.0, 0.6, 0x1f6b3a, b.x, 0.76, b.z), box(0.7, 0.08, 0.66, 0x17532d, b.x, 1.3, b.z));
  }
  // the bus shelter on the kerb: dark steel frame, flat roof, glass back, two map panels and a bench
  {
    const z = STOP, x = roadX(z) + 1.7;
    for (const dz of [-3, -1, 1, 3]) dark.push(box(0.1, 2.6, 0.1, 0x22272b, x + 0.7, 1.55, z + dz));
    dark.push(box(2.2, 0.16, 6.8, 0x22272b, x, 2.92, z), box(0.06, 0.12, 6.0, 0x22272b, x + 0.7, 0.9, z), box(0.5, 0.08, 4.0, 0x3a4046, x + 0.3, 0.72, z));
    for (const dz of [-2, 2]) { stone.push(box(0.05, 1.7, 1.7, 0xdfe6e2, x + 0.66, 1.7, z + dz), box(0.02, 0.5, 1.4, 0x3d8c5a, x + 0.63, 2.2, z + dz), box(0.02, 0.9, 1.4, 0x9fc3cf, x + 0.63, 1.45, z + dz)); }
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.8, 2.0), new THREE.MeshStandardMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.3 }));
    glass.position.set(x + 0.68, 1.7, z); g.add(glass);
  }
  // tall grey street lights with two arms
  for (const z of [592, 640, 700]) {
    const x = roadX(z) + 0.5;
    steel.push(cyl(0.09, 0.17, 10, 0x8d949a, x, 5.2, z, 8), rod(v3(x, 9.8, z), v3(x - 2.4, 11.2, z), 0.07, 0.05, 0x8d949a, 6), rod(v3(x, 8.2, z), v3(x + 1.6, 8.8, z), 0.06, 0.05, 0x8d949a, 6));
    dark.push(box(0.8, 0.2, 0.34, 0x50575c, x - 2.6, 11.2, z), box(0.6, 0.18, 0.28, 0x50575c, x + 1.8, 8.8, z));
    glow.push(box(0.6, 0.05, 0.26, 0xfff0c8, x - 2.6, 11.08, z), box(0.45, 0.05, 0.22, 0xfff0c8, x + 1.8, 8.69, z));
  }
  // the grey steel frame over Tôn Đức Thắng (first Street View): a post on the park side and a braced arm over the road
  {
    const z = 676, x = roadX(z) + 0.7, GREY = 0x9aa1a7, L = 17;
    steel.push(cyl(0.24, 0.3, 7.8, GREY, x, 4.1, z, 10));
    for (const dz of [-0.35, 0.35]) for (const y of [6.6, 7.8]) steel.push(box(L, 0.11, 0.11, GREY, x - L / 2, y, z + dz));
    for (let k = 0; k < 12; k++) { const a = x - k * L / 12, b = x - (k + 1) * L / 12; for (const dz of [-0.35, 0.35]) steel.push(rod(v3(a, k % 2 ? 7.8 : 6.6, z + dz), v3(b, k % 2 ? 6.6 : 7.8, z + dz), 0.045, 0.045, GREY, 5)); steel.push(box(0.07, 0.07, 0.7, GREY, a, 7.8, z)); }
  }
  // planting in layers: flower drifts against the hedge and by the river walk, clumps of low shrubs, one big old tree (fourth Street View)
  const low = [];
  for (let k = 0; k < 14; k++) {
    const z = Z0 + 5 + k * 10.3, p = at(k % 2 ? 0.12 : 0.93, z);
    if (onPath(p.x, p.z, 1)) continue;
    for (let i = 0; i < 26; i++) (k % 3 ? reds : golds).push({ x: p.x + (pr() - 0.5) * 1.3, y: 0.23, z: p.z + (pr() - 0.5) * 4.2, ry: pr() * 6, s: 0.45 + pr() * 0.3 });
    for (let i = 0; i < 5; i++) low.push({ x: p.x + (pr() - 0.5) * 1.6, y: 0.2, z: p.z + (pr() < 0.5 ? -1 : 1) * (2.4 + pr()), ry: pr() * 6, s: 0.6 + pr() * 0.4 });
  }
  { const p = at(0.78, 704); g.add(plant(shadeTree(437, [0x21561a, 0x34702a]), [{ x: p.x, y: 0.23, z: p.z, ry: 1, s: 1.45 }])); }
  g.add(instances(shrub(436, [0x2a5e20, 0x437f2c]), leafMaterial, low));
  const add = (list, mat, cast = true) => { if (list.length) g.add(mesh(merge(list.map(clean)), mat, cast)); };
  add(dark, std({ roughness: 0.55, metalness: 0.35 })); add(green, std({ roughness: 0.55, metalness: 0.35 })); add(stone, std({ roughness: 0.85 }));
  add(steel, std({ roughness: 0.4, metalness: 0.55 }));
  add(glow, glowAtNight(std({ roughness: 0.4 }), 0xffe2a8, 1.5), false);
  for (let k = 0; k < 3; k++) { const part = clipped.filter((c) => c.z >= Z0 + k * 46 && c.z < Z0 + (k + 1) * 46); if (part.length) g.add(instances(shrub(431, [0x1f4d1c, 0x2c6424, 0x386f28]), leafMaterial, part, false)); }
  g.add(plant(shadeTree(432, [0x1e5218, 0x2e6620]), trees), instances(grassTuft(433), grassMaterial, tufts, false));
  g.add(instances(flowerClump(434, 0xd8362f), leafMaterial, reds, false), instances(flowerClump(435, 0xf2c230), leafMaterial, golds, false));
  batch(g);
  return g;
}
