// Dressing for the Marina's outdoor stage, and the solid backs of the stone steps that face it.
// From photos of outdoor concert stages (Bing Images: Dreamstime "Outdoor concert stage with LED screens", Crystal Screen Events):
// the screen stands on a solid black deck, a row of moving-head lamps lines its foot, round lamps hang in rows under the roof,
// black drapes close the wings. The drum kit, the stands and the planter behind the steps are my own additions.
// Everything is in the Marina site frame: x toward the river, z toward the bridge.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';
import { glowAtNight } from './paint.js';

const BLACK = 0x15171b, IRON = 0x2f3238, STEEL = 0xaeb4bb;
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });

// a pleated black drape: a strip from (x0,z0) to (x1,z1), folded every 40 cm
function drape(x0, z0, x1, z1, y0, y1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.1), g = new THREE.PlaneGeometry(L, y1 - y0, n, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.4) * Math.PI * 2) * 0.07);
  g.computeVertexNormals();
  return g.rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

export function stageDressing({ SX, SW, SD, SH }) {
  const g = new THREE.Group(), dark = [], metal = [], lens = [], cloth = [], colour = [];
  const top = SH + 0.34, front = SX + SW / 2, back = SX - SW / 2;

  // ---- the foot and frame of the LED wall: daylight showed through a gap between it and the deck ----
  dark.push(box(0.55, 0.72, 30, BLACK, back + 1.05, top + 0.33, 0), box(0.4, 0.3, 29.6, BLACK, back + 1.0, 15.85, 0));
  for (const s of [-1, 1]) dark.push(box(0.7, 14.2, 0.75, BLACK, back + 1.0, 8.9, s * 14.85));   // wide enough to meet the wing drape
  // its back faces the road: a braced steel frame over black cloth
  for (let z = -15; z <= 15; z += 3) metal.push(box(0.1, 14.4, 0.12, 0x7d838b, back + 0.15, 8.9, z));
  for (const y of [2, 5.5, 9, 12.5, 16]) metal.push(box(0.1, 0.12, 30.2, 0x7d838b, back + 0.13, y, 0));
  // wings
  for (const s of [-1, 1]) cloth.push(drape(back + 1.2, s * 15.1, back + 7.4, s * 15.1, top, 18.6));

  // ---- deck: panel joints, a pleated skirt, side stairs ----
  for (let z = -14.4; z <= 14.4; z += 2.4) dark.push(box(SW - 2.2, 0.012, 0.035, 0x24262b, SX, top + 0.004, z));
  for (let x = back + 2.4; x < front - 1; x += 2.4) dark.push(box(0.035, 0.012, SD - 2.2, 0x24262b, x, top + 0.004, 0));
  cloth.push(drape(front + 0.1, -SD / 2, front + 0.1, SD / 2, 0.15, SH - 0.1));
  for (const s of [-1, 1]) {
    cloth.push(drape(back, s * (SD / 2 + 0.1), front, s * (SD / 2 + 0.1), 0.15, SH - 0.1));
    const x = front - 3, z0 = SD / 2 + 0.35, n = 5;
    for (let k = 0; k < n; k++) {
      const h = (top - 0.15) * (1 - (k + 1) / (n + 1)), z = s * (z0 + 0.17 + k * 0.34);
      dark.push(box(1.8, h, 0.34, 0x24272d, x, 0.15 + h / 2, z));
      metal.push(box(1.8, 0.03, 0.05, 0xd8c069, x, 0.16 + h, z + s * 0.14));           // a yellow safety edge on every tread
    }
    for (const dx of [-0.95, 0.95]) {
      const a = v3(x + dx, top + 0.95, s * (z0 - 0.1)), b = v3(x + dx, 1.4, s * (z0 + n * 0.34));
      metal.push(rod(a, b, 0.03, 0.03, STEEL, 8), rod(v3(a.x, top - 0.1, a.z), a, 0.03, 0.03, STEEL, 8), rod(v3(b.x, 0.15, b.z), b, 0.03, 0.03, STEEL, 8));
    }
  }

  // ---- moving-head lamps: a base, a yoke and a round head with a lens ----
  const head = (x, y, z, dx, dy, hang) => {
    const u = hang ? -1 : 1, d = v3(dx, dy, 0).normalize(), c = v3(x, y + u * 0.62, z), at = (t) => c.clone().addScaledVector(d, t);
    dark.push(box(0.5, 0.2, 0.5, BLACK, x, y + u * 0.1, z), box(0.16, 0.5, 0.07, IRON, x, y + u * 0.42, z - 0.29), box(0.16, 0.5, 0.07, IRON, x, y + u * 0.42, z + 0.29));
    dark.push(rod(at(-0.34), at(0.1), 0.17, 0.25, 0x1d2025, 14), rod(at(0.1), at(0.34), 0.25, 0.25, 0x1d2025, 14));
    metal.push(rod(at(0.3), at(0.36), 0.262, 0.262, 0x6b717a, 14));
    lens.push(rod(at(0.35), at(0.375), 0.21, 0.21, 0xffffff, 14));
  };
  for (let i = -6; i <= 6; i++) head(front - 1, 19.4, i * 2.3, -0.55, -1, true);
  for (let i = -3; i <= 3; i++) head(SX + 1, 18.85, i * 4.6, 0.35, -1, true);
  for (let i = -4; i <= 4; i++) head(back + 1.9, top, i * 3.3, 0.5, 1, false);

  // ---- the band's gear ----
  const rx = SX - 4, ry = top + 0.45;
  dark.push(box(4.4, 0.45, 5.4, 0x1c1f25, rx, top + 0.225, 0));
  metal.push(box(0.05, 0.06, 5.42, 0x8a9099, rx + 2.2, ry - 0.04, 0));
  const drum = (r, h, x, y, z, rz = 0) => { colour.push(cyl(r, r, h, 0xa3262e, x, y, z, 24, 0, rz)); for (const e of [-1, 1]) { const o = v3(Math.sin(-rz) * e * h / 2, Math.cos(rz) * e * h / 2, 0); metal.push(cyl(r + 0.02, r + 0.02, 0.04, STEEL, x + o.x, y + o.y, z, 24, 0, rz)); colour.push(cyl(r - 0.02, r - 0.02, 0.05, 0xf1ede2, x + o.x, y + o.y, z, 24, 0, rz)); } };
  drum(0.36, 0.5, rx + 0.5, ry + 0.38, 0, Math.PI / 2);
  drum(0.18, 0.26, rx + 0.35, ry + 0.95, -0.24, 0.25); drum(0.2, 0.28, rx + 0.35, ry + 0.95, 0.24, 0.25);
  drum(0.25, 0.45, rx - 0.35, ry + 0.42, 0.75); drum(0.19, 0.16, rx - 0.3, ry + 0.62, -0.6);
  for (const [x, y, z, r] of [[0.5, 1.45, -0.95, 0.3], [0.5, 1.55, 0.95, 0.34], [-0.3, 1.0, -1.05, 0.2]]) metal.push(rod(v3(rx + x, ry, z), v3(rx + x, ry + y, z), 0.018, 0.018, STEEL, 6), cyl(0.03, r, 0.05, 0xc9a24a, rx + x, ry + y, z, 28, 0, 0.12));
  dark.push(cyl(0.2, 0.2, 0.1, BLACK, rx - 0.95, ry + 0.52, 0, 18), cyl(0.03, 0.03, 0.5, IRON, rx - 0.95, ry + 0.25, 0, 8));
  for (const z of [-5.5, 0, 5.5]) {                                                    // microphones, each with a floor monitor
    const x = front - 4;
    dark.push(cyl(0.16, 0.18, 0.04, IRON, x, top + 0.03, z, 20), rod(v3(x, top, z), v3(x, top + 1.45, z), 0.016, 0.016, IRON, 6), rod(v3(x, top + 1.45, z), v3(x - 0.14, top + 1.56, z), 0.022, 0.03, IRON, 8));
    metal.push(rod(v3(x - 0.13, top + 1.55, z), v3(x - 0.2, top + 1.605, z), 0.045, 0.04, 0x9aa0a8, 10));
    dark.push(box(0.5, 0.42, 0.8, 0x1d2025, x + 1.5, top + 0.24, z, 0, 0, 0.6));
    metal.push(box(0.03, 0.34, 0.7, 0x3f444c, x + 1.29, top + 0.38, z, 0, 0, 0.6));
  }
  for (const s of [-1, 1]) for (const dz of [0, 1.05]) {                                // two amplifiers a side on the back line
    const x = rx + 0.4, z = s * (6.4 + dz);
    dark.push(box(0.6, 1.25, 0.95, 0x1b1d22, x, top + 0.66, z)); metal.push(box(0.03, 0.8, 0.84, 0x4a4f58, x + 0.31, top + 0.5, z), box(0.03, 0.16, 0.84, 0xb9a878, x + 0.31, top + 1.08, z));
  }

  g.add(mesh(merge(dark), std({ roughness: 0.55 })), mesh(merge(metal), std({ roughness: 0.4, metalness: 0.45 })), mesh(merge(colour), std({ roughness: 0.35 })));
  g.add(mesh(merge(cloth), new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 1, side: THREE.DoubleSide })));
  g.add(new THREE.Mesh(merge(lens), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xcfd8e2, roughness: 0.15, metalness: 0.3 }), 0xcfe2ff, 3.0)));
  return g;
}

