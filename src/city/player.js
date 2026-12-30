// Play: walk the riverside yourself as a tourist (cap, backpack, a camera on a strap round the neck).
// W A S D walk the way the camera looks, Shift hurries, drag to look round, ← → swing the camera, Esc stops.
// B gets on a Saigon scooter (the traffic's own model): W goes, S brakes, A D steer, Shift opens it up; B again parks it.
// Space jumps, on foot or on the bike (the faster the bike, the higher the hop).
// The character (Tourist, Minn, Cyborg or Santa) is a skinned model with stand / walk / ride clips, blended. They keep out
// of the river and the ponds, off the mapped blocks (far.js SOLID), and bump into what is built by hand; kerbs and
// low steps are climbed. Both go over the Ba Son bridge (its main deck and the side ramps) and stop at the edge of the map.
import * as THREE from 'three';
import { inKaraoke, KARAOKE } from './karaoke.js';
import { ROW } from './d1Frames.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { SOLID, onMap } from './far.js';
import { motorbikeWheel, MOTORBIKE_WHEELS } from './vehicles.js';
import { vespa } from './vespa.js';
import { dog, dogGear } from './dog.js';
import { solid as GEAR } from './kit.js';
import { dogMoves } from './dogMoves.js';
import { OPERA_ROOF } from './residence.js';
import { MOOD } from './paint.js';
import { engineSound, hornSound, knockSound, jumpSound, landSound } from './sound.js';
import { footstep, dogBark, nature, karaokeSong } from './soundscape.js';
import { YOU } from './you.js';
import { pierFloor, WATERBUS } from './layout.js';
import { grassMaterial, leafMaterial } from './plants.js';
import { sunflowerMaterial } from './sunflowers.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fitHelmet } from './helmet.js';

const START = [119, 154];         // on the Thủ Thiêm riverside walk, a few steps ahead of the Walk view
const START_LOOK = [146, 100];    // facing along the walk toward the bridge
// hand-picked places to start when you come down from a high view: [x, z, looking at x, z]. The game used to start wherever the camera
// happened to point, and from the opening view that was tall grass in front of a tree
const FIRST = [
  [115, 198.5, 127.5, 170.5],   // Thủ Thiêm: the right-hand lane of the riverside road, just past the sightseeing bus at its stop, the bridge ahead
  [-309, 556, -299.5, 510],     // District 1: on the river road, the Trần Hưng Đạo statue ahead on the left
  [-292.6, 785.5, -300, 730],   // District 1: the ferry promenade
];
const WALK = 3.0, HURRY = 6.0;   // metres a second on foot (was 1.45 and 3.4)
const HEAD = 1.55;                // the camera looks at the tourist's head
const ROUND = [0.35, -0.35, 0.7, -0.7, 1.05, -1.05];   // radians: the turns tried to step round something in the way on foot
const STEP_UP = 0.5;              // kerbs and low steps are climbed; anything taller is a wall (was 0.45: the Thủ Thiêm footways are 0.46 m up, so the lawn beside them read as a wall and standing on them read as being on the bridge)
const RADIUS = 0.3;               // how close the tourist comes to a wall
const RAIL = 0.85;                // the riverside railings stand about this far in from the water's edge (bank.js)
const ACC = 7, ACC_FAST = 10;    // throttle in m/s² from a standstill, easing off toward the top speed (0-40 km/h in about 2 s, 1.3 s with Shift)
const BRAKE = 9;                  // S: about 0.9 g, so 47 km/h stops in about 9 m
const LAT = 13;                   // the hardest a turn may pull, m/s²: slow corners are tight, fast ones wide, as on a real bike
const RIDE = 13, RACE = 30, BACK = 1.2;   // metres a second on the bike: where W starts (~47 km/h), the top speed it builds to (~108 km/h), rolling back
const BIKE_RADIUS = 0.6;
const BIKE_REACH = 1.0;           // the front wheel is this far ahead of the rider, so the bike keeps that far off the water
const DECK_STEP = 0.8;            // the bridge ends sit a little above the road: rolled onto, not a wall
const LOW = 2.2;                  // a deck lower than this overhead is a wall, not something to pass under
const MEDIAN_TOP = 0.86;          // the main deck's concrete median (bridge.js): a wall at road level, jumped over or onto
const WHARF_Y = 0.055;            // the wharf's paving
const DROP = 1.5;                 // no jumping off anything higher than this
const EDGE = 3;                   // metres kept in from the edge of the map

// point in polygon, and rings kept with their bounding boxes for a quick first test
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const boxed = (rings = []) => rings.filter((r) => r.length > 2).map((r) => {
  const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]);
  return { r, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
const within = (list, x, z) => list.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(b.r, x, z));
// is (x, z) less than `m` metres from the outline of any of these rings
const nearEdge = (list, x, z, m) => list.some((b) => {
  if (x < b.x0 - m || x > b.x1 + m || z < b.z0 - m || z > b.z1 + m) return false;
  const r = b.r;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], ex = r[i][0] - ax, ez = r[i][1] - az, l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
    if (Math.hypot(x - ax - ex * t, z - az - ez * t) < m) return true;
  }
  return false;
});

// the meshes near each 16 m square that the tourist can bump into or stand on (built once, when Play starts), and the
// thin standing things drawn as instances (lamp posts, poles, bollards, railing posts, tree trunks): one circle each
const CELL = 16;
function meshGrid(scene, ignore) {
  const grid = new Map(), postGrid = new Map(), box = new THREE.Box3(), im = new THREE.Matrix4(), lc = new THREE.Vector3();
  const put = (map, x0, z0, x1, z1, o) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const key = i + ',' + j;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(o);
      }
    }
  };
  // people and traffic move: they are left out here (traffic is checked as it goes, below)
  const moving = (o) => { for (let a = o; a; a = a.parent) if (a.userData.moving || a.userData.traffic) return true; return false; };
  const posts = (o) => {
    const g = o.geometry;
    if (g.isPlayBench) return; // full oriented seat below
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox.isEmpty()) return;
    // planting you walk and ride through (the owner's ask, 2026-12-20): sunflowers always (thin stems), and shrubs and flower
    // clumps up to chest height. Taller clipped hedges stay solid.
    const mats = [].concat(o.material);
    if (mats.includes(sunflowerMaterial)) return;
    const leafy = mats.includes(leafMaterial);
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, im);
      im.premultiply(o.matrixWorld);
      box.copy(g.boundingBox).applyMatrix4(im);
      // standing on the ground, at least knee high, and thin (a lamp's arm and head, high up, are their own instances)
      if (box.min.y < -0.6 || box.min.y > 0.6 || box.max.y < 0.9 || box.max.y - box.min.y < 0.6) continue;
      if (leafy && box.max.y - box.min.y < 1.4) continue;
      // its own footprint, measured along its own sides: a bench turned to follow the river has a wide map-aligned box, and
      // was left out as too wide (so it blocked nothing at all)
      const ex = Math.hypot(im.elements[0], im.elements[2]) * (g.boundingBox.max.x - g.boundingBox.min.x);
      const ez = Math.hypot(im.elements[8], im.elements[10]) * (g.boundingBox.max.z - g.boundingBox.min.z);
      const foot = Math.min(ex, ez, box.max.x - box.min.x, box.max.z - box.min.z);
      if (foot > 1.2 || foot < 0.02) continue;
      // the instance's own origin is its foot when it lies inside the box (poles and trunks are modelled standing on it)
      let x = im.elements[12], z = im.elements[14];
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) { x = (box.min.x + box.max.x) / 2; z = (box.min.z + box.max.z) / 2; }
      const r = Math.min(0.5, Math.max(0.08, foot / 2));
      // long thin things (benches, rail and barrier sections) block along their whole length, not only at the middle: a row of
      // circles down the long side (the District 1 check of 2026-12-20 rode through the ends of 249 riverside benches)
      const long = Math.max(ex, ez);
      if (long > 1 && long > 2.2 * foot && box.max.y - box.min.y < 1.6) {   // low ones only: a tall lamp's arm overhangs the path
        lc.copy(g.boundingBox.min).add(g.boundingBox.max).multiplyScalar(0.5).applyMatrix4(im);
        const col = ex >= ez ? 0 : 8, len = Math.hypot(im.elements[col], im.elements[col + 2]) || 1;
        const ux = im.elements[col] / len, uz = im.elements[col + 2] / len, half = long / 2 - r;
        const n = Math.max(1, Math.ceil((2 * half) / (r * 1.2)));
        for (let k = 0; k <= n; k++) {
          const s = -half + (2 * half * k) / n, px = lc.x + ux * s, pz = lc.z + uz * s;
          put(postGrid, px - r, pz - r, px + r, pz + r, { x: px, z: pz, r, base: box.min.y, top: box.max.y });
        }
        continue;
      }
      put(postGrid, x - r, z - r, x + r, z + r, { x, z, r, base: box.min.y, top: box.max.y });
    }
  };
  // The big merged city meshes are left out below (the footprints stand in for them as walls), but their low flat parts
  // (roads, pavements, plazas, kerb tops, up to FLOOR_TOP high) are the ground the wheels roll on. Left out, the bike read
  // the ground there as y 0 and sank 0.2 to 0.4 m into the paving. So their upward-facing low triangles are copied into
  // small per-cell floor meshes: cheap to ray-cast, and never a wall (a floor is always at most a step up).
  // 0.52, not 0.42: the long Thủ Thiêm footway slabs top out at 0.46 to 0.5 m and span hundreds of metres, so they come through
  // here; at 0.42 they were thrown away (neither a floor nor a wall) and the walker stood 0.35 m down in the paving
  const FLOOR_TOP = 0.52, floorCells = new Map();
  const flatFloors = (o) => {
    const g = o.geometry, pos = g.attributes.position, idx = g.index, e = o.matrixWorld.elements;
    const n = idx ? idx.count : pos.count, p = new Float32Array(9);
    const at = (i, k) => {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      p[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    };
    for (let t = 0; t < n; t += 3) {
      at(idx ? idx.getX(t) : t, 0); at(idx ? idx.getX(t + 1) : t + 1, 3); at(idx ? idx.getX(t + 2) : t + 2, 6);
      const top = Math.max(p[1], p[4], p[7]);
      if (top > FLOOR_TOP || top < 0.005) continue;
      const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, len = Math.hypot(cx, cy, cz);
      if (!len || cy / len < 0.5) continue;   // only faces that look up
      const i0 = Math.floor(Math.min(p[0], p[3], p[6]) / CELL), i1 = Math.floor(Math.max(p[0], p[3], p[6]) / CELL);
      const j0 = Math.floor(Math.min(p[2], p[5], p[8]) / CELL), j1 = Math.floor(Math.max(p[2], p[5], p[8]) / CELL);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 36) continue;   // a huge ground sheet: y 0 is right for it
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const key = i + ',' + j;
        let list = floorCells.get(key);
        if (!list) floorCells.set(key, list = []);
        for (let k = 0; k < 9; k++) list.push(p[k]);
      }
    }
  };
  // grass, flowers and leaves are walked through: anything cut out (alphaTest) or see-through, and the planted groups
  // Grass tufts (grassMaterial, or a clone that shares its uniforms) are drawn as opaque shader meshes about 0.8 m high, so
  // the post test below took every tuft for a solid pole: the bike was boxed in by the lawn. Grass is always walked through.
  const grass = (m) => m === grassMaterial || m.uniforms === grassMaterial.uniforms;
  const soft = (o) => { for (let a = o; a; a = a.parent) if (ignore.includes(a)) return true; return [].concat(o.material).some((m) => m.alphaTest > 0 || m.transparent || grass(m)); };
  scene.updateMatrixWorld();
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isReflector || soft(o)) return;
    if (o.isInstancedMesh) { if (!moving(o)) posts(o); return; }
    const g = o.geometry, pos = g?.attributes?.position;
    const tris = pos ? (g.index ? g.index.count : pos.count) / 3 : 0;
    if (!pos) return;
    if (tris > 20000) { flatFloors(o); return; }   // the big merged city pieces: the footprints stand in for them as walls
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.max.y < 0.005 || box.min.y > 3) return;                             // under the ground, or things overhead
    // low floors count too: the road (+0.08 m), pavement and kerb tops (+0.2 to +0.3 m) and flat marks. They can always be
    // stepped onto, so they are floors, never walls. Without them the walker stood at y 0 and sank into the road.
    const low = box.max.y <= 0.4;
    const wide = box.max.x - box.min.x > 300 || box.max.z - box.min.z > 300;
    if (wide && (!low || tris > 8000)) { flatFloors(o); return; }
    put(grid, box.min.x, box.min.z, box.max.x, box.max.z, o);
  });
  const floorMat = new THREE.MeshBasicMaterial();
  for (const list of floorCells.values()) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    geo.computeBoundingBox();
    const m = new THREE.Mesh(geo, floorMat), b = geo.boundingBox;
    put(grid, b.min.x, b.min.z, b.max.x, b.max.z, m);
  }
  const cell = (map) => (x, z) => map.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? [];
  return { meshes: cell(grid), posts: cell(postGrid), count: [...postGrid.values()].reduce((n, l) => n + l.length, 0) };
}

