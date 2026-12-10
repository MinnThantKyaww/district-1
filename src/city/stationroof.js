// The Thủ Thiêm waterbus canopy as in its Google Maps photos: a thin roof whose
// underside is folded mirror panels, polished leaning posts, the name standing
// in separate letters along the top, and a round ticket kiosk underneath.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, canvasTexture, rng } from './kit.js';
import { boostAtNight, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

const X0 = -9.6, X1 = 7.4, Z = 28.4, LIP = 6.6, PEAK = 1.9, XR = (X0 + X1) / 2, HALF = (X1 - X0) / 2;
// the roof is a shallow gable (user photos: from the end its rim rises to a point over the middle);
// ridge() gives the height of the rim/underside at a given x
const ridge = (x) => LIP + PEAK * (1 - Math.abs(x - XR) / HALF);
const TOP = LIP + 0.26; // top skin height at the eaves
const SILVER = 0xdfe4e8, SLATE = 0x39434d, WHITE = 0xf4f3ee, DARK = 0x2a2e34, BRICK = 0x7c3a2c;

const chrome = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, roughness: 0.12, metalness: 0.92, emissive: 0x222a31 });

// triangles folded up and down, each catching the sky differently
function soffit(g) {
  const random = rng(41);
  // across the roof: [x, height, how far a fold may move]
  const across = [[X0, LIP, 0], ...[-7.9, -4.6, -1.1, 2.4, 5.7].map((x, i) => [x, ridge(x) - (i % 2 ? 0.42 : 0.22), [0.16, 0.34, 0.3, 0.34, 0.16][i]]), [X1, LIP, 0]];
  const n = 16;
  const grid = across.map(([x, y, shake], r) => Array.from({ length: n + 1 }, (_, i) => {
    const end = i === 0 || i === n;
    const fold = ((i + r) % 2 ? 1 : -1) * shake * 0.8;
    return v3(x + (shake ? (random() - 0.5) * 0.5 : 0), end ? ridge(x) - 0.05 : y + fold, -Z + (2 * Z * i) / n + (end || !shake ? 0 : (random() - 0.5) * 0.9));
  }));
  const pos = [], col = [], seams = [];
  // polished steel reflecting sky, café green and trees (photos: green mirrored in the facets)
  const tints = [0xffffff, 0xc4d4df, 0x5c7688, 0xeef4f8, 0x8fa6b6, 0x3f5666, 0xdccfae, 0x7fb08c, 0x4f7d5e, 0xb9d8c4].map((c) => new THREE.Color(c));
  const tri = (a, b, c) => {
    const t = tints[Math.floor(random() * tints.length)];
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      col.push(t.r, t.g, t.b);
    }
    for (const [p, q] of [[a, b], [b, c]]) seams.push(rod(p, q, 0.02, 0.02, 0x23282c, 4));
  };
  for (let r = 0; r < across.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const a = grid[r][i], b = grid[r][i + 1], c = grid[r + 1][i + 1], d = grid[r + 1][i];
      if ((i + r) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const folds = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.95, flatShading: true, side: THREE.DoubleSide, emissive: 0x2b343c }));
  folds.castShadow = true;
  g.add(folds, mesh(merge(seams), undefined, false));
}

// separate letters standing on the roof edge, several layers deep
function lettering(g, x, turn) {
  const map = canvasTexture(2048, 160, (c) => {
    c.clearRect(0, 0, 2048, 160);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const small = '500 104px "Helvetica Neue", Arial, sans-serif', big = '700 128px "Helvetica Neue", Arial, sans-serif';
    c.font = small;
    const a = c.measureText('Ga tàu thủy ').width;
    c.font = big;
    const b = c.measureText('THỦ THIÊM').width;
    let at = (2048 - a - b) / 2;
    c.fillStyle = '#ffffff';
    c.font = small;
    c.fillText('Ga tàu thủy ', at, 140);
    c.font = big;
    c.fillText('THỦ THIÊM', at + a, 140);
  }, { repeat: false });
  const out = Math.sign(turn);
  for (let i = 0; i < 5; i++) {
    const face = i === 4;
    const signMat = new THREE.MeshStandardMaterial({ map, color: face ? 0x46525d : 0xaab4bc, alphaTest: 0.45, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide, emissive: face ? 0xffffff : 0x000000, emissiveMap: face ? map : null });
    if (face) boostAtNight(signMat, 0.06, 0.5); // the station name is lit after dark
    const m = new THREE.Mesh(new THREE.PlaneGeometry(19, 1.48), signMat);
    m.position.set(x + out * i * 0.035, LIP + 1.0, 0);
    m.rotation.y = turn;
    m.castShadow = face;
    g.add(m);
  }
}

