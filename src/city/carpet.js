// Real grass blades on the park lawns and the District 1 riverside lawns, only around the camera (the garden recipe:
// dense up close, the ground shader carries the look further away). The field
// follows the camera in steps; every lawn spot keeps the same tuft each time.
import * as THREE from 'three';
import { isOpen, ZONE } from './layout.js';
import { inside } from './kit.js';
import { grassTuft, lawnPatch, grassMaterial } from './plants.js';
import { BANK, inRiverWalk } from './riverwalk.js';
import { inBachDang, PIER2, PIER3 } from './bachdang.js';
import { inMeLinh } from './circletowers.js';
import { inD1Paved } from './d1streets.js';
import { inBdPark } from './bdpark.js';
import { inMelinhLot } from './melinhsite.js';
import { ROAD_WIDTH } from './far.js';
import { marinaLawn } from './marina.js';
import { courtLawn } from './marinaCourt.js';
import { underBridgeLawn } from './underBridge.js';
import { operaGardenLawn } from './operaGarden.js';
import { riverParkPaved } from './riverPark.js';
import { onFriendship } from './friendship.js';
import { ruinLawn } from './ruinGarden.js';
import { deckLawn } from './deckYard.js';
import { merLawn } from './lemeridien.js';
import { lotteLawn } from './lotte.js';
import { museumYardLawn } from './museumYard.js';
import { stageLawn } from './stageGarden.js';
import { majLawn } from './nguyenHue.js';
import { flagLawn } from './flagQuay.js';
import { pocketLawn } from './pocketGardens.js';
import { islandLawn } from './riverIsland.js';
import { metroLawn } from './metroGarden.js';
import { operaPaved } from './residence.js';

const CELL = 0.55;   // one tuft per cell
const REACH = 30;   // metres of blades round the camera
const STEP = 2;     // rebuild after the camera moves this far
const HIGH = 26;    // above this the blades cannot be seen
const SPAN = Math.ceil(REACH / CELL);

const hash = (i, j, k) => {
  const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
// tall, loose grass in some patches, short mown lawn in others
const lush = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.09 - 0.7) + 0.2 * Math.sin((x - z) * 0.23);

// the District 1 riverside: lawns from the map's green polygons, within 60 m of the promenade,
// kept off roads, paths, buildings, the station areas and the pier plazas
const STRIP = 60, BUCKET = 32;
const nearBank = (x, z) => {
  for (let i = 0; i < BANK.length - 1; i++) {
    const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < STRIP) return true;
  }
  return false;
};
const pierZone = (x, z) => [PIER2, PIER3].some((P) => x > P.x - 14 && x < P.x + 4 && z > P.z - 24 && z < P.z + 24);
const pierPlaza = (x, z) => [PIER2, PIER3].some((P) => x > P.x - 16.8 && x < P.x + 0.8 && z > P.z - 24 && z < P.z + 30);
function riversideLawn(map) {
  if (!map) return () => false;
  const buckets = new Map();
  const put = (x0, z0, x1, z1, item) => {
    for (let i = Math.floor(x0 / BUCKET); i <= Math.floor(x1 / BUCKET); i++) for (let j = Math.floor(z0 / BUCKET); j <= Math.floor(z1 / BUCKET); j++) {
      const k = i * 7919 + j;
      if (!buckets.has(k)) buckets.set(k, { green: [], solid: [], lines: [] });
      buckets.get(k)[item[0]].push(item[1]);
    }
  };
  const box = (r) => r.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
  for (const r of map.green) if (!r.every(([x, z]) => inside(ZONE, x, z))) put(...box(r), ['green', r]);
  for (const r of map.buildings) put(...box(r), ['solid', r]);
  for (const r of map.roads) {
    const w = (ROAD_WIDTH[r.kind] ?? 5) / 2 + 0.8;
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1], r.pts[i]];
      put(Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w, ['lines', [a, b, w]]);
    }
  }
  const onLine = ([a, b, w], x, z) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w;
  };
  return (x, z) => {
    const cell = buckets.get(Math.floor(x / BUCKET) * 7919 + Math.floor(z / BUCKET));
    if (!cell || !cell.green.some((r) => inside(r, x, z))) return false;
    if (cell.solid.some((r) => inside(r, x, z)) || cell.lines.some((l) => onLine(l, x, z))) return false;
    // Raised ferry aprons and the canal paving replace the old OSM lawns.
    if (z>717 && z<1167 && x>-386 && x<-280 && x>-320-.155*(z-717)) return false;
    if (!nearBank(x, z) || pierPlaza(x, z) || inMeLinh(x, z) || inMelinhLot(x, z) || inD1Paved(x, z) || inBdPark(x, z)) return false;
    if ((inBachDang(x, z) || inRiverWalk(x, z)) && !pierZone(x, z)) return false;
    return true;
  };
}

