// Motorbikes, cars, people, boats, birds and floating water plants.
import * as THREE from 'three';
import { lighterGeometry, v3, rng, box, cyl, ball, rod, merge, mesh, solid, instances, walkLine, inside, distToLine, paint } from './kit.js';
import { Crowd, lookFor, childLook, eye } from './people.js';
import { soft } from './shape3d.js';
import { sedan, suv, taxi, bus, truck, motorbike, foodTruck } from './vehicles.js';
import { doubleDecker, DECK_SEATS, DECK_FLOOR, GUIDE_SPOT } from './tourbus.js';
import { WALK, ROAD, TENTS, MARKET, inCrescent, SUNDAY, ZONE, EDGE, DJOY, djoyAt, PIER, pierAt } from './layout.js';
import { shrub, leafMaterial, shadeTree, plant } from './plants.js';
import { grabBike } from './grabbike.js';
import { dog } from './dog.js';
import { djoy, TUNNEL } from './djoy.js';
import { poolGuests } from './residence.js';
import { bachDang, BD_BIKES } from './bachdang.js';
import { bdParkPeople, BDPARK_BIKES } from './bdpark.js';
import { TDT_BIKES } from './tdtrow.js';
import { riverTaxi, flowWake, TAXI_SEATS, CAPTAIN, CABIN_FLOOR } from './waterbus.js';
import { ISLE_KEEPOUT } from './postcard.js';
import { glowAtNight, MOOD } from './paint.js';
import { headlight, taillight } from './cars.js';
import { pier } from './pier.js';
import { parkedBikes } from './parking.js';
import { visitors } from './stage.js';
import { marinaPeople } from './marina.js';
import { highlands } from './highlands.js';
import { katinat } from './katinat.js';
import { lar } from './lar.js';
import { centralPark } from './centralpark.js';
import { temple } from './temple.js';
import { WATER_Y } from './water.js';

const random = rng(99);
const UP = v3(0, 1, 0);
const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), one = v3(1, 1, 1);