// Every character file's standing pose is one frame cut from the middle of a stride: the feet 0.65-0.73 m apart, one
// far in front of the other, so standing still looked like a frozen step. Rebuild it from the walk itself: each leg
// is taken from its own mid-stance moment (that foot flat on the ground, the leg straight under the hip), the hips
// and the upper body from halfway between the two, so the arms hang and the feet stand side by side under the body.
// Each thigh keeps the angle it had to the ground, so both feet stay flat and at the walk's ground height.
export const calmStand = (model, clips) => {
  const walk = clips.find((c) => c.name === 'walk'), stand = clips.find((c) => c.name === 'stand');
  if (!walk || !stand || walk === stand) return false;
  const bones = [];
  model.traverse((o) => { if (o.isBone) bones.push(o); });
  const by = (re) => bones.find((b) => re.test(b.name));
  const hips = by(/hips$/i), foot = { L: by(/left_?foot$/i), R: by(/right_?foot$/i) };
  const thigh = { L: by(/left_?up_?leg$/i), R: by(/right_?up_?leg$/i) };
  if (!hips || !foot.L || !foot.R || thigh.L?.parent !== hips || thigh.R?.parent !== hips) return false;
  const leg = { L: new Set(), R: new Set() };
  for (const k of ['L', 'R']) thigh[k].traverse((o) => { if (o.isBone) leg[k].add(o); });
  const rest = bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  const mixer = new THREE.AnimationMixer(model), act = mixer.clipAction(walk);
  act.play();
  const at = (t) => { act.time = t; mixer.update(0); model.updateMatrixWorld(true); };
  const grab = () => bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  // sample the walk: where each foot and the hips are
  const N = 96, samples = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * walk.duration;
    at(t);
    samples.push({ t, L: foot.L.getWorldPosition(new THREE.Vector3()), R: foot.R.getWorldPosition(new THREE.Vector3()), H: hips.getWorldPosition(new THREE.Vector3()) });
  }
  const spread = (k) => Math.max(...samples.map((s) => s.L[k])) - Math.min(...samples.map((s) => s.L[k]));
  const fwd = spread('x') > spread('z') ? 'x' : 'z';   // the way the feet swing
  // a foot's mid-stance: it is the lower foot and right under the hips
  const mid = (k, o) => {
    let best = null, gap = Infinity;
    for (const s of samples) if (s[k].y < s[o].y && Math.abs(s[k][fwd] - s.H[fwd]) < gap) { gap = Math.abs(s[k][fwd] - s.H[fwd]); best = s; }
    return best;
  };
  const mL = mid('L', 'R'), mR = mid('R', 'L');
  if (!mL || !mR) { mixer.stopAllAction(); mixer.uncacheRoot(model); return false; }
  at(mL.t); const A = grab();
  at(mR.t); const B = grab();
  mixer.stopAllAction(); mixer.uncacheRoot(model);
  bones.forEach((b, i) => { b.position.copy(rest[i][0]); b.quaternion.copy(rest[i][1]); b.scale.copy(rest[i][2]); });
  const h = bones.indexOf(hips), hipsQ = A[h][1].clone().slerp(B[h][1], 0.5), back = hipsQ.clone().invert();
  const pose = bones.map((b, i) => {
    const side = leg.L.has(b) ? A : leg.R.has(b) ? B : null;
    if (!side) return [A[i][0].clone().lerp(B[i][0], 0.5), A[i][1].clone().slerp(B[i][1], 0.5), A[i][2].clone().lerp(B[i][2], 0.5)];
    const q = side[i][1].clone();
    if (b === thigh.L || b === thigh.R) q.premultiply(back.clone().multiply(side[h][1]));   // same thigh angle under the new hips
    return [side[i][0].clone(), q, side[i][2].clone()];
  });
  // seen from the front the legs come together a little (the hips sway over each foot as it steps): turn each leg out
  // at the hip until its foot is right under the hip joint, the foot kept flat
  bones.forEach((b, i) => { b.position.copy(pose[i][0]); b.quaternion.copy(pose[i][1]); b.scale.copy(pose[i][2]); });
  model.updateMatrixWorld(true);
  const across = fwd === 'z' ? 'x' : 'z', info = { before: 0, hips: 0 };
  const P = (o) => o.getWorldPosition(new THREE.Vector3()), Q = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  info.before = Math.abs(P(foot.L)[across] - P(foot.R)[across]);
  info.hips = Math.abs(P(thigh.L)[across] - P(thigh.R)[across]);
  for (const k of ['L', 'R']) {
    const hip = P(thigh[k]), from = P(foot[k]).sub(hip), to = from.clone();
    to[across] = 0;
    if (from.y > -0.2) continue;
    const flat = Q(foot[k]);
    const turn = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
    thigh[k].quaternion.copy(Q(hips).invert().multiply(turn.multiply(Q(thigh[k]))));
    model.updateMatrixWorld(true);
    foot[k].quaternion.copy(Q(foot[k].parent).invert().multiply(flat));
    model.updateMatrixWorld(true);
  }
  info.after = Math.abs(P(foot.L)[across] - P(foot.R)[across]);
  bones.forEach((b, i) => { pose[i][1].copy(b.quaternion); b.position.copy(rest[i][0]); b.quaternion.copy(rest[i][1]); b.scale.copy(rest[i][2]); });
  model.updateMatrixWorld(true);
  const slot = { position: 0, quaternion: 1, scale: 2 };
  for (const tr of stand.tracks) {
    const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(tr.name);
    const i = bones.findIndex((b) => b.name === nodeName);
    if (i < 0 || !(propertyName in slot)) continue;
    const v = pose[i][slot[propertyName]].toArray(), n = v.length;
    for (let k = 0; k < tr.values.length; k++) tr.values[k] = v[k % n];
  }
  return info;
};

