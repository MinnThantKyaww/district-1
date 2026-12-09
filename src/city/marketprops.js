// Street-market props built as the real things are: moulded plastic stools and a low steel table,
// ventilated plastic crates with bottles in them, and LPG gas bottles with collar, valve and foot ring.
import { v3, box, cyl, ball, rod, merge } from './kit.js';

const shade = (hex, k) => {
  const r = ((hex >> 16) & 255) * k, g = ((hex >> 8) & 255) * k, b = (hex & 255) * k;
  return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b);
};

// the squat moulded stool: dished seat with a thick rim, slotted skirt, splayed legs, ring brace, rubber feet
export function plasticStool(x, z, c, y = 0) {
  const p = [], dark = shade(c, 0.62), lite = shade(c, 1.12);
  p.push(cyl(0.2, 0.2, 0.035, c, x, y + 0.425, z, 18), cyl(0.205, 0.205, 0.012, lite, x, y + 0.447, z, 18), cyl(0.165, 0.165, 0.012, dark, x, y + 0.447, z, 14));
  p.push(cyl(0.185, 0.2, 0.06, c, x, y + 0.385, z, 18));
  for (let a = 0; a < 6.28; a += 0.52) p.push(box(0.05, 0.022, 0.012, dark, x + Math.cos(a) * 0.194, y + 0.385, z + Math.sin(a) * 0.194, -a + Math.PI / 2));
  for (let k = 0; k < 4; k++) {
    const a = k * 1.571 + 0.78, cx = Math.cos(a), cz = Math.sin(a);
    p.push(rod(v3(x + cx * 0.13, y + 0.36, z + cz * 0.13), v3(x + cx * 0.19, y + 0.02, z + cz * 0.19), 0.017, 0.02, c, 6), cyl(0.024, 0.026, 0.02, 0x232323, x + cx * 0.19, y + 0.01, z + cz * 0.19, 6));
  }
  p.push(cyl(0.165, 0.165, 0.014, dark, x, y + 0.2, z, 4, 0, 0, 0.78));
  return p;
}

export function marketSet() {
  const parts = [];
  // a low round steel table with a rolled rim and a cross foot
  parts.push(cyl(0.44, 0.44, 0.03, 0xcfd4d6, 0, 0.64, 0, 22), cyl(0.455, 0.455, 0.02, 0xb4babd, 0, 0.625, 0, 22), cyl(0.035, 0.035, 0.6, 0x9da3a8, 0, 0.32, 0, 8));
  parts.push(box(0.5, 0.025, 0.045, 0x8d9498, 0, 0.012, 0), box(0.045, 0.025, 0.5, 0x8d9498, 0, 0.012, 0));
  // a tray with a tea pot and glasses
  parts.push(cyl(0.12, 0.12, 0.012, 0xd8d8d8, 0.12, 0.665, 0.08, 14), cyl(0.04, 0.05, 0.08, 0xd0782f, 0.12, 0.71, 0.08, 10), ball(0.03, 0xd0782f, 0.12, 0.76, 0.08, 1));
  for (const [dx, dz] of [[-0.12, -0.05], [-0.18, 0.08], [0.0, -0.18]]) parts.push(cyl(0.025, 0.02, 0.07, 0xe8f0f0, dx, 0.69, dz, 8));
  parts.push(...plasticStool(-0.6, 0.35, 0x2f6fc0), ...plasticStool(0.62, 0.3, 0xd2483a), ...plasticStool(-0.1, -0.68, 0x2f9a58), ...plasticStool(0.55, -0.45, 0xf2b03a));
  return merge(parts);
}

// a ventilated crate: base, corner posts, slatted sides with gaps, top rim, handle slots; bottles optional
function crate(c, x, y, z, ry, bottles) {
  const p = [], dark = shade(c, 0.7), W = 0.6, D = 0.42, H = 0.3;
  const place = (geo) => { geo.rotateY(ry).translate(x, y, z); return geo; };
  p.push(box(W, 0.03, D, dark, 0, 0.015, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(box(0.05, H, 0.05, c, sx * (W / 2 - 0.025), H / 2, sz * (D / 2 - 0.025)));
  for (const lv of [0.07, 0.15, 0.22]) {
    for (const sz of [-1, 1]) p.push(box(W, 0.045, 0.02, c, 0, lv, sz * (D / 2 - 0.01)));
    for (const sx of [-1, 1]) p.push(box(0.02, 0.045, D, c, sx * (W / 2 - 0.01), lv, 0));
  }
  p.push(box(W + 0.02, 0.03, 0.03, shade(c, 1.1), 0, H, D / 2 - 0.015), box(W + 0.02, 0.03, 0.03, shade(c, 1.1), 0, H, -D / 2 + 0.015));
  p.push(box(0.03, 0.03, D, shade(c, 1.1), W / 2 - 0.015, H, 0), box(0.03, 0.03, D, shade(c, 1.1), -W / 2 + 0.015, H, 0));
  if (bottles) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const bx = -0.21 + i * 0.14, bz = -0.12 + j * 0.12, g = (i + j) % 2 ? 0x2f7a3a : 0x6a4a22;
      p.push(cyl(0.035, 0.035, 0.2, g, bx, 0.2, bz, 8), cyl(0.014, 0.03, 0.06, g, bx, 0.33, bz, 8), cyl(0.016, 0.016, 0.012, 0xd9d9d9, bx, 0.365, bz, 6));
    }
  }
  return p.map(place);
}

function gasBottle(x, z, c) {
  const p = [];
  p.push(cyl(0.16, 0.16, 0.5, c, 0, 0.3, 0, 14), ball(0.16, c, 0, 0.55, 0, 1, 1, 0.55, 1), cyl(0.15, 0.17, 0.06, shade(c, 0.7), 0, 0.05, 0, 14), cyl(0.14, 0.14, 0.04, 0x3a3d40, 0, 0.64, 0, 8));
  p.push(cyl(0.13, 0.13, 0.02, 0x3a3d40, 0, 0.58, 0, 14), box(0.04, 0.05, 0.04, 0xd9a82f, 0, 0.68, 0), box(0.1, 0.012, 0.012, 0x777777, 0, 0.7, 0), cyl(0.162, 0.162, 0.014, shade(c, 0.8), 0, 0.31, 0, 14));
  return p.map((g) => g.translate(x, 0, z));
}

// two kinds of heap behind a stall, laid out in local space (the stall back is -z)
export function crateHeap(kind) {
  const p = [];
  if (kind === 0) p.push(...crate(0x2e7ac2, 0, 0, 0, 0, false), ...crate(0xd2483a, 0.02, 0.3, 0.01, 0.15, true), ...gasBottle(0.62, 0.05, 0x8a9096));
  else p.push(...crate(0x35a070, 0, 0, 0, 0.1, true), ...crate(0x35a070, 0.65, 0, 0.1, -0.1, false), ...crate(0xf2b03a, 0.62, 0.3, 0.08, 0.2, false), ...gasBottle(-0.5, 0.1, 0xc4301e));
  return merge(p);
}
