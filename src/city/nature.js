// Scanned plants and rocks from Poly Haven (CC0), shrunk by
// scripts/make-nature.py. Drawn many times, and hidden when far away.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rng, instances, farCopy } from './kit.js';
import { isOpen, ROAD, WALK, PARK_PATH } from './layout.js';
import { walkLine } from './kit.js';
import { flowerClump, shrub, grassTuft, leafMaterial, grassMaterial } from './plants.js';

const NAMES = ['rock_moss_set_01', 'fern_02', 'grass_medium_01', 'flower_gazania', 'shrub_01', 'island_tree_02'];
const loader = new GLTFLoader();

// kinds[name] = list of variants, each a list of meshes
export const nature = Promise.all(NAMES.map((name) => loader.loadAsync(`/models/nature/${name}.glb`))).then((files) => {
  const kinds = {};
  files.forEach((gltf, i) => {
    const name = NAMES[i], rock = name.startsWith('rock');
    kinds[name] = gltf.scene.children.map((node) => {
      const meshes = node.isMesh ? [node] : node.children;
      for (const { material } of meshes) {
        material.map.anisotropy = 16;
        if (rock) {
          material.side = THREE.FrontSide;
          material.color.setRGB(2.1, 1.95, 1.75);
          continue;
        }
        material.transparent = false;
        material.depthWrite = true;
        material.alphaTest = 0.45;
        material.side = THREE.DoubleSide;
        material.emissive.set(0xffffff); // light passing through the leaves
        material.emissiveMap = material.map;
        material.emissiveIntensity = 0.16;
        if (name === 'island_tree_02' || name === 'shrub_01') {
          // a sunny yellow-green; bark is left as it is
          if (material.name === 'island_tree_02.001') continue;
          material.color.setRGB(3.1, 2.4, 0.55);
          material.emissive.set(0xf0ff78);
          material.emissiveIntensity = 0.6;
        }
      }
      return meshes;
    });
  });
  return kinds;
});

// Heavy scanned plants (a tree is 60,000 triangles, a shrub 12,000) swap to a
// lighter copy when the camera is far away (farCopy in kit.js).
export function place(group, variant, items, cast = true) {
  if (!items.length) return;
  for (const { geometry, material } of variant) group.add(farCopy(instances(geometry, material, items, cast), 0.3, 3000));
}

