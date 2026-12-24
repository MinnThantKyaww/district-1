// The roofs of The Galleria, seen from the bridge and the drone view. They were one grey checkerboard with equal boxes on it.
// What the photos show (aerials on infocanho.com and thuduc.iwater.vn): pale paved roofs, cream lift rooms that step up in the middle, and
// white ventilation boxes. My own design, prettier than real: the planted beds in rows between timber decks with slatted shades.
import { box, inside, rng } from './kit.js';

const CREAM = 0xe6dece, LIP = 0xd6cebd, SHADE = 0x4b4a46, SOIL = 0x5f8a35, WOOD = [0xa87545, 0x9a6a3c];

// ring: the roof outline (its walk edge); sd: the building's sides; y: the paving. Fills `solid` (merged with the building) and the plant lists.
export function roofTop(ring, sd, y, { solid, bushes, flowers, seed = 1 }) {
  const r = rng(9100 + seed), long = sd.reduce((a, b) => (b.len > a.len ? b : a)), ry = long.ry;
  const u = [long.tx, long.tz], v = [-long.tz, long.tx];
  const at = (a, b) => [long.x + u[0] * a + v[0] * b, long.z + u[1] * a + v[1] * b];
  const fits = (a, b, hw, hd, rooms) => {
    for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) if (!inside(ring, ...at(a + p * hw, b + q * hd))) return false;
    return !rooms.some((k) => Math.abs(k[0] - a) < hw + k[2] && Math.abs(k[1] - b) < hd + k[3]);
  };
  const put = (w, h, d, c, a, b, base) => { const [x, z] = at(a, b); solid.push(box(w, h, d, c, x, y + base + h / 2, z, ry)); };
  // every free place on a grid that follows the long side, both ways from it
  const cells = [];
  for (let b = -96; b <= 96; b += 8) for (let a = -96; a <= 192; a += 11) if (fits(a, b, 5.2, 3.7, [])) cells.push([a, b]);
  // the lift rooms: at most three, far apart, each a wide low part with a higher one on it, louvres and a thin roof edge
  const rooms = [];
  for (const [a, b] of cells) {
    if (rooms.length > 2 || rooms.some((k) => Math.hypot(k[0] - a, k[1] - b) < 30)) continue;
    rooms.push([a, b, 5.4, 3.8]);
    put(8.6, 2.7, 5.4, CREAM, a, b, 0); put(9.0, 0.2, 5.8, LIP, a, b, 2.7);
    put(4.4, 1.9, 4.0, CREAM, a - 1.2, b, 2.9); put(4.8, 0.18, 4.4, LIP, a - 1.2, b, 4.8);
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) put(3.0, 0.1, 0.08, SHADE, a + 2, b + q * 2.73, 0.7 + k * 0.28);
    for (const q of [-1, 1]) put(1.1, 2.1, 0.08, 0x6b4a35, a - 2.4, b + q * 2.73, 0);
    for (const k of [0, 1]) { put(1.3, 0.9, 1.3, 0xd9dad8, a + 2.2 + k * 1.6, b, 2.9); put(0.9, 0.08, 0.9, SHADE, a + 2.2 + k * 1.6, b, 3.8); }
  }
  // the rest: planted beds, and in every fourth place a timber deck under a slatted shade with two seats
  cells.forEach(([a, b], i) => {
    if (!fits(a, b, 4.2, 2.6, rooms)) return;
    if (i % 4 === 2) {
      for (let k = 0; k < 9; k++) put(8, 0.08, 0.5, WOOD[k % 2], a, b - 2.1 + k * 0.525, 0.02);
      for (const p of [-3.6, 3.6]) for (const q of [-1.9, 1.9]) put(0.16, 2.6, 0.16, SHADE, a + p, b + q, 0.08);
      for (const q of [-1.9, 1.9]) put(7.9, 0.2, 0.14, SHADE, a, b + q, 2.6);
      for (let k = 0; k < 16; k++) put(0.12, 0.16, 4.5, WOOD[k % 2], a - 3.6 + k * 0.48, b, 2.8);
      for (const p of [-1.9, 1.9]) { put(2.3, 0.4, 0.8, 0xeae4d8, a + p, b + 0.9, 0.1); put(2.3, 0.45, 0.18, 0xeae4d8, a + p, b + 1.3, 0.4); }
      put(1.2, 0.36, 0.7, WOOD[1], a, b - 0.4, 0.1);
      return;
    }
    put(8.2, 0.42, 5.0, LIP, a, b, 0); put(7.8, 0.06, 4.6, SOIL, a, b, 0.4);
    for (let k = 0; k < 13; k++) {
      const p = (k % 5 - 2) * 1.6 + r.range(-0.3, 0.3), q = (Math.floor(k / 5) - 1) * 1.5 + r.range(-0.25, 0.25), [x, z] = at(a + p, b + q);
      (k % 5 === i % 5 ? flowers : bushes).push({ x, y: y + 0.44, z, s: r.range(0.8, 1.25), ry: r() * 6 });
    }
  });
}
