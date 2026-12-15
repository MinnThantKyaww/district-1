// Street light at night on the mapped main roads: a warm pool on the carriageway every ~40 m and a small halo at lamp height.
// One instanced pair of meshes for the whole city (see glow.js), only visible after dark. Lamp positions are by rule, not surveyed.
import { lightPools } from './glow.js';

const WIDE = { trunk: 20, primary: 19, secondary: 15, tertiary: 12, trunk_link: 12, primary_link: 11, secondary_link: 10, tertiary_link: 9 };
const GAP = 38;

export function roadLights(map) {
  const spots = [];
  for (const r of map.roads) {
    const w = WIDE[r.kind];
    if (!w) continue;
    let carry = GAP / 2;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      for (let d = carry; d < L; d += GAP) { const t = d / L; spots.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: 0.14, r: w * 1.15, halo: 1.2, hy: 8.5 }); carry = d + GAP - L; }
      if (L < carry) carry -= L;
    }
  }
  return lightPools(spots, { power: 0.5, color: 0xffc87a });
}