// follow a path of {x,y,z} points by distance
function path(points) {
  const s = [0];
  for (let i = 1; i < points.length; i++) s.push(s[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  const length = s.at(-1);
  return {
    length,
    at(d, side) {
      d = ((d % length) + length) % length;
      let lo = 0, hi = s.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (s[mid] > d) hi = mid;
        else lo = mid;
      }
      const a = points[lo], b = points[hi], len = s[hi] - s[lo] || 1, k = (d - s[lo]) / len;
      const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      return { x: a.x + (b.x - a.x) * k - dz * side, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k + dx * side, dx, dz, slope: (b.y - a.y) / len };
    },
  };
}

const NEAR = 70; // metres: closer than this a vehicle is drawn in full, farther a lighter copy

// vehicles that drive along a road; their matrices are kept so riders can sit on them.
// Near the camera each is drawn in full; farther away a lighter copy stands in.
function traffic(model, road, list, colors) {
  const group = new THREE.Group();
  group.userData.noMirror = true; // too small to show in the river
  // one colour per vehicle, drawn in the same order as before so the rest of the scene stays the same
  const tintedParts = colors ? model.filter((p) => p.tinted).length : 0;
  const tint = list.map(() => null);
  for (let k = 0; k < tintedParts; k++) list.forEach((_, i) => { const c = new THREE.Color(random.pick(colors)); if (k === 0) tint[i] = c; });
  const make = (geo, mat, tinted) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    im.userData.tinted = tinted && colors;
    if (im.userData.tinted) for (let i = 0; i < list.length; i++) im.setColorAt(i, tint[i]);
    group.add(im);
    return im;
  };
  const near = model.map(({ geo, mat, tinted }) => make(geo, mat, tinted));
  const far = model.map(({ geo, mat, tinted }) => {
    const im = make(geo, mat, tinted);
    lighterGeometry(geo, 0.2).then((g) => (im.geometry = g));
    return im;
  });
  const matrices = list.map(() => new THREE.Matrix4());
  const at = v3(0, 0, 0);
  return {
    group,
    list,
    matrices,
    update(t) {
      let n = 0, f = 0;
      list.forEach((v, i) => {
        const p = road.at(v.start + t * v.speed * v.dir, v.lane);
        quat.setFromEuler(new THREE.Euler(-Math.atan(p.slope * v.dir), Math.atan2(p.dx * v.dir, p.dz * v.dir), 0, 'YXZ'));
        matrices[i].compose(at.set(p.x, p.y, p.z), quat, one);
        const close = at.distanceTo(eye) < NEAR, slot = close ? n++ : f++;
        for (const m of close ? near : far) {
          m.setMatrixAt(slot, matrices[i]);
          if (m.userData.tinted) m.setColorAt(slot, tint[i]);
        }
      });
      for (const [meshes, count] of [[near, n], [far, f]]) for (const m of meshes) {
        m.count = count;
        m.instanceMatrix.needsUpdate = true;
        if (m.userData.tinted) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
// right-hand traffic: lane is positive on the right of the path's own direction
// a one-way carriageway (the bridge ramp runs down onto Ton Duc Thang): every vehicle goes the same way, spread over the lanes
function oneWay(road, count, offsets, speed) {
  return Array.from({ length: count }, (_, i) => ({ dir: -1, lane: offsets[i % offsets.length] + random.range(-0.3, 0.3), start: ((i + random.range(0, 0.5)) / count) * road.length, speed }));
}
// a tidy one-way stream: every vehicle at one speed in its own lane with even gaps, so none ever catches up with or passes through another
function rampPlan(road, speed) {
  const plan = { bike: [], sedan: [], suv: [], taxi: [], bus: [] }, kinds = ['sedan', 'suv', 'sedan', 'taxi', 'sedan', 'suv', 'bus'];
  const L = road.length;
  [-2.75, 2.75].forEach((lane, li) => { const n = Math.floor(L / 11); for (let i = 0; i < n; i++) plan.bike.push({ dir: 1, lane, start: i * (L / n) + li * 3, speed }); });
  [-0.95, 0.95].forEach((lane, li) => { const n = Math.floor(L / 22); for (let i = 0; i < n; i++) plan[kinds[(i * 3 + li * 2) % kinds.length]].push({ dir: 1, lane, start: i * (L / n) + li * 7, speed }); });
  return plan;
}
// the ring road round the Trần Hưng Đạo statue (the OpenStreetMap ways, in driving order: anticlockwise on the map)
const MELINH_RING = [[-322, 464], [-336, 464], [-349, 465], [-359, 469], [-367, 474], [-374, 481], [-380, 488], [-385, 497], [-388, 507], [-390, 516], [-390, 525], [-389, 534], [-387, 542], [-384, 548], [-379, 554], [-373, 561], [-365, 568], [-357, 572], [-349, 575], [-343, 576], [-334, 577],
  [-327, 576], [-319, 572], [-314, 565], [-311, 559], [-310, 547], [-309, 534], [-309, 529], [-306, 499], [-306, 490], [-309, 481], [-312, 474], [-317, 468], [-322, 464]];
// one speed for everyone and even gaps in each lane, so nobody drives through anybody: motorbikes on the outer lanes, cars and buses between
function ringPlan(road) {
  const plan = { bike: [], sedan: [], suv: [], taxi: [], bus: [] }, speed = 6;
  const lane = (offset, count, kind, shift) => { for (let i = 0; i < count; i++) plan[typeof kind === 'string' ? kind : kind[i % kind.length]].push({ dir: 1, lane: offset, start: ((i + shift) / count) * road.length, speed }); };
  lane(-5.4, 12, 'bike', 0);
  lane(-1.8, 7, ['sedan', 'suv', 'taxi'], 0.3);
  lane(1.8, 7, ['suv', 'sedan', 'bus', 'sedan', 'taxi', 'suv', 'sedan'], 0.7);
  lane(5.4, 16, 'bike', 0.5);
  return plan;
}
// lanes for a road with the bridge ramp alongside on its east (right-hand, northbound) side: the east lanes stay close to the centre line, the west lanes may spread
function lanesSplit(road, count, east, west, speed) {
  return Array.from({ length: count }, (_, i) => {
    const dir = i % 2 ? 1 : -1, list = dir > 0 ? east : west;
    return { dir, lane: dir * (list[(i >> 1) % list.length] + random.range(-0.3, 0.3)), start: ((i + random.range(0, 0.5)) / count) * road.length, speed };
  });
}
function lanes(road, count, offsets, speed) {
  return Array.from({ length: count }, (_, i) => {
    const dir = i % 2 ? 1 : -1;
    return { dir, lane: dir * (offsets[(i >> 1) % offsets.length] + random.range(-0.4, 0.4)), start: ((i + random.range(0, 0.5)) / count) * road.length, speed };
  });
}

// a child holding on behind, sitting a little closer to the driver than a grown-up would
function childBehind(crowd, bike, i, helmet) {
  const matrix = new THREE.Matrix4(), forward = new THREE.Matrix4().makeTranslation(0, 0.03, 0.12);
  const look = childLook(i, { pose: 'pillion', hat: 'helmet', helmet, scale: 0.86 });
  // shrinking would lower the seat too, so lift the child back up onto it
  forward.makeTranslation(0, 0.91 * (1 - look.scale), 0.12 - 0.58 * (1 - look.scale));
  crowd.add(look, () => ({ matrix: matrix.multiplyMatrices(bike, forward), phase: 0 }));
}

// children are never on their own: each walks or stands beside a grown-up
function children(crowd) {
  let n = 0;
  const move = (look, place) => {
    const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = v3(0, 0, 0);
    crowd.add(look, (t) => {
      const p = place(t);
      matrix.compose(at.set(p.x, p.y ?? 0.08, p.z), turn.setFromAxisAngle(UP, p.ry), one);
      return { matrix, phase: p.phase ?? 0 };
    });
  };
  // walking along the river, each beside a grown-up
  const walkPath = path(walkLine(WALK, 3).map((p) => ({ x: p.x, y: 0.08, z: p.z })));
  for (let i = 0; i < 9; i++) {
    const start = random() * walkPath.length, speed = random.range(0.7, 1.0) * (i % 2 ? 1 : -1), side = random.range(-1.2, 1.2);
    const along = (off) => (t) => {
      const p = walkPath.at(start + t * speed, side + off);
      return { x: p.x, z: p.z, ry: Math.atan2(p.dx * Math.sign(speed), p.dz * Math.sign(speed)), phase: t * Math.abs(speed) * (off ? 6 : 4.6) + i };
    };
    move(lookFor(8700 + i, { pose: 'walk' }), along(0));
    move(childLook(n++, { pose: 'walk' }), along(0.55));
  }
  // and a few shopping in the market, next to a parent
  for (let i = 0; i < 7; i++) {
    const x = random.range(146, 222), z = random.range(209, 256), ry = random() * 6.3;
    if (!inside(MARKET, x, z)) continue;
    move(lookFor(8800 + i, { pose: 'stand' }), () => ({ x, z, ry }));
    move(childLook(n++, { pose: 'stand' }), () => ({ x: x + Math.cos(ry) * 0.55, z: z - Math.sin(ry) * 0.55, ry }));
  }
}

// people riding the motorbikes: helmets, sun jackets, face masks, passengers
function riders(crowd, bikes) {
  bikes.matrices.forEach((matrix, i) => {
    const place = () => ({ matrix, phase: i });
    const extra = {
      hat: 'helmet', pose: 'ride', skirt: false, shorts: random() < 0.15, backpack: random() < 0.2, bag: false,
      helmet: random.pick([0xf4f2ec, 0xd8352b, 0x2462a8, 0x25262a, 0xf2b630, 0xf08ea8, 0x2f8f6a]),
      mask: random() < 0.55 ? random.pick([0x9fc4e0, 0xf4f2ec, 0x333940, 0xe8a8b8]) : null,
      style: random.pick(['jacket', 'hoodie', 'shirt']), longSleeve: true,
    };
    const delivery = random() < 0.1;
    if (delivery) Object.assign(extra, { foodBox: random.pick([0x1f9e5a, 0xf28a14]), backpack: false });
    crowd.add(lookFor(1000 + i, extra), place);
    // behind: a child on the way to school, or a grown-up
    if (!delivery && i % 6 === 1) childBehind(crowd, matrix, i, extra.helmet);
    else if (!delivery && random() < 0.2) crowd.add(lookFor(2000 + i, { ...extra, pose: 'pillion', backpack: false }), place);
  });
}

// Grab motorbike taxis: green jacket and helmet, often with a passenger
function grabRiders(crowd, bikes) {
  bikes.matrices.forEach((matrix, i) => {
    const place = () => ({ matrix, phase: i });
    const both = { hat: 'helmet', helmet: 0x0fa84a, backpack: false, scale: 1 };
    const waiting = bikes.list[i].speed === 0;
    const carrying = waiting || i % 3 !== 2;
    crowd.add(lookFor(7000 + i, { ...both, model: 'grab1', grab: 'driver', pose: waiting || i % 5 === 1 ? 'call' : 'ride' }), place);
    if (carrying) crowd.add(lookFor(7100 + i, { ...both, model: 'grab2', grab: 'passenger', pose: waiting || i % 2 ? 'ridecross' : 'pillion' }), place);
  });
}

// women popping out in their printed home sets, the dog riding behind
function pyjamaRiders(crowd, bikes) {
  const helmets = [0xf59ab5, 0xf6f2ea, 0xf4c34a, 0x8fd3c8, 0xc3a6e8];
  bikes.matrices.forEach((matrix, i) => {
    const look = { model: `pj${(i % 3) + 1}`, pose: 'ride', hat: 'helmet', open: true, helmet: helmets[i % helmets.length], backpack: false, scale: 0.97 };
    crowd.add(lookFor(8000 + i, look), () => ({ matrix, phase: i }));
  });
}

// morning aerobics on the open bricks: a leader, a loudspeaker and the neighbours following along
export const AEROBICS = { x: 158, z: 187 };
function aerobics(crowd) {
  // neighbours, not a team: their own tops, some with a cap or a sun peak
  const TOPS = [0xff3d86, 0xff6a3d, 0x9a4dff, 0x62d13a, 0x2f8cff, 0xffa81f, 0xf2f2f6, 0xe8283c, 0x12c9b8];
  let n = 0;
  const add = (x, z, ry, model, scale) => {
    const k = n++, leader = model === 'aero3';
    const ry0 = ry + (leader ? 0 : Math.sin(k * 7.3) * 0.13), matrix = new THREE.Matrix4().makeRotationY(ry0).setPosition(x, 0.08, z);
    const late = leader ? 0 : Math.sin(k * 3.1) * 0.16; // not quite in step
    const extra = leader ? { hat: 'visor', helmet: 0xffffff } : {
      shirt: TOPS[(k * 4) % TOPS.length],
      hat: k % 4 === 1 ? 'cap' : k % 4 === 3 ? 'visor' : null,
      helmet: TOPS[(k * 7 + 3) % TOPS.length],
    };
    crowd.add(lookFor(8500, { model, pose: 'aero', backpack: false, mask: !leader && k % 6 === 2 ? 0x9fd0ea : null, shades: !leader && k % 7 === 4, scale, ...extra }), (t) => {
      // the class moves its arms and shifts its weight but never jumps: only poses of the class model whose lowest foot point is within 11 cm
      // of the floor (frames 12, 13, 17, 18, 19, 23: arms swing, one heel lifts a little); the knee-lift frames 14-16 and 20-22 (up to 38 cm) and
      // the jumping-jack frames 0-11 (legs spread 0.6 m, arms overhead) are left out. Each person is a little out of step.
      const SEQ = [12, 13, 17, 18, 19, 23], beat = t * 1.3 + (leader ? 0 : k * 0.37) + late * 3, ph = ((SEQ[((Math.floor(beat) % 6) + 6) % 6] + 0.5) / 24) * Math.PI * 2;
      return { matrix, phase: ph };
    });
  };
  add(AEROBICS.x, AEROBICS.z - 5.2, 0, 'aero3', 1.02); // facing her class
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 5; i++) {
      add(AEROBICS.x + (i - 2) * 1.9 + (row % 2) * 0.8 - 0.4 + random.range(-0.15, 0.15), AEROBICS.z - 2.2 + row * 1.8 + random.range(-0.15, 0.15), Math.PI, (row + i * 3) % 4 === 1 ? 'aero2' : 'aero1', random.range(0.9, 1.03));
    }
  }
}

// four planters with a shade tree each frame the class on the open bricks (a plaza with no tree or seat is a bare floor: Glass House
// recipe), 6 to 12 m from the rows so nobody exercises under a crown; low stone kerb, soil, shrubs and one bench between each pair
function classPlanters() {
  const g = new THREE.Group(), parts = [], soil = [], trees = [], bushes = [];
  for (const [dx, dz, i] of [[-13, -4, 0], [14, -3, 1], [-12, 11, 2], [13, 12, 3]]) {
    const x = AEROBICS.x + dx, z = AEROBICS.z + dz;
    parts.push(soft(3.4, 0.55, 3.4, 0.12, 0xcdc6b4, x, 0.36, z), box(3.0, 0.04, 3.0, 0x4a3a28, x, 0.64, z));
    trees.push({ x, z, ry: i * 1.7, s: 0.8 + (i % 2) * 0.12 });
    for (let k = 0; k < 3; k++) bushes.push({ x: x + Math.cos(k * 2.1 + i) * 1.1, z: z + Math.sin(k * 2.1 + i) * 1.1, y: 0.62, s: 0.5 + k * 0.08, ry: k * 2 });
  }
  for (const [dx, dz, ry] of [[-13, 3.5, Math.PI / 2], [14, 4.5, -Math.PI / 2]]) {
    const x = AEROBICS.x + dx, z = AEROBICS.z + dz;
    parts.push(box(0.5, 0.06, 1.9, 0x8a5a34, x, 0.46, z), box(0.5, 0.42, 0.08, 0x3a3d42, x, 0.22, z - 0.75), box(0.5, 0.42, 0.08, 0x3a3d42, x, 0.22, z + 0.75));
  }
  g.add(mesh(merge(parts)), plant(shadeTree(61, [0x4a9a20, 0x62ad24]), trees), instances(shrub(62), leafMaterial, bushes, false));
  return g;
}

function loudspeaker() {
  const parts = [box(0.5, 0.85, 0.42, 0x1d1f24, 0, 0.45, 0), box(0.42, 0.1, 0.02, 0xd8352b, 0, 0.82, 0.215), box(0.06, 0.35, 0.06, 0x555a60, 0, 1.0, -0.1)];
  for (const [y, r] of [[0.58, 0.15], [0.24, 0.1]]) parts.push(cyl(r, r, 0.03, 0x4a4e55, 0, y, 0.22, 24, Math.PI / 2), cyl(r * 0.45, r * 0.45, 0.045, 0x111216, 0, y, 0.22, 18, Math.PI / 2));
  // the class's things set down beside it: bags and water bottles
  for (const [x, z, c] of [[1.1, 0.5, 0xb8323a], [1.7, 0.2, 0x2a5fa8], [2.3, 0.7, 0x3a3d44], [1.5, 1.0, 0xe0b34a]]) {
    parts.push(soft(0.42, 0.22, 0.24, 0.08, c, x, 0.12, z), paint(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI).translate(x, 0.22, z), 0x222428));
    parts.push(cyl(0.035, 0.035, 0.2, 0x9fd4f0, x + 0.3, 0.1, z + 0.15, 10), cyl(0.018, 0.018, 0.035, 0x1f6fb0, x + 0.3, 0.218, z + 0.15, 8));
  }
  const m = mesh(merge(parts));
  m.position.set(AEROBICS.x + 2.1, 0.08, AEROBICS.z - 5.4);
  return m;
}

function taxiPeople(crowd, taxis) {
  let seed = 9300;
  for (const boat of taxis) {
    for (const [x, z, ry] of [...TAXI_SEATS.filter(() => random() < 0.6), CAPTAIN]) {
      const seat = new THREE.Matrix4().makeRotationY(ry).setPosition(x, CABIN_FLOOR, z), matrix = new THREE.Matrix4();
      const captain = x === CAPTAIN[0] && z === CAPTAIN[1];
      crowd.add(lookFor(seed++, { pose: 'sit', hat: null, backpack: false, scale: 0.98, ...(captain ? { model: 'm02' } : {}) }), () => ({ matrix: matrix.multiplyMatrices(boat.matrix, seat), phase: 0 }));
    }
  }
}

// a boatman standing at the bow of each sampan (one of our people models, in a conical hat), and a passenger sitting under the canopy on the first
function sampanPeople(crowd, boats) {
  let seed = 9700;
  boats.forEach((boat, k) => {
    const place = (x, y, z, ry, look) => {
      const local = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), out = new THREE.Matrix4();
      crowd.add(lookFor(seed++, look), () => ({ matrix: out.multiplyMatrices(boat.matrix, local), phase: 0 }));
    };
    place(0.2, 0.45, 2.3, 0, { model: ['md2', 'md4'][k % 2], pose: 'stand', hat: 'nonla', backpack: false, shoulderBag: undefined, mask: undefined, shades: false, scale: 0.97 });
    if (k === 0) place(0, 0.33, 0.55, 0, { model: 'md5', pose: 'sit', hat: null, backpack: false, scale: 0.97 });
  });
}

