// Play: walk the riverside yourself as a tourist (cap, backpack, a camera on a strap round the neck).
// W A S D walk the way the camera looks, Shift hurries, drag to look round, ← → swing the camera, Esc stops.
// B gets on a Saigon scooter (the traffic's own model): W goes, S brakes, A D steer, Shift opens it up; B again parks it.
// The tourist is one more Rocketbox person from people.js, so they look like everyone else in the city. They keep out
// of the river and the ponds, off the mapped blocks (far.js SOLID), and bump into what is built by hand; kerbs and
// low steps are climbed. Both go over the Ba Son bridge (its main deck and the side ramps) and stop at the edge of the map.
import * as THREE from 'three';
import { Crowd } from './people.js';
import { SOLID, onMap } from './far.js';
import { motorbikeWheel, MOTORBIKE_WHEELS } from './vehicles.js';
import { vespa } from './vespa.js';
import { dog } from './dog.js';

const START = [119, 154];         // on the Thủ Thiêm riverside walk, a few steps ahead of the Walk view
const START_LOOK = [146, 100];    // facing along the walk toward the bridge
const WALK = 3.0, HURRY = 6.0;   // metres a second on foot (was 1.45 and 3.4)
const HEAD = 1.55;                // the camera looks at the tourist's head
const STEP_UP = 0.45;             // kerbs and low steps are climbed; anything taller is a wall
const RADIUS = 0.3;               // how close the tourist comes to a wall
const RAIL = 0.85;                // the riverside railings stand about this far in from the water's edge (bank.js)
// on the bike: the same man (Rocketbox Male_Adult_09, in the same file as on foot, which has the riding pose) in a helmet, as the law asks
const RIDER = { model: 'm09', pose: 'ride', hat: 'helmet', helmet: 0x1f2f4a, backpack: true, accent: 0xd9542b, scale: 1 };
const RIDE = 13, RACE = 30, BACK = 1.2;   // metres a second on the bike: where W starts (~47 km/h), the top speed it builds to (~108 km/h), rolling back
const BIKE_RADIUS = 0.6;
const BIKE_REACH = 1.0;           // the front wheel is this far ahead of the rider, so the bike keeps that far off the water
const DECK_STEP = 0.8;            // the bridge ends sit a little above the road: rolled onto, not a wall
const LOW = 2.2;                  // a deck lower than this overhead is a wall, not something to pass under
const DROP = 1.5;                 // no jumping off anything higher than this
const EDGE = 3;                   // metres kept in from the edge of the map
const LOOK = { model: 'm09', hat: 'cap', helmet: 0x1f2f4a, backpack: true, accent: 0xd9542b, camera: true, scale: 1 };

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
  const grid = new Map(), postGrid = new Map(), box = new THREE.Box3(), im = new THREE.Matrix4();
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
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox.isEmpty()) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, im);
      im.premultiply(o.matrixWorld);
      box.copy(g.boundingBox).applyMatrix4(im);
      // standing on the ground, at least knee high, and thin (a lamp's arm and head, high up, are their own instances)
      if (box.min.y < -0.6 || box.min.y > 0.6 || box.max.y < 0.9 || box.max.y - box.min.y < 0.6) continue;
      const foot = Math.min(box.max.x - box.min.x, box.max.z - box.min.z);
      if (foot > 1.2 || foot < 0.02) continue;
      // the instance's own origin is its foot when it lies inside the box (poles and trunks are modelled standing on it)
      let x = im.elements[12], z = im.elements[14];
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) { x = (box.min.x + box.max.x) / 2; z = (box.min.z + box.max.z) / 2; }
      const r = Math.min(0.5, Math.max(0.08, foot / 2));
      put(postGrid, x - r, z - r, x + r, z + r, { x, z, r, base: box.min.y, top: box.max.y });
    }
  };
  // grass, flowers and leaves are walked through: anything cut out (alphaTest) or see-through, and the planted groups
  const soft = (o) => { for (let a = o; a; a = a.parent) if (ignore.includes(a)) return true; return [].concat(o.material).some((m) => m.alphaTest > 0 || m.transparent); };
  scene.updateMatrixWorld();
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isReflector || soft(o)) return;
    if (o.isInstancedMesh) { if (!moving(o)) posts(o); return; }
    const g = o.geometry, pos = g?.attributes?.position;
    if (!pos || (g.index ? g.index.count : pos.count) / 3 > 20000) return;   // the big merged city pieces: the footprints stand in for them
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.max.y < 0.1 || box.min.y > 3) return;                               // flat marks on the ground, or things overhead
    if (box.max.x - box.min.x > 300 || box.max.z - box.min.z > 300) return;
    put(grid, box.min.x, box.min.z, box.max.x, box.max.z, o);
  });
  const cell = (map) => (x, z) => map.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? [];
  return { meshes: cell(grid), posts: cell(postGrid), count: [...postGrid.values()].reduce((n, l) => n + l.length, 0) };
}

