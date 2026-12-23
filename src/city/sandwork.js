// The packed-sand lot, given a third dimension: gravel and pebbles that gather in drifts, fallen leaves under the trees,
// weedy tufts and tiny wildflowers along the edges, and a few flat stones half sunk into the ground.
import * as THREE from 'three';
import { v3, rng, instances, solid, paint } from './kit.js';
import { grassTuft, flowerClump, grassMaterial, leafMaterial } from './plants.js';
import { onDeckYard } from './deckYard.js';
import { inLot, inPads, inDjoy, inCrescent, TENTS, CASTLE, SUNDAY, RUIN } from './layout.js';

// sand you can really walk on: inside the lot, off the pads, courts, tents, castle and ruins
const free = (x, z, pad = 1) => inLot(x, z, 0.5) && !onDeckYard(x, z) && !inPads(x, z, pad) && !inDjoy(x, z) && !inCrescent(x, z, pad) && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + pad) && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r + pad && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > SUNDAY.w / 2 + pad && !(x > RUIN.x0 - pad && x < RUIN.x1 + pad && z > RUIN.z0 - pad && z < RUIN.z1 + pad);

function pebble(random, r, tone, flat) {
  const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, [random.range(0.8, 1.2), random.range(0.8, 1.2), random.range(0.8, 1.2)]);
    const j = seen.get(k);
    p.setXYZ(i, p.getX(i) * j[0] * 1.2, p.getY(i) * j[1] * flat, p.getZ(i) * j[2]);
  }
  g.computeVertexNormals();
  return paint(g, tone);
}

export function sandWork(random = rng(321)) {
  const g = new THREE.Group(), y = 0.08;
  const open = (x, z, pad = 1.2) => free(x, z, pad);
  // drifts of gravel: a few hundred clusters, each a handful of stones, plus single stones everywhere
  const stones = [[], [], []], tones = [0xb9b6ae, 0x9f9c95, 0xcfccc4, 0x85827c, 0xa8a59d, 0xdedbd2];
  const kinds = [0, 1, 2].map((k) => pebble(random, [0.06, 0.1, 0.16][k], tones[k], [0.55, 0.5, 0.45][k]));
  const put = (x, z, k) => stones[k].push({ x, y: y - 0.01, z, ry: random() * 6.3, s: random.range(0.7, 1.4), color: random.pick(tones) });
  for (let c = 0; c < 260; c++) {
    const cx = random.range(125, 268), cz = random.range(133, 300);
    if (!open(cx, cz)) continue;
    for (let i = 0; i < random.pick([6, 9, 14]); i++) {
      const a = random() * 6.3, d = Math.abs(random.range(-1, 1)) ** 1.6 * 1.1, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (open(x, z, 0.6)) put(x, z, random() < 0.7 ? 0 : 1);
    }
    if (random() < 0.3) put(cx, cz, 2);
  }
  for (let i = 0; i < 2600; i++) { const x = random.range(125, 268), z = random.range(133, 300); if (open(x, z, 0.6)) put(x, z, random() < 0.85 ? 0 : 1); }
  stones.forEach((list, k) => list.length && g.add(instances(kinds[k], solid, list, false)));

  // dry leaves that have fallen: flat flecks of tan, rust and olive, thicker round the edges where the trees are
  const leaf = paint(new THREE.PlaneGeometry(0.2, 0.11).rotateX(-Math.PI / 2), 0xffffff);
  const leaves = [], browns = [0xb9874a, 0x9a6a38, 0xc9a35a, 0x7d6a34, 0xa65a2c];
  for (let i = 0; i < 5200; i++) {
    const x = random.range(125, 268), z = random.range(133, 300);
    if (!open(x, z, 0.6) || (inLot(x, z, 9) && random() < 0.8)) continue;
    leaves.push({ x, y: y + 0.004, z, ry: random() * 6.3, s: random.range(0.7, 1.5), color: random.pick(browns) });
  }
  g.add(instances(leaf, solid, leaves, false));

  // weeds and small wildflowers creeping in along the edge of the lot
  const tufts = [], daisies = [], yellow = [];
  for (let i = 0; i < 2600 && tufts.length < 420; i++) {
    const x = random.range(120, 272), z = random.range(130, 302);
    if (!free(x, z, 0.8) || inLot(x, z, 7)) continue;
    tufts.push({ x, y, z, s: random.range(0.45, 0.95), ry: random() * 6.3 });
    if (random() < 0.12) (random() < 0.5 ? daisies : yellow).push({ x: x + random.range(-0.3, 0.3), y, z: z + random.range(-0.3, 0.3), s: random.range(0.5, 0.8), ry: random() * 6 });
  }
  // only against the kerb: further in they stood in the open paving
  for (const list of [tufts, daisies, yellow]) for (let i = list.length - 1; i >= 0; i--) if (inLot(list[i].x, list[i].z, 0.9)) list.splice(i, 1);
  if (tufts.length) g.add(instances(grassTuft(77), grassMaterial, tufts, false));
  if (daisies.length) g.add(instances(flowerClump(81, 0xffffff), leafMaterial, daisies, false));
  if (yellow.length) g.add(instances(flowerClump(82, 0xf4d03a), leafMaterial, yellow, false));
  return g;
}