function deckRiders(crowd, buses) {
  let seed = 5000;
  for (const bus of buses) {
    for (const body of bus.matrices) {
      const stand = new THREE.Matrix4().makeTranslation(GUIDE_SPOT[0], DECK_FLOOR, GUIDE_SPOT[1]);
      const up = new THREE.Matrix4();
      crowd.add(lookFor(seed++, { model: 'guide', pose: 'wave', hat: null, backpack: false, scale: 1 }), () => ({ matrix: up.multiplyMatrices(body, stand), phase: 0 }));
      for (const [x, z] of DECK_SEATS) {
        if (random() < 0.4) continue;
        const seat = new THREE.Matrix4().makeTranslation(x, DECK_FLOOR - 0.08, z);
        const matrix = new THREE.Matrix4();
        const look = lookFor(seed++, { pose: 'sit', backpack: false, hat: random() < 0.3 ? 'nonla' : null });
        crowd.add(look, () => ({ matrix: matrix.multiplyMatrices(body, seat), phase: 0 }));
      }
    }
  }
}

// people on foot, standing, sitting at the tables and on the grass
function people(crowd, seats) {
  const walkPath = path(walkLine(WALK, 3).map((p) => ({ x: p.x, y: 0.08, z: p.z })));
  let seed = 1;
  for (let i = 0; i < 40; i++) {
    const start = random() * walkPath.length, speed = random.range(0.7, 1.35) * (i % 2 ? 1 : -1), side = random.range(-1.8, 1.8);
    const matrix = new THREE.Matrix4();
    crowd.add(lookFor(seed++, { pose: 'walk' }), (t) => {
      const p = walkPath.at(start + t * speed, side);
      matrix.makeRotationY(Math.atan2(p.dx * Math.sign(speed), p.dz * Math.sign(speed))).setPosition(p.x, p.y, p.z);
      return { matrix, phase: t * Math.abs(speed) * 4.6 + i };
    });
  }
  const put = (x, z, ry, extra = {}, y = 0.08) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    const phase = seed * 1.7;
    crowd.add(lookFor(seed++, { pose: random.pick(['stand', 'stand', 'phone', 'crossed']), ...extra }), () => ({ matrix, phase }));
  };
  for (const s of seats) put(s.x, s.z, s.ry, { pose: s.pose, backpack: false, bag: false }, s.y);
  for (const t of TENTS) {
    for (let i = 0; i < 6; i++) {
      const a = random() * 6.3, r = t.r + random.range(3.8, 6);
      const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (distToLine(ROAD, x, z) > 7 && !inCrescent(x, z, 0.5) && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > 20) put(x, z, random() * 6.3);
    }
  }
  // chatting pairs in the market
  for (let i = 0; i < 15; i++) {
    const x = random.range(146, 222), z = random.range(209, 258), a = random() * 6.3;
    if (!inside(MARKET, x, z)) continue;
    put(x, z, a);
    put(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, a + Math.PI);
  }
  // around the food truck and the bánh mì carts
  put(140.5, 213.3, 0.75, { pose: 'phone', model: 'm09', hat: null, backpack: false });
  put(141.6, 212.1, -0.25, { pose: 'crossed', model: 'f11', hat: null, backpack: false });
  put(138.9, 208.9, -1.2, { pose: 'stand', model: 'm10', hat: null, backpack: false });
  put(134.4, 209.4, 1.75, { pose: 'cook', hat: 'nonla', backpack: false, bag: false });
  put(206.3, 212.6, 0.3, { pose: 'cook', hat: 'nonla' });
  put(133.9, 195.9, -1.1, { pose: 'cook', hat: 'nonla' });
  put(182.5, 198.7, -1.4, { pose: 'cook', hat: 'nonla', backpack: false, bag: false });   // the vendor behind the teal bánh mì cart (181, 199), facing its customer side
  for (const p of walkLine(EDGE, 9, 4)) { // looking at the river
    const s = inside(ZONE, p.x + p.nx * 2, p.z + p.nz * 2) ? 1 : -1;
    if (random() < 0.4) put(p.x + p.nx * s * 1.4, p.z + p.nz * s * 1.4, Math.atan2(-p.nx * s, -p.nz * s));
  }
}


