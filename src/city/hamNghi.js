// Hàm Nghi from the river road to Hồ Tùng Mậu: the planted strip between the through lanes and the side lane, street trees, parked bikes, and the
// pavement life outside Như Lan. Photos seen: maisonoffice.vn, laodong.vn (tree strips with a red and white kerb, bikes in a row, parasols).
import * as THREE from 'three';
import { box, cyl, merge, mesh, rng, instances, farCopy } from './kit.js';
import { MAT } from './materials.js';
import { shrub, leafMaterial, shadeTree, plant, flowerClump } from './plants.js';
import { parasol } from './parasol.js';
import { parkedBikes } from './parking.js';
import { scooter, stepBike } from './streetbikes.js';
import { CORAL, GOLD } from './underBridge.js';
import { fairyLights, treeSpots } from './walkLights.js';

const mid = (x) => 1028.8 + (x + 380) * 0.045 - 18;   // halfway between the mapped carriageways 146 and 284
export const NHU_LAN = [[-620, 964], [-588.5, 964], [-583, 984], [-620, 982.5]];
export function hamNghi() {
  const g = new THREE.Group(), stone = [], soil = [], kerb = [], bushes = [], coral = [], gold = [], trees = [], wood = [], cloth = [], r = rng(558); g.name = 'hamNghi';
  for (const [a, b] of [[-534, -466], [-458, -396]]) {
    for (let x = a; x < b; x += 2) {
      const z = mid(x + 1), ry = Math.atan2(2, 0.09);
      soil.push(box(2.3, 0.2, 2.02, 0x5f7f38, x + 1, 0.4, z, ry));
      for (const s of [-1, 1]) kerb.push(box(0.26, 0.3, 2.01, Math.floor((x - a) / 2) % 2 ? 0xf3eee2 : 0xc2453a, x + 1, 0.4, z + s * 1.28, ry));
      for (const s of [-0.6, 0.6]) bushes.push({ x: x + 1 + r.range(-0.3, 0.3), y: 0.46, z: z + s, s: r.range(0.55, 0.75), ry: r() * 6 });
      if (Math.floor((x - a) / 6) % 2) (Math.floor((x - a) / 12) % 2 ? coral : gold).push({ x: x + 0.5, y: 0.48, z, s: 0.85, ry: r() * 6 }, { x: x + 1.5, y: 0.48, z: z + 0.1, s: 0.8, ry: r() * 6 });
      if ((x - a) % 10 === 4) trees.push({ x: x + 1, y: 0.44, z, s: r.range(0.95, 1.1), ry: r() * 6 });
    }
    for (const x of [a, b]) kerb.push(cyl(1.4, 1.4, 0.3, 0xf3eee2, x, 0.4, mid(x), 20)), soil.push(cyl(1.15, 1.15, 0.2, 0x5f7f38, x, 0.46, mid(x), 20));
  }
  // bikes side by side at the kerb, noses to the street
  const spots = []; const line = (x0, x1, z, dz, ry) => { for (let x = x0; x < x1; x += 0.82) if (r() < 0.86) spots.push({ x, y: 0.05, z: z + (x - x0) * dz, ry }); };
  line(-535, -520, 992.9, 0.02, 0); line(-513, -503, 993.2, 0.02, 0); line(-613, -601, 985.6, 0.04, 0);
  g.add(parkedBikes([scooter(), stepBike()], spots, [0xb3202a, 0x23262b, 0xe9e7e0, 0x2f5f9e, 0x5c6670, 0x2e7d62], r));
  // Như Lan: parasols, low tables and stools on the corner pavement
  [[-597, 986.4, 0xd8402f], [-592.5, 986.8, 0x2f8a5b], [-588, 987, 0xf1e6cf]].forEach(([x, z, c], i) => {
    cloth.push(...parasol(x, 0.03, z, c, { r: 1.5 })); wood.push(box(0.9, 0.05, 0.6, 0xc9d0d3, x + 0.8, 0.6, z), box(0.06, 0.58, 0.06, 0x7d868a, x + 0.8, 0.32, z));
    for (const [u, w] of [[0.1, 0.1], [1.55, 0], [0.8, 0.62], [0.8, -0.62]]) wood.push(cyl(0.15, 0.19, 0.36, i % 2 ? 0x2f6fb0 : 0xc23b32, x + u, 0.21, z + w, 10));
  });
  const fairy = []; trees.forEach((t) => treeSpots(fairy, t.x, t.z, t.s, 0, r, t.y)); g.add(fairyLights(fairy));
  const leaf = (geo, l) => farCopy(instances(geo, leafMaterial, l, false));
  g.add(leaf(shrub(822, [0x3f7a2b, 0x5f9636]), bushes), leaf(flowerClump(823, CORAL), coral), leaf(flowerClump(824, GOLD), gold), plant(shadeTree(821, [0x427433, 0x82aa42]), trees));
  g.add(mesh(merge(kerb), MAT.stone()), mesh(merge(soil), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), mesh(merge(wood), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })), mesh(merge(cloth), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })));
  return g;
}