export function canopy(g, parts, ground) {
  soffit(g);
  // rounded polished rim: straight along the eaves, rising to a point over the middle at both gable ends (photos)
  const rim = [];
  for (const x of [X0, X1]) rim.push(rod(v3(x, LIP + 0.1, -Z), v3(x, LIP + 0.1, Z), 0.17, 0.17, SILVER, 14));
  for (const z of [-Z, Z]) rim.push(rod(v3(X0, LIP + 0.1, z), v3(XR, LIP + PEAK + 0.1, z), 0.17, 0.17, SILVER, 14), rod(v3(XR, LIP + PEAK + 0.1, z), v3(X1, LIP + 0.1, z), 0.17, 0.17, SILVER, 14));
  g.add(mesh(merge(rim), chrome));
  // top skin: two sloping planes meeting at the ridge, with standing seams and a row of solar panels on each slope
  const run = Math.hypot(HALF, PEAK), tilt = Math.atan2(PEAK, HALF);
  for (const side of [-1, 1]) {
    const mx = XR + side * HALF / 2, my = TOP + PEAK / 2;
    parts.push(box(run, 0.08, Z * 2, 0xd3d8da, mx, my, 0, 0, 0, -side * tilt));
    for (let z = -Z + 1.2; z < Z; z += 1.77) parts.push(box(run - 0.3, 0.05, 0.05, 0xaeb6ba, mx, my + 0.06, z, 0, 0, -side * tilt));
    for (let z = -21; z <= 21; z += 7) parts.push(box(3.4, 0.1, 2.4, SILVER, mx, my + 0.12, z, 0, 0, -side * tilt), box(3.1, 0.04, 2.1, 0x3a5a76, mx, my + 0.19, z, 0, 0, -side * tilt));
  }
  // warm LED line just inside the canopy's rim, all round (dusk photo)
  const led = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc870, emissiveIntensity: 1.4 }), 1.4, 0.7);
  g.add(new THREE.Mesh(merge([
    ...[X0 + 0.2, X1 - 0.2].map((x) => rod(v3(x, LIP - 0.08, -Z), v3(x, LIP - 0.08, Z), 0.025, 0.025, 0xffffff, 5)),
    ...[-Z + 0.2, Z - 0.2].flatMap((z) => [rod(v3(X0, LIP - 0.08, z), v3(XR, LIP + PEAK - 0.08, z), 0.025, 0.025, 0xffffff, 5), rod(v3(XR, LIP + PEAK - 0.08, z), v3(X1, LIP - 0.08, z), 0.025, 0.025, 0xffffff, 5)]),
  ]), led));
  // rail that carries the letters
  for (const x of [X0 + 0.1, X1 - 0.1]) parts.push(box(0.1, 0.07, 19.4, SLATE, x, LIP + 0.27, 0));
  lettering(g, X0 + 0.02, -Math.PI / 2);
  // lights hung under the hall roof: four long warm-white tube rows, a pair of cool pools over the blue waiting seats, and a soft
  // wash down the length of the hall, so the benches, queue rails and boards read lit instead of dark
  g.add(new THREE.Mesh(merge([-6.4, -2.4, 1.6, 5.4].map((x) => new THREE.BoxGeometry(0.14, 0.08, 52).translate(x, LIP - 0.45, 0))),
    glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 0.3 }), 0xfff0d8, 1.2)));
  const hall = [];
  for (let z = -24; z <= 24; z += 8) for (const x of [-4.4, 3.4]) hall.push({ x, y: ground + 0.06, z, r: 9, halo: 0 });
  g.add(lightPools(hall, { power: 0.4, color: 0xe6edff }));
  g.add(lightPools([{ x: -1.6, y: ground + 0.6, z: 8, r: 8, halo: 0 }, { x: 1.4, y: ground + 0.6, z: 8, r: 8, halo: 0 }, { x: 0, y: ground + 0.06, z: 8, r: 11, halo: 0 }], { power: 0.7, color: 0xdfe9ff }));
  lettering(g, X1 - 0.02, Math.PI / 2);

  // polished posts in leaning pairs
  const posts = [];
  for (let z = -23; z <= 23; z += 11.5) {
    for (const x of [-6.4, 4.2]) {
      for (const s of [-1, 1]) {
        const foot = v3(x, ground, z + s * 0.18), head = v3(x + (x < 0 ? -0.5 : 0.5), ridge(x + (x < 0 ? -0.5 : 0.5)) - 0.55, z + s * 1.15);
        posts.push(rod(foot, head, 0.09, 0.17, SILVER, 14));
      }
      parts.push(cyl(0.34, 0.4, 0.12, DARK, x, ground + 0.06, z, 18));
    }
  }
  g.add(mesh(merge(posts), chrome));
}