// ---- boats ----
function hull(length, width, height, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -length / 2);
  shape.lineTo(width / 2, -length / 2);
  shape.lineTo(width / 2, length * 0.28);
  shape.quadraticCurveTo(width * 0.38, length * 0.46, 0, length / 2);
  shape.quadraticCurveTo(-width * 0.38, length * 0.46, -width / 2, length * 0.28);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(Math.PI / 2).translate(0, height, 0);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// A Saigon river sampan (ghe): lofted hull with sheer, a painted body with a cream gunwale band and dark boot-top, plank strakes, an inner
// liner and floor, thwarts, a woven-mat canopy on bamboo hoops with slats, painted bow eyes, tyre fenders, a long-tail diesel at the stern
// and a boatman in a conical hat with an oar. Bow is +z. `body` and `mat` give each boat its own colours.
function sampan(body = 0x2f6f86, mat = 0xb89a5a) {
  const HL = 4, B = 1.0, NS = 28, NP = 10;
  const half = (e) => B * Math.pow(1 - Math.pow(e, 2.6), 0.55);
  const sheer = (e) => 0.78 + 0.42 * Math.pow(e, 2.4);
  const keel = (e) => 0.4 * Math.pow(e, 1.8);
  const cream = new THREE.Color(0xeee4cc), boot = new THREE.Color(0x6b2824), paintC = new THREE.Color(body), liner = new THREE.Color(0x9a7650), c = new THREE.Color();
  const loft = (inset, flip, colour) => {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= NS; i++) {
      const u = -1 + (2 * i) / NS, e = Math.abs(u);
      for (let j = 0; j <= NP; j++) {
        const sx = (2 * j) / NP - 1, f = Math.pow(Math.abs(sx), 1.6);
        pos.push(sx * half(e) * (1 - inset), keel(e) + inset * 0.14 + (sheer(e) - 0.03 * inset - keel(e) - inset * 0.14) * f, u * HL * (1 - inset * 0.25));
        colour(c, f); col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NP; j++) {
      const a = i * (NP + 1) + j, b = a + 1, d = a + NP + 1, e2 = d + 1;
      if (flip) idx.push(a, d, b, b, d, e2); else idx.push(a, b, d, b, e2, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const parts = [
    loft(0, false, (k, f) => k.copy(f > 0.9 ? cream : f > 0.16 ? paintC : boot)),
    loft(0.07, true, (k) => k.copy(liner)),
    box(1.5, 0.05, 6.4, 0x7a5a38, 0, 0.42, -0.1),
  ];
  // plank strakes and a gunwale rail along both sides
  for (const f of [0.35, 0.62]) for (const sd of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(v3(sd * Math.pow(f, 1 / 1.6) * half(e) * 1.012, keel(e) + (sheer(e) - keel(e)) * f, u * HL)); }
    parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.016, 5), 0xe8dcc0));
  }
  for (const sd of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(v3(sd * half(e), sheer(e) + 0.02, u * HL)); }
    parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.04, 6), 0x8a6840));
  }
  // thwarts and a bow platform
  for (const z of [-3.0, 0.6, 1.8, 2.8]) parts.push(box(2.0, 0.07, 0.26, 0x8a6840, 0, 0.74, z));
  // canopy: nine bamboo hoops, five slats along it, a woven mat with fine ribs
  const R = 0.9, cy = 0.8, z0 = -2.5, z1 = 0.1;
  for (let k = 0; k < 9; k++) parts.push(paint(new THREE.TorusGeometry(R, 0.03, 5, 18, Math.PI).translate(0, cy, z0 + ((z1 - z0) * k) / 8), 0xa07a3c));
  for (let k = 0; k < 5; k++) { const a2 = (k / 4) * Math.PI; parts.push(paint(new THREE.CylinderGeometry(0.024, 0.024, z1 - z0, 5).rotateX(Math.PI / 2).translate(Math.cos(a2) * R, cy + Math.sin(a2) * R, (z0 + z1) / 2), 0xa07a3c)); }
  parts.push(paint(new THREE.CylinderGeometry(R + 0.03, R + 0.03, z1 - z0, 20, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, cy, (z0 + z1) / 2), mat));
  for (let k = 1; k < 18; k++) { const a2 = (k / 18) * Math.PI; parts.push(paint(new THREE.CylinderGeometry(0.012, 0.012, z1 - z0, 4).rotateX(Math.PI / 2).translate(Math.cos(a2) * (R + 0.035), cy + Math.sin(a2) * (R + 0.035), (z0 + z1) / 2), new THREE.Color(mat).multiplyScalar(0.72))); }
  // painted eyes on the bow
  const ue = 0.8, ex = half(ue) * 0.985, ey = keel(ue) + (sheer(ue) - keel(ue)) * 0.55, ez = ue * HL;
  for (const sd of [-1, 1]) {
    parts.push(paint(new THREE.CircleGeometry(0.15, 14).rotateY(sd * Math.PI / 2).translate(sd * (ex + 0.01), ey, ez), 0xf6f2e6), paint(new THREE.CircleGeometry(0.08, 12).rotateY(sd * Math.PI / 2).translate(sd * (ex + 0.02), ey, ez + 0.02), 0x15171a));
  }
  // tyre fenders on the side, a rope coil, a bow lamp post
  for (const z of [-1.2, 1.4]) parts.push(paint(new THREE.TorusGeometry(0.2, 0.08, 6, 14).rotateY(Math.PI / 2).translate(half(Math.abs(z) / HL) + 0.04, 0.62, z), 0x1b1b1b));
  parts.push(paint(new THREE.TorusGeometry(0.2, 0.04, 5, 14).rotateX(Math.PI / 2).translate(-0.4, 0.5, 2.3), 0xc8b27c), paint(new THREE.TorusGeometry(0.16, 0.04, 5, 14).rotateX(Math.PI / 2).translate(-0.4, 0.55, 2.3), 0xc8b27c));
  parts.push(rod(v3(0, 1.0, 3.3), v3(0, 1.55, 3.3), 0.03, 0.03, 0x4a3a28), ball(0.1, 0xffe2a8, 0, 1.62, 3.3, 1));
  // long-tail diesel at the stern: engine block, tank, a long shaft running down and aft to a small propeller
  parts.push(box(0.55, 0.5, 0.7, 0x3d5a3a, 0.35, 1.05, -3.25), box(0.3, 0.3, 0.4, 0x8a2a22, 0.35, 1.45, -3.2), cyl(0.07, 0.07, 0.12, 0x777777, 0.35, 1.3, -3.2, 8));
  parts.push(rod(v3(0.35, 1.0, -3.5), v3(0.35, -0.05, -5.6), 0.045, 0.045, 0x6a6a6a), box(0.03, 0.3, 0.12, 0x555555, 0.35, -0.08, -5.62, 0, 0, 0.4), box(0.03, 0.3, 0.12, 0x555555, 0.35, -0.08, -5.62, 0, 0, -0.4));
  // a punting pole planted beside the bow, where the boatman stands
  parts.push(rod(v3(0.62, 1.55, 2.2), v3(0.98, -0.4, 2.35), 0.03, 0.03, 0x8a6840));
  return merge(parts);
}

