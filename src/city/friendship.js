// Biểu tượng Hữu nghị Quốc tế (the International Friendship symbol, 2024) and the row of ASEAN flags on the Bạch Đằng riverside, in front of the
// old Customs House. Photos: tuoitre.vn (the disc with the city plates), nguoiquansat.vn, vietnamtourism.gov.vn (the ring from the front and edge on),
// baodautu.vn, kenh14.vn and the owner's Street View of April 2026 (eleven poles on a long red granite plinth, Brunei at the north end).
// Place: Google pin 10.771807, 106.7065754 = (-320, 906). It stands 7 m north of the pin here, so the way to Pier 3 stays open.
import * as THREE from 'three';
import { box, cyl, merge, mesh, paint, canvasTexture, rng, instances } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { shrub, flowerClump, leafMaterial, windTime } from './plants.js';

export const RING = { x: -319.2, z: 898.6, r: 4.2 };
const FLAGS = { a: [-326.9, 931.5], b: [-329.6, 972.5] };   // the plinth, along the road (satellite)
const LAWN = 6.2;
export const onFriendship = (x, z) => Math.hypot(x - RING.x, z - RING.z) < LAWN + 0.2;
const dx = FLAGS.b[0] - FLAGS.a[0], dz = FLAGS.b[1] - FLAGS.a[1], LONG = Math.hypot(dx, dz), RY = Math.atan2(dx, dz);
export const friendshipWalls = () => {
  const nx = dz / LONG * 0.6, nz = -dx / LONG * 0.6, { a, b } = FLAGS;
  return [Array.from({ length: 14 }, (_, i) => [RING.x + Math.cos(i / 14 * 6.2832) * 4, RING.z + Math.sin(i / 14 * 6.2832) * 4]), [[a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz]]];
};
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

