import { pierAt } from './layout.js';

export const GROUPS = [
  { at: () => pierAt(-8, 51), y: 0, ry: 0.4, mat: 0xd8453a, stripe: 0xf2efe6, edge: 0xf2b630, seed: 11, who: ['md1', 'md4', 'md5', 'md2'] },
  { at: () => pierAt(4, 55), y: 0, ry: -0.5, mat: 0x2f9a58, stripe: 0x4cb872, edge: 0xf2efe6, seed: 12, who: ['md3', 'md2', 'md1', 'md5', 'md4'] },
  { at: () => [122, 209], y: 0.08, ry: -0.2, mat: 0x18a3a8, stripe: 0x3cc4c8, edge: 0xf2efe6, seed: 14, who: ['md2', 'md5', 'md3', 'md1', 'md4'] },
  { at: () => [134.5, 309], y: 0, ry: 1.7, mat: 0x8660b8, stripe: 0xa584d4, edge: 0xf2efe6, seed: 15, who: ['md5', 'md3', 'md2', 'md4'] },
];

export const KITE_MATS = [[84, 524], [95, 541], [103, 526], [78, 548], [108, 551], [90, 513]]
  .map(([x, z], i) => ({ x, z, ry: i * 1.1 }));

// Cache the inverse rotations once. Only ground-level bikes use this test.
export function picnicTest(mats) {
  const areas = [];
  function add({ x, z, ry }, w, d) {
    areas.push({ x, z, c: Math.cos(ry), s: Math.sin(ry), w, d, radius: Math.hypot(w, d) });
  }
  for (const m of mats) add(m, 1.55, 1.55);
  for (const m of GROUPS) {
    const [x, z] = m.at();
    add({ x, z, ry: m.ry }, 2.1, 2.05);
  }
  for (const m of KITE_MATS) add(m, 1.2, 1.02);
  return (x, z, pad) => areas.some(a => {
    const dx = x - a.x, dz = z - a.z;
    if (Math.abs(dx) > a.radius + pad || Math.abs(dz) > a.radius + pad) return false;
    const u = Math.max(0, Math.abs(dx * a.c - dz * a.s) - a.w);
    const v = Math.max(0, Math.abs(dx * a.s + dz * a.c) - a.d);
    return u * u + v * v <= pad * pad;
  });
}