// the river island sits mid-stream: anything that would cross it is pushed out to the edge of its keep-out circle, so boats and weed go round
function keepOffIsland(p) {
  const dx = p.x - ISLE_KEEPOUT.x, dz = p.z - ISLE_KEEPOUT.z, d = Math.hypot(dx, dz);
  if (d < ISLE_KEEPOUT.r) { const k = ISLE_KEEPOUT.r / (d || 1); p.x = ISLE_KEEPOUT.x + (d ? dx * k : ISLE_KEEPOUT.r); p.z = ISLE_KEEPOUT.z + (d ? dz * k : 0); }
}

function boats() {
  const group = new THREE.Group();
  // routes follow the river, which runs from north-east to south-south-west here. The route stops north of the Bạch Đằng harbour (z 420): past it the lanes crossed
  // the station's lawns, pontoon and docked taxis. Lanes (side offsets) were picked by raycasting each one down the whole route for land and piers.
  const route = path([[420, -420], [190, -190], [90, 0], [20, 150], [-120, 300], [-188, 420]].map(([x, z]) => ({ x, y: WATER_Y, z })));
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe8e4d4, transparent: true, opacity: 0.28, depthWrite: false });
  // after dark the sampans pick up a soft warm lift (lantern and moon on the hull) so they are not black shapes on the water
  const sampanMat = glowAtNight(solid.clone(), 0x6e6a60, 0.16);
  const fleet = [
    // sides 24 to 85 are the open water between the tower footing and the first pier
    { taxi: true, start: 655, speed: 5, side: 56, dir: 1 }, // the one the River taxi view rides beside
    { taxi: true, start: 330, speed: 7, side: 68, dir: 1 },
    { taxi: true, start: 800, speed: 7, side: 80, dir: -1 },
    { geo: sampan(0x2f6f86, 0xb89a5a), start: 470, speed: 1.6, side: 76, dir: -1 },
    { geo: sampan(0x8a3a2e, 0x7e8a52), start: 560, speed: 1.3, side: 72, dir: 1 },
  ].map((b) => {
    const boat = b.taxi ? riverTaxi() : new THREE.Group();
    if (!b.taxi) {
      const m = new THREE.Mesh(b.geo, sampanMat);
      m.castShadow = m.receiveShadow = true;
      b.geo.computeBoundingBox();
      const { min, max } = b.geo.boundingBox;
      const wake = new THREE.Shape([[0, min.z], [max.x * 2.4, min.z * 3.2], [-max.x * 2.4, min.z * 3.2]].map(([x, z]) => new THREE.Vector2(x, z)));
      const foam = new THREE.Mesh(new THREE.ShapeGeometry(wake).rotateX(Math.PI / 2), wakeMat.clone());
      foam.material.side = THREE.DoubleSide;
      foam.material.opacity = b.speed > 2 ? 0.2 : 0.08;
      foam.position.y = 0.06;
      boat.add(m, foam);
    }
    group.add(boat);
    return { ...b, boat };
  });

  // floating water hyacinth drifting with the current
  const clumps = Array.from({ length: 240 }, () => {
    const along = random() * route.length, near = random() < 0.65;
    return { start: along, side: near ? random.range(-34, -12) : random.range(-12, 90), s: random.range(0.5, 1.6), ry: random() * 6 };
  });
  const weeds = instances(shrub(51, [0x58a522, 0x4a9a20]), leafMaterial, clumps.map(() => ({ x: 0, z: 0 })), false);
  weeds.frustumCulled = false;
  group.add(weeds);

  return {
    group,
    taxis: fleet.filter((b) => b.taxi).map((b) => b.boat),
    sampans: fleet.filter((b) => !b.taxi).map((b) => b.boat),
    update(t) {
      for (const b of fleet) {
        const p = route.at(b.start + t * b.speed * b.dir, b.side);
        keepOffIsland(p);
        b.boat.position.set(p.x, WATER_Y - (b.taxi ? 0 : 0.35) + Math.sin(t * 1.2 + b.start) * 0.08, p.z);
        b.boat.rotation.set(0, Math.atan2(p.dx * b.dir, p.dz * b.dir), Math.sin(t * 0.9 + b.start) * 0.012);
      }
      clumps.forEach((c, i) => {
        const p = route.at(c.start + t * 0.35, c.side);
        quat.setFromAxisAngle(UP, c.ry);
        const gone = Math.hypot(p.x - ISLE_KEEPOUT.x, p.z - ISLE_KEEPOUT.z) < ISLE_KEEPOUT.r + 4; // weed that would drift onto the island is not drawn
        weeds.setMatrixAt(i, m4.compose(v3(p.x, WATER_Y - 0.1, p.z), quat, gone ? v3(0, 0, 0) : v3(c.s, c.s * 0.3, c.s)));
      });
      weeds.instanceMatrix.needsUpdate = true;
      flowWake(t);
      for (const b of fleet) b.boat.updateMatrix(); // for the people on board
    },
  };
}