// the ring: one band of bronze with soft edges that makes half a turn on its way round
function band(R, w, t) {
  const N = 160, M = 20, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, tw = a / 2 + Math.PI / 2 - Math.PI / 2 * 1.0, c = Math.cos(tw), s = Math.sin(tw);
    for (let j = 0; j <= M; j++) {
      const q = j / M * Math.PI * 2, cq = Math.cos(q), sq = Math.sin(q), e = 0.36, u = Math.sign(cq) * Math.abs(cq) ** e * w / 2, v = Math.sign(sq) * Math.abs(sq) ** e * t / 2;
      const rad = R + v * c - u * s * 0.8, ax = u * c + v * s;
      pos.push(ax, -Math.cos(a) * rad, Math.sin(a) * rad);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j, n = p + M + 1; idx.push(p, p + 1, n, p + 1, n + 1, n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// the top of the disc: a silver rim with two rows of dark plates (sister cities), a bronze middle with fine water lines and the river in silver
const CITIES = ['Osaka', 'Toronto', 'Busan', 'Lyon', 'Shanghai', 'Vientiane', 'Phnom Penh', 'San Francisco', 'Leipzig', 'Guangzhou', 'Seattle', 'Manila', 'Sevilla', 'Yangon', 'Barcelona', 'Vladivostok', 'Bangkok', 'Aichi', 'Minsk', 'Genève'];
const discMap = () => canvasTexture(1024, 1024, (c) => {
  c.translate(512, 512); c.fillStyle = '#c3c9ce'; c.beginPath(); c.arc(0, 0, 512, 0, 7); c.fill();
  for (const [n, r, o] of [[30, 455, 0], [26, 405, 0.1]]) for (let i = 0; i < n; i++) {
    c.save(); c.rotate(i / n * Math.PI * 2 + o); c.translate(0, -r); c.fillStyle = '#3f4448'; c.fillRect(-34, -13, 68, 26); c.fillStyle = '#e9e6dc'; c.font = '600 11px Georgia, serif'; c.textAlign = 'center'; c.fillText(CITIES[(i * 7 + (r > 420 ? 0 : 3)) % CITIES.length], 0, 4); c.restore();
  }
  c.fillStyle = '#b87f3c'; c.beginPath(); c.arc(0, 0, 368, 0, 7); c.fill(); c.save(); c.clip();
  for (let k = -80; k < 80; k++) { c.beginPath(); for (let x = -370; x <= 370; x += 14) c.lineTo(x, k * 9 + Math.sin(x * 0.014 + k * 0.05) * 26 + Math.sin(x * 0.037 - k * 0.11) * 7); c.lineWidth = 3; c.strokeStyle = k % 2 ? '#8a5a26' : '#d8a25a'; c.stroke(); }
  c.restore(); c.strokeStyle = '#d9dee2'; c.lineCap = 'round';
  for (const [w, p] of [[13, [[-40, -350], [60, -230], [-30, -110], [90, 0], [-20, 120], [70, 230], [-10, 350]]], [8, [[-330, -120], [-210, -60], [-120, -130], [-30, -110]]], [8, [[340, 120], [240, 60], [160, 90], [90, 0]]]]) { c.lineWidth = w; c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); c.stroke(); }
  c.strokeStyle = '#8a5a26'; c.lineWidth = 6; for (const r of [368, 344]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
}, { repeat: false });

// eleven flags in one picture, north to south as in Street View
const star = (c, x, y, r, col, turn = 0) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.39 : r, a = -Math.PI / 2 + turn + i * Math.PI / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const bars = (c, list) => { let y = 0; for (const [h, col] of list) { c.fillStyle = col; c.fillRect(0, y * 160, 240, h * 160 + 0.5); y += h; } };
const NATIONS = [
  (c) => { bars(c, [[1, '#f7e017']]); for (const [col, a, b] of [['#ffffff', 0, 34], ['#111111', 34, 66]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, a); c.lineTo(240, a + 94 - 34 * 0); c.lineTo(240, b + 94 - 34 * 0); c.lineTo(0, b); c.fill(); } c.fillStyle = '#cf1126'; c.fillRect(116, 42, 8, 70); c.beginPath(); c.arc(120, 84, 30, 0, Math.PI); c.lineTo(100, 84); c.arc(120, 84, 20, Math.PI, 0, true); c.fill(); c.fillRect(96, 116, 48, 8); disc(c, 120, 46, 9, '#cf1126'); },
  (c) => { bars(c, [[0.25, '#032ea1'], [0.5, '#e00025'], [0.25, '#032ea1']]); c.fillStyle = '#fff'; c.fillRect(74, 100, 92, 9); c.fillRect(82, 90, 76, 10); for (const [x, h] of [[90, 24], [120, 38], [150, 24]]) { c.beginPath(); c.moveTo(x - 9, 92); c.lineTo(x - 6, 92 - h * 0.6); c.lineTo(x, 92 - h); c.lineTo(x + 6, 92 - h * 0.6); c.lineTo(x + 9, 92); c.fill(); } },
  (c) => bars(c, [[0.5, '#e70011'], [0.5, '#ffffff']]),
  (c) => { bars(c, [[0.25, '#ce1126'], [0.5, '#002868'], [0.25, '#ce1126']]); disc(c, 120, 80, 32, '#fff'); },
  (c) => { bars(c, Array.from({ length: 14 }, (_, i) => [1 / 14, i % 2 ? '#ffffff' : '#cc0001'])); c.fillStyle = '#010066'; c.fillRect(0, 0, 120, 92); disc(c, 52, 46, 32, '#ffcc00'); disc(c, 62, 46, 28, '#010066'); star(c, 80, 46, 21, '#ffcc00'); star(c, 80, 46, 21, '#ffcc00', Math.PI / 5); },
  (c) => { bars(c, [[1 / 3, '#fecb00'], [1 / 3, '#34b233'], [1 / 3, '#ea2839']]); star(c, 120, 86, 56, '#fff'); },
  (c) => { bars(c, [[0.5, '#0038a8'], [0.5, '#ce1126']]); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(138, 80); c.lineTo(0, 160); c.fill(); disc(c, 46, 80, 15, '#fcd116'); for (const [x, y] of [[14, 24], [14, 136], [118, 80]]) star(c, x, y, 9, '#fcd116'); },
  (c) => { bars(c, [[0.5, '#ee2536'], [0.5, '#ffffff']]); disc(c, 44, 40, 29, '#fff'); disc(c, 56, 40, 28, '#ee2536'); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.4; star(c, 70 + Math.cos(a) * 16, 40 + Math.sin(a) * 16, 6.5, '#fff'); } },
  (c) => bars(c, [[1 / 6, '#a51931'], [1 / 6, '#f4f5f8'], [1 / 3, '#2d2a4a'], [1 / 6, '#f4f5f8'], [1 / 6, '#a51931']]),
  (c) => { bars(c, [[1, '#da251d']]); star(c, 120, 82, 48, '#ffff00'); },
  (c) => { bars(c, [[1, '#0039a6']]); disc(c, 120, 80, 47, '#fff'); disc(c, 120, 80, 43, '#ed2939'); c.strokeStyle = '#f9e300'; c.lineWidth = 3.4; for (let i = -4.5; i <= 4.5; i++) { c.beginPath(); c.moveTo(120 + i * 5.6, 50); c.quadraticCurveTo(120 + i * 2, 80, 120 + i * 5.6, 110); c.stroke(); } },
];
const flagMap = () => canvasTexture(1024, 512, (c) => NATIONS.forEach((draw, i) => { c.save(); c.translate((i % 4) * 256 + 8, Math.floor(i / 4) * 170 + 5); c.beginPath(); c.rect(-6, -4, 252, 168); c.clip(); draw(c); c.restore(); }), { repeat: false });

export function friendship() {
  const g = new THREE.Group(), stone = [], red = [], steel = [], iron = [], lamp = [], r = rng(906), { x: X, z: Z } = RING; g.name = 'friendship';
  // ---- a round terrace in the lawn: pale granite rings, a dark line, short ways out to the promenade and to Pier 3
  stone.push(cyl(LAWN, LAWN, 0.14, 0xcfc8ba, X, 0.09, Z, 64), cyl(5.5, 5.5, 0.02, 0x8d8a83, X, 0.165, Z, 64), cyl(5.3, 5.3, 0.02, 0xdcd5c7, X, 0.172, Z, 64));
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; stone.push(box(0.025, 0.008, 2, 0xa9a294, X + Math.sin(a) * 5.2, 0.183, Z + Math.cos(a) * 5.2, a)); }
  stone.push(box(6.4, 0.13, 2.6, 0xd4cdbf, X - 8.2, 0.29, Z, 0), box(2.8, 0.1, 5.4, 0xd4cdbf, X + 1.4, 0.1, Z + 7.6, 0));
  // ---- the disc: a brushed steel dish on a dark foot
  const metal = std({ roughness: 0.34, metalness: 0.75, envMapIntensity: 1.3 });
  const prof = [[3.5, 0], [3.55, 0.16], [4.1, 0.3], [4.2, 0.4], [4.18, 0.46]].map(([a, b]) => new THREE.Vector2(a, b));
  g.add(mesh(paint(new THREE.LatheGeometry(prof, 72), 0xb9c0c5).translate(X, 0.17, Z), std({ roughness: 0.34, metalness: 0.75, side: THREE.DoubleSide })));
  const map = discMap(), top = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.55, bumpMap: map, bumpScale: 1.2 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(4.19, 72).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(X, 0.635, Z), glowAtNight(top, 0xffc58a, 0.16)); face.receiveShadow = true; g.add(face);
  // ---- the bronze ring, its plane along the river, with the many-coloured star at its foot
  const bronze = new THREE.MeshStandardMaterial({ color: 0xc07c3a, roughness: 0.3, metalness: 0.72, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(band(2.45, 0.92, 0.56).translate(X, 0.6 + 2.45 + 0.34, Z), glowAtNight(bronze, 0xff9d4a, 0.13)); ring.castShadow = ring.receiveShadow = true; g.add(ring);
  const mark = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const s of [-1, 1]) mark.push(paint(new THREE.CircleGeometry(0.085, 4).scale(0.6, 1.25, 1).translate(0, 0.11, 0).rotateZ(a).rotateY(s * Math.PI / 2), [0xe23b3b, 0xf29a2e, 0xf6d23a, 0x45a35a, 0x2f7fc4, 0x7a4fb0][i]).translate(X + s * 0.49, 0.94, Z)); }
  g.add(new THREE.Mesh(merge(mark.map(clean)), std({ roughness: 0.4 })));
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, px = X + Math.cos(a) * 4.75, pz = Z + Math.sin(a) * 4.75; iron.push(cyl(0.13, 0.15, 0.1, 0x3a3f42, px, 0.22, pz, 12)); lamp.push(cyl(0.09, 0.09, 0.02, 0xffe6b8, px, 0.28, pz, 12)); }
  // ---- eleven flags on the long plinth of red granite: a pale edge line at its foot, a clipped hedge and flowers on the road side
  const mx = (FLAGS.a[0] + FLAGS.b[0]) / 2, mz = (FLAGS.a[1] + FLAGS.b[1]) / 2, at = (t, out = 0) => [FLAGS.a[0] + dx * t + dz / LONG * out, FLAGS.a[1] + dz * t - dx / LONG * out];
  red.push(box(1.1, 0.92, LONG, 0x7c342b, mx, 0.7, mz, RY), box(1.24, 0.1, LONG + 0.14, 0x93443a, mx, 1.2, mz, RY)); stone.push(box(1.5, 0.12, LONG + 0.4, 0xbdb5a6, mx, 0.36, mz, RY));
  for (let t = 1.4; t < LONG; t += 1.4) { const [x, z] = at(t / LONG); red.push(box(1.115, 0.86, 0.02, 0x5a241d, x, 0.72, z, RY)); }
  const H = 11.6, FW = 2.9, FH = 1.93, cloth = [], green = [], blooms = [];
  for (let i = 0; i < 11; i++) {
    const [x, z] = at((i + 0.5) / 11);
    red.push(box(0.62, 0.14, 0.62, 0x7c342b, x, 1.32, z, RY)); steel.push(cyl(0.055, 0.105, H, 0xd5d9db, x, 1.38 + H / 2, z, 12), cyl(0.16, 0.18, 0.1, 0xaeb4b8, x, 1.42, z, 14), cyl(0.1, 0.1, 0.08, 0xe6e2d2, x, 1.4 + H, z, 12));
    const f = new THREE.PlaneGeometry(FW, FH, 18, 6), uv = f.attributes.uv, p = f.attributes.position, hoist = [], sway = i * 1.7;
    for (let k = 0; k < uv.count; k++) { hoist.push(uv.getX(k), sway); uv.setXY(k, ((i % 4) * 256 + 8 + uv.getX(k) * 240) / 1024, 1 - (Math.floor(i / 4) * 170 + 5 + (1 - uv.getY(k)) * 160) / 512); p.setX(k, p.getX(k) + FW / 2 + 0.07); }
    f.setAttribute('fly', new THREE.Float32BufferAttribute(hoist, 2)); cloth.push(f.rotateY(Math.PI * 0.5 - 0.35).translate(x, 1.4 + H - FH / 2 - 0.25, z));
    const [lx, lz] = at((i + 0.5) / 11, 1.5); iron.push(box(0.22, 0.2, 0.3, 0x2c3134, lx, 0.5, lz, RY)); lamp.push(box(0.16, 0.03, 0.22, 0xfff0d0, lx, 0.62, lz, RY));
  }
  const flags = new THREE.MeshStandardMaterial({ map: flagMap(), roughness: 0.8, side: THREE.DoubleSide });
  flags.onBeforeCompile = (s) => {
    s.uniforms.uTime = windTime;
    s.vertexShader = 'attribute vec2 fly; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float q = fly.x; float w = sin(q * 6.5 - uTime * 4.2 + fly.y) * 0.24 + sin(q * 11.0 - uTime * 6.1 + fly.y * 2.0) * 0.07; transformed.x += w * q; transformed.y -= q * q * 0.28 + 0.05 * q * sin(uTime * 2.0 + fly.y);');
  };
  const lit = glowAtNight(flags, 0xfff1dc, 0.3); lit.emissiveMap = flags.map;
  const flown = new THREE.Mesh(merge(cloth), lit); flown.castShadow = true; g.add(flown);
  for (let t = 0.5; t < LONG - 0.3; t += 0.62) { const [x, z] = at(t / LONG, -1.05); green.push({ x, y: 0.36, z, ry: r() * 6, s: 0.62 + r() * 0.14 }); if (Math.floor(t / 3) % 2 === 0) { const [a, b] = at(t / LONG, 1.0); blooms.push({ x: a, y: 0.4, z: b, ry: r() * 6, s: 0.62 }); } }
  g.add(instances(shrub(907, [0x3f7a2c, 0x5a9336]), leafMaterial, green, false), instances(flowerClump(908, 0xf6c23c), leafMaterial, blooms, false));
  g.add(mesh(merge(stone.map(clean)), MAT.stone()), mesh(merge(red.map(clean)), std({ roughness: 0.28 })), mesh(merge(steel.map(clean)), metal), mesh(merge(iron.map(clean)), std({ roughness: 0.5, metalness: 0.5 })), mesh(merge(lamp.map(clean)), glowAtNight(std({ roughness: 0.4 }), 0xffe0ac, 1.5), false));
  return g;
}