export function buildPlayer({ scene, camera, controls, map, held, bridge = null, ignore = [] }) {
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
    for (const [k, d] of decks.entries()) {
      if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue;
      let best = null;
      for (let i = 0; i < d.pts.length - 1; i++) {
        const a = d.pts[i], b = d.pts[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2));
        const gap = Math.hypot(x - a.x - ex * t, z - a.z - ez * t);
        const ends = (i === 0 && t === 0) || (i === d.pts.length - 2 && t === 1);
        if (gap < a.h + (b.h - a.h) * t && (!best || gap < best.gap)) best = { gap, y: a.y + (b.y - a.y) * t, wall: k === 0 && !ends && gap < 0.36 + r };
      }
      if (best) out.push(best);
    }
    return out;
  };
  let blocks = null, near = null, postsAt = () => [], traffic = [];
  const me = { x: START[0], z: START[1], y: 0, floor: 0, ry: 0, speed: 0, phase: 0 };
  let playing = false, saved = null;

  // three copies of the tourist (walking, standing, riding): only the one that fits is drawn, the others are parked far below
  const body = new THREE.Matrix4(), parked = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -1e4, 0);
  let riding = false, lean = 0, boost = 0, bounceT = 0;   // boost: 0 to 1, builds the longer W is held; bounceT: seconds left of a rebound (see ride)
  const state = () => (riding ? 'ride' : me.speed > 0.15 ? 'walk' : 'stand');
  const crowd = new Crowd();
  const show = (kind) => () => ({ matrix: playing && state() === kind ? body : parked, phase: me.phase });
  crowd.add({ ...LOOK, pose: 'walk' }, show('walk'));
  crowd.add({ ...LOOK, pose: 'stand' }, show('stand'));
  crowd.add(RIDER, show('ride'));
  // the scooter: one red bike, drawn as plain meshes. It waits where you get off, and comes to you when you press B again
  const bike = new THREE.Group();
  for (const { geo, mat, tinted } of vespa()) {
    const m = tinted ? mat.clone() : mat;
    if (tinted) m.color = new THREE.Color(0xd8352b);
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    bike.add(mesh);
  }
  // the wheels turn as you ride: 0.305 m across to the tread
  const wheel = motorbikeWheel(), wheels = MOTORBIKE_WHEELS.map((z) => {
    const w = new THREE.Mesh(wheel.geo, wheel.mat);
    w.position.set(0, 0.305, z);
    w.castShadow = w.receiveShadow = true;
    bike.add(w);
    return w;
  });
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
  // it is never quite still: it breathes and sways, turns its head a little, bobs with the road, and lurches in a crash
  const animateDog = (t, speed, leanNow) => {
    const go = Math.min(1, Math.abs(speed) / 8);
    dogSeat.rotation.z = Math.sin(t * 1.7) * 0.03 + leanNow * 0.5;
    dogSeat.rotation.y = Math.sin(t * 0.7) * 0.18;
    dogSeat.rotation.x = Math.sin(t * 2.3) * 0.015 - go * 0.04 + (bounceT > 0 ? bounceT * 0.45 : 0);
    dogSeat.position.y = DOG_AT[1] + Math.sin(t * 9) * 0.005 * go + Math.sin(t * 1.3) * 0.003;
  };
  bike.matrixAutoUpdate = false;
  bike.visible = false;
  const group = new THREE.Group();
  group.add(crowd.build(), bike);
  group.visible = false;

  // in the water, or too close to it: the river is kept back to its railing (or, where there is none, the same distance
  // from the quay edge), a pond just to its rim; the bike keeps its front wheel on land too
  const water = (x, z, reach = RADIUS) => (within(river, x, z) && !within(islands, x, z)) || within(ponds, x, z)
    || nearEdge(river, x, z, RAIL + reach) || nearEdge(ponds, x, z, reach);
  const offLimits = (x, z, r = RADIUS) => water(x, z, r === BIKE_RADIUS ? BIKE_REACH : RADIUS) || [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => within(blocks, x + dx, z + dz));

  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), way = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  const around = (x, z, nx, nz) => [...new Set([...near(x, z), ...near(nx, nz)])];
  // the highest surface under (x, z) that is no higher than `top`
  const floorAt = (x, z, top, list) => {
    ray.set(from.set(x, top, z), DOWN);
    ray.far = top + 1;
    const hit = ray.intersectObjects(list, false)[0];
    return hit ? Math.max(0, hit.point.y) : 0;
  };
  // the circles that stand for you when bumping into posts and traffic: on foot one; on the bike its middle and both wheels
  const body3 = (x, z, out) => {
    if (!riding) { out[0] = [x, z, RADIUS]; out.length = 1; return out; }
    const sx = Math.sin(me.ry), sz = Math.cos(me.ry);
    out[0] = [x, z, 0.45]; out[1] = [x + sx * 0.8, z + sz * 0.8, 0.25]; out[2] = [x - sx * 0.75, z - sz * 0.75, 0.25];
    out.length = 3; return out;
  };
  const was = [], next = [];
  // a post or a vehicle in the way: blocked only when the move takes you further into it, so you can always back out
  const hitPost = (nx, nz) => {
    body3(me.x, me.z, was); body3(nx, nz, next);
    for (let k = 0; k < next.length; k++) {
      const [x, z, r] = next[k], [px, pz] = was[k];
      for (const c of postsAt(x, z)) {
        if (c.top < me.floor + STEP_UP || c.base > me.floor + 1.5) continue;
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
  const hitTraffic = (nx, nz) => {
    body3(me.x, me.z, was); body3(nx, nz, next);
    for (const t of traffic) for (const m of t.matrices) {
      const e = m.elements, dx = nx - e[12], dz = nz - e[14];
      if (dx * dx + dz * dz > 100 || Math.abs(e[13] - me.floor) > 1.5) continue;
      for (let k = 0; k < next.length; k++) {
        const [x, z, r] = next[k], [px, pz] = was[k], d = inside3(t, e, x, z, r);
        if (d > 0 && d > inside3(t, e, px, pz, r)) return true;
      }
    }
    return false;
  };
  // a vehicle that drives into you pushes you out of its way, to the nearest side that is open
  const shove = () => {
    const r = riding ? 0.45 : RADIUS;
    for (const t of traffic) for (const m of t.matrices) {
      const e = m.elements, dx = me.x - e[12], dz = me.z - e[14];
      if (dx * dx + dz * dz > 100 || Math.abs(e[13] - me.floor) > 1.5) continue;
      if (inside3(t, e, me.x, me.z, r) <= 0) continue;
      const lx = dx * e[0] + dz * e[2], lz = dx * e[8] + dz * e[10], b = t.box;
      const outs = [[b.max.x + r + 0.05 - lx, 0], [b.min.x - r - 0.05 - lx, 0], [0, b.max.z + r + 0.05 - lz], [0, b.min.z - r - 0.05 - lz]]
        .sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
      for (const [ox, oz] of outs) {
        const wx = me.x + ox * e[0] + oz * e[8], wz = me.z + ox * e[2] + oz * e[10];
        // on a deck: anywhere on the same deck (it runs over water); elsewhere: open ground
        const deck = decksAt(wx, wz, r).find((d) => Math.abs(d.y - me.floor) <= DECK_STEP && !d.wall);
        if (deck || (me.floor < STEP_UP && !offLimits(wx, wz, RADIUS))) { me.x = wx; me.z = wz; if (deck) me.floor = deck.y; if (riding) crash(me.speed); return true; }
      }
    }
    return false;
  };
  const tryMove = (nx, nz) => {
    const r = riding ? BIKE_RADIUS : RADIUS;
    if (!onMap(nx, nz, EDGE)) return false;
    if (hitPost(nx, nz) || hitTraffic(nx, nz)) return false;
    // on the bridge: the deck within reach of where you are now; a deck just overhead is too low to go under
    let deck = null, wall = false, low = false;
    for (const { y, wall: w } of decksAt(nx, nz, r)) {
      if (Math.abs(y - me.floor) <= DECK_STEP) { if (deck === null || Math.abs(y - me.floor) < Math.abs(deck - me.floor)) { deck = y; wall = w; } }
      else if (y > me.floor && y < me.floor + LOW) low = true;
    }
    if (wall || (deck === null && low)) return false;
    if (deck === null && offLimits(nx, nz, r)) return false;   // the deck runs over the river and the blocks below it
    const list = around(me.x, me.z, nx, nz);
    const len = Math.hypot(nx - me.x, nz - me.z);
    if (len > 1e-5 && list.length) {
      way.set(nx - me.x, 0, nz - me.z).normalize();
      for (const h of [STEP_UP + 0.05, 1.2]) {   // a knee-high and a chest-high look ahead for walls, benches and railings
        ray.set(from.set(me.x, me.floor + h, me.z), way);
        ray.far = len + r;
        if (ray.intersectObjects(list, false).length) return false;
      }
    }
    const fy = deck !== null ? deck : list.length ? floorAt(nx, nz, me.floor + STEP_UP + 0.05, list) : 0;
    if (deck === null && fy > me.floor + STEP_UP) return false;
    if (fy < me.floor - DROP) return false;   // off the side of the bridge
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
    if (me.floor >= STEP_UP) return;   // on the bridge: leave it to the deck rules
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
  const crash = (hit) => {
    const mag = Math.abs(hit), dir = hit < 0 ? 1 : -1;
    if (mag > 3) { me.speed = dir * Math.min(15, mag * 0.9); bounceT = 0.9; } else { me.speed = dir * 4; bounceT = 0.4; }
    boost = 0;
  };
  let stuck = 0;
  const watchStuck = (dt, pushing, still) => {
    stuck = pushing && still ? stuck + dt : 0;
    if (stuck > 0.7) { stuck = 0; rescue(); }
  };

  const ahead = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), head = new THREE.Vector3(), moved = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), tilt = new THREE.Matrix4();
  const headAt = (v) => v.set(me.x, me.y + (riding ? HEAD - 0.1 : HEAD), me.z);

  return {
    group,
    get active() { return playing; },
    get riding() { return riding; },
    get kmh() { return Math.abs(me.speed) * 3.6; },
    where: () => ({ x: me.x, y: me.y, z: me.z, ry: me.ry }),
    // for tests: the posts and the traffic near you
    near: (x = me.x, z = me.z) => ({ posts: postsAt(x, z), traffic: traffic.map((t) => t.matrices.map((m) => [m.elements[12], m.elements[13], m.elements[14]]).filter(([vx, , vz]) => Math.hypot(vx - x, vz - z) < 30)).flat() }),
    // start where the camera stands if it is low over open land, otherwise on the riverside walk
    enter() {
      blocks ??= boxed(SOLID);
      const found = meshGrid(scene, [group, ...ignore]);
      near = found.meshes; postsAt = found.posts;
      traffic = [];
      scene.traverse((o) => { if (o.userData.traffic) traffic.push(o.userData.traffic); });
      camera.getWorldDirection(ahead).setY(0).normalize();
      let [x, z] = START, ry = Math.atan2(START_LOOK[0] - START[0], START_LOOK[1] - START[1]);
      const cx = camera.position.x + ahead.x * 4, cz = camera.position.z + ahead.z * 4;
      if (camera.position.y < 8 && !offLimits(cx, cz)) { x = cx; z = cz; ry = Math.atan2(ahead.x, ahead.z); }
      Object.assign(me, { x, z, ry, speed: 0, phase: 0 });
      riding = false;
      bike.visible = false;
      me.floor = me.y = floorAt(x, z, 2, near(x, z));
      playing = true;
      group.visible = true;
      saved = { min: controls.minDistance, max: controls.maxDistance, polar: controls.maxPolarAngle, pan: controls.enablePan };
      Object.assign(controls, { minDistance: 2.2, maxDistance: 30, maxPolarAngle: Math.PI * 0.53, enablePan: false });
      controls.target.copy(headAt(head));
      camera.position.set(x - Math.sin(ry) * 4.6, me.y + 2.5, z - Math.cos(ry) * 4.6);
      controls.update();
    },
    exit() {
      if (!playing) return;
      playing = false;
      riding = false;
      bike.visible = false;
      group.visible = false;
      Object.assign(controls, { minDistance: saved.min, maxDistance: saved.max, maxPolarAngle: saved.polar, enablePan: saved.pan });
    },
    // B: get on (the bike comes to you, wherever it was left) or get off (it stays parked, you step off to the left)
    toggleBike() {
      if (!playing) return riding;
      if (riding) {
        const lx = me.x + Math.cos(me.ry) * 0.9, lz = me.z - Math.sin(me.ry) * 0.9;
        riding = false;
        bike.matrix.makeRotationY(me.ry).setPosition(me.x, me.y, me.z);
        if (!offLimits(lx, lz)) { me.x = lx; me.z = lz; }
      } else {
        riding = true;
        bike.visible = true;
        // stand back far enough to see the whole bike
        const off = camera.position.clone().sub(controls.target);
        if (off.length() < 6) camera.position.copy(controls.target).add(off.setLength(6));
      }
      me.speed = 0;
      lean = 0;
      return riding;
    },
    update(dt, t) {
      if (!playing) return;
      if (riding) return this.ride(dt, t);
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
      if (me.speed > 0.01) {
        const d = me.speed * dt, nx = me.x + Math.sin(me.ry) * d, nz = me.z + Math.cos(me.ry) * d;
        if (!tryMove(nx, nz) && !tryMove(nx, me.z)) tryMove(me.x, nz);   // slide along a wall
      }
      shove();
      const walked = Math.hypot(me.x - x0, me.z - z0);
      if (walked < 1e-4 && me.speed > 0.15) me.speed *= 0.5;   // pressing into a wall: stop the legs
      watchStuck(dt, going, walked < 1e-4);
      me.phase += walked * (hurry ? 3.6 : 4.6);                 // the crowd's stride: one step pair per 1.37 m
      me.y += (me.floor - me.y) * Math.min(1, dt * 12);         // step up and down kerbs smoothly
      body.makeRotationY(me.ry).setPosition(me.x, me.y, me.z);
      // the camera comes along, keeping its angle and distance
      moved.copy(headAt(head)).sub(controls.target);
      controls.target.add(moved);
      camera.position.add(moved);
      if (bike.visible) animateDog(t, 0, 0);   // the dog waits on the parked bike
      crowd.update(t);
    },
    // on the bike: W throttle, S brake (then roll back), A D steer; it leans into turns and the camera swings round behind
    ride(dt, t) {
      const f = held.has('KeyW') - held.has('KeyS'), s = held.has('KeyD') - held.has('KeyA');
      const spin = held.has('ArrowLeft') - held.has('ArrowRight');
      if (spin) camera.position.sub(controls.target).applyAxisAngle(UP, spin * 1.8 * dt).add(controls.target);
      const fast = held.has('ShiftLeft') || held.has('ShiftRight');
      const px = me.x, pz = me.z;
      // the longer W is held, the faster it goes: from cruising up to the top speed in about 6 s (2.5 s with Shift);
      // letting go bleeds it off slowly, braking kills it fast, a crash resets it
      boost = f > 0 ? Math.min(1, boost + dt * (fast ? 0.4 : 0.16)) : Math.max(0, boost - dt * (f < 0 ? 2 : 0.5));
      if (bounceT > 0) bounceT -= dt;   // just hit something: the throttle is ignored while the bike rolls back
      const want = bounceT > 0 ? 0 : f > 0 ? RIDE + (RACE - RIDE) * boost : f < 0 ? (me.speed > 0.3 ? 0 : -BACK) : 0;
      const rate = bounceT > 0 ? 2.2 : f < 0 && me.speed > 0.3 ? 6 : want === 0 ? 1.2 : 2.4;   // brakes bite harder than the engine pulls
      me.speed += (want - me.speed) * Math.min(1, dt * rate);
      // steering: tighter at walking pace, a little even when stopped so you can line up
      const grip = 0.5 + 1.5 * Math.min(1, Math.abs(me.speed) / 4);
      me.ry -= s * grip * dt * Math.sign(me.speed || 1);
      lean += (THREE.MathUtils.clamp(s * Math.abs(me.speed) * 0.035, -0.32, 0.32) - lean) * Math.min(1, dt * 5);
      if (Math.abs(me.speed) > 0.01) {
        const x0 = me.x, z0 = me.z, d = me.speed * dt, nx = me.x + Math.sin(me.ry) * d, nz = me.z + Math.cos(me.ry) * d;
        if (!tryMove(nx, nz)) {
          // ran into something: head on, or only a scrape along it (the slide gets less than 40% of the way): bounce back
          const hit = me.speed, slid = tryMove(nx, me.z) || tryMove(me.x, nz);
          if (!slid || Math.hypot(me.x - x0, me.z - z0) < 0.6 * Math.abs(d)) crash(hit);
        }
        const rolled = Math.hypot(me.x - x0, me.z - z0) * Math.sign(d) / 0.305;
        for (const w of wheels) w.rotation.x += rolled;
      }
      shove();
      watchStuck(dt, f !== 0, Math.hypot(me.x - px, me.z - pz) < 1e-3);
      me.y += (me.floor - me.y) * Math.min(1, dt * 12);
      body.makeRotationY(me.ry).multiply(tilt.makeRotationZ(lean)).setPosition(me.x, me.y, me.z);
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
      crowd.update(t);
    },
  };
}