function birds() {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 1.3, 0, -0.15, 0, 0, -0.2], 3));
  wing.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, side: THREE.DoubleSide });
  const flock = Array.from({ length: 22 }, () => {
    const bird = new THREE.Group();
    const left = new THREE.Mesh(wing, mat), right = new THREE.Mesh(wing, mat);
    right.scale.x = -1;
    bird.add(left, right);
    return { bird, left, right, r: random.range(30, 110), h: random.range(28, 75), a: random() * 6.3, speed: random.range(0.07, 0.13), phase: random() * 6 };
  });
  const group = new THREE.Group();
  for (const f of flock) group.add(f.bird);
  return {
    group,
    update(t) {
      for (const f of flock) {
        const a = f.a + t * f.speed;
        f.bird.position.set(70 + Math.cos(a) * f.r, f.h + Math.sin(t * 0.6 + f.phase) * 3, 60 + Math.sin(a) * f.r * 0.7);
        f.bird.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.7);
        const flap = Math.sin(t * 7 + f.phase) * 0.55;
        f.left.rotation.z = flap;
        f.right.rotation.z = -flap;
      }
    },
  };
}

export function buildLife(bridge, seats) {
  const group = new THREE.Group();
  const bikeColors = [0xd8352b, 0x2462a8, 0x2b2b30, 0xf1efe8, 0x2f8f6a, 0xe8a229, 0x8b2f55];
  const carColors = [0xf4f2ee, 0x2a2d33, 0xb9c0c8, 0xb03028, 0x2d5b8a, 0x77808a];
  const bike = motorbike();

  const deck = path(bridge.centre.map((c) => ({ x: c.x, y: c.y + 0.02, z: c.z })));
  const ramp = bridge.ramps && bridge.ramps[0] ? path(bridge.ramps[0].map((c) => ({ x: c.x, y: c.y + 0.02, z: c.z }))) : null;   // the river-side ramp road along Tôn Đức Thắng
  const tdt = path([[-235.7, 142], [-232.1, 129], [-216.3, 73], [-206.5, 38], [-196.6, 3], [-191.8, -14], [-183.4, -44], [-175.2, -73]].map(([x, z]) => ({ x, y: 0.31, z })));
  // the same road carried on south, past the cafe, 4B, The Landmark and the museum, to the edge of the built area (the asphalt there is about 32 m wide)
  const tdtS = path([[-296.6, 380], [-290.8, 355], [-284.9, 330], [-278.9, 305], [-272.7, 280], [-266.3, 255], [-259.8, 230], [-253.2, 205], [-246.4, 180], [-240.8, 160], [-235.7, 142]].map(([x, z]) => ({ x, y: 0.31, z })));
  // the road's own surface: 0.08 m along the park, but the first stretch beside the plaza (z above 281) is 0.31 m, with a short ramp between (measured with rays); at a flat 0.08 the first vehicles sank 0.23 m into it
  const streetY = (z) => { const k = Math.min(1, Math.max(0, (z - 277) / 4.5)); return 0.08 + 0.23 * k * k * (3 - 2 * k); };
  const street = path(walkLine(ROAD, 3).map((p) => ({ x: p.x, y: streetY(p.z), z: p.z })));
  const ring = path(MELINH_RING.map(([x, z]) => ({ x, y: 0.31, z }))), ringP = ringPlan(ring);
  const ringBikes = traffic(bike, ring, ringP.bike, bikeColors);
  const deckBikes = traffic(bike, deck, lanes(deck, 76, [8.4, 10.4], 8.5), bikeColors);
  const streetBikes = traffic(bike, street, lanes(street, 14, [2.0, 3.8], 6), bikeColors);
  const crowd = new Crowd();
  riders(crowd, deckBikes);
  riders(crowd, ringBikes);
  riders(crowd, streetBikes);
  const rampP = ramp ? rampPlan(ramp, 7) : null;
  const rampBikes = ramp ? traffic(bike, ramp, rampP.bike, bikeColors) : null;   // Ton Duc Thang ramp and the ground road in front of the towers: their bikes carry riders too
  const tdtBikes = traffic(bike, tdt, lanes(tdt, 32, [1.8, 3.3, 4.8], 6.8), bikeColors);
  if (rampBikes) riders(crowd, rampBikes);
  riders(crowd, tdtBikes);
  const tdtSBikes = traffic(bike, tdtS, lanesSplit(tdtS, 48, [2.4, 4.5], [2.6, 5.6, 8.6], 7), bikeColors);
  riders(crowd, tdtSBikes);
  const joy = djoy(crowd, seats); // first, so its chairs get people too
  people(crowd, seats);
  aerobics(crowd);
  children(crowd);
  for (const guest of poolGuests()) crowd.add(guest.look, guest.place); // swimwear guests at the Opera Residence pool
  group.add(loudspeaker());
  group.add(classPlanters());

  // the red two-floor sightseeing buses, with riders on the open deck
  const tourModel = doubleDecker();
  const halt = { dir: 1, lane: 4.9, start: street.length * 0.2, speed: 0 };
  const tourStreet = traffic(tourModel, street, [halt, { dir: -1, lane: -2.7, start: 62, speed: 4.5 }]);
  const tourBridge = traffic(tourModel, deck, [{ dir: 1, lane: 5.8, start: deck.length * 0.3, speed: 7 }, { dir: -1, lane: -5.8, start: deck.length * 0.55, speed: 7 }]);
  deckRiders(crowd, [tourStreet, tourBridge]);

  const grab = grabBike();
  // one has pulled over by the kerb, so you can look at it closely
  const stop = { dir: 1, lane: 4.5, start: street.length * 0.36, speed: 0 };
  const grabStreet = traffic(grab, street, [stop, ...lanes(street, 5, [1.6, 3.4], 6.5)]);
  const grabBridge = traffic(grab, deck, lanes(deck, 12, [8.6, 10.2], 8));
  grabRiders(crowd, grabStreet);
  grabRiders(crowd, grabBridge);
  // one waits at the kerb, the rest are out running errands
  const wait = { dir: 1, lane: 4.5, start: street.length * 0.29, speed: 0 };
  const dogStreet = lanes(street, 4, [2.2, 3.2], 5.5);
  dogStreet.unshift(wait);
  const dogBridge = lanes(deck, 8, [9.4, 8.8], 7.6);
  const scooter = grabBike(true), puppy = dog(), coats = [0xd99a55, 0xf6efe2, 0x8a5a3a, 0xe9b878, 0x45403d];
  const dogBikes = [[scooter, street, dogStreet], [bike, deck, dogBridge]].map(([model, road, list]) => { // the bridge is far off: light bikes there
    const rides = traffic(model, road, list, [0xf59ab5, 0x8fd3c8, 0xf1efe8, 0xd8352b, 0x9db8e8]);
    pyjamaRiders(crowd, rides);
    return [rides, traffic(puppy, road, list, coats)]; // the same list, so the dog goes where the bike goes
  }).flat();
  const river = boats();
  taxiPeople(crowd, river.taxis);
  sampanPeople(crowd, river.sampans);
  group.add(pier(crowd));
  group.add(bachDang(crowd));
  bdParkPeople(crowd, lookFor);
  visitors(crowd);
  marinaPeople(crowd);
  group.add(highlands(crowd));
  group.add(katinat(crowd));
  group.add(lar(crowd));
  const park = centralPark(crowd);
  group.add(park.group);
  group.add(temple(crowd));
  group.add(crowd.build());

  const parts = [
    deckBikes,
    streetBikes,
    tourStreet,
    tourBridge,
    grabStreet,
    grabBridge,
    ...dogBikes,
    joy,
    park,
    traffic(sedan(), deck, lanes(deck, 10, [2.5, 5.9], 11), carColors),
    traffic(suv(), deck, lanes(deck, 8, [5.9, 2.5], 10), carColors),
    traffic(taxi(), deck, lanes(deck, 6, [2.6], 9.5), [0x17b3a6, 0xf2c230]),
    traffic(bus(), deck, lanes(deck, 3, [5.8], 7.5), [0x2f9a5c, 0x2f7ec0]),
    traffic(truck(), deck, lanes(deck, 3, [5.8], 8), [0x2f6fb8, 0xd8453a]),
    ...(ramp ? [rampBikes, ...[['sedan', sedan(), carColors], ['suv', suv(), carColors], ['taxi', taxi(), [0x17b3a6, 0xf2c230]], ['bus', bus(), [0x2f9a5c]]].filter(([k]) => rampP[k].length).map(([k, m, c]) => traffic(m, ramp, rampP[k], c))] : []),
    ...(tdt ? [tdtSBikes, traffic(sedan(), tdtS, lanesSplit(tdtS, 11, [2.8, 4.6], [3, 6, 9], 8.5), carColors), traffic(suv(), tdtS, lanesSplit(tdtS, 6, [3, 4.6], [3.2, 6.2, 9.2], 8), carColors), traffic(taxi(), tdtS, lanesSplit(tdtS, 6, [2.8, 4.6], [3, 6, 9], 7.5), [0x17b3a6, 0xf2c230]), traffic(bus(), tdtS, lanesSplit(tdtS, 3, [3.2], [3.4, 6.4], 6.5), [0x2f9a5c, 0x2f7ec0]), tdtBikes, traffic(sedan(), tdt, lanes(tdt, 7, [2.6, 4.6], 8), carColors), traffic(suv(), tdt, lanes(tdt, 4, [2.8, 4.8], 7.6), carColors),
      traffic(taxi(), tdt, lanes(tdt, 4, [2.6, 4.6], 7), [0x17b3a6, 0xf2c230]), traffic(bus(), tdt, lanes(tdt, 2, [3.0], 6), [0x2f9a5c, 0x2f7ec0])] : []),   // Ton Duc Thang in front of Lotte, Nexus, Le Meridien and the Waterfront
    traffic(sedan(), street, lanes(street, 2, [2.6], 7), carColors),
    traffic(taxi(), street, lanes(street, 2, [2.6], 6.4), [0x17b3a6]),
    ringBikes, traffic(sedan(), ring, ringP.sedan, carColors), traffic(suv(), ring, ringP.suv, carColors), traffic(taxi(), ring, ringP.taxi, [0x17b3a6, 0xf2c230]), traffic(bus(), ring, ringP.bus, [0x2f9a5c]),
    river,
    birds(),
  ];
  for (const p of parts) group.add(p.group);

  // the orange food truck at the corner of the market
  const stall = foodTruck();
  stall.position.set(136.8, 0.08, 210);
  stall.rotation.y = -0.35;
  group.add(stall);

  // parked motorbikes in rows
  const parked = [];
  for (let i = 0; i < 26; i++) parked.push({ x: 150 + i * 1.15, y: 0.08, z: 203.5, ry: random.range(-0.1, 0.1), base: 0, still: i === 9 });
  for (let i = 0; i < 24; i++) { // players' bikes by the D-Joy gate
    const [x, z] = djoyAt((i < 12 ? -19 : 7) + (i % 12) * 1.05, DJOY.d / 2 + 2);
    parked.push({ x, y: 0.08, z, ry: DJOY.ry + random.range(-0.1, 0.1), base: DJOY.ry });
  }
  // a Grab driver asleep on his bike between fares, lying back on the seat with his feet up on the handlebars
  // more of them: two more in the sand rows, and two bikes of their own on the paved plazas (never on a road)
  const [px, pz] = pierAt(-14, 31);
  parked.push({ x: px, y: 0.34, z: pz, ry: PIER.ry - 1.2, base: 0, still: true, single: true }, { x: 99.5, y: 0.32, z: 303.5, ry: 2.1, base: 0, still: true, single: true });
  const sleepers = [9, 21, 26 + 5, 26 + 17, parked.length - 2, parked.length - 1];
  sleepers.forEach((n, k) => {
    const b = parked[n]; b.still = true;
    const nap = new THREE.Matrix4().makeRotationY(b.ry).setPosition(b.x, b.y, b.z);
    crowd.add(lookFor(7300 + k, { model: 'grab1', pose: 'nap', hat: null, backpack: false, mask: null, shades: false, scale: 1 }), () => ({ matrix: nap, phase: 0 }));
  });
  group.add(parkedBikes(bike, parked, bikeColors, random));
  group.add(parkedBikes(bike, BDPARK_BIKES, bikeColors, random));   // the riverside park kerb
  group.add(parkedBikes(bike, TDT_BIKES, bikeColors, random));   // the row in front of the cream café block on Tôn Đức Thắng
  if (BD_BIKES.length) group.add(parkedBikes(bike, BD_BIKES, bikeColors, random));   // the Bạch Đằng station car park (removed; guarded because an empty list cannot be merged)

  // a camera spot beside the waiting Grab bike
  const at = street.at(stop.start, stop.lane), turn = Math.atan2(at.dx, at.dz);
  const beside = (x, y, z) => [at.x + x * Math.cos(turn) + z * Math.sin(turn), at.y + y, at.z - x * Math.sin(turn) + z * Math.cos(turn)];

  // and one beside the waiting woman and her dog, a little from behind
  const spot = street.at(wait.start, wait.lane), heading = Math.atan2(spot.dx, spot.dz);
  const near = (x, y, z) => [spot.x + x * Math.cos(heading) + z * Math.sin(heading), spot.y + y, spot.z - x * Math.sin(heading) + z * Math.cos(heading)];

  const bay = street.at(halt.start, halt.lane), facing = Math.atan2(bay.dx, bay.dz);
  const by = (x, y, z) => [bay.x + x * Math.cos(facing) + z * Math.sin(facing), bay.y + y, bay.z - x * Math.sin(facing) + z * Math.cos(facing)];

  return {
    group,
    busView: [by(11.8, 3.2, 3), by(0, 2.15, -0.2)],
    grabView: [beside(3.1, 1.55, 0.9), beside(0, 0.95, -0.15)],
    aerobicsView: [[AEROBICS.x - 7.5, 2.9, AEROBICS.z - 8.5], [AEROBICS.x + 0.3, 1.0, AEROBICS.z - 0.8]],
    taxiBoat: river.taxis[0],
    djoyView: [[131.6, 40, 311.7], [235.6, 8, 267.7]],
    pierView: [[-40, 31, 372], [54, -3, 342]],
    cafeView: [[61.8, 3.5, 351.4], [66, 1.9, 329]],
    tunnelView: [[TUNNEL.x0 - Math.cos(TUNNEL.ry) * 9.5, 2.3, TUNNEL.z0 + Math.sin(TUNNEL.ry) * 9.5], [TUNNEL.x0 + Math.cos(TUNNEL.ry) * 8, 2.9, TUNNEL.z0 - Math.sin(TUNNEL.ry) * 8]],
    dogView: [near(3.2, 1.85, -1.5), near(0, 0.9, -0.25)],
    update(t) {
      // head and tail lamps of every car, bus, truck and bike glow at night (they are the same two materials)
      const dark = Math.min(1, Math.max(0, MOOD.uNight.value - 0.2) * 1.4);
      headlight.emissiveIntensity = 0.55 + 3.6 * dark; taillight.emissiveIntensity = 0.8 + 6 * dark;
      for (const p of parts) p.update(t);
      crowd.update(t); // after the bikes, so riders stay in their seats
    },
  };
}
