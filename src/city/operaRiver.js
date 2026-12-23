// The river side of The Opera Residence, after photos posted in 2026 (batdongsan.com.vn, metropolethuthiem.net, cityrise.vn, land24h.com.vn):
// the covered way to the court opens through a dark ribbed portal lettered "THE OPERA" with a glowing bronze ceiling and planting
// in its mouth; the pavement has long stone planters with timber seats, granite bands and two café terraces; the wall that holds up
// the pool, once a blank dark band, has a tiled spill edge, bronze fins and a planted ledge. The terraces and planters are my own layout.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { parasol } from './parasol.js';
import { shrub, flowerClump, leafMaterial, shadeTree, plant } from './plants.js';

const DARK = 0x3d4043, STONE = 0xcfc7b8, TEAK = 0xa56c3e, BRONZE = 0xb8803f, BLACK = 0x26282b, CREAM = 0xf0e6d2, CLAY = 0xc8694a;

export function operaRiver({ sides, at: along, DECK, BASE, fine, flat }) {
  const g = new THREE.Group(), r = rng(733), std = (o) => new THREE.MeshStandardMaterial(o);
  const matte = std({ vertexColors: true, roughness: 0.78 }), metal = std({ vertexColors: true, roughness: 0.4, metalness: 0.5 });
  const lampM = glowAtNight(std({ color: 0xfff0d2, roughness: 0.4 }), 0xffc878, 2);
  const m = [], st = [], lit = [], cloth = [], green = [], bloom = [], coral = [], trees = [], pools = [];
  const put = (list, s, sx, sy, sz, c, d, y, o) => { const [x, z] = along(s, d, o); list.push(box(sx, sy, sz, c, x, y, z, s.ry)); };
  const river = sides[9], GATE = 12.86;

  // ---- the portal at the mouth of the covered way ----
  {
    const W = 15, s = river;
    put(m, s, W, 1.25, 0.24, DARK, GATE, 5.0, 1.95);
    for (let d = -W / 2 + 0.12; d < W / 2; d += 0.24) put(m, s, 0.09, 1.21, 0.1, 0x4a4e52, GATE + d, 5.0, 2.1);                                   // the ribs of the metal
    put(m, s, W + 0.3, 0.1, 2.5, 0x55595d, GATE, 5.67, 0.95); put(m, s, W, 0.08, 0.3, BRONZE, GATE, 4.36, 1.95);
    for (const e of [-1, 1]) { put(m, s, 0.75, 4.4, 1.9, DARK, GATE + e * (W / 2 - 0.38), 2.3, 1.1); put(lit, s, 0.05, 3.9, 0.06, 0xfff0d2, GATE + e * (W / 2 - 0.8), 2.3, 1.98); }
    const ceiling = []; put(ceiling, s, W - 1.6, 0.05, 1.7, 0xc98f4e, GATE, 4.42, 0.95);
    for (let d = -6; d <= 6; d += 1.5) put(ceiling, s, 0.05, 0.05, 1.7, 0x8a5c2c, GATE + d, 4.38, 0.95);
    const c = mesh(flat(ceiling), glowAtNight(std({ vertexColors: true, roughness: 0.3, metalness: 0.75, emissive: 0xffb060, emissiveIntensity: 0.12 }), 0xffa850, 0.5)); c.castShadow = false; g.add(c);
    const tex = canvasTexture(1024, 160, (k) => {
      k.clearRect(0, 0, 1024, 160); k.fillStyle = '#fff'; k.textBaseline = 'alphabetic';
      const parts = [['THE ', 92], ['O', 138], ['PERA', 92]], font = (z) => { k.font = `600 ${z}px "Gill Sans", Optima, Candara, sans-serif`; };
      let w = 0; for (const [t, z] of parts) { font(z); w += k.measureText(t).width; }
      let x = 512 - w / 2; for (const [t, z] of parts) { font(z); k.fillText(t, x, z > 100 ? 130 : 118); x += k.measureText(t).width; }
    }, { repeat: false });
    const name = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1), glowAtNight(std({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }), 0xfff0d8, 1.1));
    const [nx, nz] = along(s, GATE, 2.2); name.position.set(nx, 5.02, nz); name.rotation.y = s.turn; g.add(name);
    // a planted island in the mouth, with a way past it on both sides
    planter(s, GATE, 4.7, 4.6, 1.7, true);
    { const [x, z] = along(s, GATE, 4.7); trees.push({ x, y: 0.62, z, s: 0.42, ry: 1.2 }); }
    for (const e of [-1, 1]) { const [x, z] = along(s, GATE + e * 5, 2.8), [px, pz] = along(s, GATE + e * 2.6, 2.6); pools.push({ x, y: 0.24, z, r: 3.4, halo: 0, hy: 2 }, { x: px, y: 0.24, z: pz, r: 3, halo: 0, hy: 2 }); }
  }

  // ---- long stone planters by the kerb, each with a timber seat on the building side ----
  function planter(s, d, o, L, D, low) {
    put(st, s, L, 0.5, D, STONE, d, 0.41, o); put(st, s, L + 0.1, 0.07, D + 0.1, 0xe2dbcd, d, 0.665, o); put(st, s, L - 0.3, 0.04, D - 0.3, 0x4a3d2c, d, 0.69, o); put(st, s, L - 0.1, 0.06, D - 0.1, BLACK, d, 0.19, o);
    const n = Math.round(L / 0.46), rows = D > 1.4 ? [-0.5, -0.05, 0.42] : [-0.28, 0.2];
    for (let i = 0; i < n; i++) rows.forEach((q, k) => {
      const [x, z] = along(s, d - L / 2 + (i + 0.5) * (L / n) + (r() - 0.5) * 0.1, o + q), spotAt = { x, y: 0.68, z, ry: r() * 6 };
      if (k === rows.length - 1 || low && k === 0) (Math.floor(i / 4 + d) % 2 ? bloom : coral).push({ ...spotAt, s: 0.5 + r() * 0.14 }); else green.push({ ...spotAt, s: 0.58 + r() * 0.2 });
    });
  }
  const seat = (s, d, o) => {
    for (let k = 0; k < 4; k++) put(st, s, 2.4, 0.05, 0.1, k % 2 ? TEAK : 0x98623a, d, 0.6, o - 0.18 + k * 0.12);
    for (const e of [-0.95, 0.95]) put(st, s, 0.08, 0.42, 0.42, BLACK, d + e, 0.37, o);
  };
  for (const [i, ds] of [[8, [11.5, 28]], [9, [28, 44]], [10, [12, 27.5]]]) for (const d of ds) {
    const s = sides[i]; if (d + 3 > s.len) continue;
    planter(s, d, 8.25, 5.2, 1.15); seat(s, d - 1.35, 7.35); seat(s, d + 1.35, 7.35);
    const [x, z] = along(s, d, 7.2); pools.push({ x, y: 0.22, z, r: 3, halo: 0, hy: 2 });
    for (const e of [-2.9, 2.9]) { put(m, s, 0.12, 0.7, 0.12, BLACK, d + e, 0.5, 8.25); put(lit, s, 0.13, 0.12, 0.13, 0xfff0d2, d + e, 0.91, 8.25); }
  }

  // ---- granite bands in the paving: one along the kerb, one across at every bay ----
  const bands = [];
  for (const i of [8, 9, 10]) {
    const s = sides[i];
    put(bands, s, s.len, 0.02, 0.42, 0x6d6a66, s.len / 2, 0.176, 8.86 - 1.55); put(bands, s, s.len, 0.02, 0.24, 0x6d6a66, s.len / 2, 0.176, 1.95);
    const n = Math.round(s.len / 6.2); for (let b = 1; b < n; b++) put(bands, s, 0.3, 0.02, 5.2, 0x8a867f, (s.len / n) * b, 0.175, 4.6);
  }
  const bandMesh = mesh(flat(bands), std({ vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); bandMesh.castShadow = false; g.add(bandMesh);

  // ---- two café terraces on teak boards under cream and clay parasols ----
  const terrace = (s, d0, d1) => {
    const mid = (d0 + d1) / 2, L = d1 - d0;
    for (let o = 2.35; o < 5.15; o += 0.2) put(st, s, L, 0.05, 0.18, (o * 5 | 0) % 2 ? 0xa9784c : 0x9f6e44, mid, 0.2, o);
    for (let d = d0 + 1.7, k = 0; d < d1 - 1; d += 3.5, k++) {
      const [x, z] = along(s, d, 3.75), y = 0.225;
      cloth.push(...parasol(x, y, z, k % 2 ? CLAY : CREAM, { r: 1.65, pole: 0x6a5238 }));
      const [bx, bz] = along(s, d, 3.75); st.push(cyl(0.3, 0.34, 0.1, 0x55524c, bx, y + 0.05, bz, 16));
      const [tx, tz] = along(s, d + 1.25, 3.75);
      st.push(cyl(0.4, 0.4, 0.035, 0xf0ebe0, tx, y + 0.73, tz, 24), cyl(0.03, 0.03, 0.7, BLACK, tx, y + 0.36, tz, 8), cyl(0.24, 0.26, 0.03, BLACK, tx, y + 0.02, tz, 16));
      for (const [a, c] of [[0.4, 0xffffff], [2.6, 0x7a4a2e], [4.4, 0xffffff]]) st.push(cyl(0.036, 0.03, 0.09, c, tx + Math.cos(a) * 0.2, y + 0.79, tz + Math.sin(a) * 0.2, 10));
      for (const a of [0.5, 2.6, 4.7]) {                                                                                                            // rattan tub chairs round the table
        const cx = tx + Math.cos(a) * 0.86, cz = tz + Math.sin(a) * 0.86;
        st.push(cyl(0.25, 0.22, 0.07, 0xe9dfcf, cx, y + 0.45, cz, 14));
        for (const q of [0.8, 2.36, 3.93, 5.5]) st.push(cyl(0.016, 0.016, 0.44, BLACK, cx + Math.cos(q) * 0.19, y + 0.22, cz + Math.sin(q) * 0.19, 5));
        const arc = Array.from({ length: 9 }, (_, i) => { const q = a - 1.25 + i * 0.3125; return [cx + Math.cos(q) * 0.26, cz + Math.sin(q) * 0.26, 0.74 + 0.1 * Math.sin(Math.PI * i / 8)]; });
        arc.forEach(([ax, az, h], i) => { st.push(rod(v3(ax, y + 0.46, az), v3(ax, y + h, az), 0.022, 0.022, 0xb98a55, 5)); if (i) st.push(rod(v3(arc[i - 1][0], y + arc[i - 1][2], arc[i - 1][1]), v3(ax, y + h, az), 0.026, 0.026, 0xa87848, 5)); });
      }
      pools.push({ x: tx, y: 0.25, z: tz, r: 2.6, halo: 0, hy: 2 });
    }
    // a festoon along the outer edge between slim posts
    const posts = [d0 + 0.2, mid, d1 - 0.2];
    for (const d of posts) { put(m, s, 0.06, 3, 0.06, BLACK, d, 1.7, 5.1); }
    for (let k = 1; k < 3; k++) for (let i = 0; i <= 10; i++) { const u = i / 10, d = posts[k - 1] + (posts[k] - posts[k - 1]) * u, y = 3.15 - 0.42 * 4 * u * (1 - u), [x, z] = along(s, d, 5.1); lit.push(cyl(0.045, 0.045, 0.09, 0xfff0d2, x, y - 0.06, z, 8));
      if (i) { const v = (i - 1) / 10, [px, pz] = along(s, posts[k - 1] + (posts[k] - posts[k - 1]) * v, 5.1); m.push(rod(v3(px, 3.15 - 0.42 * 4 * v * (1 - v), pz), v3(x, y, z), 0.01, 0.01, BLACK, 4)); } }
  };
  terrace(river, 33, 40.6); terrace(sides[8], 21, 35.4);

  // ---- the wall under the pool: spill edge, fins, planted ledge (in the deck's own frame) ----
  const wall = new THREE.Group(); wall.position.set(DECK.x, BASE, DECK.z); wall.rotation.y = DECK.ry; g.add(wall);
  {
    const X = -5.98, z0 = -35.5, z1 = 26.5, L = z1 - z0, mid = (z0 + z1) / 2, w = [], leaf = [], drops = [];
    w.push(box(0.08, 0.16, L, 0xcdbfa8, X - 0.1, 3.28, mid), box(0.1, 0.12, L, 0x7a6246, X - 0.1, 0.92, mid), box(0.75, 0.62, L, STONE, X - 0.42, 0.33, mid), box(0.83, 0.07, L + 0.1, 0xe2dbcd, X - 0.42, 0.66, mid));
    const fins = []; for (let z = z0 + 0.15; z < z1; z += 0.42) fins.push({ x: X - 0.14, y: 2.1, z, sx: 0.24, sy: 2.3, sz: 0.09 });
    wall.add(instances(new THREE.BoxGeometry(1, 1, 1), std({ color: 0xb08a5c, roughness: 0.6, metalness: 0.1 }), fins));
    const tiles = canvasTexture(256, 64, (k) => { for (let a = 0; a < 32; a++) for (let b = 0; b < 8; b++) { const h = 186 + r() * 10, li = 40 + r() * 16; k.fillStyle = `hsl(${h} 48% ${li}%)`; k.fillRect(a * 8, b * 8, 7.4, 7.4); } });
    tiles.repeat.set(L / 3.2, 1);
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.8).rotateY(-Math.PI / 2), std({ map: tiles, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.4 })); spill.position.set(X - 0.06, 3.76, mid); wall.add(spill);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, L), lampM); strip.position.set(X - 0.17, 3.18, mid); wall.add(strip);
    for (let z = z0 + 0.4; z < z1; z += 0.62) { const wave = Math.sin(z * 0.5) + Math.sin(z * 0.21 + 1); (wave > 1.1 ? drops : leaf).push({ x: X - 0.5 + (r() - 0.5) * 0.12, y: 0.66, z, s: 0.72 + r() * 0.34, ry: r() * 6 }); }
    wall.add(mesh(flat(w), matte), instances(shrub(641, [0x3f8a1e, 0x58a522, 0x79b13c]), leafMaterial, leaf, false), instances(flowerClump(643, 0xd83a86), leafMaterial, drops, false));
  }

  const lamps = mesh(flat(lit), lampM); lamps.castShadow = false;
  g.add(mesh(flat(m), metal), mesh(flat(st), matte), lamps, mesh(flat(cloth), std({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), plant(shadeTree(91, [0x4a9a2a, 0x6fae34], [0xfff6e0]), trees, false));
  g.add(fine(instances(shrub(631, [0x3f8a1e, 0x58a522, 0x79b13c]), leafMaterial, green, false), instances(flowerClump(633, 0xf6efe2), leafMaterial, bloom, false), instances(flowerClump(635, 0xf2735c), leafMaterial, coral, false)));
  g.add(lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