// The four step slabs were 34 cm plates, each set 2.2 m further back, so from the river the upper ones hung in the air.
// Each now stands on a solid block; the tall river side is coursed granite with a coping, and a planter runs along its foot.
export function stepBacks() {
  const g = new THREE.Group(), stone = [], random = rng(5107), green = [], bloom = [];
  const tones = [0xc9bfab, 0xbfb49f, 0xd2c9b6];
  for (let i = 0; i < 4; i++) {
    const L = 56 - i * 6, x1 = 23.75 + i * 2.2, base = 0.18 + i * 0.34;
    if (i) stone.push(box(5.4, base - 0.05, L - 0.04, 0xa89e8b, x1 - 2.75, (base + 0.05) / 2, 0));
    // the river side, and the short returns where a slab stands clear of the longer one below it
    const H = base + 0.34, rows = Math.max(1, Math.round(H / 0.4)), h = (H - 0.12) / rows, inner = i < 3 ? L / 2 - 3 : 0;
    for (const s of i < 3 ? [-1, 1] : [0]) {
      const a = s ? inner : -L / 2, b = L / 2, n = Math.round((b - a) / 1.6), w = (b - a) / n;
      for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) stone.push(box(0.08, h - 0.025, w - 0.025, random.pick(tones), x1 + 0.03, 0.12 + h * (r + 0.5), (s || 1) * (a + w * (k + 0.5))));
      stone.push(box(0.36, 0.1, b - a + 0.1, 0xeee8d8, x1 - 0.02, H + 0.03, (s || 1) * (a + b) / 2));
    }
    for (const s of [-1, 1]) if (i) stone.push(box(2.2, base + 0.3, 0.07, 0xc9bfab, x1 - 1.1, (base + 0.4) / 2, s * (L / 2 + 0.02)));
  }
  for (const s of [-1, 1]) {                                                           // two planters, with a way between them
    const z = s * 9.8, L = 17;
    stone.push(box(0.16, 0.45, L, 0xe2d8c2, 31.3, 0.36, z), box(0.85, 0.3, L, 0x4a3a2c, 30.85, 0.33, z));
    for (const e of [-1, 1]) stone.push(box(0.95, 0.45, 0.16, 0xe2d8c2, 30.9, 0.36, z + e * L / 2));
    for (let k = 0; k < 20; k++) green.push({ x: 30.72 + random.range(-0.05, 0.05), y: 0.45, z: z - L / 2 + 0.55 + k * 0.84, ry: random() * 6.3, s: random.range(0.62, 0.75) });
    for (let k = 0; k < 30; k++) bloom.push({ x: 31.05, y: 0.46, z: z - L / 2 + 0.4 + k * 0.56, ry: random() * 6.3, s: random.range(0.6, 0.8) });
  }
  g.add(mesh(merge(stone), std({ roughness: 0.85 })), instances(shrub(5108, [0x3a7a30, 0x4a8f34]), leafMaterial, green, false), instances(flowerClump(5109, 0xff7a5c), leafMaterial, bloom, false));
  return g;
}