export function buildPlayer({ scene, camera, controls, map, held, bridge = null, hitsPicnic = () => false, isGrass = () => false, ignore = [] }) {
  const river = boxed(map.river), islands = boxed(map.islands), ponds = boxed(map.water);
  // the bridge decks as centre lines (bridge.js): road height and how far either side of the line you can go.
  // Main deck: out to its fences (the swell round the tower legs is left out); ramps: out to their barriers.
  const swell = (c) => (bridge ? 15 * Math.exp(-(((c.s - bridge.towerS) / 13) ** 2)) : 0);
  const decks = (bridge ? [bridge.centre, ...(bridge.ramps ?? [])] : []).map((line, k) => {
    const pts = line.map((c) => ({ x: c.x, z: c.z, y: c.y + 0.02, h: k ? c.w / 2 - 0.6 : (c.w - swell(c)) / 2 - 0.8 }));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), pad = 20;
    return { pts, x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
  });
  // the deck surfaces over (x, z): one height for each deck whose band covers the spot, and whether the spot is
  // on the main deck's concrete median (0.36 m either side of its centre line, lamp posts on top): a wall
  const decksAt = (x, z, r) => {
    const out = [];
    // Bạch Đằng T landing. Overlap dry land by the river setback so
    // the entrance stays open. Keep both wheels inside the edge.
    if (x > -333 && x < -293 && z > 993 && z < 1036) {
      const c = Math.cos(.066), s = Math.sin(.066);
      const u = (x + 299.1) * c + (z - 1014.2) * s;
      const v = (z - 1014.2) * c - (x + 299.1) * s;
      const reach = r === BIKE_RADIUS ? BIKE_REACH : r;
      if ((u > -31.4 && u <= 0 && Math.abs(v) < 1.7 - reach) ||
          (Math.abs(u) < 2.7 - reach && Math.abs(v) < 18.8 - reach)) {
        out.push({ y: .31, wall: false });
      }
    }
    // the Bạch Đằng station's wharf platform, on piles over the water opposite the statue (bachdang.js wharf()): it counted as river
    { const reach = r === BIKE_RADIUS ? BIKE_REACH : r; if (x > -256 && x < -241.35 - reach && z > 502.15 + reach && z < 553.85 - reach) out.push({ y: WHARF_Y, wall: false }); }
    // the paved wharf across from The Landmark (tdtrow.js), on piles over the water, and its little ramp from the river walk: it counted as river too
    if (x > -262 && x < -172 && z > 196 && z < 292) {
      const c = Math.cos(ROW.ry), s = Math.sin(ROW.ry), dx = x - ROW.x, dz = z - ROW.z, u = dx * c - dz * s, v = dx * s + dz * c, reach = r === BIKE_RADIUS ? BIKE_REACH : r;
      if (u >= 22.6 && u < 54.6 - reach && v > 72.4 + reach && v < 141.6 - reach) out.push({ y: 0.51, wall: false, base: true });
      else if (u > 19.4 && u < 22.6 && Math.abs(v - 120) < 1.4 - Math.min(reach, 0.4)) out.push({ y: 0.342 + 0.168 * Math.max(0, Math.min(1, (u - 19.92) / 2.44)), wall: false, base: true });
    }
    if (OPERA_ROOF.on(x, z, Math.min(r, RADIUS))) out.push({ y: OPERA_ROOF.y, wall: false, roof: true });   // the Opera Residence pool deck, 21 m up
    for (const [k, d] of decks.entries()) {
      if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue;
      let best = null;
      for (let i = 0; i < d.pts.length - 1; i++) {
        const a = d.pts[i], b = d.pts[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2));
        const gap = Math.hypot(x - a.x - ex * t, z - a.z - ez * t);
        const ends = (i === 0 && t === 0) || (i === d.pts.length - 2 && t === 1);
        if (gap < a.h + (b.h - a.h) * t && (!best || gap < best.gap)) best = { gap, y: a.y + (b.y - a.y) * t, wall: k === 0 && !ends && gap < 0.36 + r, bridge: true };
      }
      if (best) out.push(best);
    }
    return out;
  };
  let pools = [];   // swimming pools and fountains built by hand (userData.poolRings), found when Play starts
  let blocks = null, near = null, postsAt = () => [], traffic = [];
  const me = { x: START[0], z: START[1], y: 0, floor: 0, ry: 0, speed: 0, phase: 0 };
  let playing = false, saved = null;

  const body = new THREE.Matrix4();
  let riding = false, lean = 0, boost = 0, bounceT = 0, steer = 0, pitch = 0, slope = 0, push = 0, shake = 0, kick = 0;
  let fallT = 0, fallSide = 1, throttle = 0, braking = false;   // fallT: seconds left lying down after a hard crash   // boost: 0 to 1, builds the longer W is held; bounceT: seconds left of a rebound (see ride)
  const state = () => (riding ? 'ride' : me.speed > 0.15 ? 'walk' : 'stand');
  // Jumping (Space, on foot or on the bike): `lift` is how high you are above the ground under you, `vy` how fast you are
  // climbing. While you are up, low kerbs, benches and bollards pass under you (feet() is the height the checks use), and
  // if the ground falls away you keep your height and drop. On the bike a hop goes higher the faster you ride.
  const GRAV = 19;
  let lift = 0, vy = 0, jumpReq = false, perched = false, barkT = 0;   // perched: standing on the bridge's median; barkT: the dog's bark, counting down
  let hearT = 0;   // counts down to the next listen round (soundscape.js)
  const onGrass = () => me.floor < 1.2 && isGrass(me.x, me.z);
  const airborne = () => lift > 0 || vy > 0;
  const feet = () => me.floor + lift;
  let hops = 0;   // jumps made so far (the first-ride guide waits for the first one)
  const hop = () => {
    if ((airborne() && !perched) || fallT > 0) return;
    // height = vy² / (2 · GRAV). On the bike: about 1.6 m standing still, up to about 2.7 m at full speed (was 1-1.7 m);
    // on foot about 1.1 m (was 0.77 m)
    vault = planVault() ?? (riding ? besideFence() : null);
    if (bounceT > 0.4 && !vault) return;   // knocked back a moment ago: only a jump over the fence is allowed
    if (vault) bounceT = 0;
    hops++;
    vy = vault ? vault.up : riding ? 7.8 + Math.min(2.3, Math.abs(me.speed) / 14 * 2.3) : 6.5;
    lift = 1e-3;
    if (riding) {
      { const T = vault ? vault.T : 2 * vy / GRAV; dogHop(Math.min(0.55, 0.3 + T * 0.18), Math.min(1.1, T * 0.86), 0.05); }   // the dog leaves the seat with you and drops back on it as the bike comes down
      jumpSound(vault ? vault.T : 2 * vy / GRAV, me.speed);   // the forks spring up, then the wind; the engine flares in the air (engineSound)
      if (dogBark()) barkT = 0.3;   // the dog barks as it leaves the seat (at most once in 1.4 s)
    }
  };
  // Over the bridge's side fence (either side, main deck or ramps): a jump taken close to the fence and facing it is a vault. It is worked
  // out before take-off: where the fence is, a landing spot on open, dry ground beyond it, and how high to go to clear the rail. With no
  // such spot (the river, a building, another deck below) it is an ordinary hop and the fence stops you as before.
  let vault = null, fallH = 0;   // fallH: how high you were as you crossed, for the camera
  const FENCE = 1.55;
  let why = ''; const no = (s) => { why = s; return null; };   // why the last jump was not a vault, for tests
  // On the bike you can hardly ever point straight at the fence: riding into it swings the nose round along it, or knocks you back. So when
  // the fence is close on one side and you are heading or steering to it, or have just touched it, the jump turns to that side by itself.
  const besideFence = () => {
    if (me.floor < 0.9) return null;
    const on = (x, z) => decksAt(x, z, 0).some((d) => d.bridge), gap = (a) => { for (let s = 0.2; s <= 4.2; s += 0.2) if (!on(me.x + Math.sin(me.ry + a) * s, me.z + Math.cos(me.ry + a) * s)) return s; return 99; };
    if (!on(me.x, me.z)) return null;
    const l = gap(Math.PI / 2), r = gap(-Math.PI / 2), side = l <= r ? 1 : -1, near = Math.min(l, r);
    if (near > 4.2) return no('fence ' + near.toFixed(1));
    const touched = bounceT > 0 || clockNow - lastHitT < 2.5, ahead = gap(side * 0.9) < near * 1.24 - 0.05, turning = (held.has('KeyA') - held.has('KeyD')) * side > 0;   // ahead: the nose already points a little to it
    const away = gap(side * 0.9) > near * 1.5 + 0.2;   // riding off from it: an ordinary jump
    if (!touched && !ahead && !turning && (near > 2.6 || away)) return no('not at the fence');
    for (const a of [0.35, 0.6, 0.85, 1.1, 1.35, 1.57, 1.9, 2.3]) { const v = planVault(me.ry + side * a, true); if (v) { swing += side * a; return v; } }
    return null;
  };
  const planVault = (ry = me.ry, turned = false) => {
    if (me.floor < 0.9 || (me.speed < -0.1 && !turned)) return null;
    const over = (x, z, r) => decksAt(x, z, 0).some((d) => d.bridge) || (r > 0 && SIDES.some(([a, b]) => decksAt(x + a * r, z + b * r, 0).some((d) => d.bridge)));
    if (!over(me.x, me.z, 0)) return null;
    const ux = Math.sin(ry), uz = Math.cos(ry), at = (s) => [me.x + ux * s, me.z + uz * s];
    const reach = riding ? 4.5 + Math.abs(me.speed) * 0.35 : 2.6;
    let out = 0; for (let s = 0.1; s <= reach && !out; s += 0.1) if (!over(...at(s), 0)) out = s;
    if (!out) return no('no edge');
    let past = 0, clear = 0;
    for (let s = out; s < out + 5 && !clear; s += 0.2) { if (!past && !over(...at(s), 0.9)) past = s; if (past && !over(...at(s), riding ? 2.2 : 1.7)) clear = s; }
    if (!clear || past - out > 2.6) return no(clear ? 'along' : 'no clear');   // running along the fence, not at it
    const v0 = Math.max(Math.abs(me.speed), riding ? 4.5 : 3), tf = THREE.MathUtils.clamp(past / v0, 0.32, 0.62);
    const up = Math.max(riding ? 8 : 6.5, FENCE / tf + (GRAV / 2) * tf), y0 = me.floor;
    const time = (fy) => (up + Math.sqrt(up * up + 2 * GRAV * Math.max(0, y0 - fy))) / GRAV;
    const far = Math.max(clear, past + Math.min(v0, 11) * (time(0) - tf));
    for (let s = far; s >= clear - 1e-6; s -= 0.5) {
      const [x, z] = at(s);
      if (!onMap(x, z, EDGE)) { no('map'); continue; }
      let way = true; for (let k = clear; k < s && way; k += 1) { const [a, b] = at(k); way = !within(blocks, a, b) && !over(a, b, 0); }
      if (!way || over(x, z, 1)) { no('way'); continue; }
      const fy = floorAt(x, z, 2, near(x, z)), keep = me.floor;
      if (y0 - fy < 0.4) { no('high ' + fy.toFixed(1)); continue; }
      me.floor = fy; const ok = clearAt(x, z); me.floor = keep;
      if (!ok) no(offLimits(x, z) ? (water(x, z) ? 'water' : 'block') : 'tight');
      if (ok) return { x: me.x, z: me.z, ux, uz, past, land: s, tf, T: time(fy), up, y0, fy, t: 0, over: false };
    }
    return null;
  };
  // one step of the flight: straight ahead over the fence, then down to the spot chosen; the keys do nothing until you land
  const glide = (dt) => {
    const v = vault;
    v.t = Math.min(v.T, v.t + dt);
    const s = v.t < v.tf ? (v.past * v.t) / v.tf : v.past + ((v.land - v.past) * (v.t - v.tf)) / (v.T - v.tf);
    const y = v.y0 + v.up * v.t - (GRAV / 2) * v.t * v.t;
    me.x = v.x + v.ux * s; me.z = v.z + v.uz * s;
    if (!v.over && v.t >= v.tf) { v.over = true; fallH = Math.max(0, y - me.floor); me.y += v.fy - me.floor; me.floor = v.fy; }
    lift = Math.max(1e-3, y - me.floor); vy = v.up - GRAV * v.t;
    me.speed = v.t < v.tf ? v.past / v.tf : (v.land - v.past) / (v.T - v.tf);
    if (v.t < v.T) return;
    vault = null; lift = vy = fallH = 0;
    if (riding) { shake = 0.45; landSound(1.2); me.speed = Math.min(me.speed, 9); } else { knockSound(0.4); me.speed = 0; }
  };
  const fly = (dt) => {
    if (!airborne()) { lift = vy = 0; return; }
    vy -= GRAV * dt;
    lift += vy * dt;
    // coming down on the bridge's median: its top holds you up; ride along it, or off it, or jump again
    perched = vy <= 0 && lift < MEDIAN_TOP && decksAt(me.x, me.z, 0).some((d) => d.wall && Math.abs(d.y - me.floor) <= DECK_STEP);
    if (perched) { lift = MEDIAN_TOP; vy = 0; return; }
    if (lift <= 0) {   // touched down
      const hit = -vy;
      lift = vy = 0;
      if (riding && hit > 2) { shake = Math.max(shake, Math.min(0.45, hit / 18)); landSound((hit - 2) / 9); }   // tyres, forks, rattle
      else if (hit > 1.5) { const soft = onGrass(); footstep(0, soft, Math.min(1.2, hit / 6)); setTimeout(() => footstep(1, soft, Math.min(1, hit / 7)), 45); }   // both feet, one just after the other
    }
  };
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.body.classList.contains('picking') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '')) return;
    e.preventDefault();   // not a page scroll, and not a click on whatever button has focus
    if (!e.repeat) jumpReq = true;
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space' && playing) e.preventDefault(); });
  // the characters: skinned models made in Blender or from Grab3D (CC0), each with the clips stand / walk / ride.
  // The Hiker is called "Tourist" and is the default; "avatar" is the user's own portfolio character, labelled with his name, Minn.
  // The choice is remembered. Every character that has loaded stays loaded, so switching back is instant; while a new one
  // downloads the one you had stays on screen, so nothing else ever flashes up. (The crowd's code-built man is gone: the user
  // did not want him, and his three swapped copies read as a glitch.)
  const SKINNED = { cyborg: ['Cyborg', '/models/cyborg.glb'], avatar: ['Minn', '/models/avatar_player.glb'], santa: ['Santa', '/models/santa.glb'], hiker: ['Tourist', '/models/hiker.glb'] };
  const ORDER = ['hiker', 'avatar', 'cyborg', 'santa'];
  const HELMETS = { hiker: [0xf3ead6, {}], avatar: [0x23262c, { up: 0.05 }], cyborg: [0x2c6fb8, {}], santa: [0xc92a22, {}] };   // on the bike everyone wears one: colour, fit
  let character = 'hiker';
  try { const c = localStorage.getItem('district1.character'); if (c in SKINNED) character = c; } catch { /* storage may be blocked */ }
  const cy = { root: new THREE.Group(), chars: {}, shown: null };   // chars: key -> { model, mixer, acts, floor } once loaded
  cy.root.matrixAutoUpdate = false;
  cy.root.visible = false;
  const pending = {};   // key -> the promise of a character still downloading, so it is never fetched twice
  // Some character files walk forward inside the clip ("root motion"): Minn's walk carries his hips 1.6 m forward per
  // step cycle, so he slid ahead of where he was and snapped back each cycle, and his standing pose sat 0.4 m ahead, so
  // he lurched when he started or stopped. Take the drift out of the walk's hip track (the bob and the sway stay),
  // line the standing pose up with the walk, and give back the stride (metres per cycle) so the steps can match the
  // ground. Files that already walk in place only lose the tiny seam at the loop. The ride pose is left as it is.
  const CROWD_STRIDE = Math.PI * 2 / 4.6;   // metres per step cycle the walking speed is set for (see walk: me.phase)
  const inPlace = (model, clips) => {
    const walk = clips.find((c) => c.name === 'walk'), stand = clips.find((c) => c.name === 'stand');
    const track = walk?.tracks.find((t) => /hips\.position$/i.test(t.name));
    if (!track) return null;
    const v = track.values, times = track.times, n = times.length, T = times[n - 1] - times[0] || 1;
    const drift = [0, 1, 2].map((k) => v[(n - 1) * 3 + k] - v[k]);
    for (let i = 0; i < n; i++) { const f = (times[i] - times[0]) / T; for (let k = 0; k < 3; k++) v[i * 3 + k] -= drift[k] * f; }
    // how far that drift is in metres (the hips' parent may be scaled, as Mixamo armatures are, by 0.01 or so)
    const bone = model.getObjectByName(track.name.split('.')[0]);
    model.updateMatrixWorld(true);
    const scale = bone?.parent ? bone.parent.getWorldScale(new THREE.Vector3()).x : 1;
    const axis = drift.reduce((a, d, k) => (Math.abs(d) > Math.abs(drift[a]) ? k : a), 0);
    const metres = Math.abs(drift[axis]) * scale;
    if (metres < 0.4) return null;   // it already walked in place
    // the standing pose on the walk's middle along the way it travels
    const st = stand?.tracks.find((t) => t.name === track.name);
    if (st) { let mean = 0; for (let i = 0; i < n; i++) mean += v[i * 3 + axis] / n; for (let i = 0; i < st.times.length; i++) st.values[i * 3 + axis] = mean; }
    return metres;
  };
  const loadChar = (key) => {
    if (!(key in SKINNED)) return Promise.resolve(null);
    if (cy.chars[key]) return Promise.resolve(cy.chars[key]);
    return (pending[key] ??= new Promise((done) => new GLTFLoader().load(SKINNED[key][1], (file) => {
      const model = file.scene;
      model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
      const stride = inPlace(model, file.animations);
      calmStand(model, file.animations);   // feet together, in place of the files' mid-stride standing pose
      const mixer = new THREE.AnimationMixer(model), acts = {};
      for (const clip of file.animations) { const a = mixer.clipAction(clip); a.play(); a.enabled = false; acts[clip.name] = a; }
      acts.stand ??= acts.walk; acts.walk ??= acts.stand; acts.ride ??= acts.stand;   // a file missing a clip still stands
      // how far the boots sit above y 0 in the standing pose (walking and standing are lowered by it; the ride pose is already fitted to the bike)
      acts.stand.enabled = true; mixer.update(0); model.updateMatrixWorld(true);
      const floor = new THREE.Box3().setFromObject(model, true).min.y;
      acts.stand.enabled = false;
      cy.root.add(model);
      acts.ride.enabled = true; acts.ride.setEffectiveWeight(1); mixer.update(0);   // the helmet is fitted in the riding pose
      let helmet = null;
      try { helmet = fitHelmet(cy.root, model, ...HELMETS[key]); } catch (e) { console.warn('no helmet for', key, e.message); }
      acts.ride.enabled = false;
      model.visible = false;
      cy.chars[key] = { model, mixer, acts, floor, helmet, move: 0, ride: 0, pace: stride ? CROWD_STRIDE / stride : 1 };
      delete pending[key];
      if (key === character) wear(key);
      done(cy.chars[key]);
    }, undefined, () => { delete pending[key]; done(null); })));
  };
  // put on a loaded character in place of the one shown, in the same pose
  const wear = (key) => {
    const c = cy.chars[key];
    if (!c) return;
    const was = cy.chars[cy.shown];
    if (was) { was.model.visible = false; c.move = was.move; c.ride = was.ride; }
    else { c.move = me.speed > 0.15 ? 1 : 0; c.ride = riding ? 1 : 0; }
    c.model.visible = true;
    cy.shown = key;
  };
  // the others load one at a time in the background once you are playing, so the Character button never waits
  let preloading = false;
  const preload = async () => {
    if (preloading) return;
    preloading = true;
    for (const key of ORDER) await loadChar(key);
  };
  // one frame of the character: where the player is, and the clips blended by how much he is walking, standing or riding,
  // so starting, stopping and getting on or off the bike flow in place of snapping (walking is driven by distance walked)
  const updateCyborg = (dt = 1 / 30) => {
    const c = cy.chars[cy.shown];
    cy.root.visible = playing && !!c;
    if (!cy.root.visible) return;
    cy.root.matrix.copy(body);
    cy.root.matrixWorldNeedsUpdate = true;
    const k = Math.min(1, dt * 9);
    c.helmet?.wear(riding);
    c.move += ((me.speed > 0.15 ? 1 : 0) - c.move) * k;
    c.ride += ((riding ? 1 : 0) - c.ride) * Math.min(1, dt * 8);
    const weight = { walk: (1 - c.ride) * c.move, stand: (1 - c.ride) * (1 - c.move), ride: c.ride };
    const used = new Map();   // a clip can stand in for two (see loadChar)
    for (const name of ['walk', 'stand', 'ride']) used.set(c.acts[name], (used.get(c.acts[name]) ?? 0) + weight[name]);
    for (const [a, w] of used) { a.enabled = w > 0.002; a.setEffectiveWeight(w); }
    for (const a of Object.values(c.acts)) if (!used.has(a)) a.enabled = false;
    c.acts.walk.time = ((me.phase * c.pace / (Math.PI * 2)) % 1 + 1) % 1 * c.acts.walk.getClip().duration;   // pace: his own stride
    if (c.acts.stand !== c.acts.walk) c.acts.stand.time = 0;
    if (c.acts.ride !== c.acts.walk) c.acts.ride.time = 0;
    c.model.position.y = -c.floor * (1 - c.ride);
    c.mixer.update(0);
    if (c.ride > 0.05) holdBars(c);
  };
  // both hands on the grips: each arm is bent at the elbow (two bones, solved by the law of cosines) so the hand reaches the handlebar
  const GRIP = [0.335, 1.215, 0.435];
  const shoulder = new THREE.Vector3(), grip = new THREE.Vector3(), elbow = new THREE.Vector3(), out = new THREE.Vector3(), reachDir = new THREE.Vector3();
  const holdBars = (c) => {
    if (!c.arms) {
      const bone = (end) => { let found = null; c.model.traverse((o) => { if (!found && o.isBone && o.name.endsWith(end)) found = o; }); return found; };
      c.arms = [['Left', 1], ['Right', -1]].map(([name, s]) => ({ s, arm: bone(name + 'Arm'), fore: bone(name + 'ForeArm'), hand: bone(name + 'Hand') })).filter((a) => a.arm && a.fore && a.hand);
    }
    cy.root.updateMatrixWorld(true);
    for (const { s, arm, fore, hand } of c.arms) {
      arm.getWorldPosition(shoulder);
      fore.getWorldPosition(elbow);
      hand.getWorldPosition(out);
      const upper = shoulder.distanceTo(elbow), lower = elbow.distanceTo(out);
      grip.set(GRIP[0] * s, GRIP[1], GRIP[2]).applyMatrix4(cy.root.matrixWorld);
      reachDir.copy(grip).sub(shoulder);
      const d = Math.min(reachDir.length(), (upper + lower) * 0.995), along = (upper * upper - lower * lower + d * d) / (2 * d), side = Math.sqrt(Math.max(0, upper * upper - along * along));
      reachDir.normalize();
      out.set(0.55 * s, -1, -0.1).transformDirection(cy.root.matrixWorld);   // the elbow points down and a little out
      out.addScaledVector(reachDir, -out.dot(reachDir)).normalize();
      elbow.copy(reachDir).multiplyScalar(along).addScaledVector(out, side).normalize();
      aimBone(arm, fore, elbow, c.ride);
      fore.getWorldPosition(elbow);
      aimBone(fore, hand, reachDir.copy(grip).sub(elbow).normalize(), c.ride);
    }
  };
  // choosing a character (charselect.js draws the cards): one already loaded goes on at once; the first time, the one you
  // had stays on until the new one is ready
  const choose = (key) => {
    if (!(key in SKINNED) || key === character) return;
    character = key;
    try { localStorage.setItem('district1.character', character); } catch { /* ignore */ }
    if (cy.chars[character]) wear(character);
    else loadChar(character);
  };
  loadChar(character);
  // the scooter: one red bike, drawn as plain meshes. It waits where you get off, and comes to you when you press B again
  const bike = new THREE.Group();
  // the code-built Vespa shows at once; the Blender one (scripts/blender/vespa.py -> public/models/vespa.glb) replaces it when it has loaded
  const shell = new THREE.Group();
  for (const { geo, mat, tinted } of vespa()) {
    const m = tinted ? mat.clone() : mat;
    if (tinted) m.color = new THREE.Color(0xd8352b);
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    shell.add(mesh);
  }
  bike.add(shell);
  new GLTFLoader().load('/models/vespa.glb', (file) => {
    const model = file.scene;
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      if (o.material.name === 'Paint') { o.material = o.material.clone(); o.material.color.set(0xd8352b); o.material.roughness = 0.3; }
      if (o.material.emissive && o.material.emissiveIntensity > 0) o.material.emissiveIntensity *= 0.8;
      if (o.material.name === 'Tail') { o.material = o.material.clone(); tail = o.material; tailBase = Math.max(0.6, tail.emissiveIntensity); }
    });
    steerPart = model.getObjectByName('Steer');   // the fork, fender and front hub: they turn with the front wheel
    bike.remove(shell);
    shell.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    bike.add(model);
    DOG_AT[1] = Math.min(DOG_AT[1], 0.93);   // the new seat is a little lower than the code-built one
    dogSeat.position.y = DOG_AT[1];
  }, undefined, () => {});   // if the file is missing the code-built bike stays
  // the wheels turn as you ride: 0.305 m across to the tread
  const wheel = motorbikeWheel(), wheels = MOTORBIKE_WHEELS.map((z) => {
    const w = new THREE.Mesh(wheel.geo, wheel.mat);
    w.position.set(0, 0.305, z);
    w.rotation.order = 'YXZ';   // the front one turns with the bars (y), and both spin (x) about their own axle
    w.castShadow = w.receiveShadow = true;
    bike.add(w);
    return w;
  });
  const front = wheels[MOTORBIKE_WHEELS.indexOf(Math.max(...MOTORBIKE_WHEELS))];
  // lights: the tail lamp burns brighter under the brakes; after dark the headlamp throws its beam on the road ahead.
  // The beam is a dipped scooter beam as it lands on asphalt: a fan that opens from the front wheel, dim right under the
  // lamp, brightest 7 to 12 m out, fading softly at the sides and ending in a soft cut-off line about 17 m ahead, a little
  // further on the right (the kerb side: Vietnam drives on the right). Warm white, like the halogen lamp of an older scooter.
  // (It was a rectangle whose gradient never reached zero at the edges, so it read as a pale box on the road.)
  let tail = null, tailBase = 1, steerPart = null;
  const BEAM = { w: 11, l: 25, z0: 0.5 };   // the patch it is drawn on, in metres: width, length, how far ahead it starts
  const pool = (() => {
    const W = 128, H = 256, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H);
    const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const val = new Float32Array(W * H);
    let top = 0;
    for (let j = 0; j < H; j++) {
      const d = BEAM.z0 + (j + 0.5) / H * BEAM.l;                  // metres ahead (row 0 is nearest the bike)
      const hw = 0.35 + d * 0.21;                                  // the fan's half width there
      for (let i = 0; i < W; i++) {
        const x = ((i + 0.5) / W - 0.5) * BEAM.w;                  // metres across; the rider's right is -x
        const across = Math.exp(-((x / hw) ** 2) * 2.4) * ss(BEAM.w / 2, BEAM.w / 2 - 0.8, Math.abs(x));
        const cut = 17 + 4 * Math.min(1, Math.max(0, -x / hw));    // the cut-off: further on the kerb side
        const along = ss(BEAM.z0, 6, d) * (1 - ss(cut - 4, cut + 1.2, d)) / (1 + (d / 15) ** 2);
        const hot = 1 + 0.35 * Math.exp(-(((d - 10) / 3.5) ** 2)) * Math.exp(-((x / (hw * 0.55)) ** 2));
        top = Math.max(top, val[j * W + i] = across * along * hot);
      }
    }
    for (let k = 0; k < W * H; k++) {
      const a = val[k] / top;
      img.data.set([255, 222 + 14 * a, 176 + 26 * a, Math.round(255 * Math.pow(a, 1.15))], k * 4);   // warm, whiter in the middle
    }
    g.putImageData(img, 0, 0);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BEAM.w, BEAM.l).rotateX(-Math.PI / 2).translate(0, 0.04, BEAM.z0 + BEAM.l / 2),
      new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.matrixAutoUpdate = false;
    m.renderOrder = 2;
    m.visible = false;
    m.frustumCulled = false;
    return m;
  })();
  const beamTilt = new THREE.Matrix4();
  // a little dog sits behind the rider on the back of the seat (dog.js); the group turns about the dog's own seat spot so it can sway there
  const DOG_AT = [0, 0.99, -0.62];
  const dogSeat = new THREE.Group();
  dogSeat.position.set(...DOG_AT);
  for (const { geo, mat, tinted } of dog()) {
    const m = tinted ? mat.clone() : mat;
    if (tinted) m.color = new THREE.Color(0xd9a066);   // a tan coat
    const mesh = new THREE.Mesh(geo.clone().translate(-DOG_AT[0], -DOG_AT[1], -DOG_AT[2]), m);
    mesh.castShadow = true;
    dogSeat.add(mesh);
  }
  bike.add(dogSeat);
  // a delivery box on the rear rack (delivery.js shows it while an order is on board): an insulated square box, plain, no app's name
  const cargo = new THREE.Group();
  {
    // an insulated bag-box as riders strap on here: soft corners, dark piping and base, a lid with a zip, two straps and a reflective band.
    // It sits on a chrome tray carried back from the scooter's own grab rail (top at 0.97 m, ending at z -1.15): the old box hung 9 cm over
    // the rail and half of it stood over nothing, so from the side it floated behind the dog
    const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const cloth = std(0xe0782e, 0.7), dark = std(0x2b2f33, 0.8), chrome = std(0xc9ced2, 0.25, 0.85), band = std(0xe9edf0, 0.35, 0.2);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; cargo.add(m); return m; };
    const round = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r), Z = -1.12, Y = 0.995;
    add(round(0.42, 0.3, 0.38, 0.035), cloth, 0, Y + 0.17, Z);                       // the body
    add(round(0.435, 0.07, 0.395, 0.03), cloth, 0, Y + 0.345, Z);                    // the lid
    add(round(0.428, 0.014, 0.388, 0.006), dark, 0, Y + 0.308, Z);                   // the zip round it
    add(round(0.43, 0.05, 0.39, 0.02), dark, 0, Y + 0.03, Z);                        // the dark base
    for (const x of [-0.12, 0.12]) add(round(0.035, 0.385, 0.405, 0.006), dark, x, Y + 0.193, Z);   // the straps, over the lid and down
    add(round(0.424, 0.035, 0.384, 0.006), band, 0, Y + 0.14, Z);                    // the reflective band
    add(round(0.12, 0.018, 0.03, 0.008), dark, 0, Y + 0.395, Z);                     // the handle
    const bar = (a, b, r = 0.009) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 8), chrome, 0, 0, 0); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const x of [-0.13, 0, 0.13]) bar(V(x, Y - 0.01, -0.94), V(x, Y - 0.01, -1.31));                     // the tray's rails
    for (const z of [-0.96, -1.13, -1.3]) bar(V(-0.15, Y - 0.01, z), V(0.15, Y - 0.01, z));
    for (const x of [-0.09, 0.09]) bar(V(x, Y - 0.01, -1.27), V(x, 0.74, -1.12));                            // two stays down to the tail
  }
  cargo.visible = false;
  bike.add(cargo);
  // the realistic golden retriever (CC0, Grab3D; scripts/blender/dog_realistic.py -> public/models/dog.glb) replaces the code-built dog when it
  // has loaded: seated, nose toward +z like the old one, so the same turn-round and sway apply. If the file is missing the old dog stays.
  new GLTFLoader().load('/models/dog.glb', (file) => {
    const model = file.scene;
    model.traverse((o) => { if (o.isMesh) { dogMind = dogMoves(o.material); o.material = dogMind.material; } });
    if (dogMind) model.add(new THREE.Mesh(dogGear(0xd8342a), dogMind.dress(GEAR)));   // its red helmet and harness
    model.scale.setScalar(0.88);          // 0.68 m seated becomes about 0.6 m on the seat
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
    dogSeat.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    dogSeat.clear();
    dogSeat.add(model);
    DOG_AT[1] = 0.9; DOG_AT[2] = -0.72;   // its seat on the back of the saddle
    dogSeat.position.set(DOG_AT[0], DOG_AT[1], DOG_AT[2]);
  }, undefined, () => {});
  // it is never quite still: it breathes and sways, turns its head a little, bobs with the road, and lurches in a crash.
  // Out riding it sits turned right round, facing back down the road. On a delivery shift (delivery.js) it turns a quarter round
  // and sits sideways, looking out to your right (the kerb side), clear of the box on the rack; it turns there and back gently.
  // Order XZY: the pitch (x) and the lean (z) stay in the bike's own frame whichever way the dog faces, its turn (y) is its own.
  dogSeat.rotation.order = 'XZY';
  let dogMind = null;
  let delivering = false, dogFace = Math.PI, dogT = null;
  // the dog's own hop: it leaves the seat, hangs over it and drops back on the same spot. It jumps when you jump, and now and then
  // for joy when the bike stands or rolls gently. The hop is worked out over the seat itself, so it always lands on it.
  let hopAt = -1, hopFor = 0.5, hopHigh = 0.2, nextJoy = 0, clockNow = 0;
  const dogHop = (high, secs, wait = 0) => { hopAt = clockNow + wait; hopFor = secs; hopHigh = high; };
  const animateDog = (t, speed, leanNow) => {
    clockNow = t;
    if (t > nextJoy || nextJoy > t + 30) { if (nextJoy > 0 && nextJoy < t + 1 && hopAt < 0 && !airborne() && Math.abs(speed) < 5 && Math.abs(leanNow) < 0.12) dogHop(0.17, 0.44); nextJoy = t + 7 + Math.random() * 9; }
    let up = 0, squash = 0, tip = 0;                    // height over the seat; -1 crouched .. 1 stretched; nose up or down
    if (hopAt >= 0) {
      const u = (t - hopAt) / hopFor, after = t - hopAt - hopFor;
      if (u < 0) squash = -Math.min(1, 1 + u * 4);
      else if (u < 1) { up = 4 * hopHigh * u * (1 - u); squash = 0.7 * (1 - u); tip = (0.5 - u) * Math.min(0.5, hopHigh * 1.5); }
      else if (after < 0.42) { const k = after / 0.42; squash = -Math.cos(k * 9) * (1 - k) * (1 - k) * 1.1; if (k > 0.35 && k < 0.7) up = Math.sin((k - 0.35) / 0.35 * Math.PI) * hopHigh * 0.09; }   // lands, sinks into its legs, one little bounce
      else hopAt = -1;
    }
    const go = Math.min(1, Math.abs(speed) / 8);
    const want = delivering ? Math.PI * 1.5 : Math.PI;   // 1.5 pi, not -pi/2, so it turns the short way (a quarter turn)
    const gone = dogT === null ? 0 : Math.max(0, t - dogT), step = dogT === null ? 1 : Math.min(1, gone * 2.5);
    barkT = Math.max(0, barkT - gone);
    const pop = barkT > 0 ? Math.sin((1 - barkT / 0.3) * Math.PI) : 0;   // barking: it bobs up and shakes its head
    dogT = t;
    if (dogMind) {   // head, ears and tail (dogMoves.js); parked, it looks for you
      const e = bike.matrix.elements, dx = me.x - e[12], dz = me.z - e[14], d = Math.hypot(dx, dz);
      let you = null;
      if (!riding && d < 14) { const a = Math.atan2(dx, dz) - Math.atan2(e[8], e[10]) - dogFace; you = Math.atan2(Math.sin(a), Math.cos(a)); }
      dogMind.update(t, { go, lean: leanNow, air: up > 0.03, pop, toYou: you });
    }
    dogFace += (want - dogFace) * step;
    dogSeat.rotation.z = Math.sin(t * 1.7) * 0.03 + leanNow * 0.5;
    dogSeat.rotation.y = dogFace + Math.sin(t * 0.7) * 0.07;   // (the head does the looking round now)
    dogSeat.rotation.x = Math.sin(t * 2.3) * 0.015 - go * 0.04 + (bounceT > 0 ? bounceT * 0.45 : 0);
    dogSeat.position.y = DOG_AT[1] + Math.sin(t * 9) * 0.005 * go + Math.sin(t * 1.3) * 0.003 + pop * 0.035;
    dogSeat.rotation.z += pop * Math.sin(t * 40) * 0.05;
    dogSeat.position.y += up; dogSeat.rotation.x += tip * Math.cos(dogSeat.rotation.y);
    dogSeat.scale.set(1 - squash * 0.05, 1 + squash * 0.13, 1 - squash * 0.05);
  };
  bike.matrixAutoUpdate = false;
  bike.visible = false;
  const group = new THREE.Group();
  group.add(bike, cy.root, pool);
  group.visible = false;

  // in the water, or too close to it: the river is kept back to its railing (or, where there is none, the same distance
  // from the quay edge), a pond just to its rim; the bike keeps its front wheel on land too
  const water = (x, z, reach = RADIUS) => (within(river, x, z) && !within(islands, x, z)) || within(ponds, x, z) || within(pools, x, z)
    || nearEdge(river, x, z, RAIL + reach) || nearEdge(ponds, x, z, reach) || nearEdge(pools, x, z, reach + 0.1);
  const offLimits = (x, z, r = RADIUS) =>
    (r === BIKE_RADIUS && hitsPicnic(x, z, BIKE_REACH)) ||
    (r === BIKE_RADIUS || pierFloor(x, z, r) === null) && (water(x, z, r === BIKE_RADIUS ? BIKE_REACH : RADIUS) || [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => within(blocks, x + dx, z + dz)));

  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), way = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  const around = (x, z, nx, nz) => [...new Set([...near(x, z), ...near(nx, nz)])];
  // the highest surface under (x, z) that is no higher than `top`
  const floorAt = (x, z, top, list) => {
    const pier = pierFloor(x, z);
    if (pier !== null) return pier;
    ray.set(from.set(x, top, z), DOWN);
    ray.far = top + 1;
    const hit = ray.intersectObjects(list, false)[0];
    return hit ? Math.max(0, hit.point.y) : 0;
  };
  // At low speed, line the bike up with the surface under both wheels.
  // The centre can still be on the lower side of a kerb while a tyre is on top.
  const [frontAxle, rearAxle] = MOTORBIKE_WHEELS;
  const tyreRadius = 0.305;
  const groundPitch = new THREE.Matrix4(), groundLean = new THREE.Matrix4();
  function poseGroundedBike(matrix, pitch, lean, weight) {
    const sin = Math.sin(me.ry), cos = Math.cos(me.ry);
    const tyreFloor = (axle) => {
      const x = me.x + sin * axle, z = me.z + cos * axle;
      return floorAt(x, z, me.floor + STEP_UP + 0.05, near(x, z));
    };
    const frontY = tyreFloor(frontAxle), rearY = tyreFloor(rearAxle);
    const contactPitch = THREE.MathUtils.clamp(Math.atan2(frontY - rearY, frontAxle - rearAxle), -0.3, 0.3);
    matrix.makeRotationY(me.ry)
      .multiply(groundPitch.makeRotationX(-THREE.MathUtils.lerp(pitch, contactPitch, weight)))
      .multiply(groundLean.makeRotationZ(lean));
    const e = matrix.elements;
    const supportY = Math.max(frontY - e[9] * frontAxle, rearY - e[9] * rearAxle)
      + tyreRadius * (1 - e[5]) + 0.004;
    // Only correct upward so brake pitch and kerb easing can't push a tyre through the road.
    matrix.setPosition(me.x, THREE.MathUtils.lerp(me.y, Math.max(me.y, supportY), weight), me.z);
  }
  // The camera never looks through a wall. Each frame the line from your head to the camera is checked against the
  // mapped blocks (far.js SOLID, the buildings) and the hand-built meshes near it (the same grid you bump into); if
  // something is in the way the camera comes in to just in front of it at once, and goes back out gently when the view
  // is clear. Only the distance changes, never the angle or your zoom: unpullCamera() puts last frame's pull back first.
  let pulled = 0, pullLast = 0;
  const camOff = new THREE.Vector3(), camDir = new THREE.Vector3(), camAt = new THREE.Vector3();
  const unpullCamera = () => {
    if (pulled <= 0) return;
    camOff.subVectors(camera.position, controls.target);
    const len = camOff.length();
    if (len > 1e-3) camera.position.copy(controls.target).add(camOff.setLength(len + pulled));
    pulled = 0;
  };
  const keepCamera = (dt) => {
    camOff.subVectors(camera.position, controls.target);
    const full = camOff.length();
    if (full < 1 || !near) return;
    camDir.copy(camOff).divideScalar(full);
    const t = controls.target;
    let clear = full;
    // the buildings: walk out along the line in 0.3 m steps (they are all over 7 m tall)
    if (blocks) for (let s = 0.5; s < full; s += 0.3) {
      camAt.copy(t).addScaledVector(camDir, s);
      if (camAt.y < 7 && within(blocks, camAt.x, camAt.z)) { clear = s; break; }
    }
    // the hand-built things near your head and near the camera
    ray.set(t, camDir);
    ray.far = clear;
    const hit = ray.intersectObjects(around(t.x, t.z, camera.position.x, camera.position.z), false)[0];
    if (hit) clear = hit.distance;
    const want = Math.max(0, full - Math.max(0.8, clear - 0.35));   // how far to come in: to 35 cm in front of it, never nearer you than 0.8 m
    const pull = want >= pullLast ? want : pullLast + (want - pullLast) * Math.min(1, dt * 3);   // in at once, out gently
    pullLast = pull;
    if (pull < 0.01) return;
    camera.position.copy(t).addScaledVector(camDir, full - pull);
    pulled = pull;
  };
  // the circles that stand for you when bumping into posts and traffic: on foot one; on the bike its middle and both wheels
  const body3 = (x, z, out) => {
    if (!riding) { out[0] = [x, z, RADIUS]; out.length = 1; return out; }
    const sx = Math.sin(me.ry), sz = Math.cos(me.ry);
    out[0] = [x, z, 0.45]; out[1] = [x + sx * 0.8, z + sz * 0.8, 0.25]; out[2] = [x - sx * 0.75, z - sz * 0.75, 0.25];
    out.length = 3; return out;
  };
  const was = [], next = [], benches = [], movers = [], nearby = [];
  const pedestrian = new THREE.Box3(new THREE.Vector3(-0.24, 0, -0.24), new THREE.Vector3(0.24, 1.8, 0.24));
  let lastTime;
  function collectObstacles() {
    benches.length = movers.length = traffic.length = 0;
    lastTime = undefined;
    scene.traverseVisible(o => {
      const t = o.userData.traffic;
      if (t) {
        traffic.push(t);
        for (const source of t.matrices) movers.push({ source, box: t.box });
      }
      if (o.userData.walkers) {
        for (const source of o.userData.walkers) movers.push({ source, box: pedestrian, parent: o });
      }
      if (o.isInstancedMesh && o.geometry.isPlayBench) {
        const geo = o.geometry;
        if (!geo.boundingBox) geo.computeBoundingBox();
        for (let i = 0; i < o.count; i++) {
          const matrix = new THREE.Matrix4();
          o.getMatrixAt(i, matrix);
          benches.push({ matrix: matrix.premultiply(o.matrixWorld), box: geo.boundingBox, fixed: true });
        }
      }
    });
    for (const o of movers) {
      o.matrix = new THREE.Matrix4();
      o.position = new THREE.Vector3();
      o.delta = new THREE.Vector3();
    }
  }
  // Sample only nearby paths. Reject route wraps and resets instead of sweeping across town.
  function prepare(t) {
    const elapsed = Math.min(3, Math.max(0, t - (lastTime ?? t)));
    lastTime = t;
    nearby.length = 0;
    for (const b of benches) {
      const e = b.matrix.elements;
      if (Math.abs(e[12] - me.x) < 10 && Math.abs(e[14] - me.z) < 10) nearby.push(b);
    }
    let distance = 0;
    for (const o of movers) {
      o.matrix.copy(o.source);
      if (o.parent) o.matrix.premultiply(o.parent.matrixWorld);
      const p = o.position, d = o.delta.copy(p);
      p.setFromMatrixPosition(o.matrix);
      d.sub(p);
      const limit = elapsed * (o.parent ? 6 : 24);
      if (!elapsed || d.lengthSq() > (limit + 0.5) ** 2) d.setScalar(0);
      if (Math.abs(p.x - me.x) > 12 + Math.abs(d.x) || Math.abs(p.z - me.z) > 12 + Math.abs(d.z)
        || Math.abs(p.y - me.floor) > 3 + Math.abs(d.y)) continue;
      nearby.push(o);
      distance = Math.max(distance, d.length());
    }
    return Math.max(1, Math.ceil(distance / 0.25));
  }
  // a post or a vehicle in the way: blocked only when the move takes you further into it, so you can always back out
  const hitPost = (nx, nz) => {
    body3(me.x, me.z, was); body3(nx, nz, next);
    for (let k = 0; k < next.length; k++) {
      const [x, z, r] = next[k], [px, pz] = was[k];
      for (const c of (me.floor > 15 ? OPERA_ROOF.posts : postsAt(x, z))) {
        if (c.top < feet() + STEP_UP || c.base > feet() + 1.5) continue;
        const d = Math.hypot(x - c.x, z - c.z);
        if (d < c.r + r && d < Math.hypot(px - c.x, pz - c.z)) return true;
      }
    }
    return false;
  };
  // how far (x, z) is inside a vehicle's box, in its own frame (negative: clear of it)
  const inside3 = (t, e, x, z, r) => {
    const dx = x - e[12], dz = z - e[14], lx = dx * e[0] + dz * e[2], lz = dx * e[8] + dz * e[10], b = t.box;
    return Math.min(lx - (b.min.x - r), b.max.x + r - lx, lz - (b.min.z - r), b.max.z + r - lz);
  };
  let struck = 0, struckT = -1e9;   // how far the last vehicle touched was heading my way (1: the same way, -1: straight at me), and when
  const hitTraffic = (nx, nz) => {
    body3(me.x, me.z, was); body3(nx, nz, next);
    for (const t of nearby) {
      const m = t.matrix;
      const e = m.elements, dx = nx - e[12], dz = nz - e[14];
      if (dx * dx + dz * dz > 100 || Math.abs(e[13] - me.floor) > 1.5) continue;
      if (feet() > e[13] + t.box.max.y) continue;   // jumped clear over its roof (a car is about 1.5 m, a bus over 3 m)
      for (let k = 0; k < next.length; k++) {
        const [x, z, r] = next[k], [px, pz] = was[k], d = inside3(t, e, x, z, r);
        if (d > 0 && d > inside3(t, e, px, pz, r)) { struck = Math.sin(me.ry) * e[8] + Math.cos(me.ry) * e[10]; struckT = performance.now(); return true; }
      }
    }
    return false;
  };
  // A moving vehicle should pass beside you instead of carrying you down its lane.
  const shove = () => {
    const r = riding ? 0.45 : RADIUS;
    for (const t of nearby) {
      if (t.fixed) continue;
      const m = t.matrix;
      const e = m.elements, dx = me.x - e[12], dz = me.z - e[14];
      if (dx * dx + dz * dz > 100 || Math.abs(e[13] - me.floor) > 1.5) continue;
      if (feet() > e[13] + t.box.max.y) continue;   // passing over it in a jump
      if (!body3(me.x, me.z, was).some(([x, z, radius]) => inside3(t, e, x, z, radius) > 0)) continue;
      const b = t.box;
      let left = Infinity, right = -Infinity, rear = Infinity, front = -Infinity;
      for (const [x, z, radius] of was) {
        const lx = (x - e[12]) * e[0] + (z - e[14]) * e[2];
        const lz = (x - e[12]) * e[8] + (z - e[14]) * e[10];
        left = Math.min(left, lx - radius);
        right = Math.max(right, lx + radius);
        rear = Math.min(rear, lz - radius);
        front = Math.max(front, lz + radius);
      }
      const sideways = !t.parent && t.delta.lengthSq() > 0.0001;
      const cost = ([x, z]) => Math.abs(x) + Math.abs(z) + (sideways && z ? 10 : 0);
      const outs = [[b.max.x + 0.05 - left, 0], [b.min.x - 0.05 - right, 0],
        [0, b.max.z + 0.05 - rear], [0, b.min.z - 0.05 - front]].sort((a, b) => cost(a) - cost(b));
      for (const [ox, oz] of outs) {
        const wx = me.x + ox * e[0] + oz * e[8], wz = me.z + ox * e[2] + oz * e[10];
        // on a deck: anywhere on the same deck (it runs over water); elsewhere: open ground
        const deck = decksAt(wx, wz, r).find((d) => Math.abs(d.y - me.floor) <= DECK_STEP && !d.wall);
        if (onMap(wx, wz, EDGE) && !hitPost(wx, wz) && !hitTraffic(wx, wz) && (deck || (me.floor < STEP_UP && !offLimits(wx, wz, riding ? BIKE_RADIUS : RADIUS)))) { me.x = wx; me.z = wz; if (deck) me.floor = deck.y; if (riding && Math.abs(me.speed) > 3) crash(me.speed); return true; }   // only a real impact bounces; a slow brush just pushes you aside
      }
    }
    return false;
  };
  const tryMove = (nx, nz) => {
    const r = riding ? BIKE_RADIUS : RADIUS;
    if (!onMap(nx, nz, EDGE)) return false;
    if (hitPost(nx, nz) || hitTraffic(nx, nz)) return false;
    // on the bridge: the deck within reach of where you are now; a deck just overhead is too low to go under
    if (inKaraoke(nx, nz, r) && !inKaraoke(me.x, me.z, r)) return false;   // round the friends on their mat, not through them
    let deck = null, wall = false, low = false, base = false;
    for (const { y, wall: w, base: b } of decksAt(nx, nz, r)) {
      // the median is a wall only to someone lower than its top: a jump carries you over it
      if (Math.abs(y - me.floor) <= DECK_STEP) { if (deck === null || Math.abs(y - me.floor) < Math.abs(deck - me.floor)) { deck = y; base = !!b; wall = w && feet() < y + MEDIAN_TOP - 0.05; } }
      else if (y > me.floor && y < me.floor + LOW) low = true;
    }
    if (wall || (deck === null && low)) return false;
    const pier = pierFloor(nx, nz);
    if (riding && pier !== null && pier < WATERBUS.ground - 0.01) return false;
    if (me.floor < 0 && pier === null) return false;
    if (deck === null && offLimits(nx, nz, r)) return false;   // the deck runs over the river and the blocks below it
    const list = around(me.x, me.z, nx, nz);
    const len = Math.hypot(nx - me.x, nz - me.z);
    if (len > 1e-5 && list.length) {
      way.set(nx - me.x, 0, nz - me.z).normalize();
      for (const h of [STEP_UP + 0.05, 1.2]) {   // a knee-high and a chest-high look ahead for walls, benches and railings
        ray.set(from.set(me.x, feet() + h, me.z), way);
        ray.far = len + r;
        if (ray.intersectObjects(list, false).length) return false;
      }
    }
    const top = () => (list.length ? floorAt(nx, nz, feet() + STEP_UP + 0.05, list) : 0);
    const fy = base ? Math.max(deck, top()) : deck ?? pier ?? top();   // base: a wharf with kerbs and beds on it, stepped onto like any ground
    if (deck === null && fy > feet() + STEP_UP) return false;
    if (fy < me.floor - DROP) return false;   // off the side of the bridge
    // in the air the height above the sea stays as it is: a rise in the ground eats into the jump, a drop adds to it
    // Going up, the rising ground only lifts you with it: a jump taken on the climb up the bridge was "landed" by the slope
    // in the very frame it left the road, so Space did nothing all the way up both ramps. Only coming down does it land you.
    if (airborne()) { const dy = fy - me.floor; lift -= dy; me.y += dy; if (lift <= 0) { lift = 0; if (vy < 0) vy = 0; } }
    me.x = nx; me.z = nz; me.floor = fy;
    return true;
  };

  // Stuck for good (boxed in by plants, a wall, a building footprint, the water margin...): every direction is refused, so
  // nothing can free you. After ~0.7 s of pressing a key and not moving, you are put on the nearest spot that is clear.
  const SIDES = Array.from({ length: 8 }, (_, k) => [Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4)]);
  const clearAt = (x, z) => {
    const r = riding ? BIKE_RADIUS : RADIUS;
    if (!onMap(x, z, EDGE) || offLimits(x, z, r)) return false;
    body3(x, z, next);
    for (const [cx, cz, cr] of next) for (const c of postsAt(cx, cz)) {
      if (c.top < me.floor + STEP_UP || c.base > me.floor + 1.5) continue;
      if (Math.hypot(cx - c.x, cz - c.z) < c.r + cr) return false;
    }
    const list = near(x, z);
    if (list.length) for (const h of [STEP_UP + 0.05, 1.2]) for (const [sx, sz] of SIDES) {
      ray.set(from.set(x, me.floor + h, z), way.set(sx, 0, sz));
      ray.far = r + 0.4;   // some elbow room, more than the look-ahead in tryMove needs
      if (ray.intersectObjects(list, false).length) return false;
    }
    return true;
  };
  const rescue = () => {
    if (pierFloor(me.x, me.z) !== null) return; // Holding forward at the dock edge must not trigger a rescue.
    if (me.floor >= STEP_UP) {   // on the bridge: no ground search; try a few spots behind and beside, whichever the deck rules allow
      const sx = Math.sin(me.ry), sz = Math.cos(me.ry), rx = Math.cos(me.ry), rz = -Math.sin(me.ry);
      for (const [f, s] of [[-1.5, 0], [0, 1.2], [0, -1.2], [-3, 0], [-1.5, 1.5], [-1.5, -1.5], [0, 2.4], [0, -2.4], [-4, 0]]) {
        if (tryMove(me.x + sx * f + rx * s, me.z + sz * f + rz * s)) { me.speed = 0; boost = 0; return; }
      }
      return;
    }
    if (clearAt(me.x, me.z)) return;   // there is room round you: it is just a wall ahead, not a trap
    for (let ring = 1; ring <= 16; ring++) for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, x = me.x + Math.sin(a) * ring * 0.5, z = me.z + Math.cos(a) * ring * 0.5;
      if (!clearAt(x, z)) continue;
      const list = near(x, z), fy = list.length ? floorAt(x, z, me.floor + STEP_UP + 0.05, list) : 0;
      me.x = x; me.z = z; me.floor = fy; me.speed = 0; boost = 0;
      return;
    }
  };
  // a crash on the bike: a hard hit (over ~11 km/h) throws it back 2-4 m with the throttle dead for 0.8 s, a gentle touch just stops it
  // (any hit, any speed, either direction): hard ones throw it back 2-4 m, soft ones still give a clear push back
  // is the way at angle a from the nose open for 1.5 m? Tried with tryMove and then put back exactly as it was
  let turnSide = 1, lastHitT = -1e9, swing = 0;   // which way the last head-on hit swung the nose, when, and how much of that turn is still to come
  const opens = (a) => {
    const was = { x: me.x, z: me.z, y: me.y, floor: me.floor }, l = lift, v = vy;
    const ok = tryMove(me.x + Math.sin(me.ry + a) * 1.5, me.z + Math.cos(me.ry + a) * 1.5);
    Object.assign(me, was); lift = l; vy = v;
    return ok;
  };
  const crash = (hit) => {
    if (bounceT > 0.25) return false;   // a rebound is already under way: a car brushing the bike every frame must not re-trigger it and lock the throttle
    const mag = Math.abs(hit), dir = hit < 0 ? 1 : -1;
    // running into the back of someone going your way is a bump, not a fall: you lose your speed and the nose swings round them (see deflect).
    // Holding W used to throw a new player on the ground within four seconds of setting off
    if (hit > 0 && struck > 0.6 && performance.now() - struckT < 60) {
      me.speed = Math.min(mag * 0.25, 2.5); bounceT = 0.3; boost = 0; shake = Math.max(shake, Math.min(0.35, mag / 30)); knockSound(Math.min(0.35, mag / 30));
      return true;
    }
    // a knock back of a metre or two and a shake of the camera, not a fling: the bike used to bounce off at up to 54 km/h
    me.speed = dir * Math.min(4, 1 + mag * 0.2); bounceT = mag > 3 ? 0.6 : 0.35;
    boost = 0;
    shake = Math.max(shake, Math.min(1, mag / 12));
    knockSound(Math.min(1, mag / 15));
    // a hard one (over about 32 km/h) puts the bike and the rider down on their side; up again in 1.6 s
    if (mag > 9 && riding) { fallT = 1.6; bounceT = 1.6; me.speed = 0; fallSide = lean ? Math.sign(lean) : 1; shake = 1; }
    return true;
  };
  const INTRO = 1.7, dropIn = new THREE.Vector3();   // the opening camera move: seconds, and how far the camera still is from its place
  let introT = 0;
  let stuck = 0;
  const watchStuck = (dt, pushing, still) => {
    stuck = pushing && still ? stuck + dt : 0;
    if (stuck > 0.7) { stuck = 0; rescue(); }
  };

  // the nearest open ground to (x, z), out to 45 m: on the map, dry, off the blocks and clear of posts (for where you start,
  // and for the delivery rings, delivery.js). Only once playing (enter() gathers what is built).
  const free = (px, pz) => onMap(px, pz, EDGE) && !offLimits(px, pz, BIKE_RADIUS) && !postsAt(px, pz).some((c) => c.top > STEP_UP && c.base < 1.5 && Math.hypot(px - c.x, pz - c.z) < c.r + 1.2);
  const spotNear = (sx, sz, ok = () => true) => {
    for (let ring = 0; ring <= 30; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) {
      const a = k * Math.PI / 8, px = sx + Math.sin(a) * ring * 1.5, pz = sz + Math.cos(a) * ring * 1.5;
      if (free(px, pz) && ok(px, pz)) return { x: px, z: pz, y: floorAt(px, pz, 2, near(px, pz)) };
    }
    return null;
  };
  const ahead = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), head = new THREE.Vector3(), moved = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), tilt = new THREE.Matrix4(), nod = new THREE.Matrix4(), shook = new THREE.Vector3();
  const climb = { x: 0, z: 0, y: 0 };   // where the slope was last measured (see ride)
  // the customer waiting at a delivery stop (delivery.js): a copy of one of the other loaded characters, standing still,
  // facing the way you come from. One at a time; a still pose, so it costs no animation work.
  // ---- the customer at a delivery stop ----
  // A copy of one of the other loaded characters. While you ride up it turns to you and waves (its right arm is posed in
  // code: the files have only stand, walk and ride); at the hand-over it reaches out, takes the box off the rack, holds it
  // in front and walks off toward the door, fading. Only one at a time; its own materials, disposed after.
  let guest = null;   // { model, mixer, stand, walk, mats, arm, fore, hand, armQ, foreQ, box, wave, t, leave: null or { x, z, t } }
  const dropGuest = () => { group.remove(guest.model, guest.box); guest.box.geometry.dispose(); for (const m of guest.mats) m.dispose(); guest = null; };
  const customer = (spot, fromX, fromZ) => {
    if (guest) { if (!spot && guest.leave) return; dropGuest(); }   // one walking off is left to finish
    if (!spot) return;
    let keys = ['hiker', 'cyborg', 'santa'].filter((k) => k !== cy.shown && cy.chars[k]);
    if (!keys.length) keys = Object.keys(cy.chars).filter((k) => cy.chars[k]);   // the others still loading: a double of yours
    const c = cy.chars[keys[Math.floor(Math.random() * keys.length)]];
    if (!c) return;
    const m = cloneSkinned(c.model), mats = [];
    m.visible = true;
    m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.material = o.material.clone(); mats.push(o.material); } });
    const mixer = new THREE.AnimationMixer(m);
    const stand = mixer.clipAction(c.acts.stand.getClip()), walk = mixer.clipAction(c.acts.walk.getClip());
    stand.play(); walk.play(); walk.setEffectiveWeight(0);
    mixer.update(0);
    m.position.set(spot.x, spot.y - c.floor, spot.z);
    m.rotation.y = Math.atan2(fromX - spot.x, fromZ - spot.z);
    group.add(m);
    const bone = (n) => { let f = null; m.traverse((o) => { if (!f && o.isBone && o.name.endsWith(n)) f = o; }); return f; };
    const arm = bone('RightArm'), fore = bone('RightForeArm'), hand = bone('RightHand');
    // the box it will carry: a small copy of the one on the rack, hidden until the hand-over
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xe0782e, roughness: 0.62 });
    mats.push(boxMat);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.28), boxMat);
    box.castShadow = true;
    box.visible = false;
    group.add(box);
    guest = { model: m, mixer, stand, walk, mats, arm, fore, hand, armQ: arm?.quaternion.clone(), foreQ: fore?.quaternion.clone(), box, wave: 0, t: 0, leave: null };
  };
  // after the hand-over: take the box, walk to (x, z) and fade
  const customerLeave = (x, z) => { if (guest) guest.leave = { x, z, t: 0 }; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // turn a bone (in world space) so the line to its child points along dir; k: how far, 0 to 1
  const bA = new THREE.Vector3(), bB = new THREE.Vector3(), bQ = new THREE.Quaternion(), bW = new THREE.Quaternion(), bP = new THREE.Quaternion(), bT = new THREE.Quaternion();
  const aimBone = (bone, child, dir, k) => {
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(bA); child.getWorldPosition(bB);
    bQ.setFromUnitVectors(bB.sub(bA).normalize(), dir);
    bone.getWorldQuaternion(bW); bone.parent.getWorldQuaternion(bP);
    bT.copy(bP.invert()).multiply(bW.premultiply(bQ));
    bone.quaternion.slerp(bT, k);
  };
  const armDir = new THREE.Vector3(), foreDir = new THREE.Vector3();
  const LEAVE = 3.8, TAKE = 0.45, HOLD = 0.8;   // seconds: walking off ends; the box changes hands; the walk starts
  const updateGuest = (dt) => {
    if (!guest) return;
    const G = guest, m = G.model, L = G.leave;
    G.t += dt;
    const ry = m.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry), rx = -fz, rz = fx;   // its forward and its right
    const bx = me.x - m.position.x, bz = me.z - m.position.z, bd = Math.hypot(bx, bz) || 1;
    if (!L) {
      // waiting: turns to face you as you come up, and waves while you are within 25 m
      if (bd < 30) m.rotation.y += wrap(Math.atan2(bx, bz) - ry) * Math.min(1, dt * 3);
      G.wave = Math.max(0, Math.min(1, G.wave + (bd < 25 ? dt * 3 : -dt * 2)));
    } else {
      L.t += dt;
      if (L.t >= TAKE && cargo.visible) cargo.visible = false;   // the box leaves the rack...
      G.box.visible = L.t >= TAKE;                               // ...and is in its hands
      const k = Math.max(0, Math.min(1, (L.t - HOLD) * 2.5));    // standing for the hand-over, then into the walk
      G.stand.setEffectiveWeight(1 - k); G.walk.setEffectiveWeight(k);
      const dx = L.x - m.position.x, dz = L.z - m.position.z, d = Math.hypot(dx, dz);
      if (L.t < HOLD) { if (bd > 0.5) m.rotation.y += wrap(Math.atan2(bx, bz) - ry) * Math.min(1, dt * 6); }
      else if (d > 0.05) {
        m.rotation.y += wrap(Math.atan2(dx, dz) - ry) * Math.min(1, dt * 6);
        const step = Math.min(d, 1.35 * k * dt);
        m.position.x += (dx / d) * step; m.position.z += (dz / d) * step;
      }
      G.mixer.update(dt);
      const fade = Math.max(0, Math.min(1, (LEAVE - L.t) / 0.8));
      for (const mt of G.mats) { mt.transparent = fade < 1; mt.opacity = fade; }
      if (L.t >= LEAVE) { dropGuest(); return; }
    }
    // the right arm, posed over the clip: a wave while waiting; reaching to the bike, then holding the box, after
    if (!G.arm || !G.fore || !G.hand) return;
    if (!L) {
      G.arm.quaternion.copy(G.armQ); G.fore.quaternion.copy(G.foreQ);
      if (G.wave <= 0) return;
      armDir.set(rx * 0.55, 0.8, rz * 0.55).normalize();
      aimBone(G.arm, G.fore, armDir, G.wave);
      const s = Math.sin(G.t * 9) * 0.45;
      foreDir.set(rx * (0.15 + s), 1, rz * (0.15 + s)).normalize();
      aimBone(G.fore, G.hand, foreDir, G.wave);
    } else {
      const reach = L.t < TAKE ? Math.min(1, L.t / 0.3) : 1;
      if (L.t < TAKE) {   // out toward the bike's rack
        armDir.set(bx / bd * 0.85, -0.2, bz / bd * 0.85).normalize();
        foreDir.set(bx / bd, 0.05, bz / bd).normalize();
      } else {            // holding the box in front, close to the chest
        armDir.set(fx * 0.3 + rx * 0.08, -0.95, fz * 0.3 + rz * 0.08).normalize();
        foreDir.set(fx * 0.95 - rx * 0.35, 0.25, fz * 0.95 - rz * 0.35).normalize();
      }
      aimBone(G.arm, G.fore, armDir, reach);
      aimBone(G.fore, G.hand, foreDir, reach);
      if (G.box.visible) {
        G.hand.updateWorldMatrix(true, false);
        G.hand.getWorldPosition(G.box.position);
        G.box.position.y -= 0.04;
        G.box.position.x += fx * 0.06 - rx * 0.12; G.box.position.z += fz * 0.06 - rz * 0.12;   // in both hands, in front
        G.box.rotation.y = m.rotation.y;
      }
    }
  };

  let liftWait = 0, veil = null;
  const headAt = (v) => v.set(me.x, me.y + (fallH ? lift - 0.3 * Math.min(fallH, lift) : lift * 0.7) + (riding ? HEAD - 0.1 : HEAD), me.z);   // the camera rises with a jump, a little less

  return {
    group,
    get active() { return playing; },
    // the characters for the select screen (charselect.js)
    characters: {
      list: ORDER.map((key) => ({ key, name: SKINNED[key][0] })),
      get current() { return character; },
      choose,
      load: loadChar,   // -> a promise of { model, acts, floor } (null if it failed)
    },
    get riding() { return riding; },
    get bikeLean() { return lean; },
    get bikePitch() { return pitch; },
    get onPier() { return playing && pierFloor(me.x, me.z) !== null; },
    get onRoof() { return playing && me.floor > 15 && OPERA_ROOF.on(me.x, me.z, 0); },
    get hops() { return hops; },
    get vaulting() { return !!vault; },
    get kmh() { return Math.abs(me.speed) * 3.6; },
    get down() { return fallT > 0; },   // lying on its side after a hard crash
    spotNear: (x, z) => (playing ? spotNear(x, z) : null),
    // the delivery box on the rack (delivery.js)
    set cargo(on) { cargo.visible = !!on; },
    // on a delivery shift the dog sits sideways (delivery.js turns this on and off)
    set delivering(on) { delivering = !!on; },
    get delivering() { return delivering; },
    // for tests: how far the camera is pulled in front of a wall (m)
    get cameraPull() { return pulled; },
    customer: (spot, fromX, fromZ) => customer(playing ? spot : null, fromX, fromZ),
    customerLeave,
    get guest() { return guest ? guest.model.position.toArray().map((n) => +n.toFixed(1)) : null; },
    get cargo() { return cargo.visible; },
    // degrees main.js adds to the lens while riding fast
    get fovKick() { return playing && riding ? kick : 0; },
    where: () => ({ x: me.x, y: me.y, z: me.z, ry: me.ry }),
    // for tests: jump, the height above the ground, and the ground height the wheels are given at (x, z)
    jump: () => { jumpReq = true; },
    // for tests: stand the player at (x, z) facing ry, on the bridge deck if one is there, else on the ground
    place(x, z, ry = me.ry) {
      if (!playing) return;
      const d = decksAt(x, z, 0).find((k) => !k.wall && !k.roof);
      Object.assign(me, { x, z, ry, speed: 0 });
      swing = 0;   // no turn left over from a hit
      me.floor = me.y = d ? d.y : floorAt(x, z, 2, near(x, z));
      lift = vy = 0; perched = false; vault = null; fallH = 0;
    },
    // for tests: one step to (x, z) by the walking rules, and what the next jump would do
    tryStep: (x, z) => tryMove(x, z),
    setAt(x, z, y = me.floor) { Object.assign(me, { x, z, floor: y, y }); lift = vy = 0; vault = null; },
    plan: () => planVault(),
    get why() { return why; },
    face(ry) { me.ry = ry; me.speed = 0; },
    get perched() { return perched; },
    get lift() { return lift; },
    groundAt: (x, z) => (playing ? floorAt(x, z, 0.9, near(x, z)) : null),
    // for tests: the posts and the traffic near you
    near: (x = me.x, z = me.z) => ({ posts: postsAt(x, z), traffic: traffic.map((t) => t.matrices.map((m) => [m.elements[12], m.elements[13], m.elements[14]]).filter(([vx, , vz]) => Math.hypot(vx - x, vz - z) < 30)).flat() }),
    // start where the camera stands if it is low over open land, otherwise on the riverside walk
    enter() {
      blocks ??= boxed(SOLID);
      const found = meshGrid(scene, [group, ...ignore]);
      near = found.meshes; postsAt = found.posts;
      collectObstacles();
      const rings = [], p = new THREE.Vector3();
      scene.traverse((o) => { for (const r of o.userData.poolRings ?? []) rings.push(r.map(([x, z]) => { p.set(x, 0, z).applyMatrix4(o.matrixWorld); return [p.x, p.z]; })); });
      pools = boxed(rings);
      camera.getWorldDirection(ahead).setY(0).normalize();
      let [x, z] = START, ry = Math.atan2(START_LOOK[0] - START[0], START_LOOK[1] - START[1]);
      const cx = camera.position.x + ahead.x * 4, cz = camera.position.z + ahead.z * 4;
      if (camera.position.y < 8 && !offLimits(cx, cz)) { x = cx; z = cz; ry = Math.atan2(ahead.x, ahead.z); }
      else {
        // arriving from a high view (Drone and so on): start on the ground you are looking at, or else the ground right under the camera
        const look = camera.getWorldDirection(new THREE.Vector3()), cp = camera.position;
        const spots = [];
        let faces = null;
        if (look.y < -0.05) { const k = Math.min(400, cp.y / -look.y); spots.push([cp.x + look.x * k, cp.z + look.z * k]); }
        spots.push([cp.x, cp.z]);
        if (cp.y > 14) { const [gx, gz] = spots[0], best = FIRST.map((f) => [Math.hypot(f[0] - gx, f[1] - gz), f]).sort((a, b) => a[0] - b[0])[0]; if (best[0] < 320) faces = best[1]; }
        // not inside a tree or a tall shrub, and none between you and the camera behind you
        const leafy = [], m = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), q = new THREE.Quaternion();
        scene.traverseVisible((o) => {
          if (!o.isInstancedMesh || ![].concat(o.material).some((mat) => mat.alphaTest > 0 || mat.isShaderMaterial)) return;
          const g = o.geometry;
          if (!g.boundingSphere) g.computeBoundingSphere();
          const ball = g.boundingSphere;
          if (ball.radius < 0.3 || ball.radius > 30) return;
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            m.premultiply(o.matrixWorld).decompose(at, q, size);
            if (ball.radius * size.x < 1.2) continue;
            at.copy(ball.center).applyMatrix4(m);
            if (spots.some(([sx, sz]) => Math.hypot(at.x - sx, at.z - sz) < 60)) leafy.push([at.x, at.z, ball.radius * size.x * 0.8]);
          }
        });
        const open = (px, pz) => leafy.every(([lx, lz, r]) => Math.hypot(px - lx, pz - lz) > r + 1 && Math.hypot(px - ahead.x * 4.6 - lx, pz - ahead.z * 4.6 - lz) > r + 0.6);
        // on the spot itself or a few metres along it, wherever no vehicle is passing (6 m off); with all of them busy, the one with the most room.
        // Never back to where the camera points: that is the tall grass by the bridge
        const room = (px, pz) => Math.min(...traffic.map((o) => Math.min(99, ...o.matrices.map((v) => Math.hypot(v.elements[12] - px, v.elements[14] - pz)))), 99);
        const tries = faces ? [0, 4, 8, -4, 12, 16].map((d) => { const a = Math.atan2(faces[2] - faces[0], faces[3] - faces[1]), px = faces[0] + Math.sin(a) * d, pz = faces[1] + Math.cos(a) * d; return [px, pz, a, room(px, pz)]; }).filter(([px, pz]) => !offLimits(px, pz)) : [];
        const clear = tries.find((c) => c[3] > 6) ?? tries.sort((a, b) => b[3] - a[3])[0];
        if (clear) { [x, z, ry] = clear; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) introT = INTRO; }
        else for (const [sx, sz] of spots) { const p = spotNear(sx, sz, open); if (p) { x = p.x; z = p.z; ry = Math.atan2(ahead.x, ahead.z); break; } }
      }
      Object.assign(me, { x, z, ry, speed: 0, phase: 0 });
      lift = vy = 0; jumpReq = false;
      riding = false;
      bike.visible = false;
      me.floor = me.y = floorAt(x, z, 2, near(x, z));
      { const look = camera.getWorldDirection(new THREE.Vector3()), cp = camera.position, k = look.y < -0.02 ? (cp.y - OPERA_ROOF.y) / -look.y : -1;
        if (k > 0 && k < 90) { const s = OPERA_ROOF.spot(cp.x + look.x * k, cp.z + look.z * k); if (s) { me.x = x = s[0]; me.z = z = s[1]; me.floor = me.y = OPERA_ROOF.y; } } }
      vault = null; fallH = 0;
      playing = true;
      Object.assign(YOU, { on: true, x, y: me.floor, z });   // the traffic sees you from the first frame
      group.visible = true;
      preload();   // the other characters, one by one, so the Character button switches at once
      saved = { min: controls.minDistance, max: controls.maxDistance, polar: controls.maxPolarAngle, pan: controls.enablePan };
      Object.assign(controls, { minDistance: 2.2, maxDistance: 30, maxPolarAngle: Math.PI * 0.53, enablePan: false });
      controls.target.copy(headAt(head));
      camera.position.set(x - Math.sin(ry) * 4.6, me.y + 2.5, z - Math.cos(ry) * 4.6);
      controls.update();
    },
    exit() {
      if (!playing) return;
      playing = false;
      if (guest) dropGuest();
      riding = false;
      bike.visible = false;
      group.visible = false;
      camera.position.sub(dropIn); dropIn.set(0, 0, 0); introT = 0;
      camera.position.sub(shook); shook.set(0, 0, 0); shake = kick = 0;
      pulled = pullLast = 0;   // the camera stays where it was pulled to; the next game starts unpulled
      fallT = 0; pool.visible = false;
      engineSound(false, 0, 0); hornSound(false); nature(null); karaokeSong(0); hearT = 0;
      YOU.on = false;
      Object.assign(controls, { minDistance: saved.min, maxDistance: saved.max, maxPolarAngle: saved.polar, enablePan: saved.pan });
    },
    // B: get on (the bike comes to you, wherever it was left) or get off (it stays parked, you step off to the left)
    toggleBike() {
      if (!playing || (vault || !riding && (this.onPier || this.onRoof || (me.floor < 2 && hitsPicnic(me.x, me.z, BIKE_REACH))))) return riding;
      camera.position.sub(shook); shook.set(0, 0, 0); shake = kick = 0;
      fallT = 0; front.rotation.y = 0; if (steerPart) steerPart.rotation.y = 0; pool.visible = false;
      lift = vy = 0; jumpReq = false;
      if (riding) {
        const lx = me.x + Math.cos(me.ry) * 0.9, lz = me.z - Math.sin(me.ry) * 0.9;
        riding = false;
        if (me.floor <= STEP_UP) poseGroundedBike(bike.matrix, 0, 0, 1);
        else bike.matrix.makeRotationY(me.ry).setPosition(me.x, me.y, me.z);
        if (!offLimits(lx, lz)) { me.x = lx; me.z = lz; }
      } else {
        riding = true;
        bike.visible = true;
        // stand back far enough to see the whole bike
        const off = camera.position.clone().sub(controls.target);
        if (off.length() < 6) camera.position.copy(controls.target).add(off.setLength(6));
      }
      me.speed = 0;
      lean = steer = pitch = slope = push = 0;
      Object.assign(climb, { x: me.x, z: me.z, y: me.floor });
      return riding;
    },
    update(dt, t) {
      if (!playing) return;
      camera.position.sub(dropIn);   // the opening move is taken off for the step and put back after it, like the knock's shake
      const steps = Math.max(prepare(t), Math.ceil((riding ? RACE : HURRY) * dt / 0.25));
      for (let i = 1; i <= steps; i++) {
        for (const o of nearby) if (!o.fixed) {
          const p = o.position, d = o.delta, f = 1 - i / steps;
          o.matrix.setPosition(p.x + d.x * f, p.y + d.y * f, p.z + d.z * f);
        }
        if (riding) this.ride(dt / steps, t);
        else this.walk(dt / steps, t);
      }
      if (introT > 0) {   // coming into the game from high up: the camera drops in behind you over 1.7 s instead of cutting
        introT = Math.max(0, introT - Math.min(dt, 0.05));
        const e = (introT / INTRO) ** 3;
        dropIn.copy(camera.position).sub(controls.target).setY(0).normalize().multiplyScalar(11 * e);
        dropIn.y = 6.5 * e;
        camera.position.add(dropIn);
      } else dropIn.set(0, 0, 0);
      Object.assign(YOU, { on: true, x: me.x, y: me.floor, z: me.z });   // the traffic brakes for you (life.js)
      updateGuest(dt);
      throttle += ((riding && held.has('KeyW') && bounceT <= 0 ? 1 : 0) - throttle) * Math.min(1, dt * 6);
      engineSound(riding, throttle, me.speed, riding && !perched && lift > 0.2);   // off the ground the engine flares
      hornSound(riding && held.has('KeyH'));
      const night = MOOD.uNight.value;
      if ((hearT -= dt) <= 0) {   // what is round you, twice a second: how near the river is, how much of the ground is grass
        hearT = 0.5;
        const reach = [8, 18, 34, 60].findIndex((m) => within(river, me.x, me.z) || nearEdge(river, me.x, me.z, m));
        let green = 0;
        for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 3 + i * 1.5; if (isGrass(me.x + Math.cos(a) * r, me.z + Math.sin(a) * r)) green++; }
        const high = 1 / (1 + Math.max(0, me.floor - 3) / 12);   // fainter up on the bridge and the roofs
        karaokeSong(Math.max(0, 1 - Math.max(0, Math.hypot(me.x - KARAOKE.x, me.z - KARAOKE.z) - 3) / 19) * high);   // full beside the mat, gone by 22 m
        nature({ water: [1, 0.75, 0.45, 0.2][reach] * high || 0, green: Math.min(1, green / 8) * high, night });
      }
      if (tail) tail.emissiveIntensity = tailBase * (riding && braking ? 3.2 : 1) * (1 + night * 0.8);
      // the beam: barely there in the sunset light, full after dark; it lies along the slope of the road, and spreads thinner
      // the higher the bike jumps
      const beam = THREE.MathUtils.smoothstep(night, 0.1, 0.9) * 0.3 / (1 + lift * 0.7);
      pool.visible = riding && beam > 0.01;
      if (pool.visible) {
        pool.material.opacity = beam;
        pool.matrix.makeRotationY(me.ry).multiply(beamTilt.makeRotationX(-Math.atan(slope))).setPosition(me.x, me.floor, me.z);
      }
    },
    // the lift between the pavement and the Opera Residence's pool deck: walk up to its doors and it takes you
    takeLift(dt) {
      liftWait = Math.max(0, liftWait - dt);
      const go = liftWait > 0 || airborne() ? null : OPERA_ROOF.lift(me.x, me.z, me.floor);
      if (!go) return;
      liftWait = 1.5;
      const [x, z, ry] = go.to, off = camera.position.clone().sub(controls.target), back = Math.hypot(off.x, off.z);
      Object.assign(me, { x, z, ry, floor: go.y, y: go.y, speed: 0 });
      Object.assign(climb, { x, z, y: go.y });
      controls.target.copy(headAt(head));
      camera.position.copy(controls.target).add(off.set(-Math.sin(ry) * back, Math.max(0.6, off.y), -Math.cos(ry) * back));
      if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#14100c;pointer-events:none;opacity:0;z-index:4'; document.body.append(veil); }
      veil.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], 900);
    },
    walk(dt, t) {
      unpullCamera();
      this.takeLift(dt);
      if (jumpReq) { jumpReq = false; hop(); }
      // ← → swing the camera round the tourist
      const spin = held.has('ArrowLeft') - held.has('ArrowRight');
      if (spin) camera.position.sub(controls.target).applyAxisAngle(UP, spin * 1.8 * dt).add(controls.target);
      // W A S D walk the way the camera looks
      const f = held.has('KeyW') - held.has('KeyS'), s = held.has('KeyD') - held.has('KeyA');
      ahead.subVectors(controls.target, camera.position).setY(0).normalize();
      side.set(-ahead.z, 0, ahead.x);
      dir.set(0, 0, 0).addScaledVector(ahead, f).addScaledVector(side, s);
      const going = dir.lengthSq() > 0;
      const hurry = held.has('ShiftLeft') || held.has('ShiftRight');
      me.speed += ((going ? (hurry ? HURRY : WALK) : 0) - me.speed) * Math.min(1, dt * 8);
      if (going) {
        dir.normalize();
        // turn smoothly toward the way you are going
        let turn = Math.atan2(dir.x, dir.z) - me.ry;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        me.ry += THREE.MathUtils.clamp(turn, -9 * dt, 9 * dt);
      }
      const x0 = me.x, z0 = me.z;
      if (vault) glide(dt);
      else if (me.speed > 0.01) {
        const d = me.speed * dt, nx = me.x + Math.sin(me.ry) * d, nz = me.z + Math.cos(me.ry) * d;
        // blocked: first try stepping round it (a lamp post, a sign, a tree in the footway) by turning the step 20 to 60
        // degrees either way, nearest to straight first; a wall met head on still stops you; then slide along a wall
        if (!tryMove(nx, nz) && !ROUND.some((a) => tryMove(me.x + Math.sin(me.ry + a) * d * Math.cos(a), me.z + Math.cos(me.ry + a) * d * Math.cos(a)))
          && !tryMove(nx, me.z)) tryMove(me.x, nz);
      }
      if (!vault) shove();
      const walked = Math.hypot(me.x - x0, me.z - z0);
      if (walked < 1e-4 && me.speed > 0.15) me.speed *= 0.5;   // pressing into a wall: stop the legs
      watchStuck(dt, going && !vault, walked < 1e-4);
      const stepsBefore = Math.floor(me.phase / Math.PI);
      me.phase += walked * (hurry ? 3.6 : 4.6);                 // the crowd's stride: one step pair per 1.37 m
      { const n = Math.floor(me.phase / Math.PI); if (n !== stepsBefore && !vault && !airborne()) footstep(n & 1, onGrass(), hurry ? 0.9 : 0.45); }   // a foot comes down every half turn
      if (!vault) fly(dt);
      me.y += (me.floor - me.y) * Math.min(1, dt * 12);         // step up and down kerbs smoothly
      body.makeRotationY(me.ry).setPosition(me.x, me.y + lift, me.z);
      // the camera comes along, keeping its angle and distance
      moved.copy(headAt(head)).sub(controls.target);
      controls.target.add(moved);
      camera.position.add(moved);
      if (bike.visible) animateDog(t, 0, 0);   // the dog waits on the parked bike
      updateCyborg(dt);
      keepCamera(dt);   // never through a wall
    },
    // on the bike: W throttle, S brake (then roll back), A D steer; it leans into turns and the camera swings round behind
    ride(dt, t) {
      unpullCamera();
      if (jumpReq) { jumpReq = false; hop(); }
      const f = held.has('KeyW') - held.has('KeyS'), s = held.has('KeyD') - held.has('KeyA');
      const spin = held.has('ArrowLeft') - held.has('ArrowRight');
      if (spin) camera.position.sub(controls.target).applyAxisAngle(UP, spin * 1.8 * dt).add(controls.target);
      const fast = held.has('ShiftLeft') || held.has('ShiftRight');
      const px = me.x, pz = me.z;
      // the longer W is held, the faster it goes: from cruising up to the top speed in about 6 s (2.5 s with Shift);
      // letting go bleeds it off slowly, braking kills it fast, a crash resets it
      boost = f > 0 ? Math.min(1, boost + dt * (fast ? 0.4 : 0.16)) : Math.max(0, boost - dt * (f < 0 ? 2 : 0.5));
      if (bounceT > 0) bounceT -= dt;   // just hit something: the throttle is ignored while the bike rolls back
      // speed as forces, in m/s²: the engine pulls hard from a standstill and eases off toward the top speed, which
      // grows the longer W is held; rolling and the wind slow it gently when you let go; the brakes stop it in metres
      const v0 = me.speed, cap = RIDE + (RACE - RIDE) * boost;
      const drag = 0.8 + 0.005 * me.speed * me.speed;
      const ease = (to, by) => { me.speed = me.speed > to ? Math.max(to, me.speed - by) : Math.min(to, me.speed + by); };
      if (bounceT > 0) ease(0, 3 * dt);                                      // knocked back: rolls to a stop, the throttle is ignored
      else if (f > 0 && me.speed < 0) ease(0, BRAKE * dt);                    // rolling back: W brakes first
      else if (f > 0 && me.speed <= cap) me.speed += (fast ? ACC_FAST : ACC) * Math.max(0, 1 - (me.speed / cap) ** 2) * dt;
      else if (f > 0) ease(cap, drag * dt);                                   // faster than the engine can hold: drifts down to it
      else if (f < 0 && me.speed > 0.3) ease(0, (BRAKE + drag) * dt);
      else if (f < 0) ease(-BACK, 2.5 * dt);                                  // stopped: S rolls it back slowly
      else ease(0, drag * dt);
      push += ((me.speed - v0) / dt - push) * Math.min(1, dt * 6);             // smoothed, for the nose dipping under the brakes
      // steering: A D turn the bars in about a tenth of a second; how fast the bike turns falls with speed, so a
      // corner taken fast is wide and one taken slowly is tight; it leans by what the turn pulls, up to about 30 degrees
      steer += (s - steer) * Math.min(1, dt * 8);
      const v = Math.abs(me.speed), yaw = steer * Math.min(0.4 + 1.2 * Math.min(1, v / 3), LAT / Math.max(v, 0.1));
      me.ry -= yaw * dt * Math.sign(me.speed || 1);
      if (swing) { const k = Math.abs(swing) < 0.005 ? swing : swing * Math.min(1, dt * 4); me.ry += k; swing -= k; }   // a hit's swing of the nose
      if (fallT > 0) {   // down after a hard crash: over in a third of a second, up again in the last half second
        fallT -= dt;
        lean += ((fallT > 0.45 ? fallSide * 1.3 : 0) - lean) * Math.min(1, dt * (fallT > 0.45 ? 9 : 5));
      } else lean += (THREE.MathUtils.clamp(Math.atan(v * yaw / 9.8) * 0.8, -0.55, 0.55) - lean) * Math.min(1, dt * 6);
      // the front wheel turns with the bars: a lot at walking pace, a few degrees at speed
      front.rotation.y = steer * (0.42 - 0.34 * Math.min(1, v / 14));
      if (steerPart) steerPart.rotation.y = front.rotation.y;
      braking = f < 0 && me.speed > 0.3;
      if (vault) glide(dt);
      else if (Math.abs(me.speed) > 0.01) {
        const x0 = me.x, z0 = me.z, d = me.speed * dt, nx = me.x + Math.sin(me.ry) * d, nz = me.z + Math.cos(me.ry) * d;
        if (!tryMove(nx, nz)) {
          // ran into something. A glancing blow glides along it (the move turned 15 to 50 degrees either way, nearest to
          // straight first); only a head-on hit, where just a steep turn or none gets free, bounces back
          const hit = me.speed;
          let slid = false, steep = false, free = 0;
          for (const a of [0.26, -0.26, 0.52, -0.52, 0.87, -0.87, 1.22, -1.22]) {
            if (tryMove(me.x + Math.sin(me.ry + a) * d * Math.cos(a), me.z + Math.cos(me.ry + a) * d * Math.cos(a))) { slid = true; steep = Math.abs(a) > 1; free = a; break; }
          }
          // a head-on hit also swings the nose toward the open side, so holding W does not drive it straight back into the
          // same wall. With no gap found in the move itself, look 1.5 m out to each side and turn toward the open one; if
          // both or neither are open, keep turning the way the last hit turned. (It used to pick a side from the clock, so
          // the bike rocked left-right-left against a fence and stayed there; and it turned on every blocked frame of a
          // rebound too, spinning the bike in place when it backed into something.)
          // The side is chosen at the first hit and kept for every hit that follows within 2 s, or the gap found on one
          // side and then on the other flips the nose back and forth.
          // It then turns to the first heading that is open for 1.5 m, looking round in 25-degree steps (up to 100 degrees;
          // after a fall, all the way round), so one bump usually frees it; with nothing open, a 25-degree turn.
          const deflect = () => {
            if (t - lastHitT > 2) {
              if (free) turnSide = Math.sign(free) * Math.sign(hit || 1);
              else if (hit > 0) { const l = opens(0.9), r = opens(-0.9); if (l !== r) turnSide = l ? 1 : -1; }
            }
            lastHitT = t;
            let turn = turnSide * 0.45;
            if (hit > 0) for (let k = 1; k <= (fallT > 0 ? 7 : 4); k++) if (opens(turnSide * k * 0.45)) { turn = turnSide * k * 0.45; break; }
            swing += turn;   // turned over about half a second (see below), not snapped round in one frame
          };
          // rubbing along a wall: the nose swings round to follow it, so the bike glides off along the fence instead of
          // creeping with its nose in it; it costs speed by how steep the scrape is (per second: it was 3 % for every
          // small step, which held the bike to a 7 km/h crawl against the wall)
          if (slid && !steep) { me.ry += free * Math.min(1, dt * 7) * Math.sign(hit || 1); me.speed *= Math.max(0, 1 - dt * 2.5 * Math.abs(free)); }
          else if (bounceT > 0) { if (!slid) me.speed = 0; }   // already knocked back and now backed into something: stop there
          else if (slid) { if (crash(hit)) deflect(); }   // only a steep turn got free: that was head on
          else if (!(tryMove(nx, me.z) || tryMove(me.x, nz)) || Math.hypot(me.x - x0, me.z - z0) < 0.6 * Math.abs(d)) { if (crash(hit)) deflect(); }
        }
        const rolled = Math.hypot(me.x - x0, me.z - z0) * Math.sign(d) / 0.305;
        for (const w of wheels) w.rotation.x += rolled;
      }
      if (!vault) shove();
      watchStuck(dt, f !== 0 && !vault, Math.hypot(me.x - px, me.z - pz) < 1e-3);
      if (!vault) fly(dt);
      me.y += (me.floor - me.y) * Math.min(1, dt * 12);
      // the slope under the wheels, measured every metre and a half (up the bridge the nose rises; a kerb is only a small nod), plus the dip under the brakes
      const run = Math.hypot(me.x - climb.x, me.z - climb.z);
      if (run > 6) Object.assign(climb, { x: me.x, z: me.z, y: me.floor });
      else if (run > 1.5) { slope = THREE.MathUtils.clamp((me.floor - climb.y) / run, -0.1, 0.1) * Math.sign(me.speed || 1); Object.assign(climb, { x: me.x, z: me.z, y: me.floor }); }
      else if (v < 0.05) slope *= 1 - Math.min(1, dt * 2);
      // in the air the nose follows the climb: up on the way up, down on the way down
      const wantPitch = airborne() ? THREE.MathUtils.clamp(vy * 0.045, -0.35, 0.32) : Math.atan(slope) + THREE.MathUtils.clamp(push * 0.0035, -0.035, 0.03);
      pitch += (wantPitch - pitch) * Math.min(1, dt * (airborne() ? 8 : 6));
      if (!airborne() && fallT <= 0 && me.floor <= STEP_UP && v < 2) {
        poseGroundedBike(body, pitch, lean, 1 - THREE.MathUtils.smoothstep(v, 0.15, 2));
      } else {
        body.makeRotationY(me.ry).multiply(nod.makeRotationX(-pitch)).multiply(tilt.makeRotationZ(lean)).setPosition(me.x, me.y + lift, me.z);
      }
      bike.matrix.copy(body);
      animateDog(t, me.speed, lean);
      // the camera follows, and on the move it swings round behind the bike
      moved.copy(headAt(head)).sub(controls.target);
      controls.target.add(moved);
      camera.position.add(moved);
      if (me.speed > 1) {
        const off = camera.position.clone().sub(controls.target);
        let turn = Math.atan2(-Math.sin(me.ry), -Math.cos(me.ry)) - Math.atan2(off.x, off.z);
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        camera.position.copy(controls.target).add(off.applyAxisAngle(UP, turn * Math.min(1, dt * 2.2)));
      }
      // a short shake after a knock (taken back off the next step, so the camera never drifts)
      camera.position.sub(shook);
      shook.set(0, 0, 0);
      if (shake > 0) { shake = Math.max(0, shake - dt * 2.5); shook.set(Math.sin(t * 61), Math.sin(t * 47 + 1), Math.sin(t * 53 + 2)).multiplyScalar(shake * 0.18); camera.position.add(shook); }
      // the lens widens a little with speed (main.js adds this to its own), up to 9 degrees at the top speed
      kick += (9 * THREE.MathUtils.clamp((v - 8) / 22, 0, 1) - kick) * Math.min(1, dt * 2);
      updateCyborg(dt);
      keepCamera(dt);   // never through a wall
    },
  };
}