export function buildCarpet(map, openGround = () => true) {
  const d1 = riversideLawn(map);
  const kinds = [grassTuft(611), grassTuft(612), grassTuft(613)];
  const most = Math.ceil(Math.PI * SPAN * SPAN / kinds.length * 1.25);
  const MOWN = kinds.push(lawnPatch(614)) - 1;   // the Marina's mown lawn
  const meshes = kinds.map((g) => {
    const im = new THREE.InstancedMesh(g, grassMaterial, g === kinds[MOWN] ? most * 3 : most);
    im.count = 0;
    im.frustumCulled = false;
    im.userData.noMirror = true;
    return im;
  });
  const group = new THREE.Group();
  group.add(...meshes);
  group.userData.noMirror = true;

  const lawn = new Map(); // "i,j" -> is this cell open lawn (isOpen is costly, so ask once)
  const isLawn = (i, j) => {
    const key = i * 100003 + j;
    let v = lawn.get(key);
    if (v === undefined) {
      const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
      v = operaPaved(x, z) || riverParkPaved(x, z) || onFriendship(x, z) ? false : ruinLawn(x, z) ?? deckLawn(x, z) ?? marinaLawn(x, z) ?? courtLawn(x, z) ?? underBridgeLawn(x, z) ?? operaGardenLawn(x, z) ?? merLawn(x, z) ?? lotteLawn(x, z) ?? museumYardLawn(x, z) ?? stageLawn(x, z) ?? metroLawn(x, z) ?? majLawn(x, z) ?? flagLawn(x, z) ?? pocketLawn(x, z) ?? islandLawn(x, z) ?? ((inside(ZONE, x, z) ? isOpen(x, z, -0.6) : d1(x, z)) && openGround({ x, z }));   // a number: mown lawn at that height
      lawn.set(key, v);
    }
    return v;
  };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const last = new THREE.Vector3(1e9, 0, 1e9);
  let shown = false;

  function rebuild(cx, cz) {
    const ci = Math.floor(cx / CELL), cj = Math.floor(cz / CELL);
    const counts = meshes.map(() => 0);
    for (let j = cj - SPAN; j <= cj + SPAN; j++) {
      for (let i = ci - SPAN; i <= ci + SPAN; i++) {
        const x = (i + hash(i, j, 1)) * CELL, z = (j + hash(i, j, 2)) * CELL;
        const d = Math.hypot(x - cx, z - cz);
        if (d > REACH) continue;
        const on = isLawn(i, j);
        if (on === false) continue;
        const k = on === true ? Math.floor(hash(i, j, 3) * MOWN) : MOWN, im = meshes[k];
        if (counts[k] >= im.instanceMatrix.count) continue;
        // fade out by shrinking toward the edge, so there is no line where the blades stop
        const fade = 1 - THREE.MathUtils.smoothstep(d, REACH * 0.6, REACH);
        const size = (0.35 + 0.65 * lush(x, z)) * (0.7 + 0.5 * hash(i, j, 4)) * fade;
        if (size < 0.06) continue;
        q.setFromAxisAngle(up, hash(i, j, 5) * 6.283);
        if (on !== true) {   // the Marina's lawn: short, even and close, a carpet and not a meadow
          im.setMatrixAt(counts[k]++, m.compose(p.set(x, on - 0.02, z), q, s.set(1, fade, 1)));
          continue;
        }
        im.setMatrixAt(counts[k]++, m.compose(p.set(x, 0.02, z), q, s.set(size * 1.1, size, size * 1.1)));
      }
    }
    meshes.forEach((im, k) => {
      im.count = counts[k];
      im.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    group,
    isGrass: (x, z) => isLawn(Math.floor(x / CELL), Math.floor(z / CELL)) !== false,   // for the sound of your steps (player.js)
    update(camera) {
      const c = camera.position;
      const want = c.y < HIGH;
      if (!want) {
        if (shown) meshes.forEach((im) => (im.count = 0));
        shown = false;
        last.set(1e9, 0, 1e9);
        return;
      }
      if (shown && Math.hypot(c.x - last.x, c.z - last.z) < STEP) return;
      last.copy(c);
      shown = true;
      rebuild(c.x, c.z);
    },
  };
}