// the promenade benches: slats on two cast frames, backrest away from the river (they were two solid slabs)
export function quayBench(x, z, wood, iron) {
  for (let k = 0; k < 4; k++) wood.push(box(0.12, 0.045, 2.1, k % 2 ? 0x9a6b40 : 0xa67547, x - 0.2 + k * 0.145, 0.64, z));
  for (let k = 0; k < 3; k++) wood.push(box(0.04, 0.12, 2.1, k % 2 ? 0x9a6b40 : 0xa67547, x - 0.3 - k * 0.04, 0.8 + k * 0.16, z, 0, 0, 0.22));
  for (const e of [-0.85, 0.85]) {
    iron.push(box(0.56, 0.05, 0.06, IRON, x, 0.595, z + e), box(0.06, 0.42, 0.06, IRON, x + 0.24, 0.39, z + e), box(0.06, 0.42, 0.06, IRON, x - 0.24, 0.39, z + e), rod(v3(x - 0.26, 0.59, z + e), v3(x - 0.42, 1.2, z + e), 0.03, 0.03, IRON, 8));
    iron.push(box(0.5, 0.04, 0.07, IRON, x + 0.02, 0.86, z + e), box(0.05, 0.26, 0.05, IRON, x + 0.24, 0.73, z + e));
  }
}