// real plants and stones scattered through the park, in tiles that are only
// drawn when the camera is close
export function buildNature(openGround = () => true) {
  const group = new THREE.Group();
  group.userData.noMirror = true;
  const random = rng(311);
  const tiles = new Map();
  const TILE = 36;

  nature.then((kinds) => {
    const spots = new Map(); // "tile|kind|variant" -> items
    const add = (kind, x, z, s, y = 0.06) => {
      const v = Math.floor(random() * kinds[kind].length);
      const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}|${kind}|${v}`;
      if (!spots.has(key)) spots.set(key, []);
      spots.get(key).push({ x, y, z, s, ry: random() * 6.3 });
    };
    // loose, uneven edges beside the road and both paths
    for (const [line, off] of [[ROAD, 6.9], [WALK, 3.4], [PARK_PATH, 2.2]]) {
      for (const p of walkLine(line, 1.1)) {
        for (const side of [-1, 1]) {
          const o = off + random.range(-0.3, 1.1);
          const x = p.x + p.nx * side * o, z = p.z + p.nz * side * o;
          if (!isOpen(x, z, -2.4)) continue;
          const r = random();
          if (r < 0.52) add('grass_medium_01', x, z, random.range(1.6, 3.2));
          else if (r < 0.6) add('rock_moss_set_01', x, z, random.range(0.1, 0.28), -0.02);
          else if (r < 0.68) add('fern_02', x, z, random.range(0.6, 1.1));
          else if (r < 0.74) add('flower_gazania', x, z, random.range(1.4, 2.6));
        }
      }
    }
    // drifts of growth across the open lawns
    for (let i = 0; i < 900; i++) {
      const cx = random.range(110, 335), cz = random.range(-55, 275);
      if (!isOpen(cx, cz, 0.5)) continue;
      const r = random();
      if (r < 0.03) add('island_tree_02', cx, cz, random.range(1.7, 2.8));
      else if (r < 0.13) add('shrub_01', cx, cz, random.range(0.8, 1.6));
      else if (r < 0.26) add('rock_moss_set_01', cx, cz, random.range(0.25, 0.7), -0.08);
      const kind = random.pick(['grass_medium_01', 'grass_medium_01', 'grass_medium_01', 'fern_02', 'flower_gazania']);
      for (let k = 0; k < 6; k++) {
        const x = cx + random.range(-2, 2), z = cz + random.range(-2, 2);
        if (isOpen(x, z, -0.5)) add(kind, x, z, kind === 'fern_02' ? random.range(0.5, 1.2) : random.range(1.5, 3));
      }
    }
    // ornamental beds where trees were thinned: drifts of colour, tall grasses and soft shrubs
    // a vegetation map: planting gathers in soft patches, and the lawn between stays open
    const planted = (x, z) => Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.052 - 0.4) + 0.5 * Math.sin((x + z) * 0.11) > 0.45;
    const HUES = [0xe0408f, 0xf58a2a, 0xf7f2ea, 0xa88be8, 0xf6d33c, 0xff6f61, 0x5aa8f0];
    const beds = HUES.map(() => []), tufts = [], clumps = [];
    for (let i = 0; i < 2600; i++) {
      const cx = random.range(110, 335), cz = random.range(-55, 275);
      if (!isOpen(cx, cz, 1.5) || !planted(cx, cz)) continue;
      const k = Math.floor(random() * HUES.length), n = 5 + Math.floor(random() * 5);
      for (let j = 0; j < n; j++) {
        const x = cx + random.range(-1.6, 1.6), z = cz + random.range(-1.6, 1.6);
        if (isOpen(x, z, 0.5)) beds[k].push({ x, y: 0.06, z, s: random.range(0.7, 1.1), ry: random() * 6.3 });
      }
      const x = cx + random.range(-2.2, 2.2), z = cz + random.range(-2.2, 2.2);
      if (isOpen(x, z, 0.5)) (random() < 0.5 ? tufts : clumps).push({ x, y: 0.06, z, s: random.range(0.5, 0.9), ry: random() * 6.3 });
    }
    // Cull after generation to keep the rest of the seeded planting stable.
    for (const list of [...beds, tufts, clumps]) {
      for (let i = list.length - 1; i >= 0; i--) if (!openGround(list[i])) list.splice(i, 1);
    }
    beds.forEach((items, k) => items.length && group.add(instances(flowerClump(400 + k, HUES[k]), leafMaterial, items, false)));
    if (tufts.length) group.add(instances(grassTuft(421), grassMaterial, tufts, false));
    if (clumps.length) group.add(instances(shrub(423, [0x5f9a2c, 0x86b03a, 0xb4b94c]), leafMaterial, clumps, false));
    for (const [key, candidates] of spots) {
      const items = candidates.filter(openGround);
      if (!items.length) continue;
      const [at, kind, v] = key.split('|');
      if (!tiles.has(at)) {
        const [i, j] = at.split(',').map(Number);
        const tile = new THREE.Group();
        tile.userData.at = new THREE.Vector3((i + 0.5) * TILE, 0, (j + 0.5) * TILE);
        tiles.set(at, tile);
        group.add(tile);
      }
      const big = kind === 'island_tree_02';
      const before = tiles.get(at).children.length;
      place(tiles.get(at), kinds[kind][v], items, big || kind === 'rock_moss_set_01' || kind === 'shrub_01');
      for (const mesh of tiles.get(at).children.slice(before)) mesh.userData.reach = big ? 520 : kind === 'shrub_01' ? 190 : 105;
    }
  });

  return {
    group,
    update(camera) {
      for (const tile of tiles.values()) {
        const d = tile.userData.at.distanceTo(camera.position);
        for (const mesh of tile.children) mesh.visible = d < mesh.userData.reach;
      }
    },
  };
}