// round ticket kiosk: brick-red drum, dark glass, a thin round hat
export function kiosk(g, parts, x, ground, z, r = 3.1) {
  parts.push(cyl(r, r, 1.1, BRICK, x, ground + 0.55, z, 40), cyl(r + 0.08, r + 0.08, 0.1, 0xb9804f, x, ground + 1.15, z, 40));
  parts.push(cyl(r + 0.05, r + 0.05, 0.08, DARK, x, ground + 0.06, z, 40));
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    parts.push(box(0.05, 0.9, 0.05, 0x5e2a20, x + Math.sin(a) * (r + 0.01), ground + 0.58, z + Math.cos(a) * (r + 0.01), a));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    parts.push(box(0.07, 2.2, 0.1, SILVER, x + Math.sin(a) * (r - 0.06), ground + 2.3, z + Math.cos(a) * (r - 0.06), a));
  }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.1, r - 0.1, 2.2, 40, 1, true), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x1c3540, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false }), 0xffcf8a, 1.4)); // the booth glows warm from inside after dark
  glass.position.set(x, ground + 2.3, z);
  g.add(glass);
  // inside the booth at night: a warm ring light under the roof and floor pools, so the counter and shelves read bright
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r - 0.5, 0.06, 8, 48).rotateX(Math.PI / 2).translate(x, ground + 3.35, z), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0a8, emissiveIntensity: 0.3 }), 0xffe0a8, 3.6)));
  g.add(lightPools([{ x, y: ground + 0.2, z, r: 7.5, hy: ground + 3.2, halo: 0 }, { x: x - 2.2, y: ground + 0.2, z, r: 5, halo: 0 }, { x: x + 2.2, y: ground + 0.2, z, r: 5, halo: 0 }], { power: 0.9, color: 0xffd9a0 }));
  // counter and lit shelves inside
  parts.push(cyl(r - 0.9, r - 0.9, 0.95, 0xd9a86a, x, ground + 0.5, z, 32), cyl(0.7, 0.7, 2.9, 0xf0dcb4, x, ground + 1.9, z, 20));
  parts.push(cyl(r + 0.5, r + 0.4, 0.14, SILVER, x, ground + 3.46, z, 48), cyl(r + 0.1, r + 0.45, 0.2, WHITE, x, ground + 3.62, z, 48), cyl(0.6, r + 0.1, 0.22, 0xd3d8da, x, ground + 3.82, z, 48));
  // sign bent round the front, facing the river (-x)
  const map = canvasTexture(1024, 96, (c) => {
    c.fillStyle = '#1f5f9e';
    c.fillRect(0, 0, 1024, 96);
    c.fillStyle = '#fff3d6';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 60px "Helvetica Neue", Arial, sans-serif';
    c.fillText('PHÒNG VÉ · TICKETS', 512, 52);
  }, { repeat: false });
  const face = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.2 });
  boostAtNight(face, 0.2, 0.7);
  for (const mid of [Math.PI * 1.5, Math.PI * 0.5]) {
    const sign = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.5, 40, 1, true, mid - 0.95, 1.9), face);
    sign.position.set(x, ground + 3.12, z);
    g.add(sign);
  }
}