// the picture on the LED screens: 0 = the wide wall, 1 = a narrow side column
export function screenPicture(kind) {
  const w = kind ? 256 : 2048, h = kind ? 1536 : 932, random = rng(88);
  return canvasTexture(w, h, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#050b20'); sky.addColorStop(0.55, '#14235a'); sky.addColorStop(0.86, '#5a2f6b'); sky.addColorStop(1, '#141433');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    // a firework shell: arcs that droop and fade, bright tips, a soft glow in the middle
    const burst = (x, y, r, col) => {
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const halo = c.createRadialGradient(x, y, 0, x, y, r); halo.addColorStop(0, col + '66'); halo.addColorStop(1, col + '00');
      c.fillStyle = halo; c.fillRect(x - r, y - r, r * 2, r * 2);
      for (const [k, n] of [[1, 44], [0.68, 30], [0.38, 18]]) for (let i = 0; i < n; i++) {
        const a = ((i + random() * 0.5) / n) * Math.PI * 2, R = r * k * random.range(0.88, 1.04), ex = x + Math.cos(a) * R, ey = y + Math.sin(a) * R + r * 0.12 * k;
        const fade = c.createLinearGradient(x, y, ex, ey); fade.addColorStop(0.15, col + '00'); fade.addColorStop(0.75, col + 'aa'); fade.addColorStop(1, '#fff6dc');
        c.strokeStyle = fade; c.lineWidth = r * 0.016; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6 - r * 0.05, ex, ey); c.stroke();
        c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(ex, ey, r * 0.015, 0, 6.3); c.fill();
      }
      c.restore();
    };
    if (kind) { burst(128, 260, 118, '#ffc95a'); burst(128, 760, 122, '#ff5a7a'); burst(128, 1260, 116, '#5accff'); return; }
    burst(270, 340, 235, '#ffc95a'); burst(1778, 340, 235, '#ff5a86'); burst(660, 500, 150, '#5accff'); burst(1388, 500, 150, '#b088ff');
    // the skyline over the river, with the tower and its garden floors in the middle
    const lit = (x, top, wd, col) => {
      c.fillStyle = col; c.fillRect(x, top, wd, 800 - top);
      for (let yy = top + 14; yy < 790; yy += 18) for (let xx = x + 8; xx < x + wd - 10; xx += 16) if (random() < 0.45) { c.fillStyle = random() < 0.75 ? '#ffd9a0' : '#8fb4ff'; c.fillRect(xx, yy, 8, 9); }
    };
    for (let x = 0; x < w;) { const wd = 60 + random() * 80; lit(x, 800 - random.range(50, 170), wd, '#0b1230'); x += wd + 4; }
    lit(964, 330, 120, '#0d1840');
    c.fillStyle = '#ffd98a'; for (let k = 0; k < 4; k++) c.fillRect(954, 420 + k * 15, 140, 5);
    c.fillRect(1022, 296, 4, 34);
    const river = c.createLinearGradient(0, 800, 0, h); river.addColorStop(0, '#2b2a5c'); river.addColorStop(1, '#0a1030');
    c.fillStyle = river; c.fillRect(0, 800, w, h - 800);
    for (let i = 0; i < 260; i++) { c.fillStyle = random.pick(['#ffd9a055', '#ff8aa044', '#7fc8ff44', '#c8a8ff44']); c.fillRect(random() * w, 806 + random() * 120, 20 + random() * 70, 3); }
    c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = '600 108px "Helvetica Neue", Arial, sans-serif'; c.fillText('SAIGON MARINA IFC', 1024, 136);
    c.fillStyle = '#ffd36a'; c.font = '500 54px "Helvetica Neue", Arial, sans-serif'; c.fillText('FIREWORKS  ·  PHÁO HOA', 1024, 222);
    // the joints between LED cabinets
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let x = 128; x < w; x += 128) c.fillRect(x, 0, 2, h); for (let y = 133; y < h; y += 133) c.fillRect(0, y, w, 2);
  }, { repeat: false });
}