// ticket gates, queue rails, timetable boards and bins on the way to the boats
export function fittings(g, parts, ground) {
  for (const z of [-2.2, -0.75, 0.75, 2.2]) {
    parts.push(box(1.4, 0.95, 0.24, SILVER, -10.6, ground + 0.48, z), box(1.46, 0.06, 0.3, DARK, -10.6, ground + 0.98, z), box(0.2, 0.05, 0.14, 0x2fbf7a, -11.1, ground + 1.03, z));
    if (z < 2) parts.push(box(0.08, 0.4, 0.5, 0x8fc4da, -10.6, ground + 0.7, z + 0.36));
  }
  for (const x of [-7.8, -6.2, -4.6]) {
    for (const z of [3.4, 5.6, 7.8]) parts.push(cyl(0.035, 0.035, 1, SILVER, x, ground + 0.5, z, 8), cyl(0.14, 0.16, 0.05, DARK, x, ground + 0.03, z, 12));
    parts.push(box(0.04, 0.07, 4.4, 0x1f5f9e, x, ground + 0.95, 5.6));
  }
  const map = canvasTexture(512, 320, (c) => {
    c.fillStyle = '#0f2f4f';
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#ffd36a';
    c.font = '700 40px "Helvetica Neue", Arial, sans-serif';
    c.fillText('GIỜ TÀU · TIMETABLE', 30, 56);
    c.font = '500 30px "Helvetica Neue", Arial, sans-serif';
    ['Bạch Đằng', 'Bình An', 'Thanh Đa', 'Hiệp Bình Chánh', 'Linh Đông'].forEach((n, i) => {
      c.fillStyle = '#ffffff';
      c.fillText(n, 30, 112 + i * 44);
      c.fillStyle = '#7fe0ff';
      c.fillRect(340, 90 + i * 44, 60, 20);
      c.fillRect(420, 90 + i * 44, 60, 20);
    });
  }, { repeat: false });
  const screen = boostAtNight(new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.45 }), 0.45, 0.35);
  for (const z of [-4.6, 9.4]) {
    parts.push(box(0.14, 1.5, 2.3, DARK, -7.2, ground + 1.9, z));
    for (const dz of [-0.9, 0.9]) parts.push(cyl(0.05, 0.05, 1.2, DARK, -7.2, ground + 0.6, z + dz, 8));
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.36), screen);
      m.position.set(-7.2 + s * 0.08, ground + 1.9, z);
      m.rotation.y = (s * Math.PI) / 2;
      g.add(m);
    }
  }
  for (const z of [-5.8, 10.8]) parts.push(cyl(0.28, 0.24, 0.9, 0x2f6fb0, -7.2, ground + 0.45, z, 18), cyl(0.31, 0.31, 0.08, SILVER, -7.2, ground + 0.94, z, 18));
  // rows of waiting seats between the ticket kiosk and Phúc Long's terrace
  for (const x of [-1.6, 1.4]) {
    for (let z = 5.5; z <= 10.5; z += 0.72) parts.push(box(0.5, 0.07, 0.6, 0x2f78bb, x, ground + 0.48, z), box(0.07, 0.46, 0.6, 0x2f78bb, x + 0.27, ground + 0.78, z)); // a lighter blue, so the seats read in the dark
    parts.push(box(0.08, 0.1, 5.6, SILVER, x, ground + 0.4, 8.0));
    for (const z of [5.7, 10.3]) parts.push(box(0.4, 0.38, 0.08, SILVER, x, ground + 0.19, z));
  }
}

// close-set upright bars between the posts of a rail, as on the real gangway
export function balusters(parts, points, height = 1.1) {
  points.slice(1).forEach((b, i) => {
    const from = v3(...points[i]), to = v3(...b), n = Math.max(1, Math.round(from.distanceTo(to) / 0.2));
    for (let k = 1; k < n; k++) {
      const p = from.clone().lerp(to, k / n);
      parts.push(rod(p.clone().setY(p.y + 0.1), p.clone().setY(p.y + height), 0.014, 0.014, WHITE, 5));
    }
    parts.push(rod(from.clone().setY(from.y + 0.1), to.clone().setY(to.y + 0.1), 0.025, 0.025, WHITE, 6));
  });
}

// the tall barred gate leaves at the head of the gangway, and a solar lamp
export function gangwayExtras(parts, top, ground, foot, dock) {
  for (const z of [-1.95, 1.95]) {
    for (const x of [top, top - 1.5]) parts.push(box(0.09, 1.85, 0.09, WHITE, x, ground + 0.92, z));
    for (const y of [0.14, 1.6, 1.84]) parts.push(box(1.5, 0.07, 0.07, WHITE, top - 0.75, ground + y, z));
    for (let k = 1; k < 9; k++) parts.push(box(0.035, 1.72, 0.035, WHITE, top - k * 0.167, ground + 0.98, z));
  }
  const x = foot - 8, z = 2;
  parts.push(cyl(0.07, 0.1, 5, 0xb9c0c6, x, dock + 2.5, z, 10), rod(v3(x, dock + 4.8, z), v3(x, dock + 5.05, z - 1.1), 0.045, 0.045, 0xb9c0c6, 8));
  parts.push(box(0.24, 0.12, 0.6, DARK, x, dock + 5.03, z - 1.25), box(0.2, 0.03, 0.5, 0xfff3cf, x, dock + 4.95, z - 1.25));
  parts.push(box(0.8, 0.05, 1.1, 0x1c2c4a, x, dock + 5.2, z, 0, 0.35), box(0.84, 0.03, 1.14, SILVER, x, dock + 5.17, z, 0, 0.35));
}
